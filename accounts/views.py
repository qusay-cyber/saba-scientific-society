from django.shortcuts import render

# Create your views here.

from rest_framework import viewsets, permissions
from .models import LeadershipMember
from .serializers import LeadershipMemberSerializer

class LeadershipMemberViewSet(viewsets.ModelViewSet):
    queryset = LeadershipMember.objects.filter(is_active=True)
    serializer_class = LeadershipMemberSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]