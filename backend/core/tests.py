from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from .models import Vehicle, Make, Category, Dealer, User

class VehicleAvailabilityTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        
        # Crear datos de prueba
        self.make_toyota = Make.objects.create(name="Toyota")
        self.make_honda = Make.objects.create(name="Honda")
        
        self.category_suv = Category.objects.create(name="SUV")
        self.category_sedan = Category.objects.create(name="Sedan")
        
        # Crear usuario y dealer para asignar como vendedor
        self.user = User.objects.create_user(username='dealer', password='password')
        self.dealer = Dealer.objects.create(user=self.user, name="Test Dealer")
        
        # Vehículo disponible (Toyota SUV)
        self.vehicle_available = Vehicle.objects.create(
            model="RAV4",
            year=2022,
            color="Blue",
            price=30000.00,
            make=self.make_toyota,
            category=self.category_suv,
            seller=self.dealer,
            is_available=True
        )
        
        # Vehículo NO disponible (Honda Sedan)
        self.vehicle_unavailable = Vehicle.objects.create(
            model="Civic",
            year=2021,
            color="Red",
            price=25000.00,
            make=self.make_honda,
            category=self.category_sedan,
            seller=self.dealer,
            is_available=False
        )
        
        # Otro vehículo disponible (Honda SUV)
        self.vehicle_available_2 = Vehicle.objects.create(
            model="CR-V",
            year=2023,
            color="White",
            price=35000.00,
            make=self.make_honda,
            category=self.category_suv,
            seller=self.dealer,
            is_available=True
        )

    def test_get_available_vehicles(self):
        """Prueba que solo se retornen vehículos con is_available=True"""
        response = self.client.get('/car-store/api/v1/vehicles/available/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Deberían ser 2 vehículos disponibles
        self.assertEqual(len(response.data), 2)
        
        # Verificar IDs
        ids = [v['id'] for v in response.data]
        self.assertIn(self.vehicle_available.id, ids)
        self.assertIn(self.vehicle_available_2.id, ids)
        self.assertNotIn(self.vehicle_unavailable.id, ids)
        
        # Verificar campos extra
        self.assertIn('vehicle_url', response.data[0])
        self.assertIn('make_name', response.data[0])

    def test_filter_by_make(self):
        """Prueba filtrado por marca"""
        response = self.client.get('/car-store/api/v1/vehicles/available/?make=Toyota')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['id'], self.vehicle_available.id)

    def test_filter_by_category(self):
        """Prueba filtrado por categoría"""
        response = self.client.get('/car-store/api/v1/vehicles/available/?category=SUV')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_filter_by_price(self):
        """Prueba filtrado por rango de precios"""
        # Precio entre 28000 y 32000 (debería incluir solo el RAV4 de 30000)
        response = self.client.get('/car-store/api/v1/vehicles/available/?min_price=28000&max_price=32000')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['id'], self.vehicle_available.id)

from unittest.mock import patch, Mock
from .services.exchange_rate_service import ExchangeRateService

class ExchangeRateServiceTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()

    @patch('core.services.exchange_rate_service.requests.get')
    def test_get_exchange_rates_success(self, mock_get):
        # Configurar el mock
        mock_response = Mock()
        expected_data = {'base': 'USD', 'rates': {'EUR': 0.85, 'COP': 4000}}
        mock_response.json.return_value = expected_data
        mock_response.status_code = 200
        mock_get.return_value = mock_response

        # Llamar al servicio
        rates = ExchangeRateService.get_exchange_rates('USD')

        # Verificar resultados
        self.assertEqual(rates, expected_data)
        mock_get.assert_called_once()

    @patch('core.services.exchange_rate_service.requests.get')
    def test_get_exchange_rates_cache(self, mock_get):
        # Limpiar caché
        from django.core.cache import cache
        cache.clear()

        # Configurar mock
        mock_response = Mock()
        expected_data = {'base': 'USD', 'rates': {'EUR': 0.85}}
        mock_response.json.return_value = expected_data
        mock_response.status_code = 200
        mock_get.return_value = mock_response

        # Primera llamada (debe ir a la API)
        ExchangeRateService.get_exchange_rates('USD')
        mock_get.assert_called_once()

        # Segunda llamada (debe ir al caché)
        ExchangeRateService.get_exchange_rates('USD')
        # El número de llamadas no debe aumentar
        mock_get.assert_called_once()


