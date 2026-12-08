import json

from rest_framework import serializers
from django.db import transaction
from .models import Invoice, InvoiceItem, InvoicePayment
from payments.models import PaymentProvider


class InvoiceItemSerializer(serializers.ModelSerializer):
    # Expose id as writable so the frontend can reference existing items
    id = serializers.IntegerField(required=False)

    class Meta:
        model = InvoiceItem
        fields = ('id', 'invoice', 'description', 'quantity', 'rate', 'amount', 'time_entries')
        read_only_fields = ('amount',)


# What a client needs to pay into each method. Gateway keys (Paystack and the
# like) stay on the server: they are never part of an invoice.
PUBLIC_PAYMENT_DETAILS = {
    'mtn_momo': ('phone_number', 'account_name'),
    'vodafone_cash': ('phone_number', 'account_name'),
    'hubtel': ('phone_number', 'account_name'),
    'bank': ('bank_name', 'account_number', 'account_name'),
}


def public_payment_details(provider):
    keys = PUBLIC_PAYMENT_DETAILS.get(provider.provider)
    if not keys:
        return {}
    try:
        config = json.loads(provider.encrypted_config or '{}')
    except (TypeError, ValueError):
        return {}
    return {key: config.get(key, '') for key in keys if config.get(key)}


class InvoicePaymentProviderSerializer(serializers.ModelSerializer):
    provider_type = serializers.CharField(source='provider', read_only=True)
    details = serializers.SerializerMethodField()

    class Meta:
        model = PaymentProvider
        fields = ['id', 'provider_type', 'display_name', 'details']

    def get_details(self, obj):
        return public_payment_details(obj)


def client_name_of(invoice):
    # The stored name stays when the client is deleted.
    return invoice.client.name if invoice.client_id and invoice.client else (invoice.client_name or None)


