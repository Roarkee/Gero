from django.db import transaction
from django.utils.dateparse import parse_date
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

from .models import Budget, Expense, ExpenseCategory
from .serializers import BudgetSerializer, ExpenseCategorySerializer, ExpenseSerializer
from expenses.services import dashboard


class LargePages(PageNumberPagination):
    """Pages of 20 by default; the app asks for bigger pages with ?page_size."""

    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 500


def _id_param(request, name):
    value = request.query_params.get(name)
    if value in (None, ''):
        return None
    if not str(value).isdigit():
        raise ValidationError({name: 'Must be a number.'})
    return int(value)


def _date_param(request, name):
    value = request.query_params.get(name)
    if not value:
        return None
    try:
        parsed = parse_date(value)
    except ValueError:
        parsed = None
    if parsed is None:
        raise ValidationError({name: 'Use a date like 2026-12-31.'})
    return parsed


class ExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = LargePages

    def get_queryset(self):
        qs = Expense.objects.filter(user=self.request.user).select_related('category', 'project')
        params = self.request.query_params

        category = _id_param(self.request, 'category')
        if category is not None:
            qs = qs.filter(category_id=category)

        # ?project=none lists the expenses that aren't on any project.
        project = params.get('project')
        if project == 'none':
            qs = qs.filter(project__isnull=True)
        elif project not in (None, ''):
            qs = qs.filter(project_id=_id_param(self.request, 'project'))

        date_after = _date_param(self.request, 'date_after')
        if date_after:
            qs = qs.filter(date__gte=date_after)
        date_before = _date_param(self.request, 'date_before')
        if date_before:
            qs = qs.filter(date__lte=date_before)

        return qs.order_by('-date', '-id')

    @action(detail=False, methods=['get'])
    def dashboard_stats(self, request):
        return Response(dashboard(request.user))


class ExpenseCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseCategorySerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = LargePages

    def get_queryset(self):
        return ExpenseCategory.objects.filter(user=self.request.user).order_by('name')

    def destroy(self, request, *args, **kwargs):
        """
        A category with expenses can only go if they move somewhere else:
        DELETE ...?move_to=<category id>. Its budgets go with it.
        """
        category = self.get_object()
        has_expenses = category.expenses.exists()
        move_to = _id_param(request, 'move_to')

        if has_expenses and move_to is None:
            return Response(
                {'detail': 'This category has expenses. Choose another category to move them to.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target = None
        if move_to is not None:
            target = ExpenseCategory.objects.filter(user=request.user, pk=move_to).exclude(pk=category.pk).first()
            if target is None:
                return Response(
                    {'detail': 'Choose one of your other categories to move the expenses to.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        with transaction.atomic():
            if target is not None:
                category.expenses.update(category=target)
            category.budgets.all().delete()
            category.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class BudgetViewSet(viewsets.ModelViewSet):
    serializer_class = BudgetSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = LargePages

    def get_queryset(self):
        return Budget.objects.filter(user=self.request.user).select_related('category').order_by('-start_date', 'category__name')
