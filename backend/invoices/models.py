from decimal import Decimal, ROUND_HALF_UP
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models, transaction
from django.db.models import Sum
from django.utils import timezone
from client.models import Client
from projects.models import Project



class Invoice(models.Model):

    class InvoiceStatus(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        SENT = 'sent', 'Sent'
        PAID = 'paid', 'Paid'
        PARTLY_PAID = 'partly_paid', 'Partly paid'
        OVERDUE = 'overdue', 'Overdue'
        CANCELLED = 'cancelled', 'Cancelled'

    # Still waiting on money: these turn overdue once the due date passes.
    OPEN_STATUSES = ('sent', 'overdue', 'partly_paid')

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='invoices')
    client = models.ForeignKey(Client, on_delete=models.SET_NULL, related_name='invoices', null=True, blank=True)
    project = models.ForeignKey(Project, on_delete=models.SET_NULL, related_name='invoices', null=True, blank=True)
    client_name = models.CharField(max_length=255, blank=True)
    project_name = models.CharField(max_length=255, blank=True)
    payment_provider = models.ManyToManyField("payments.PaymentProvider",related_name='invoices', blank=True)
    sequence_number = models.PositiveIntegerField()
    invoice_number = models.CharField(max_length=50, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('0.00'))
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    status = models.CharField(max_length=20, choices=InvoiceStatus.choices, default=InvoiceStatus.DRAFT)
    issue_date = models.DateField()
    due_date = models.DateField()
    paid_date = models.DateField(null=True, blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    reminded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['user', 'issue_date']),
            models.Index(fields=['due_date']),
        ]

        constraints = [
            models.UniqueConstraint(fields=['user', 'invoice_number'], name='invoice_number_unique_per_user'),

            models.UniqueConstraint(fields=['user', 'sequence_number'], name='invoice_sequence_unique_per_user')
        ]

    def __str__(self):
        return f'{self.invoice_number} - {self.client.name if self.client else self.client_name}'

    @classmethod
    def mark_overdue(cls, user=None):
        """Sent invoices past their due date become overdue."""
        qs = cls.objects.filter(status=cls.InvoiceStatus.SENT, due_date__lt=timezone.localdate())
        if user is not None:
            qs = qs.filter(user=user)
        return qs.update(status=cls.InvoiceStatus.OVERDUE)

    def clean(self):
        # The client may have been deleted since (the invoice keeps its name).
        if self.client and self.client.user != self.user:
            raise ValidationError('Client must belong to the same user.')

        if self.project and self.project.user != self.user:
            raise ValidationError('Project must belong to the same user.')

        if self.project and self.client and self.project.client_id != self.client_id:
            raise ValidationError('That project belongs to a different client.')

        if self.due_date < self.issue_date:
            raise ValidationError('The due date can\'t be before the invoice date.')

    @property
    def is_finalized(self):
        return self.status in [
            self.InvoiceStatus.SENT,
            self.InvoiceStatus.PAID,
            self.InvoiceStatus.OVERDUE,
            self.InvoiceStatus.PARTLY_PAID,
            self.InvoiceStatus.CANCELLED,
        ]

    @property
    def balance(self):
        return max(self.total_amount - (self.amount_paid or Decimal('0.00')), Decimal('0.00'))

    def refresh_payment_status(self):
        """Set amount_paid, status and paid_date from the payments recorded."""
        payments = self.payments_received.all()
        paid = payments.aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
        self.amount_paid = paid
        if self.status in (self.InvoiceStatus.DRAFT, self.InvoiceStatus.CANCELLED):
            return
        if paid > 0 and paid >= self.total_amount:
            self.status = self.InvoiceStatus.PAID
            self.paid_date = payments.order_by('-payment_date').values_list('payment_date', flat=True).first()
        elif paid > 0:
            self.status = self.InvoiceStatus.PARTLY_PAID
            self.paid_date = None
        else:
            self.status = self.InvoiceStatus.SENT
            self.paid_date = None

    def recalculate_totals(self):
        subtotal = (
            self.items.aggregate(total=Sum('amount'))['total']
            or Decimal('0.00')
        ).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

        self.subtotal = subtotal

        self.tax_amount = (
            (subtotal * self.tax_rate)
            / Decimal('100.00')
        ).quantize(
            Decimal('0.01'),
            rounding=ROUND_HALF_UP
        )

        self.total_amount = (
            subtotal + self.tax_amount
        ).quantize(
            Decimal('0.01'),
            rounding=ROUND_HALF_UP
        )

    def generate_invoice_number(self):
        year = self.issue_date.year
        self.invoice_number = f'INV-{year}-{self.sequence_number:04d}'

    def save(self, *args, **kwargs):
        # invoice 3
        if self.pk:
            original = Invoice.objects.get(pk=self.pk)
            # need to take a look at the state machine 
            if original.is_finalized:
                if self.status != original.status and self.status not in self.InvoiceStatus.values:
                    raise ValidationError('Invalid invoice status.')

                protected_fields = [
                    'client_id',
                    'project_id',
                    'subtotal',
                    'tax_rate',
                    'tax_amount',
                    'total_amount',
                    'issue_date',
                    'invoice_number',
                    'sequence_number',
                ]

                for field in protected_fields:
                    if getattr(self, field) != getattr(original, field):
                        raise ValidationError('Sent invoices can\'t be changed. Move it back to draft first.')

        # Sent and overdue follow the due date (it can be moved on a sent invoice).
        today = timezone.localdate()
        if self.status == self.InvoiceStatus.SENT and self.due_date and self.due_date < today:
            self.status = self.InvoiceStatus.OVERDUE
        elif self.status == self.InvoiceStatus.OVERDUE and self.due_date and self.due_date >= today:
            self.status = self.InvoiceStatus.SENT
        # this is not fully handle concurrency 
        # so i'd have to come and figure a way to generate invoice numbers better
        if not self.pk:
            with transaction.atomic():
                last_sequence = (
                    Invoice.objects
                    .select_for_update()
                    .filter(user=self.user)
                    .aggregate(max_sequence=models.Max('sequence_number'))['max_sequence']
                    or 0
                )

                self.sequence_number = last_sequence + 1
                self.generate_invoice_number()
                
                self.full_clean()
                super().save(*args, **kwargs)
                return
            
        

        self.recalculate_totals()
        self.full_clean()

        super().save(*args, **kwargs)


