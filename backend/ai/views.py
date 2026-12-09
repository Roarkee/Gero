from __future__ import annotations

import logging
import uuid

from pydantic import ValidationError as SchemaError
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet

from ai.agents.client_request_agent import ClientRequestAgent
from ai.models import (
    AIRequest,
    AIWorkflowTask,
    ContractRecord,
    PricingRecord,
    ProposalRecord,
    ScopeAnalysisRecord,
)
from ai.schemas.pricing_schema import PricingAnalysis
from ai.schemas.proj_spec_schema import ProjectSpecification
from ai.schemas.scope_schema import ScopeAnalysis
from ai.serializers import AIRequestSerializer
from ai.services.errors import ErrorType
from ai.services.ingestion import InputProcessor

from .services.pricing_service import PricingService
from .services.proposal_service import ProposalService
from .services.scope_service import ScopeService

logger = logging.getLogger(__name__)


def _checked(schema, data):
    """
    Edits a person makes have to fit the same shape the AI's output does, or
    the later steps can't read them. Returns (clean data, None) or
    (None, a 400 response that says what's wrong).
    """
    try:
        return schema.model_validate(data).model_dump(mode="json"), None
    except SchemaError as exc:
        problems = []
        for err in exc.errors()[:5]:
            where = " › ".join(str(p) for p in err.get("loc", ()))
            problems.append(f"{where}: {err.get('msg')}" if where else err.get("msg"))
        return None, Response(
            {"error": "Some of these details aren't valid.", "problems": problems},
            status=status.HTTP_400_BAD_REQUEST,
        )


def _own_request(request, request_id):
    try:
        return AIRequest.objects.get(id=request_id, user=request.user), None
    except (AIRequest.DoesNotExist, ValueError, TypeError):
        return None, Response({"error": "AIRequest not found"}, status=status.HTTP_404_NOT_FOUND)


UNAVAILABLE = "Gero's AI isn't available right now. Try again in a little while."


