import re

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Sum
from rest_framework import serializers

from .models import Budget, Expense, ExpenseCategory

HEX_COLOUR = re.compile(r'^#[0-9a-fA-F]{6}$')


def _user(serializer):
    return serializer.context['request'].user


def _own_category(serializer, category):
    """A category picked by id must be one of the user's own."""
    if category is not None and category.user_id != _user(serializer).id:
        raise serializers.ValidationError('Choose one of your own categories.')
    return category


class ExpenseCategorySerializer(serializers.ModelSerializer):
    total_spent = serializers.SerializerMethodField()
    expense_count = serializers.SerializerMethodField()
    budget_count = serializers.SerializerMethodField()

    class Meta:
        model = ExpenseCategory
        fields = '__all__'
        read_only_fields = ('user',)

    def get_total_spent(self, obj):
        return obj.expenses.aggregate(total=Sum('amount'))['total'] or 0

    def get_expense_count(self, obj):
        return obj.expenses.count()

    def get_budget_count(self, obj):
        return obj.budgets.count()

    def validate_name(self, value):
        name = value.strip()
        if not name:
            raise serializers.ValidationError('Give the category a name.')
        clash = ExpenseCategory.objects.filter(user=_user(self), name__iexact=name)
        if self.instance is not None:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError(f'You already have a category called “{name}”.')
        return name

    def validate_color(self, value):
        if not HEX_COLOUR.match(value or ''):
            raise serializers.ValidationError('Use a colour like #6199F6.')
        return value

    def create(self, validated_data):
        validated_data['user'] = _user(self)
        return super().create(validated_data)


class BudgetSerializer(serializers.ModelSerializer):
    spent_amount = serializers.ReadOnlyField()
    remaining_amount = serializers.ReadOnlyField()
    is_over_budget = serializers.ReadOnlyField()
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_color = serializers.CharField(source='category.color', read_only=True)

    class Meta:
        model = Budget
        fields = '__all__'
        read_only_fields = ('user',)

    def validate_category(self, value):
        return _own_category(self, value)

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Enter an amount above zero.')
        return value

    def validate(self, attrs):
        # The model's own rules (a monthly budget covers one calendar month, and
        # so on) aren't run by DRF, so run them here, on the budget as it will be.
        def pick(name, default=None):
            return attrs.get(name, getattr(self.instance, name, default))

        budget = Budget(
            user=_user(self),
            category=pick('category'),
            period=pick('period', 'monthly'),
            start_date=pick('start_date'),
            end_date=pick('end_date'),
            amount=pick('amount'),
        )
        try:
            budget.clean()
        except DjangoValidationError as error:
            raise serializers.ValidationError({'dates': error.messages})

        clash = Budget.objects.filter(
            user=budget.user,
            category=budget.category,
            start_date=budget.start_date,
            end_date=budget.end_date,
        )
        if self.instance is not None:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError(
                {'dates': [f'You already have a {budget.category.name} budget for these dates.']}
            )
        return attrs

    def create(self, validated_data):
        validated_data['user'] = _user(self)
        return super().create(validated_data)


class ExpenseSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_color = serializers.CharField(source='category.color', read_only=True)
    project_name = serializers.CharField(source='project.name', read_only=True)

    class Meta:
        model = Expense
        fields = '__all__'
        read_only_fields = ('user',)

    def validate_title(self, value):
        title = value.strip()
        if not title:
            raise serializers.ValidationError('Say what the expense was for.')
        return title

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Enter an amount above zero.')
        return value

    def validate_category(self, value):
        return _own_category(self, value)

    def validate_project(self, value):
        if value is not None and value.user_id != _user(self).id:
            raise serializers.ValidationError('Choose one of your own projects.')
        return value

    def create(self, validated_data):
        validated_data['user'] = _user(self)
        return super().create(validated_data)
