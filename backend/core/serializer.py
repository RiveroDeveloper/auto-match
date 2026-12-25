from datetime import date

from django.conf import settings
from django.contrib.auth import password_validation
from rest_framework import serializers
from .models import Make, Category, Vehicle, User, Role, Buyer, Expert, Review, Cart, CartItem, VehicleSpecification
from django.contrib.auth import get_user_model

# Serializamos todos los datos para convertirlos en json para pasarlos por la Api
class MakeSerializer(serializers.ModelSerializer):
        class Meta:
                model = Make
                fields = '__all__'
                
class CategorySerializer(serializers.ModelSerializer):
        class Meta:
                model = Category
                fields = '__all__'

class SpecificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = VehicleSpecification
        exclude = ['vehicle']


class VehicleSerializer(serializers.ModelSerializer):
    make_name = serializers.CharField(source='make.name', read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True)
    seller_name = serializers.CharField(source='seller.name', read_only=True, default=None)
    # Los precios se guardan en USD; el cliente los convierte a la moneda elegida
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=1, coerce_to_string=False)
    image_url = serializers.SerializerMethodField()
    specifications = SpecificationSerializer(read_only=True, default=None)
    rating = serializers.FloatField(read_only=True, default=None)
    review_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Vehicle
        fields = [
            'id', 'model', 'year', 'color', 'price', 'is_available', 'image', 'image_url', 'make', 'make_name',
            'category', 'category_name', 'seller_name', 'specifications', 'rating', 'review_count',
        ]
        extra_kwargs = {'image': {'required': False, 'allow_null': True}}

    def validate_year(self, value):
        newest = date.today().year + 1
        if not 1950 <= value <= newest:
            raise serializers.ValidationError(f'El año debe estar entre 1950 y {newest}.')
        return value

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(obj.image.url) if request else f'{settings.BASE_URL}{obj.image.url}'

class AvailableVehicleSerializer(serializers.ModelSerializer):
    make_name = serializers.CharField(source='make.name', read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, coerce_to_string=False)
    image_url = serializers.SerializerMethodField()
    vehicle_url = serializers.SerializerMethodField()
    
    class Meta:
        model = Vehicle
        fields = ['id', 'model', 'year', 'color', 'price', 'image_url', 'make_name', 'category_name', 'vehicle_url']
    
    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            try:
                url = obj.image.url
            except Exception:
                return None
            return request.build_absolute_uri(url) if request else url
        return None

    def get_vehicle_url(self, obj):
        # Retorna la URL del frontend para visualizar el vehículo
        return f"{settings.FRONTEND_URL}/vehicles/{obj.id}"

class RoleSerializer(serializers.ModelSerializer):
        class Meta:
                model = Role
                fields = '__all__'


User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['id', 'username', 'password', 'email', 'first_name', 'date_of_birth']

    def validate_password(self, value):
        password_validation.validate_password(value)
        return value

    def update(self, instance, validated_data):
        # la contraseña siempre se guarda cifrada, también al editar
        password = validated_data.pop('password', None)
        if password:
            instance.set_password(password)
        return super().update(instance, validated_data)

    def create(self, validated_data):
        user = User(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            first_name=validated_data.get('first_name', ''),
            date_of_birth=validated_data.get('date_of_birth')
        )
        user.set_password(validated_data['password'])
        user.save()

        # Asignar rol por defecto "Buyer"
        try:
            role = Role.objects.get(name="Buyer")
            user.roles.add(role)
        except Role.DoesNotExist:
            pass  # Si no existe el rol, no asigna nada
        
        return user

class BuyerSerializer(serializers.ModelSerializer):
        user = UserSerializer(read_only=True)
        class Meta:
                model = Buyer
                fields = ['user', 'usageProfile', 'preferences']

class ExpertSerializer(serializers.ModelSerializer):
        user = UserSerializer(read_only=True)
        class Meta:
                model = Expert
                fields = ['user', 'specialty']

class ReviewSerializer(serializers.ModelSerializer):
        vehicle_name = serializers.CharField(source='vehicle.__str__', read_only=True)
        author_name = serializers.CharField(source='author.user.username', read_only=True)
        author_specialty = serializers.CharField(source='author.specialty', read_only=True)
        def validate_rating(self, value):
            if value < 1 or value > 5:
                raise serializers.ValidationError("La calificación debe estar entre 1 y 5.")
            return value

        class Meta:
            model = Review
            fields = ['id', 'vehicle', 'vehicle_name', 'author', 'author_name', 'author_specialty', 'title', 'content', 'rating', 'created_at']

class CartItemSerializer(serializers.ModelSerializer):
    vehicle = VehicleSerializer(read_only=True)
    class Meta:
        model = CartItem
        fields = ['id', 'vehicle', 'quantity']

class CartSerializer(serializers.ModelSerializer):
    items = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'created_at', 'items', 'total_price']

    def _items(self, cart):
        if not hasattr(cart, '_loaded_items'):
            cart._loaded_items = list(cart.items.select_related(
                'vehicle__make', 'vehicle__category', 'vehicle__seller', 'vehicle__specifications'
            ).order_by('pk'))
        return cart._loaded_items

    def get_items(self, cart):
        return CartItemSerializer(self._items(cart), many=True, context=self.context).data

    def get_total_price(self, cart):
        return float(sum(i.vehicle.price * i.quantity for i in self._items(cart) if i.vehicle.is_available))