def _ai_unavailable(workflow_task, exc):
    """The AI service couldn't be loaded or reached (a missing package, a bad
    key, a network fault). Fail the step cleanly instead of leaving it stuck."""
    logger.exception("AI service unavailable for task %s: %s", workflow_task.pk, exc)
    workflow_task.status = "failed"
    workflow_task.error_details = {"message": UNAVAILABLE}
    workflow_task.save(update_fields=["status", "error_details"])
    return Response({"error": UNAVAILABLE}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


def _failure_status(error):
    if error.error_type == ErrorType.INPUT_ERROR:
        return status.HTTP_400_BAD_REQUEST
    if error.error_type == ErrorType.LLM_ERROR:
        return status.HTTP_503_SERVICE_UNAVAILABLE
    # VALIDATION_ERROR, RECOVERY_EXHAUSTED, UNKNOWN
    return status.HTTP_422_UNPROCESSABLE_ENTITY


class ClientRequestViewSet(ModelViewSet):
    """
    GET    /api/ai/ai-requests/                  — the current user's proposals, newest first.
    POST   /api/ai/ai-requests/                  — read a new client brief (text or PDF/DOCX).
    PATCH  /api/ai/ai-requests/<id>/             — save edits to what was read, or re-read with feedback.
    DELETE /api/ai/ai-requests/<id>/             — delete a proposal and everything made from it.
    POST   /api/ai/ai-requests/<id>/retry/       — read the brief again after it failed.
    GET    /api/ai/ai-requests/<id>/workflow_state/
    """

    serializer_class = AIRequestSerializer
    permission_classes = [IsAuthenticated]

    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return (
            AIRequest.objects.filter(user=self.request.user)
            .prefetch_related("workflow_tasks")
            .order_by("-created_at")
        )

    def _extract(self, ai_request, request_id):
        """Runs the brief through the AI and records the outcome."""
        ctx = f"[request_id={request_id}]"
        workflow_task = AIWorkflowTask.objects.create(request=ai_request, task_type="extraction", status="processing")

        try:
            result = ClientRequestAgent().extract(ai_request.raw_input, request_id=request_id)
        except Exception as exc:
            ai_request.status = "failed"
            ai_request.error_details = {"message": UNAVAILABLE}
            ai_request.save(update_fields=["status", "error_details", "updated_at"])
            response = _ai_unavailable(workflow_task, exc)
            response.data["id"] = ai_request.pk
            return response

        if result.success:
            spec = result.data
            ai_request.parsed_output = spec.model_dump(mode="json")
            ai_request.status = "completed"
            ai_request.error_details = None
            ai_request.save(update_fields=["parsed_output", "status", "error_details", "updated_at"])
            workflow_task.status = "completed"
            workflow_task.save(update_fields=["status"])
            logger.info("%s Extraction succeeded | ai_request_id=%s", ctx, ai_request.pk)
            return Response(self.get_serializer(ai_request).data, status=status.HTTP_201_CREATED)

        error = result.error
        ai_request.status = "failed"
        ai_request.error_details = error.to_dict()
        ai_request.recovery_attempted = error.recovery_attempted
        ai_request.save(update_fields=["status", "error_details", "recovery_attempted", "updated_at"])
        workflow_task.status = "failed"
        workflow_task.error_details = error.to_dict()
        workflow_task.save(update_fields=["status", "error_details"])
        logger.warning(
            "%s Extraction failed | ai_request_id=%s error_type=%s stage=%s",
            ctx,
            ai_request.pk,
            error.error_type,
            error.stage,
        )
        body = error.to_response_dict()
        body["id"] = ai_request.pk
        return Response(body, status=_failure_status(error))

    def create(self, request, *args, **kwargs):
        request_id = uuid.uuid4().hex[:12]
        ctx = f"[request_id={request_id}]"
        file = request.FILES.get("file")
        text = request.data.get("message")

        logger.info(
            "%s Incoming extraction request | user=%s has_file=%s has_text=%s",
            ctx,
            request.user.pk,
            bool(file),
            bool(text),
        )

        if not file and not text:
            return Response(
                {"error": "Provide either a 'message' field or upload a 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            raw_text = InputProcessor.process(file=file, text=text)
        except ValueError as exc:
            logger.warning("%s InputProcessor rejected input: %s", ctx, exc)
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            logger.exception("%s Unexpected error in InputProcessor", ctx)
            return Response(
                {"error": "Failed to read input. Please check your file and try again."},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        ai_request = AIRequest.objects.create(user=request.user, raw_input=raw_text, status="pending")
        return self._extract(ai_request, request_id)

    @action(detail=True, methods=["post"])
    def retry(self, request, pk=None):
        """Reads the same brief again, for one that failed or never finished."""
        ai_request = self.get_object()
        if ai_request.status == "completed":
            return Response({"error": "This brief has already been read."}, status=status.HTTP_400_BAD_REQUEST)
        return self._extract(ai_request, uuid.uuid4().hex[:12])

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()

        # Edits to what was read from the brief.
        if "parsed_output" in request.data:
            clean, problem = _checked(ProjectSpecification, request.data["parsed_output"])
            if problem:
                return problem
            instance.parsed_output = clean
            instance.save(update_fields=["parsed_output", "updated_at"])

        # Or read it again, with a note on what to change.
        feedback = request.data.get("feedback")
        if feedback:
            try:
                result = ClientRequestAgent().extract(instance.raw_input, feedback=feedback, request_id=instance.pk)
            except Exception:
                logger.exception("AI service unavailable re-reading request %s", instance.pk)
                return Response({"error": UNAVAILABLE}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
            if result.success:
                instance.parsed_output = result.data.model_dump(mode="json")
                instance.save(update_fields=["parsed_output", "updated_at"])
                return Response(instance.parsed_output, status=status.HTTP_200_OK)
            return Response(result.error.to_response_dict(), status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        return Response(instance.parsed_output, status=status.HTTP_200_OK)

    @action(detail=True, methods=["get"])
    def workflow_state(self, request, pk=None):
        ai_req = self.get_object()

        scope_record = ScopeAnalysisRecord.objects.filter(request=ai_req).last()
        pricing_record = PricingRecord.objects.filter(request=ai_req).last()
        proposal_record = ProposalRecord.objects.filter(request=ai_req).last()
        contract_record = ContractRecord.objects.filter(request=ai_req).last()

        project_task = ai_req.workflow_tasks.filter(task_type="project_generation", status="completed").last()
        project_id = (project_task.metadata or {}).get("project_id") if project_task else None

        def stamp(record):
            return record.updated_at if record else None

        data = {
            "request_id": ai_req.id,
            "status": ai_req.status,
            "raw_input": ai_req.raw_input,
            "created_at": ai_req.created_at,
            "error": (ai_req.error_details or {}).get("message") if ai_req.status == "failed" else None,
            "extraction": ai_req.parsed_output if ai_req.status == "completed" else None,
            "scope": scope_record.analysis if scope_record else None,
            "pricing": pricing_record.pricing if pricing_record else None,
            "proposal": proposal_record.proposal if proposal_record else None,
            "contract": contract_record.contract if contract_record else None,
            "project_id": project_id,
            # When each step last changed. A step made before an earlier one
            # changed is out of date.
            "updated": {
                "extraction": ai_req.updated_at if ai_req.status == "completed" else None,
                "scope": stamp(scope_record),
                "pricing": stamp(pricing_record),
                "proposal": stamp(proposal_record),
                "contract": stamp(contract_record),
            },
        }
        return Response(data, status=status.HTTP_200_OK)


class ContractView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ai_req, missing = _own_request(request, request.data.get("request_id"))
        if missing:
            return missing

        workflow_task = AIWorkflowTask.objects.create(request=ai_req, task_type="contract_generation", status="pending")

        from .services.contract_service import ContractService

        try:
            result = ContractService().generate_contract(ai_req.id, workflow_task)
        except Exception as exc:
            return _ai_unavailable(workflow_task, exc)
        if result.success:
            return Response(result.data.model_dump(), status=status.HTTP_200_OK)
        return Response(result.error.to_response_dict(), status=status.HTTP_422_UNPROCESSABLE_ENTITY)

    def put(self, request):
        """Save a user-edited contract."""
        contract_text = (request.data.get("contract_text") or "").strip()
        if not contract_text:
            return Response({"error": "contract_text is required"}, status=status.HTTP_400_BAD_REQUEST)

        ai_req, missing = _own_request(request, request.data.get("request_id"))
        if missing:
            return missing

        contract_record = ContractRecord.objects.filter(request=ai_req).last()
        if not contract_record:
            return Response({"error": "No contract found to update"}, status=status.HTTP_404_NOT_FOUND)

        contract_record.contract["contract_text"] = contract_text
        title = (request.data.get("contract_title") or "").strip()
        if title:
            contract_record.contract["contract_title"] = title[:200]
        contract_record.save(update_fields=["contract", "updated_at"])
        return Response(contract_record.contract, status=status.HTTP_200_OK)


class ScopeAnalysisView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ai_req, missing = _own_request(request, request.data.get("request_id"))
        if missing:
            return missing
        feedback = request.data.get("feedback", "")
        manual_edits = request.data.get("manual_edits")

        if manual_edits:
            clean, problem = _checked(ScopeAnalysis, manual_edits)
            if problem:
                return problem
            record = ScopeAnalysisRecord.objects.filter(request=ai_req).last()
            if not record:
                record = ScopeAnalysisRecord.objects.create(request=ai_req, analysis=clean)
            else:
                record.analysis = clean
                record.save(update_fields=["analysis", "updated_at"])
            return Response(record.analysis, status=status.HTTP_200_OK)

        workflow_task = AIWorkflowTask.objects.create(request=ai_req, task_type="scope_analysis", status="pending")
        try:
            result = ScopeService().analyze(ai_req.id, workflow_task, feedback=feedback)
        except Exception as exc:
            return _ai_unavailable(workflow_task, exc)
        if result.success:
            return Response(result.data.model_dump(), status=status.HTTP_200_OK)
        return Response(result.error.to_response_dict(), status=status.HTTP_422_UNPROCESSABLE_ENTITY)


class PricingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ai_req, missing = _own_request(request, request.data.get("request_id"))
        if missing:
            return missing
        feedback = request.data.get("feedback", "")
        manual_edits = request.data.get("manual_edits")

        if manual_edits:
            clean, problem = _checked(PricingAnalysis, manual_edits)
            if problem:
                return problem
            record = PricingRecord.objects.filter(request=ai_req).last()
            if not record:
                record = PricingRecord.objects.create(request=ai_req, pricing=clean)
            else:
                record.pricing = clean
                record.save(update_fields=["pricing", "updated_at"])
            return Response(record.pricing, status=status.HTTP_200_OK)

        workflow_task = AIWorkflowTask.objects.create(request=ai_req, task_type="pricing", status="pending")
        try:
            result = PricingService().generate_pricing(ai_req.id, workflow_task, feedback=feedback)
        except Exception as exc:
            return _ai_unavailable(workflow_task, exc)
        if result.success:
            return Response(result.data.model_dump(), status=status.HTTP_200_OK)
        return Response(result.error.to_response_dict(), status=status.HTTP_422_UNPROCESSABLE_ENTITY)


class ProposalView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ai_req, missing = _own_request(request, request.data.get("request_id"))
        if missing:
            return missing

        workflow_task = AIWorkflowTask.objects.create(request=ai_req, task_type="proposal_generation", status="pending")
        try:
            result = ProposalService().generate_proposal(ai_req.id, workflow_task)
        except Exception as exc:
            return _ai_unavailable(workflow_task, exc)
        if result.success:
            return Response(result.data.model_dump(), status=status.HTTP_200_OK)
        return Response(result.error.to_response_dict(), status=status.HTTP_422_UNPROCESSABLE_ENTITY)

    def put(self, request):
        """Save a user-edited proposal: the cover letter, and optionally its title."""
        proposal_text = (request.data.get("proposal_text") or "").strip()
        if not proposal_text:
            return Response({"error": "proposal_text is required"}, status=status.HTTP_400_BAD_REQUEST)

        ai_req, missing = _own_request(request, request.data.get("request_id"))
        if missing:
            return missing

        proposal_record = ProposalRecord.objects.filter(request=ai_req).last()
        if not proposal_record:
            return Response({"error": "No proposal found to update"}, status=status.HTTP_404_NOT_FOUND)

        proposal_record.proposal["proposal_text"] = proposal_text
        title = (request.data.get("title") or "").strip()
        if title:
            proposal_record.proposal["title"] = title[:200]
        proposal_record.save(update_fields=["proposal", "updated_at"])
        return Response(proposal_record.proposal, status=status.HTTP_200_OK)


class ProjectGenerationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ai_req, missing = _own_request(request, request.data.get("request_id"))
        if missing:
            return missing

        # Optional: the client the project is for. Must be one of yours.
        client = None
        client_id = request.data.get("client_id")
        if client_id not in (None, ""):
            from client.models import Client

            client = Client.objects.filter(pk=client_id, user=request.user).first() if str(client_id).isdigit() else None
            if client is None:
                return Response({"error": "Choose one of your own clients."}, status=status.HTTP_400_BAD_REQUEST)

        workflow_task = AIWorkflowTask.objects.create(request=ai_req, task_type="project_generation", status="pending")

        from .services.project_gen_service import ProjectGenerationService

        try:
            result = ProjectGenerationService().generate_project(ai_req.id, workflow_task, client=client)
        except Exception as exc:
            return _ai_unavailable(workflow_task, exc)
        if result.success:
            return Response(result.data.model_dump(), status=status.HTTP_200_OK)
        return Response(result.error.to_response_dict(), status=status.HTTP_422_UNPROCESSABLE_ENTITY)
