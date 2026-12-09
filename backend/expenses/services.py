from django.db.models import Sum
from django.utils import timezone

from expenses.models import Expense


def _month_start(day, back=0):
    """The first day of the month `back` months before `day`'s month."""
    index = day.year * 12 + (day.month - 1) - back
    return day.replace(year=index // 12, month=index % 12 + 1, day=1)


def dashboard(user, months=6):
    today = timezone.now().date()
    month_start = _month_start(today)
    mine = Expense.objects.filter(user=user)

    # Total expenses this month
    monthly_expenses = mine.filter(date__gte=month_start).aggregate(total=Sum('amount'))['total'] or 0

    # Expenses by category for charts
    category_expenses = (
        mine.filter(date__gte=month_start)
        .values('category__name', 'category__color')
        .annotate(total=Sum('amount'))
        .order_by('-total')
    )

    # One entry per calendar month, oldest first, ending with this month.
    monthly_trend = []
    for back in range(months - 1, -1, -1):
        start = _month_start(today, back)
        end = _month_start(today, back - 1)
        total = mine.filter(date__gte=start, date__lt=end).aggregate(total=Sum('amount'))['total'] or 0
        monthly_trend.append({'month': start.strftime('%b %Y'), 'total': float(total)})

    return {
        'monthly_expenses': monthly_expenses,
        'category_expenses': list(category_expenses),
        'monthly_trend': monthly_trend,
    }
