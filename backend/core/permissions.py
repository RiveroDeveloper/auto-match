from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsStaffOrReadOnly(BasePermission):
    """Todos pueden consultar el catálogo; solo el personal puede modificarlo."""

    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or bool(request.user and request.user.is_staff)


class ReviewPermission(BasePermission):
    """Lectura pública. Escriben los expertos, cada uno solo sus propias reseñas."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS or (request.user and request.user.is_staff):
            return True
        return bool(request.user and request.user.is_authenticated and hasattr(request.user, 'expert'))

    def has_object_permission(self, request, view, obj):
        return request.method in SAFE_METHODS or request.user.is_staff or obj.author_id == request.user.pk
