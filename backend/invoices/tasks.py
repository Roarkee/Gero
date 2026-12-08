from celery import shared_task

from .models import Invoice


@shared_task
def mark_overdue_invoices():
    """Sent invoices past their due date become overdue (runs just before the
    overdue reminders go out)."""
    return Invoice.mark_overdue()
