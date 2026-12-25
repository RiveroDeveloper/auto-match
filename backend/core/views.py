from django.contrib.auth import get_user_model
from django.db.models import Avg, Count
from django.http import HttpResponse
from django.utils.translation import activate, get_language
# Importar funciones de traducción para i18n
from django.utils.translation import gettext as _
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Buyer, Cart, CartItem, Category, Expert, Make, Review, Role, Vehicle
from .pagination import CatalogPagination
from .permissions import IsStaffOrReadOnly, ReviewPermission
# Esto de abajo es para importar los datos serializados y mostrarlos en la vista
from .serializer import (
    AvailableVehicleSerializer, BuyerSerializer, CartSerializer, CategorySerializer,
    ExpertSerializer, MakeSerializer, ReviewSerializer, RoleSerializer,
    UserSerializer, VehicleSerializer,
)
from .services import ExchangeRateService, VehicleReportService, VehicleSearch
from .services.vehicle_search import _number

User = get_user_model()

class SignupView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response({"message": "User created successfully"}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class MakeViewSet(viewsets.ModelViewSet):
    queryset = Make.objects.all()
    serializer_class = MakeSerializer
    permission_classes = [IsStaffOrReadOnly]
    pagination_class = CatalogPagination

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsStaffOrReadOnly]
    pagination_class = CatalogPagination

class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer
    permission_classes = [IsAdminUser]

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def me(self, request):
        """Datos de la sesión actual."""
        user = request.user
        return Response({
            'id': user.id, 'username': user.username, 'email': user.email,
            'first_name': user.first_name, 'is_staff': user.is_staff,
        })

class BuyerViewSet(viewsets.ModelViewSet):
    queryset = Buyer.objects.all()
    serializer_class = BuyerSerializer
    permission_classes = [IsAdminUser]

class ExpertViewSet(viewsets.ModelViewSet):
    queryset = Expert.objects.all()
    serializer_class = ExpertSerializer
    permission_classes = [IsAdminUser]