class InvoiceItem(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='items')
    description = models.CharField(max_length=200)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('1.00'))
    rate = models.DecimalField(max_digits=10, decimal_places=2)
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    time_entries = models.ManyToManyField('projects.TimeEntry', blank=True)
    class Meta:
        ordering = ['id']
        indexes = [
            models.Index(fields=['invoice']),
        ]

    def __str__(self):
        return f'{self.description} ({self.invoice.invoice_number})'

    def clean(self):
        if self.invoice.is_finalized:
            raise ValidationError("Sent invoices can't be changed. Move it back to draft first.")

        if self.quantity <= 0:
            raise ValidationError('Quantity must be greater than zero.')

        if self.rate < 0:
            raise ValidationError('Rate cannot be negative.')

    def calculate_amount(self):
        return (
            self.quantity * self.rate
        ).quantize(
            Decimal('0.01'),
            rounding=ROUND_HALF_UP
        )

    def save(self, *args, **kwargs):
        self.full_clean()
        self.amount = self.calculate_amount()
        with transaction.atomic():
            super().save(*args, **kwargs)
            self.invoice.recalculate_totals()
            self.invoice.save()

    def delete(self, *args, **kwargs):
        if self.invoice.is_finalized:
            raise ValidationError("Sent invoices can't be changed. Move it back to draft first.")
        invoice = self.invoice

        with transaction.atomic():
            # The time on this line can be billed again.
            self.time_entries.update(invoice=None)
            super().delete(*args, **kwargs)
            invoice.recalculate_totals()
            invoice.save()

class InvoicePayment(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='payments_received')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    payment_date = models.DateField(default=timezone.now)
    method = models.CharField(max_length=50, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-payment_date', '-created_at']

    def __str__(self):
        return f'{self.amount} for {self.invoice.invoice_number}'

    def clean(self):
        if self.amount is not None and self.amount <= 0:
            raise ValidationError('A payment must be more than zero.')
        if self.invoice.status == Invoice.InvoiceStatus.CANCELLED:
            raise ValidationError('This invoice is cancelled.')
        if self.invoice.status == Invoice.InvoiceStatus.DRAFT:
            raise ValidationError('Send the invoice (or mark it sent) before recording a payment.')

    def _settle(self, invoice):
        invoice.refresh_payment_status()
        invoice.save(update_fields=['status', 'paid_date', 'amount_paid'])
        if invoice.client_id:
            # What this client has paid you, across their invoices.
            client = invoice.client
            client.lifetime_value = InvoicePayment.objects.filter(
                invoice__client=client
            ).exclude(
                invoice__status=Invoice.InvoiceStatus.CANCELLED
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
            client.save(update_fields=['lifetime_value'])

    def save(self, *args, **kwargs):
        with transaction.atomic():
            super().save(*args, **kwargs)
            self._settle(self.invoice)

    def delete(self, *args, **kwargs):
        invoice = self.invoice
        with transaction.atomic():
            result = super().delete(*args, **kwargs)
            self._settle(invoice)
        return result
