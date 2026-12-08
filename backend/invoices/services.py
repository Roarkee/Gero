from invoices.models import Invoice, InvoiceItem
from django.utils import timezone
from django.db.models import Sum
from django.db import transaction


class InvoiceService:

    @staticmethod
    def create_invoice(invoice_data, items):
        with transaction.atomic():
            invoice = Invoice.objects.create(**invoice_data)
            invoice_items = []
            for item in items:
                amount = item['rate'] * item['quantity']

                invoice_items.append(InvoiceItem(
                    invoice = invoice,
                    description = item['description'],
                    quantity = item['quantity'],
                    rate = item['rate'],
                    amount = amount

                ))
            created=InvoiceItem.objects.bulk_create(invoice_items)
            for created_item, item_data in zip(created, items):
                time_entries = item_data.get('time_entries')
                if time_entries:
                    created_item.time_entries.set(time_entries)

            invoice.save()
            return invoice            

       

    @staticmethod
    def invoice(user):
        from invoices.models import InvoicePayment
        from decimal import Decimal
        
        today = timezone.now().date()
        
        # Revenue stats (All-time revenue)
        total_revenue = InvoicePayment.objects.filter(
            invoice__user=user
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
        
        # This month's revenue
        monthly_revenue = InvoicePayment.objects.filter(
            invoice__user=user, 
            payment_date__year=today.year, 
            payment_date__month=today.month
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
        
        # Unpaid invoices (Outstanding balance across sent, overdue, partly_paid)
        unpaid_qs = Invoice.objects.filter(
            user=user, status__in=['sent', 'overdue', 'partly_paid']
        )
        unpaid_invoices = sum((inv.total_amount - (inv.amount_paid or Decimal('0.00'))) for inv in unpaid_qs) or Decimal('0.00')
        
        # Overdue invoices count
        overdue_count = Invoice.objects.filter(
            user=user, status='overdue'
        ).count()

        return {
                'total_revenue': str(total_revenue),
                'monthly_revenue': str(monthly_revenue),
                'unpaid_invoices': str(unpaid_invoices),
                'overdue_count': overdue_count,
            }

    @staticmethod
    def generate_pdf_for_invoice(invoice):
        """The invoice as an A4 PDF (what the client gets by email)."""
        import io
        import pymupdf

        story = pymupdf.Story(html=invoice_html(invoice), user_css=INVOICE_CSS)
        buffer = io.BytesIO()
        writer = pymupdf.DocumentWriter(buffer)
        page = pymupdf.paper_rect("a4")
        area = page + (52, 56, -52, -56)
        more = True
        while more:
            device = writer.begin_page(page)
            more, _ = story.place(area)
            story.draw(device)
            writer.end_page()
        writer.close()
        buffer.seek(0)
        return buffer


INVOICE_CSS = """
body { font-family: sans-serif; font-size: 10pt; color: #1d1d27; }
h1 { font-size: 24pt; font-weight: bold; margin: 0; }
.muted { color: #6e6e7e; }
.small { font-size: 8.5pt; }
.label { font-size: 8pt; color: #6e6e7e; text-transform: uppercase; }
table { width: 100%; border-collapse: collapse; }
td, th { vertical-align: top; padding: 0; }
.items th { font-size: 8pt; color: #6e6e7e; text-align: left; font-weight: normal; padding: 0 0 6pt 0; border-bottom: 1pt solid #d9d9e0; }
.items th.num { text-align: right; }
.items td { padding: 7pt 0; border-bottom: 0.5pt solid #e9e9ee; }
.num { text-align: right; }
.totals td { padding: 3pt 0; }
.due td { font-weight: bold; font-size: 12pt; padding-top: 8pt; border-top: 1pt solid #1d1d27; }
.box { padding: 10pt 12pt; background-color: #f4f4f7; }
"""


def _money(value):
    from decimal import Decimal
    return f"GHS {Decimal(value or 0):,.2f}"


def _qty(value):
    from decimal import Decimal
    q = Decimal(value or 0).normalize()
    return f"{q:f}" if q == q.to_integral() else f"{q:f}".rstrip("0").rstrip(".")


def invoice_html(invoice):
    from html import escape as e
    from django.conf import settings
    from invoices.serializers import public_payment_details, client_name_of

    user = invoice.user
    sender = user.get_full_name() or user.email
    client = invoice.client if invoice.client_id else None
    bill_to = [client_name_of(invoice) or ""]
    if client and client.company_name and client.company_name != client.name:
        bill_to.append(client.company_name)
    if client and client.email:
        bill_to.append(client.email)

    rows = "".join(
        f"<tr><td width='52%'>{e(item.description)}</td><td width='10%' class='num'>{_qty(item.quantity)}</td>"
        f"<td width='19%' class='num'>{_money(item.rate)}</td><td width='19%' class='num'>{_money(item.amount)}</td></tr>"
        for item in invoice.items.all()
    )

    totals = f"<tr><td class='muted'>Subtotal</td><td class='num'>{_money(invoice.subtotal)}</td></tr>"
    if invoice.tax_rate:
        totals += (
            f"<tr><td class='muted'>Tax ({_qty(invoice.tax_rate)}%)</td>"
            f"<td class='num'>{_money(invoice.tax_amount)}</td></tr>"
        )
    totals += f"<tr><td>Total</td><td class='num'>{_money(invoice.total_amount)}</td></tr>"
    if invoice.amount_paid:
        totals += f"<tr><td class='muted'>Paid</td><td class='num'>&minus; {_money(invoice.amount_paid)}</td></tr>"
    settled = invoice.amount_paid and invoice.balance <= 0
    totals += (
        f"<tr class='due'><td>Paid in full</td><td class='num'>{_money(invoice.total_amount)}</td></tr>"
        if settled else
        f"<tr class='due'><td>Amount due</td><td class='num'>{_money(invoice.balance)}</td></tr>"
    )

    ways = []
    for provider in invoice.payment_provider.all():
        details = public_payment_details(provider)
        lines = [f"<b>{e(provider.display_name)}</b>"]
        names = {
            "phone_number": "Number", "account_name": "Name",
            "bank_name": "Bank", "account_number": "Account",
        }
        lines += [f"{names.get(k, k)}: {e(str(v))}" for k, v in details.items()]
        ways.append("<br/>".join(lines))
    link = f"{settings.FRONTEND_URL}/invoice/{invoice.id}"
    pay = "".join(f"<p style='margin: 0 0 8pt 0'>{w}</p>" for w in ways)
    pay += f"<p class='small muted' style='margin: 0'>Or pay online: {e(link)}</p>"

    note = (
        f"<p class='label' style='margin: 18pt 0 4pt 0'>Note</p><p style='margin: 0'>{e(invoice.description)}</p>"
        if invoice.description else ""
    )

    return f"""
<table><tr>
  <td><h1>Invoice</h1><p class='muted' style='margin: 4pt 0 0 0'>{e(invoice.invoice_number)}</p></td>
  <td class='num'><b>{e(sender)}</b><br/><span class='muted'>{e(user.email)}</span></td>
</tr></table>

<table style='margin-top: 28pt'><tr>
  <td style='width: 50%'><p class='label' style='margin: 0 0 4pt 0'>Bill to</p>{'<br/>'.join(e(x) for x in bill_to)}</td>
  <td style='width: 25%'><p class='label' style='margin: 0 0 4pt 0'>Invoice date</p>{invoice.issue_date:%d %b %Y}</td>
  <td style='width: 25%' class='num'><p class='label' style='margin: 0 0 4pt 0'>Due</p><b>{invoice.due_date:%d %b %Y}</b></td>
</tr></table>

<p style='margin: 26pt 0 10pt 0; font-size: 12pt'><b>{e(invoice.title)}</b></p>
<table class='items'>
  <tr><th width='52%'>Description</th><th width='10%' class='num'>Qty</th>
      <th width='19%' class='num'>Rate</th><th width='19%' class='num'>Amount</th></tr>
  {rows}
</table>

<table style='margin-top: 12pt'><tr>
  <td style='width: 52%'></td>
  <td style='width: 48%'><table class='totals'>{totals}</table></td>
</tr></table>
{note}
{'' if settled else f"<div class='box' style='margin-top: 22pt'><p class='label' style='margin: 0 0 6pt 0'>How to pay</p>{pay}</div>"}
"""