class VehicleViewSet(viewsets.ModelViewSet):
    # Todo lo que usa el serializador llega en una sola consulta
    queryset = (
        Vehicle.objects.select_related('make', 'category', 'seller', 'specifications')
        .annotate(rating=Avg('reviews__rating'), review_count=Count('reviews'))
        .order_by('-is_available', '-year', 'make__name', 'model', 'pk')
    )
    serializer_class = VehicleSerializer
    permission_classes = [IsStaffOrReadOnly]
    pagination_class = CatalogPagination

    def _filtered(self, **filters):
        return Response(self.get_serializer(self.get_queryset().filter(**filters), many=True).data)

    # Acción básica: filtrar por marca (sin servicio)
    @action(detail=False, methods=['get'])
    def by_make(self, request):
        make_id = request.query_params.get('make_id', '')
        return self._filtered(make_id=make_id) if make_id.isdigit() else Response([])

    # Acción básica: filtrar por categoría (sin servicio)
    @action(detail=False, methods=['get'])
    def by_category(self, request):
        category_id = request.query_params.get('category_id', '')
        return self._filtered(category_id=category_id) if category_id.isdigit() else Response([])

    # Acción avanzada: búsqueda inteligente
    @action(detail=False, methods=['get'])
    def search(self, request):
        vehicles = VehicleSearch(request.query_params, self.get_queryset()).execute()
        return Response(self.get_serializer(vehicles, many=True).data)

    @action(detail=False, methods=['get'])
    def available(self, request):
        """
        Retorna lista de vehículos disponibles (is_available=True).
        Soporta filtros: make, category, min_price, max_price.
        """
        filters = {'is_available': True}
        params = request.query_params
        if params.get('make'):
            filters['make__name__icontains'] = params['make']
        if params.get('category'):
            filters['category__name__icontains'] = params['category']
        for param, lookup in (('min_price', 'price__gte'), ('max_price', 'price__lte')):
            value = _number(params.get(param, ''))
            if value is not None:
                filters[lookup] = value
        queryset = self.get_queryset().filter(**filters)
        return Response(AvailableVehicleSerializer(queryset, many=True, context={'request': request}).data)

    @action(detail=False, methods=['get'])
    def quote(self, request):
        """Cotización en PDF de varios vehículos: ?ids=1,2,3 (máximo 20)."""
        from .services.report_generators.quote_generator import generate_quote
        ids = [int(i) for i in request.query_params.get('ids', '').split(',') if i.isdigit() and len(i) < 10][:20]
        vehicles = list(self.get_queryset().filter(pk__in=ids, is_available=True))
        if not vehicles:
            return Response({'error': _('Vehicle not found')}, status=status.HTTP_404_NOT_FOUND)
        response = HttpResponse(generate_quote(vehicles), content_type='application/pdf')
        response['Content-Disposition'] = 'attachment; filename="cotizacion_automatch.pdf"'
        return response

    # Acción para obtener sugerencias de búsqueda
    @action(detail=False, methods=['get'])
    def suggestions(self, request):
        """Obtener sugerencias para autocompletado"""
        query = request.GET.get('q', '').strip()
        suggestions = {'models': [], 'makes': [], 'categories': []}
        
        if len(query) >= 2:
            # Buscar en modelos
            models = Vehicle.objects.filter(
                model__icontains=query
            ).order_by('model').values_list('model', flat=True).distinct()[:5]
            
            # Buscar en marcas
            makes = Make.objects.filter(
                name__icontains=query
            ).values_list('name', flat=True).distinct()[:5]
            
            # Buscar en categorías
            categories = Category.objects.filter(
                name__icontains=query
            ).values_list('name', flat=True).distinct()[:5]
            
            suggestions = {
                'models': list(models),
                'makes': list(makes),
                'categories': list(categories)
            }
        
        return Response(suggestions)
    
    # Acción para debug - verificar datos
    @action(detail=False, methods=['get'], permission_classes=[IsAdminUser])
    def debug(self, request):
        """Endpoint para debug - verificar qué datos tenemos"""
        debug_info = {
            'total_vehicles': Vehicle.objects.count(),
            'total_makes': Make.objects.count(),
            'total_categories': Category.objects.count(),
            'makes': list(Make.objects.values('id', 'name')),
            'categories': list(Category.objects.values('id', 'name')),
            'vehicles_sample': list(Vehicle.objects.select_related('make', 'category').values(
                'id', 'model', 'make__name', 'category__name', 'year', 'price'
            )[:5])
        }
        return Response(debug_info)
    
    # Acción para descargar reporte del vehículo (PDF o Excel)
    @action(detail=True, methods=['get'])
    def download_report(self, request, pk=None):
        """
        Genera y descarga un reporte del vehículo en formato PDF o Excel.
        Demuestra el Principio de Inversión de Dependencias (DIP).
        
        Parámetros de query:
        - format: 'pdf' (default) o 'excel'
        """
        vehicle = self.get_object()
        
        # Obtener formato solicitado (default: PDF)
        report_format = request.query_params.get('format', 'pdf').lower()
        
        # Inyección de Dependencias (Manual)
        # El servicio (Alto Nivel) recibe la implementación concreta (Bajo Nivel)
        # pero depende solo de la abstracción (Interfaz).
        # Esto demuestra el Principio de Inversión de Dependencias (DIP):
        # - Alto nivel (VehicleReportService) depende de la abstracción (IVehicleReportGenerator)
        # - Bajo nivel (PdfReportGenerator, ExcelReportGenerator) implementa la abstracción
        if report_format == 'excel':
            from .services.report_generators.excel_generator import ExcelReportGenerator
            generator = ExcelReportGenerator()
            content_type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            extension = 'xlsx'
        else:
            from .services.report_generators.pdf_generator import PdfReportGenerator
            generator = PdfReportGenerator()
            content_type = 'application/pdf'
            extension = 'pdf'
        
        service = VehicleReportService(generator)
        report_content = service.generate_vehicle_report(vehicle)
        
        response = HttpResponse(report_content, content_type=content_type)
        filename = f"reporte_{vehicle.make.name}_{vehicle.model}.{extension}".replace(" ", "_")
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response
    
class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.select_related('vehicle__make', 'author__user').order_by('-created_at')
    serializer_class = ReviewSerializer
    permission_classes = [ReviewPermission]

    def perform_create(self, serializer):
        # Un experto solo puede firmar con su propio nombre
        user = self.request.user
        if hasattr(user, 'expert'):
            serializer.save(author=user.expert)
        else:
            serializer.save()
    
    # Acción básica: reseñas por vehículo
    @action(detail=False, methods=['get'])
    def by_vehicle(self, request):
        vehicle_id = request.query_params.get('vehicle_id', '')
        if vehicle_id.isdigit():
            reviews = self.get_queryset().filter(vehicle_id=vehicle_id)
            serializer = self.get_serializer(reviews, many=True)
            return Response(serializer.data)
        return Response([])
    
    # Acción básica: reseñas por experto
    @action(detail=False, methods=['get'])
    def by_expert(self, request):
        expert_id = request.query_params.get('expert_id', '')
        if expert_id.isdigit():
            reviews = self.get_queryset().filter(author_id=expert_id)
            serializer = self.get_serializer(reviews, many=True)
            return Response(serializer.data)
        return Response([])

    
