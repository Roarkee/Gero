from ai.models import AIRequest, ContractRecord, PricingRecord, ProposalRecord, ScopeAnalysisRecord
from rest_framework import serializers


class AIRequestSerializer(serializers.ModelSerializer):
    current_stage = serializers.SerializerMethodField()
    # A short summary for the proposals list: what it's for, who it's for, the
    # price, and the furthest step reached.
    summary = serializers.SerializerMethodField()

    class Meta:
        model = AIRequest
        fields = "__all__"
        read_only_fields = ["user"]

    def get_current_stage(self, obj):
        STAGE_ORDER = [
            "extraction",
            "scope_analysis",
            "pricing",
            "proposal_generation",
            "project_generation",
            "contract_generation",
        ]

        tasks = [t for t in obj.workflow_tasks.all() if t.status == "completed"]
        if not tasks:
            extraction_task = next((t for t in obj.workflow_tasks.all() if t.task_type == "extraction"), None)
            if extraction_task:
                if extraction_task.status == "failed":
                    return "extraction_failed"
                return "extraction_processing"
            return "pending"

        highest_stage = -1
        for task in tasks:
            if task.task_type in STAGE_ORDER:
                highest_stage = max(highest_stage, STAGE_ORDER.index(task.task_type))
        if highest_stage == -1:
            return "unknown"
        return STAGE_ORDER[highest_stage]

    def get_summary(self, obj):
        spec = obj.parsed_output if obj.status == "completed" else None
        spec = spec or {}
        client = spec.get("client") or {}

        pricing = PricingRecord.objects.filter(request=obj).values_list("pricing", flat=True).last()
        proposal = ProposalRecord.objects.filter(request=obj).values_list("proposal", flat=True).last()
        has_scope = ScopeAnalysisRecord.objects.filter(request=obj).exists()
        has_contract = ContractRecord.objects.filter(request=obj).exists()
        project_task = next(
            (
                t
                for t in sorted(obj.workflow_tasks.all(), key=lambda t: t.created_at, reverse=True)
                if t.task_type == "project_generation" and t.status == "completed"
            ),
            None,
        )
        project_id = (project_task.metadata or {}).get("project_id") if project_task else None

        if project_id:
            step = "project"
        elif has_contract:
            step = "contract"
        elif proposal:
            step = "proposal"
        elif pricing:
            step = "pricing"
        elif has_scope:
            step = "scope"
        elif obj.status == "completed":
            step = "brief"
        elif obj.status == "failed":
            step = "failed"
        else:
            step = "reading"

        first_line = (obj.raw_input or "").strip().split("\n", 1)[0][:80]
        return {
            "title": (proposal or {}).get("title") or spec.get("project_type") or first_line or "Untitled brief",
            "client_name": client.get("company") or client.get("name"),
            "price": (pricing or {}).get("final_price"),
            "currency": (pricing or {}).get("currency"),
            "step": step,
            "project_id": project_id,
        }
