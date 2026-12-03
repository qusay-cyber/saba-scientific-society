from rest_framework import serializers
from .models import LeadershipMember

class LeadershipMemberSerializer(serializers.ModelSerializer):
    department_display = serializers.CharField(source='get_department_display', read_only=True)
    level_display = serializers.CharField(source='get_level_display', read_only=True)

    class Meta:
        model = LeadershipMember
        fields = [
            'id',
            'full_name',
            'role_title',
            'level',
            'level_display',
            'department',
            'department_display',
            'display_order',
        ]