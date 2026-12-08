from collections import OrderedDict
from decimal import Decimal, ROUND_HALF_UP

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import EmailMessage
from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets, permissions, status, views, filters
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import Invoice, InvoiceItem, InvoicePayment
from .serializers import (
    InvoiceSerializer, InvoiceListSerializer, InvoiceItemSerializer, InvoicePaymentSerializer,
    client_name_of,
)
from invoices.services import InvoiceService


class ModelErrorsAs400:
    """The models guard their own rules (sent invoices are locked, dates must
    make sense). Those come back as a 400 with the reason, not a server error."""

    def handle_exception(self, exc):
        if isinstance(exc, DjangoValidationError):
            exc = ValidationError({'detail': exc.messages[0] if exc.messages else 'Invalid request.'})
        return super().handle_exception(exc)


def bad_request(message):
    return Response({"detail": message}, status=status.HTTP_400_BAD_REQUEST)


def entry_rate(entry):
    """The hourly rate for a time entry: its own, the project's, or the client's."""
    project = entry.project
    client = project.client if project else None
    return entry.hourly_rate or (project.hourly_rate if project else None) or (
        client.default_hourly_rate if client else None
    )


class InvoiceViewSet(ModelErrorsAs400, viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['invoice_number', 'title', 'client__name', 'client_name', 'project__name', 'project_name']
    ordering_fields = ['created_at', 'issue_date', 'due_date', 'total_amount', 'status']

    def get_queryset(self):
        # Invoices whose due date has passed turn overdue, even without the
        # nightly task running.
        Invoice.mark_overdue(self.request.user)
        qs = Invoice.objects.filter(user=self.request.user).select_related('client', 'project')
        status_param = self.request.query_params.get('status')
        if status_param and status_param != 'all':
            qs = qs.filter(status=status_param)
        client_param = self.request.query_params.get('client')
        if client_param and client_param != 'all':
            qs = qs.filter(client_id=client_param)
        project_param = self.request.query_params.get('project')
        if project_param:
            qs = qs.filter(project_id=project_param)
        return qs.order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'list':
            return InvoiceListSerializer
        return InvoiceSerializer

    def destroy(self, request, *args, **kwargs):
        invoice = self.get_object()
        if invoice.status != Invoice.InvoiceStatus.DRAFT and not (
            invoice.status == Invoice.InvoiceStatus.CANCELLED and not invoice.amount_paid
        ):
            return bad_request("Sent and paid invoices stay in your records. Cancel it instead.")
        return super().destroy(request, *args, **kwargs)

    @action(detail=False, methods=['get'])
    def dashboard_stats(self, request):
        res = InvoiceService.invoice(request.user)
        return Response(res)

    # ── Billing tracked time ────────────────────────────────────────────────

    def _unbilled_entries(self, invoice):
        from projects.models import TimeEntry
        if not invoice.project_id:
            return TimeEntry.objects.none()
        return (
            TimeEntry.objects.filter(
                user=invoice.user,
                project=invoice.project,
                invoice__isnull=True,
                is_billable=True,
                is_running=False,
                duration_minutes__gt=0,
            )
            .select_related('task', 'project__client')
            .order_by('start_time')
        )

    @action(detail=True, methods=['get'])
    def unbilled_time(self, request, pk=None):
        """Billable time on the invoice's project that isn't on an invoice yet."""
        invoice = self.get_object()
        entries = []
        for entry in self._unbilled_entries(invoice):
            rate = entry_rate(entry)
            entries.append({
                'id': entry.id,
                'task': entry.task.title,
                'description': entry.description,
                'date': timezone.localtime(entry.start_time).date(),
                'minutes': entry.duration_minutes,
                'rate': rate,
            })
        return Response({'project': invoice.project.name if invoice.project_id else None, 'entries': entries})

    @action(detail=True, methods=['post'])
    def generate_from_time(self, request, pk=None):
        """Add the chosen time entries (all unbilled ones by default) as lines,
        one line per task and rate."""
        invoice = self.get_object()
        if invoice.status != Invoice.InvoiceStatus.DRAFT:
            return bad_request("Move the invoice back to draft to add time.")
        if not invoice.project_id:
            return bad_request("Pick a project for this invoice first.")

        entries = self._unbilled_entries(invoice)
        ids = request.data.get('entry_ids')
        if ids is not None:
            entries = entries.filter(id__in=ids)

        groups = OrderedDict()
        skipped = 0
        for entry in entries:
            rate = entry_rate(entry)
            if rate is None:
                skipped += 1
                continue
            key = (entry.task_id, rate)
            group = groups.setdefault(key, {'title': entry.task.title, 'rate': rate, 'minutes': 0, 'entries': []})
            group['minutes'] += entry.duration_minutes
            group['entries'].append(entry)

        with transaction.atomic():
            for group in groups.values():
                hours = (Decimal(group['minutes']) / Decimal(60)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
                item = InvoiceItem.objects.create(
                    invoice=invoice,
                    description=group['title'][:200],
                    quantity=max(hours, Decimal('0.01')),
                    rate=group['rate'],
                )
                item.time_entries.set(group['entries'])
                for entry in group['entries']:
                    entry.invoice = invoice
                    entry.save(update_fields=['invoice'])

        added = sum(len(g['entries']) for g in groups.values())
        return Response({
            "added": added,
            "lines": len(groups),
            "skipped": skipped,
            "message": f"{added} time entries added",
        })

    # ── Documents and email ─────────────────────────────────────────────────

    @action(detail=True, methods=['get'])
    def download_pdf(self, request, pk=None):
        from django.http import HttpResponse
        invoice = self.get_object()
        buffer = InvoiceService.generate_pdf_for_invoice(invoice)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="Invoice_{invoice.invoice_number}.pdf"'
        return response

    def _send_email(self, invoice, subject, body):
        buffer = InvoiceService.generate_pdf_for_invoice(invoice)
        email = EmailMessage(
            subject=subject,
            body=body,
            from_email='no-reply@gero.com',
            to=[invoice.client.email],
        )
        email.attach(f'Invoice_{invoice.invoice_number}.pdf', buffer.getvalue(), 'application/pdf')
        email.send(fail_silently=False)

    def _ready_to_send(self, invoice):
        if not invoice.items.exists() or invoice.total_amount <= 0:
            return "Add at least one line with an amount first."
        return None

    def _sender(self, request):
        return request.user.get_full_name() or request.user.email

    @action(detail=True, methods=['post'])
    def send_invoice(self, request, pk=None):
        from django.conf import settings
        invoice = self.get_object()
        if invoice.status != Invoice.InvoiceStatus.DRAFT:
            return bad_request("This invoice was already sent. Send a reminder instead.")
        problem = self._ready_to_send(invoice)
        if problem:
            return bad_request(problem)
        if not invoice.client_id or not invoice.client.email:
            return bad_request("This client has no email address. Add one, or mark it sent and share the link yourself.")
        link = f"{settings.FRONTEND_URL}/invoice/{invoice.id}"
        try:
            self._send_email(
                invoice,
                subject=f'Invoice {invoice.invoice_number} from {self._sender(request)}',
                body=(
                    f'Hi {client_name_of(invoice)},\n\n'
                    f'Here is invoice {invoice.invoice_number} for {invoice.title}: '
                    f'GHS {invoice.total_amount:,.2f}, due {invoice.due_date:%d %B %Y}.\n\n'
                    f'You can view and pay it online at:\n{link}\n\n{self._sender(request)}'
                ),
            )
        except Exception as e:
            return Response({"detail": f"The email couldn't be sent: {e}"}, status=status.HTTP_502_BAD_GATEWAY)
        invoice.status = Invoice.InvoiceStatus.SENT
        invoice.sent_at = timezone.now()
        invoice.save(update_fields=['status', 'sent_at'])
        return Response({"detail": f"Sent to {invoice.client.email}.", "status": invoice.status})

    @action(detail=True, methods=['post'])
    def mark_sent(self, request, pk=None):
        """For invoices shared another way (WhatsApp, in person, a printed copy)."""
        invoice = self.get_object()
        if invoice.status != Invoice.InvoiceStatus.DRAFT:
            return bad_request("This invoice was already sent.")
        problem = self._ready_to_send(invoice)
        if problem:
            return bad_request(problem)
        invoice.status = Invoice.InvoiceStatus.SENT
        invoice.sent_at = timezone.now()
        invoice.save(update_fields=['status', 'sent_at'])
        return Response({"detail": "Marked as sent.", "status": invoice.status})

    @action(detail=True, methods=['post'])
    def resend_invoice(self, request, pk=None):
        from django.conf import settings
        invoice = self.get_object()
        if invoice.status not in Invoice.OPEN_STATUSES:
            return bad_request("Only unpaid sent invoices can be sent a reminder.")
        if not invoice.client_id or not invoice.client.email:
            return bad_request("This client has no email address.")
        link = f"{settings.FRONTEND_URL}/invoice/{invoice.id}"
        try:
            self._send_email(
                invoice,
                subject=f'Reminder: invoice {invoice.invoice_number} from {self._sender(request)}',
                body=(
                    f'Hi {client_name_of(invoice)},\n\n'
                    f'A reminder about invoice {invoice.invoice_number} for {invoice.title}. '
                    f'GHS {invoice.balance:,.2f} is due {invoice.due_date:%d %B %Y}.\n\n'
                    f'You can view and pay it online at:\n{link}\n\n{self._sender(request)}'
                ),
            )
        except Exception as e:
            return Response({"detail": f"The email couldn't be sent: {e}"}, status=status.HTTP_502_BAD_GATEWAY)
        invoice.reminded_at = timezone.now()
        invoice.save(update_fields=['reminded_at'])
        return Response({"detail": f"Reminder sent to {invoice.client.email}."})

    @action(detail=True, methods=['post'])
    def cancel_invoice(self, request, pk=None):
        invoice = self.get_object()
        if invoice.status == Invoice.InvoiceStatus.CANCELLED:
            return bad_request("This invoice is already cancelled.")
        if invoice.status == Invoice.InvoiceStatus.DRAFT:
            return bad_request("Drafts haven't gone out, so you can delete it instead.")
        if invoice.amount_paid and invoice.amount_paid > 0:
            return bad_request("It has payments recorded. Remove them first if it really should be cancelled.")
        invoice.status = Invoice.InvoiceStatus.CANCELLED
        invoice.save(update_fields=['status'])
        # Its time can be billed on another invoice.
        from projects.models import TimeEntry
        TimeEntry.objects.filter(invoice=invoice).update(invoice=None)
        return Response({"detail": "Invoice cancelled.", "status": invoice.status})

    @action(detail=True, methods=['post'])
    def duplicate_invoice(self, request, pk=None):
        invoice = self.get_object()
        today = timezone.localdate()
        days = (invoice.due_date - invoice.issue_date).days if invoice.due_date and invoice.issue_date else 14
        client = invoice.client if invoice.client_id else None

        with transaction.atomic():
            new_invoice = Invoice.objects.create(
                user=invoice.user,
                client=client,
                client_name=client.name if client else invoice.client_name,
                project=invoice.project if invoice.project_id and invoice.project.client_id == (client.id if client else None) else None,
                sequence_number=0,  # set by Invoice.save()
                title=invoice.title,
                description=invoice.description,
                tax_rate=invoice.tax_rate,
                issue_date=today,
                due_date=today + timezone.timedelta(days=max(days, 0)),
                status=Invoice.InvoiceStatus.DRAFT,
            )
            for item in invoice.items.all():
                InvoiceItem.objects.create(
                    invoice=new_invoice,
                    description=item.description,
                    quantity=item.quantity,
                    rate=item.rate,
                )
            new_invoice.payment_provider.set(invoice.payment_provider.all())
            new_invoice.save()
        return Response({"detail": "Invoice duplicated.", "id": new_invoice.id})


class InvoiceItemViewSet(ModelErrorsAs400, viewsets.ModelViewSet):
    serializer_class = InvoiceItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = InvoiceItem.objects.filter(invoice__user=self.request.user)
        invoice = self.request.query_params.get('invoice')
        if invoice:
            qs = qs.filter(invoice_id=invoice)
        return qs


class InvoicePaymentViewSet(ModelErrorsAs400, viewsets.ModelViewSet):
    serializer_class = InvoicePaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = InvoicePayment.objects.filter(invoice__user=self.request.user).select_related('invoice')
        invoice = self.request.query_params.get('invoice')
        if invoice:
            qs = qs.filter(invoice_id=invoice)
        return qs

    def perform_create(self, serializer):
        serializer.save()


class PublicInvoiceView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, pk=None):
        from django.shortcuts import get_object_or_404
        # A draft isn't the client's to see until it's sent.
        invoice = get_object_or_404(Invoice.objects.exclude(status=Invoice.InvoiceStatus.DRAFT), pk=pk)

        # We want to return safe public data.
        # We can just serialize it using InvoiceSerializer
        serializer = InvoiceSerializer(invoice)
        data = serializer.data
        # Notes on payments are the freelancer's own.
        data.pop('user', None)
        for payment in data.get('payments_received') or []:
            payment.pop('notes', None)

        # Include freelancer info safely
        data['freelancer'] = {
            'name': invoice.user.get_full_name() or invoice.user.email,
            'email': invoice.user.email
        }

        return Response(data)
