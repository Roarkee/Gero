from rest_framework import serializers
from .models import Client, ClientActivity
from .services import AttentionEngine, HealthScoringEngine
from projects.serializers import ProjectSerializer, Task

class ClientActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientActivity
        fields = ['id', 'activity_type', 'description', 'metadata', 'created_at']
        read_only_fields = ['id', 'created_at']


class LiveHealthMixin:
    """Health and attention are stored on save and refreshed by a daily task.
    Time alone changes them (a follow-up going overdue), so work them out again
    on every read: it's cheap and needs no queries."""

    def to_representation(self, obj):
        data = super().to_representation(obj)
        score, label, _ = HealthScoringEngine.calculate_health(obj)
        attention, reasons = AttentionEngine.calculate_attention_required(obj)
        data.update(
            health_score=score,
            health_label=label,
            attention_required=attention,
            attention_reasons=reasons,
        )
        return data


class ClientListSerializer(LiveHealthMixin, serializers.ModelSerializer):
    has_portal_access = serializers.SerializerMethodField()
    class Meta:
        model = Client
        fields = [
            'id', 'name', 'email', 'phone_number', 'company_name',
            'website', 'status', 'created_at', 'health_score', 'health_label',
            'attention_required', 'client_priority', 'next_followup_at',
            'last_contacted_at', 'lifetime_value', 'has_portal_access',
            'source', 'min_budget', 'max_budget', 'status_changed_at',
        ]
        read_only_fields = ['id', 'created_at', 'health_score', 'health_label', 'attention_required']

    def get_has_portal_access(self, obj):
        return obj.user_account_id is not None

class ClientDetailSerializer(LiveHealthMixin, serializers.ModelSerializer):
    projects = ProjectSerializer(many=True, read_only=True)
    total_projects = serializers.SerializerMethodField()
    total_tasks = serializers.SerializerMethodField()
    recent_activities = serializers.SerializerMethodField()
    has_portal_access = serializers.SerializerMethodField()
    portal_invite_status = serializers.SerializerMethodField()

    class Meta:
        model = Client
        fields = [
            'id', 'name', 'email', 'phone_number', 'company_name', 
            'website', 'note', 'status', 'source', 'default_hourly_rate', 
            'min_budget', 'max_budget', 'lifetime_value', 'last_contacted_at', 
            'next_followup_at', 'created_at', 'updated_at', 'status_changed_at', 
            'last_activity_at', 'health_score', 'health_label', 'engagement_score', 
            'risk_score', 'attention_required', 'dormant_since', 'average_project_value', 
            'client_priority', 'client_segment', 'projects', 'total_projects', 
            'total_tasks', 'recent_activities', 'has_portal_access', 'portal_invite_status'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'status_changed_at', 'last_activity_at']

    def get_has_portal_access(self, obj):
        return obj.user_account_id is not None

    def get_portal_invite_status(self, obj):
        from .models import ClientInvitation
        invite = ClientInvitation.objects.filter(client=obj).order_by('-created_at').first()
        if not invite:
            return "none"
        if invite.is_accepted:
            return "accepted"
        if invite.is_valid():
            return "pending"
        return "expired"

    def get_total_projects(self, obj):
        return obj.projects.count()
    
    def get_total_tasks(self, obj):
        return Task.objects.filter(task_list__project__client=obj).count()

    def get_recent_activities(self, obj):
        activities = ClientActivity.objects.filter(client=obj).order_by('-created_at')[:5]
        return ClientActivitySerializer(activities, many=True).data

class ClientWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = [
            'name', 'email', 'phone_number', 'company_name', 
            'website', 'note', 'status', 'source', 'default_hourly_rate', 
            'min_budget', 'max_budget', 'next_followup_at', 'client_priority'
        ]

    def create(self, validated_data):
        user = self.context['request'].user
        client = Client.objects.create(user=user, **validated_data)
        return client
    
    def validate_email(self, value):
        user = self.context['request'].user
        # Exclude current instance in case of update
        qs = Client.objects.filter(user=user, email=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("You already have a client with this email.")
        return value
