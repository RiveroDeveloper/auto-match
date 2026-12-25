from django.core.management.base import BaseCommand
from django.db import transaction
from datetime import date
import random

from core.models import Make, Category, Vehicle, VehicleSpecification, User, Buyer
from core.reference import REFERENCE, fair_price, photo_for, specification_fields


class Command(BaseCommand):
    help = "Seed database with fake vehicles for testing searches"

    def add_arguments(self, parser):
        parser.add_argument('--count', type=int, default=100, help='Number of vehicles to create')

    @transaction.atomic
    def handle(self, *args, **options):
        count = options['count']

        # Crear usuario por defecto para testing si no existe
        test_user, created = User.objects.get_or_create(
            username='testuser',
            defaults={
                'email': 'test@example.com',
                'is_active': True
            }
        )
        if created:
            test_user.set_password('testpass123')
            test_user.save()
            self.stdout.write(self.style.SUCCESS('Created test user: testuser/testpass123'))

        # Crear Buyer para el usuario de prueba
        buyer, created = Buyer.objects.get_or_create(
            user=test_user,
            defaults={'usageProfile': 'General', 'preferences': []}
        )
        if created:
            self.stdout.write(self.style.SUCCESS('Created test buyer'))

        makes = {m.name: m for m in Make.objects.all()}
        categories = {c.name: c for c in Category.objects.all()}
        # Solo modelos con ficha de referencia cuya marca y categoría existan
        models = [(k, d) for k, d in REFERENCE.items() if k[0] in makes and d['category'] in categories]
        if not models:
            self.stderr.write(self.style.ERROR('Makes and Categories are required. Load fixtures first.'))
            return

        colors = ['Blanco', 'Negro', 'Gris', 'Rojo', 'Azul', 'Verde', 'Plateado']
        newest = date.today().year
        for _ in range(count):
            (make, model), data = random.choice(models)
            year = random.randint(newest - 12, newest)
            color = random.choice(colors)
            vehicle = Vehicle.objects.create(
                model=model,
                year=year,
                color=color,
                price=fair_price(data['base_price'], year, newest, random.uniform(-0.06, 0.06)),
                make=makes[make],
                category=categories[data['category']],
                image=photo_for(make, model, color, year),
            )
            VehicleSpecification.objects.create(vehicle=vehicle, **specification_fields(data))

        self.stdout.write(self.style.SUCCESS(f'Created {count} vehicles'))