class CartViewSet(viewsets.GenericViewSet):
    """
    Carrito del usuario autenticado. Los visitantes sin cuenta guardan el suyo
    en el navegador y se pasa a esta API cuando inician sesión.
    """
    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated]

    def get_cart(self):
        buyer, _created = Buyer.objects.get_or_create(
            user=self.request.user, defaults={'usageProfile': 'General', 'preferences': []}
        )
        return Cart.objects.get_or_create(buyer=buyer)[0]

    def cart_response(self, cart, code=status.HTTP_200_OK):
        return Response(self.get_serializer(cart).data, status=code)

    def list(self, request):
        return self.cart_response(self.get_cart())

    @action(detail=False, methods=['post'])
    def add_item(self, request):
        """Agrega un vehículo disponible: {"vehicle_id": 1}. Repetirlo no lo duplica."""
        vehicle = Vehicle.objects.filter(pk=self._id(request, 'vehicle_id')).first()
        if vehicle is None:
            return Response({'code': 'not_found', 'error': _('Vehicle not found')}, status=status.HTTP_404_NOT_FOUND)
        if not vehicle.is_available:
            return Response({'code': 'unavailable', 'error': _('Vehicle not available')}, status=status.HTTP_409_CONFLICT)
        cart = self.get_cart()
        _item, created = CartItem.objects.get_or_create(cart=cart, vehicle=vehicle)
        return self.cart_response(cart, status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def remove_item(self, request):
        """Quita un vehículo del carrito: {"vehicle_id": 1}."""
        cart = self.get_cart()
        cart.items.filter(vehicle_id=self._id(request, 'vehicle_id')).delete()
        return self.cart_response(cart)

    @staticmethod
    def _id(request, name):
        try:
            return int(request.data.get(name))
        except (TypeError, ValueError):
            return 0


# ViewSet para demostrar internacionalización
class LanguageViewSet(viewsets.ViewSet):
    """
    ViewSet para cambiar idioma y obtener mensajes traducidos.
    Demuestra el uso de i18n en Django.
    """
    permission_classes = [AllowAny]
    
    @action(detail=False, methods=['get'])
    def welcome(self, request):
        """
        Endpoint de ejemplo que retorna un mensaje de bienvenida traducido.
        Usa el idioma detectado automáticamente por LocaleMiddleware.
        
        El idioma se detecta en este orden:
        1. Header Accept-Language
        2. Cookie django_language
        3. Sesión django_language
        4. LANGUAGE_CODE en settings (por defecto: es)
        """
        current_language = get_language()
        
        message = _("Welcome to Car Store")
        
        return Response({
            'message': message,
            'language': current_language,
        })
    
    @action(detail=False, methods=['post'])
    def set_language(self, request):
        """
        Cambia el idioma de la sesión.
        Parámetros: language (es o en)
        
        Para usar el idioma en futuras requests, incluye el header:
        Accept-Language: es (o en)
        """
        language_code = request.data.get('language', 'es')
        
        if language_code not in ['es', 'en']:
            return Response(
                {'error': _("Language not supported")},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Activar el idioma para esta request
        activate(language_code)
        
        # Guardar en la sesión para futuras requests
        request.session['django_language'] = language_code
        
        # Crear respuesta con el mensaje traducido
        response = Response({
            'message': _("Language changed successfully"),
            'language': language_code,
            'instructions': 'Para futuras requests, usa el header Accept-Language: ' + language_code
        })
        
        # Establecer cookie de idioma (alternativa a sesión)
        response.set_cookie(
            key='django_language',
            value=language_code,
            max_age=365 * 24 * 60 * 60,  # 1 año
            httponly=False,
            samesite='Lax'
        )
        
        return response

class ExchangeRateViewSet(viewsets.ViewSet):
    """
    ViewSet para obtener tasas de cambio actuales y convertir precios.
    Endpoints:
    - GET /api/v1/exchange-rates/ - Obtener tasas de cambio
    - POST /api/v1/exchange-rates/convert/ - Convertir precio entre monedas
    """
    permission_classes = [AllowAny]
    authentication_classes = []  # No requiere autenticación

    def list(self, request):
        """
        Obtiene las tasas de cambio para una moneda base.
        Query params:
        - base: Código de moneda base (default: 'USD')
        """
        base_currency = request.query_params.get('base', 'USD')
        rates = ExchangeRateService.get_exchange_rates(base_currency)
        
        if "error" in rates:
            return Response(rates, status=status.HTTP_503_SERVICE_UNAVAILABLE)
            
        return Response(rates)

    @action(detail=False, methods=['post'])
    def convert(self, request):
        """
        Convierte un precio de una moneda a otra.
        Body params:
        - amount: Cantidad a convertir (float)
        - from_currency: Moneda origen (string, ej: 'COP')
        - to_currency: Moneda destino (string, ej: 'USD', 'EUR')
        """
        amount = request.data.get('amount')
        from_currency = request.data.get('from_currency', 'COP')
        to_currency = request.data.get('to_currency', 'USD')
        
        if amount is None:
            return Response(
                {"error": "Missing required parameter", "details": "amount is required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            amount = float(amount)
        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid amount", "details": "amount must be a valid number"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        result = ExchangeRateService.convert_price(amount, from_currency, to_currency)
        
        if "error" in result:
            unreachable = result['error'].startswith('Could not fetch')
            return Response(result, status=status.HTTP_503_SERVICE_UNAVAILABLE if unreachable else status.HTTP_400_BAD_REQUEST)

        return Response(result)
