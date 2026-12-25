from datetime import date

from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import Category, Vehicle, VehicleSpecification
from core.reference import fair_price, find, photo_for, specification_fields


class Command(BaseCommand):
    help = (
        'Corrige el catálogo de ejemplo: categoría y ficha técnica según el modelo, precio acorde al año '
        'y foto solo si muestra ese modelo y generación. No borra vehículos ni toca los modelos que no conoce.'
    )

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Muestra el resumen sin guardar')
        parser.add_argument('--keep-prices', action='store_true', help='No modifica los precios')

    @transaction.atomic
    def handle(self, *args, **options):
        categories = {c.name: c for c in Category.objects.all()}
        done = dict.fromkeys(('categorías', 'precios', 'fotos', 'fichas'), 0)
        unknown = []
        for v in Vehicle.objects.select_related('make', 'category'):
            if v.image and 'logo' in v.image.name.lower():
                v.image = None
                v.save(update_fields=['image'])
                done['fotos'] += 1
            data = find(v.make.name, v.model)
            if data is None:
                unknown.append(str(v))
                continue
            category = categories.get(data['category'])
            if category and v.category_id != category.pk:
                v.category = category
                done['categorías'] += 1
            photo = photo_for(v.make.name, v.model, v.color, v.year)
            if (v.image.name or None) != photo:
                v.image = photo
                done['fotos'] += 1
            if not options['keep_prices']:
                price = fair_price(data['base_price'], v.year, date.today().year, (v.pk % 11 - 5) / 100)
                if v.price != price:
                    v.price = price
                    done['precios'] += 1
            v.save()
            VehicleSpecification.objects.update_or_create(vehicle=v, defaults=specification_fields(data))
            done['fichas'] += 1
        self.stdout.write(self.style.SUCCESS(', '.join(f'{k}: {n}' for k, n in done.items())))
        if unknown:
            self.stdout.write(f'Sin referencia, sin cambios: {", ".join(unknown)}')
        if options['dry_run']:
            transaction.set_rollback(True)
            self.stdout.write('Simulación: no se guardó nada.')