class ApiRulesTests(TestCase):
    """Permisos, búsqueda, carrito y cotización."""
    API = '/car-store/api/v1/'

    def setUp(self):
        from django.core.cache import cache
        cache.clear()

    @classmethod
    def setUpTestData(cls):
        cls.toyota = Make.objects.create(name='Toyota')
        cls.honda = Make.objects.create(name='Honda')
        cls.sedan = Category.objects.create(name='Sedán')
        cls.suv = Category.objects.create(name='SUV')
        cls.corolla = Vehicle.objects.create(model='Corolla', year=2022, color='Rojo', price=20000, make=cls.toyota, category=cls.sedan)
        cls.rav4 = Vehicle.objects.create(model='RAV4', year=2020, color='Azul', price=30000, make=cls.toyota, category=cls.suv)
        cls.sold = Vehicle.objects.create(model='Civic', year=2024, color='Rojo', price=22000, make=cls.honda, category=cls.sedan, is_available=False)
        cls.admin = User.objects.create_user('jefe', password='clave-Segura-9', is_staff=True)
        cls.buyer = User.objects.create_user('ana', password='clave-Segura-9')
        cls.other = User.objects.create_user('leo', password='clave-Segura-9')

    def as_(self, user=None):
        client = APIClient()
        if user:
            client.force_authenticate(user)
        return client

    def search(self, query):
        return [v['model'] for v in self.as_().get(f'{self.API}vehicles/search/?{query}').data]

    def test_catalog_is_read_only_for_the_public(self):
        body = {'model': 'X', 'year': 2020, 'color': 'Rojo', 'price': 1000, 'make': self.toyota.id, 'category': self.suv.id}
        for client in (self.as_(), self.as_(self.buyer)):
            self.assertIn(client.post(f'{self.API}vehicles/', body).status_code, (401, 403))
            self.assertIn(client.delete(f'{self.API}vehicles/{self.corolla.id}/').status_code, (401, 403))
            self.assertIn(client.delete(f'{self.API}makes/{self.toyota.id}/').status_code, (401, 403))
        self.assertEqual(self.as_(self.admin).post(f'{self.API}vehicles/', body).status_code, 201)

    def test_users_are_private(self):
        for path in ('users/', f'users/{self.admin.id}/', 'buyers/', 'roles/', 'vehicles/debug/'):
            self.assertEqual(self.as_().get(self.API + path).status_code, 401, path)
            self.assertEqual(self.as_(self.buyer).get(self.API + path).status_code, 403, path)
        self.assertEqual(self.as_(self.buyer).delete(f'{self.API}users/{self.admin.id}/').status_code, 403)
        me = self.as_(self.buyer).get(f'{self.API}users/me/').data
        self.assertEqual((me['username'], me['is_staff']), ('ana', False))

    def test_signup_cannot_grant_staff_and_checks_password(self):
        url = '/car-store/api/signup/'
        self.assertEqual(self.as_().post(url, {'username': 'x@x.co', 'email': 'x@x.co', 'password': '12345678'}).status_code, 400)
        ok = self.as_().post(url, {'username': 'x@x.co', 'email': 'x@x.co', 'first_name': 'Ema', 'password': 'clave-Segura-9', 'is_staff': True})
        self.assertEqual(ok.status_code, 201)
        user = User.objects.get(username='x@x.co')
        self.assertEqual((user.is_staff, user.first_name), (False, 'Ema'))

    def test_search_text(self):
        self.assertEqual(self.search('search=toyota corolla'), ['Corolla'])
        self.assertEqual(self.search('search=sedan toyota'), ['Corolla'])
        self.assertEqual(self.search('search=RAV4 2020'), ['RAV4'])
        self.assertEqual(self.search('text=toyota&category=suv&year_min=2019'), ['RAV4'])
        self.assertEqual(self.search('search=nada'), [])

    def test_search_keeps_every_filter(self):
        # antes, sin resultados, se olvidaba el precio y devolvía toda la marca
        self.assertEqual(self.search('brands=Toyota&price_min=90000'), [])
        self.assertEqual(self.search('brands=Toyota&brands=Honda&color=Rojo'), ['Corolla', 'Civic'])
        self.assertEqual(self.search('price_min=25000&price_max=15000'), ['Corolla', 'Civic'])

    def test_search_ignores_invalid_values(self):
        for query in ('price_min=abc', 'price_min=NaN', 'price_max=1e999', 'year_from=x', 'category_id=x', 'make_id=%27'):
            self.assertEqual(len(self.search(query)), 3, query)
        for path in ('by_make/?make_id=x', 'by_category/?category_id=x', 'available/?min_price=x', 'suggestions/?q=a'):
            self.assertEqual(self.as_().get(f'{self.API}vehicles/{path}').status_code, 200, path)

    def test_list_does_not_query_per_vehicle(self):
        with self.assertNumQueries(2):  # el total y la página
            data = self.as_().get(f'{self.API}vehicles/?page_size=200').data
        self.assertEqual(data['count'], 3)
        self.assertFalse(data['results'][-1]['is_available'])

    def test_vehicle_validation(self):
        base = {'model': 'X', 'year': 2020, 'color': 'Rojo', 'price': 1000, 'make': self.toyota.id, 'category': self.suv.id}
        for wrong in ({'price': -5}, {'year': 1800}, {'year': 3000}):
            self.assertEqual(self.as_(self.admin).post(f'{self.API}vehicles/', {**base, **wrong}).status_code, 400, wrong)

    def test_cart_belongs_to_each_user(self):
        self.assertEqual(self.as_().get(f'{self.API}cart/').status_code, 401)
        self.assertEqual(self.as_().post(f'{self.API}cart/add_item/', {'vehicle_id': self.rav4.id}).status_code, 401)
        ana, leo = self.as_(self.buyer), self.as_(self.other)
        self.assertEqual(ana.post(f'{self.API}cart/add_item/', {'vehicle_id': self.rav4.id}).status_code, 201)
        again = ana.post(f'{self.API}cart/add_item/', {'vehicle_id': self.rav4.id})
        self.assertEqual((again.status_code, len(again.data['items']), again.data['total_price']), (200, 1, 30000.0))
        self.assertEqual(leo.get(f'{self.API}cart/').data['items'], [])
        leo.post(f'{self.API}cart/remove_item/', {'vehicle_id': self.rav4.id})
        self.assertEqual(len(ana.get(f'{self.API}cart/').data['items']), 1)
        self.assertEqual(ana.post(f'{self.API}cart/remove_item/', {'vehicle_id': self.rav4.id}).data['items'], [])

    def test_cart_rejects_missing_and_sold(self):
        ana = self.as_(self.buyer)
        for value, code in ((self.sold.id, 409), (9999, 404), ('x', 404), ('', 404)):
            self.assertEqual(ana.post(f'{self.API}cart/add_item/', {'vehicle_id': value}).status_code, code)

    def test_reports_and_quote(self):
        pdf = self.as_().get(f'{self.API}vehicles/{self.corolla.id}/download_report/?format=pdf')
        self.assertEqual(pdf.content[:4], b'%PDF')
        excel = self.as_().get(f'{self.API}vehicles/{self.corolla.id}/download_report/?format=excel')
        self.assertEqual(excel.content[:2], b'PK')
        quote = self.as_().get(f'{self.API}vehicles/quote/?ids={self.corolla.id},{self.rav4.id},x')
        self.assertEqual((quote.status_code, quote.content[:4]), (200, b'%PDF'))
        self.assertEqual(self.as_().get(f'{self.API}vehicles/quote/?ids={self.sold.id}').status_code, 404)

    def test_curate_catalog(self):
        from io import StringIO
        from django.core.management import call_command
        self.corolla.category = self.suv
        self.corolla.save()
        odd = Vehicle.objects.create(model='Prototipo', year=2020, color='Rojo', price=5, make=self.honda, category=self.suv)
        call_command('curate_catalog', '--dry-run', stdout=StringIO())
        self.corolla.refresh_from_db()
        self.assertEqual(self.corolla.category, self.suv)
        call_command('curate_catalog', stdout=StringIO())
        self.corolla.refresh_from_db(); odd.refresh_from_db()
        self.assertEqual((self.corolla.category, self.corolla.specifications.power_hp), (self.sedan, 169))
        self.assertEqual(odd.price, 5)

    @patch('core.services.exchange_rate_service.requests.get')
    def test_rates_survive_provider_failure(self, mock_get):
        import requests
        from django.core.cache import cache
        mock_get.return_value = Mock(json=lambda: {'rates': {'COP': 4000, 'EUR': 0.8}})
        convert = ExchangeRateService.convert_price
        self.assertEqual(convert(10, 'USD', 'COP')['converted_amount'], 40000)
        self.assertEqual(convert(4000, 'COP', 'EUR')['converted_amount'], 0.8)
        cache.delete('exchange_rates_USD')
        mock_get.side_effect = requests.ConnectionError()
        self.assertEqual(convert(10, 'USD', 'COP')['converted_amount'], 40000)
        cache.clear()
        self.assertIn('error', convert(10, 'USD', 'COP'))
        self.assertIn('error', ExchangeRateService.get_exchange_rates('../x'))