class InvoiceSerializer(serializers.ModelSerializer):
    items = InvoiceItemSerializer(many=True, required=False)
    client_name = serializers.SerializerMethodField()
    client_email = serializers.SerializerMethodField()
    client_company = serializers.SerializerMethodField()
    # Allow null project without crashing on .name access
    project_name = serializers.SerializerMethodField()

    # Accept IDs for write operations
    payment_provider_ids = serializers.PrimaryKeyRelatedField(
        source='payment_provider',
        many=True,
        queryset=PaymentProvider.objects.all(),
        write_only=True,
        required=False
    )
    # Output nested objects for read operations
    payment_provider = InvoicePaymentProviderSerializer(many=True, read_only=True)
    payments_received = serializers.SerializerMethodField()

    class Meta:
        model = Invoice
        fields = '__all__'
        read_only_fields = (
            'user', 'subtotal', 'tax_amount', 'total_amount', 'sequence_number', 'invoice_number',
            'amount_paid', 'paid_date', 'sent_at', 'reminded_at',
        )

    def get_client_name(self, obj):
        return client_name_of(obj)

    def get_client_email(self, obj):
        return obj.client.email if obj.client_id and obj.client else None

    def get_client_company(self, obj):
        return obj.client.company_name if obj.client_id and obj.client else None

    def get_payments_received(self, obj):
        payments = obj.payments_received.all()
        return [
            {
                "id": p.id,
                "amount": p.amount,
                "payment_date": p.payment_date,
                "method": p.method,
                "notes": p.notes,
                "created_at": p.created_at
            } for p in payments
        ]

    def get_project_name(self, obj):
        return obj.project.name if obj.project_id else None

    def validate_payment_provider_ids(self, methods):
        user = self.context["request"].user
        for method in methods:
            if method.user != user:
                raise serializers.ValidationError("Invalid payment method.")
        return methods

    def validate_client(self, client):
        if client and client.user != self.context["request"].user:
            raise serializers.ValidationError("Invalid client.")
        return client

    def validate_status(self, value):
        # Status follows what happens: sending, payments, the due date.
        # The one change made by hand is moving a sent invoice back to draft.
        invoice = self.instance
        if invoice is None:
            if value != Invoice.InvoiceStatus.DRAFT:
                raise serializers.ValidationError("New invoices start as drafts.")
            return value
        if value == invoice.status:
            return value
        if value != Invoice.InvoiceStatus.DRAFT:
            raise serializers.ValidationError("Send the invoice or record a payment to change its status.")
        if invoice.amount_paid and invoice.amount_paid > 0:
            raise serializers.ValidationError("It has payments recorded, so it can't go back to draft.")
        if invoice.status not in (Invoice.InvoiceStatus.SENT, Invoice.InvoiceStatus.OVERDUE):
            raise serializers.ValidationError("Only a sent invoice can go back to draft.")
        return value

    def validate(self, attrs):
        issue = attrs.get('issue_date', getattr(self.instance, 'issue_date', None))
        due = attrs.get('due_date', getattr(self.instance, 'due_date', None))
        if issue and due and due < issue:
            raise serializers.ValidationError({'due_date': "The due date can't be before the invoice date."})
        return attrs

    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        items_data = validated_data.pop('items', [])
        providers = validated_data.pop('payment_provider', None)
        if validated_data.get('client'):
            validated_data['client_name'] = validated_data['client'].name

        with transaction.atomic():
            # Invoice.save() handles sequence_number and invoice_number generation internally
            invoice = super().create(validated_data)

            for item_data in items_data:
                item_data.pop('id', None)
                item_data.pop('invoice', None)
                item_data.pop('time_entries', None)
                InvoiceItem.objects.create(invoice=invoice, **item_data)

            if providers is not None:
                invoice.payment_provider.set(providers)

            # Trigger recalculate_totals now that items exist
            invoice.save()

        return invoice

    def update(self, instance, validated_data):
        from projects.models import TimeEntry

        items_data = validated_data.pop('items', None)
        providers = validated_data.pop('payment_provider', None)

        with transaction.atomic():
            # Update scalar invoice fields directly — do NOT call super().update()
            # because that triggers Invoice.save() before items are settled.
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            if 'client' in validated_data and instance.client:
                instance.client_name = instance.client.name

            if items_data is not None:
                existing_items = {item.id: item for item in instance.items.all()}
                incoming_ids = []

                for item_data in items_data:
                    item_id = item_data.get('id')
                    # Strip keys that aren't item fields
                    item_data.pop('invoice', None)
                    item_data.pop('time_entries', None)

                    if item_id and item_id in existing_items:
                        item_obj = existing_items[item_id]
                        for attr, value in item_data.items():
                            if attr != 'id':
                                setattr(item_obj, attr, value)
                        # Use InvoiceItem.save() which calls full_clean + calculate_amount
                        item_obj.save()
                        incoming_ids.append(item_id)
                    else:
                        item_data.pop('id', None)
                        new_item = InvoiceItem.objects.create(invoice=instance, **item_data)
                        incoming_ids.append(new_item.id)

                # Delete removed items directly — bypass InvoiceItem.delete() to avoid
                # it triggering premature recalculate_totals mid-loop
                orphan_ids = [iid for iid in existing_items if iid not in incoming_ids]
                if orphan_ids:
                    # Time billed on those lines can be billed again.
                    TimeEntry.objects.filter(invoiceitem__id__in=orphan_ids).update(invoice=None)
                    InvoiceItem.objects.filter(id__in=orphan_ids).delete()

            if providers is not None:
                instance.payment_provider.set(providers)

            # One single save at the end: recalculate_totals → full_clean → DB write
            instance.save()

        return instance


class InvoiceListSerializer(serializers.ModelSerializer):
    client_name = serializers.SerializerMethodField()
    project_name = serializers.SerializerMethodField()

    class Meta:
        model = Invoice
        fields = ['id', 'invoice_number', 'title', 'client', 'client_name', 'project', 'project_name',
                  'total_amount', 'amount_paid', 'status', 'due_date', 'created_at',
                  'paid_date', 'issue_date', 'sent_at', 'reminded_at']

    def get_client_name(self, obj):
        return client_name_of(obj)

    def get_project_name(self, obj):
        return obj.project.name if obj.project_id else None


class InvoicePaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = InvoicePayment
        fields = '__all__'
        read_only_fields = ('created_at',)

    def validate(self, attrs):
        invoice = attrs.get('invoice')
        user = self.context['request'].user
        if invoice and invoice.user != user:
            raise serializers.ValidationError("Invalid invoice.")
        amount = attrs.get('amount')
        if amount is not None and amount <= 0:
            raise serializers.ValidationError({'amount': "Enter an amount above zero."})
        if invoice and invoice.status == Invoice.InvoiceStatus.CANCELLED:
            raise serializers.ValidationError("This invoice is cancelled.")
        if invoice and invoice.status == Invoice.InvoiceStatus.DRAFT:
            raise serializers.ValidationError("Send the invoice, or mark it sent, before recording a payment.")
        return attrs
