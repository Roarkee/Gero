from rest_framework import viewsets, permissions
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.generics import get_object_or_404
from rest_framework.parsers import MultiPartParser, FormParser
from django.utils import timezone
from django.db.models import Count, IntegerField, OuterRef, Q, Subquery, Sum
from django.db.models.functions import Coalesce
from rest_framework.filters import SearchFilter, OrderingFilter

from projects.models import Project, Task, TaskList, Label, SubTask, TimeEntry, ProjectActivity, Attachment, RecurringTask
from client.models import Client
from projects.serializers import (
    ProjectSerializer,
    ProjectDetailSerializer,
    TaskSerializer,
    TaskListSerializer,
    TaskListWithTasksSerializer,
    LabelSerializer,
    SubTaskSerializer,
    TaskWithSubTasksSerializer,
    TimeEntrySerializer,
    ProjectActivitySerializer,
    AttachmentSerializer,
    RecurringTaskSerializer
)


class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.all()
    # permission_classes = [permissions.IsAuthenticated]
    pagination_class = None # Disable pagination for dashboard/list logic
    filter_backends = [SearchFilter, OrderingFilter]

    def get_queryset(self):
        qs = self.queryset.filter(user=self.request.user).order_by('-created_at')
        if self.action == 'retrieve':
            qs = qs.prefetch_related(
                'task_lists',
                'task_lists__tasks',
                'task_lists__tasks__subtasks',
                'task_lists__tasks__time_entries',
                'task_lists__tasks__labels',
                'labels'
            ).select_related('client')
        elif self.action == 'list':
            # Progress and hours for the projects list, in one query.
            logged = (
                TimeEntry.objects.filter(project=OuterRef('pk'))
                .values('project')
                .annotate(total=Sum('duration_minutes'))
                .values('total')
            )
            qs = qs.select_related('client').annotate(
                task_total=Count('task_lists__tasks', distinct=True),
                task_done=Count('task_lists__tasks', filter=Q(task_lists__tasks__completed=True), distinct=True),
                logged_minutes=Coalesce(Subquery(logged, output_field=IntegerField()), 0),
            )
        return qs

    def get_serializer_class(self):
        if self.action in ['retrieve']:
            return ProjectDetailSerializer
        return ProjectSerializer

    def perform_create(self, serializer):
        client_id = self.request.data.get('client')
        if client_id:
            client = get_object_or_404(Client, id=client_id, user=self.request.user)
            serializer.save(client=client, user=self.request.user)
        else:
            serializer.save(client=None, user=self.request.user)


class TaskListViewSet(viewsets.ModelViewSet):
    queryset = TaskList.objects.all()
    serializer_class = TaskListSerializer
    # permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = TaskList.objects.filter(project__user=self.request.user)
        if self.action == 'with_tasks':
            qs = qs.prefetch_related(
                'tasks',
                'tasks__subtasks',
                'tasks__time_entries',
                'tasks__labels'
            )
        return qs

    @action(detail=True, methods=['get'])
    def with_tasks(self, request, pk=None):
        tasklist = self.get_object()
        serializer = TaskListWithTasksSerializer(tasklist)
        return Response(serializer.data)


class TaskViewSet(viewsets.ModelViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer
    # permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Task.objects.filter(task_list__project__user=self.request.user)
        if self.action in ['retrieve', 'with_subtasks']:
            qs = qs.prefetch_related('subtasks', 'time_entries', 'labels')
        elif self.action == 'list':
            qs = qs.prefetch_related('labels')
        return qs

    @action(detail=True, methods=['get'])
    def with_subtasks(self, request, pk=None):
        task = self.get_object()
        serializer = TaskWithSubTasksSerializer(task)
        return Response(serializer.data)


class SubTaskViewSet(viewsets.ModelViewSet):
    queryset = SubTask.objects.all()
    serializer_class = SubTaskSerializer
    # permission_classes = [permissions.IsAuthenticated]

    # def get_queryset(self):
    #     return SubTask.objects.filter(task__task_list__project__client__user=self.request.user)


class LabelViewSet(viewsets.ModelViewSet):
    queryset = Label.objects.all()
    serializer_class = LabelSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Label.objects.filter(project__user=self.request.user)
    



class TimeEntryViewSet(viewsets.ModelViewSet):
    serializer_class = TimeEntrySerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None
    
    def get_queryset(self):
        return TimeEntry.objects.filter(user=self.request.user)
    
    @action(detail=False, methods=['post'])
    def start_timer(self, request):
        task_id = request.data.get('task_id')
        description = request.data.get('description', '')

        # Stop any running timers using .save() so duration_minutes is calculated
        running_entries = TimeEntry.objects.filter(user=request.user, is_running=True)
        for entry in running_entries:
            entry.end_time = timezone.now()
            entry.is_running = False
            entry.save()

        # Only your own tasks: a missing or someone else's task is a 404.
        t = get_object_or_404(Task, id=task_id, task_list__project__user=request.user)
        project = t.task_list.project
        # Start new timer
        time_entry = TimeEntry.objects.create(
            user=request.user,
            project=project,
            task_id=task_id,
            description=description,
            start_time=timezone.now(),
            is_running=True
        )

        serializer = self.get_serializer(time_entry)
        return Response(serializer.data)

    
    @action(detail=True, methods=['post'])
    def stop_timer(self, request, pk=None):
        time_entry = self.get_object()
        time_entry.end_time = timezone.now()
        time_entry.is_running = False
        time_entry.save()
        
        serializer = self.get_serializer(time_entry)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def active_timer(self, request):
        active_timer = TimeEntry.objects.filter(
            user=request.user, is_running=True
        ).first()
        
        if active_timer:
            serializer = self.get_serializer(active_timer)
            return Response(serializer.data)
        return Response(None)

class ProjectActivityViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ProjectActivity.objects.all()
    serializer_class = ProjectActivitySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(project__user=self.request.user)


class AttachmentViewSet(viewsets.ModelViewSet):
    queryset = Attachment.objects.all()
    serializer_class = AttachmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser)

    def get_queryset(self):
        return self.queryset.filter(project__user=self.request.user)


class RecurringTaskViewSet(viewsets.ModelViewSet):
    queryset = RecurringTask.objects.all()
    serializer_class = RecurringTaskSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(project__user=self.request.user)