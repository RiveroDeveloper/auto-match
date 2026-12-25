import unicodedata
from decimal import Decimal, InvalidOperation

from django.db.models import Case, IntegerField, Q, Value, When

from ..models import Category, Vehicle


def _plain(text):
    """Minúsculas y sin tildes, para que «sedan» encuentre «Sedán»."""
    decomposed = unicodedata.normalize('NFD', text.lower())
    return ''.join(c for c in decomposed if unicodedata.category(c) != 'Mn')


def _number(value):
    """Convierte el parámetro a número; si no es válido se ignora el filtro."""
    try:
        number = Decimal(str(value).strip())
    except (InvalidOperation, ValueError):
        return None
    return number if number.is_finite() and abs(number) < 10 ** 10 else None


class VehicleSearch:
    """Búsqueda del catálogo a partir de los parámetros de la URL (request.GET)."""

    def __init__(self, filters=None, queryset=None):
        self.filters = filters if filters is not None else {}
        self.queryset = queryset if queryset is not None else Vehicle.objects.select_related('make', 'category')

    def execute(self):
        self._filter_by_text()
        self._filter_by_make()
        self._filter_by_category()
        self._filter_by_range('year', ('year_from', 'year_min'), ('year_to', 'year_max'))
        self._filter_by_range('price', ('price_min',), ('price_max',))
        self._filter_by_color()
        return self._ordered()

    def _get(self, *names):
        for name in names:
            value = (self.filters.get(name) or '').strip()
            if value:
                return value
        return ''

    def _filter_by_text(self):
        """Cada palabra debe aparecer en algún campo: «toyota corolla» funciona."""
        words = self._get('search', 'text').split()
        if not words:
            return
        categories = [(c.pk, _plain(c.name)) for c in Category.objects.all()]
        for word in words:
            matching = [pk for pk, name in categories if _plain(word) in name]
            condition = (
                Q(model__icontains=word) | Q(make__name__icontains=word)
                | Q(color__icontains=word) | Q(category_id__in=matching)
            )
            if word.isdigit() and len(word) == 4:
                condition |= Q(year=int(word))
            self.queryset = self.queryset.filter(condition)

    def _filter_by_make(self):
        brands = [b for b in self.filters.getlist('brands') if b.strip()] if hasattr(self.filters, 'getlist') else []
        if brands:
            condition = Q()
            for brand in brands:
                condition |= Q(make__name__iexact=brand.strip())
            self.queryset = self.queryset.filter(condition)
        make_id = self._get('make_id')
        if make_id.isdigit():
            self.queryset = self.queryset.filter(make_id=make_id)

    def _filter_by_category(self):
        category_id = self._get('category_id')
        if category_id.isdigit():
            self.queryset = self.queryset.filter(category_id=category_id)
        name = self._get('category')
        if name:
            matching = [c.pk for c in Category.objects.all() if _plain(name) in _plain(c.name)]
            self.queryset = self.queryset.filter(category_id__in=matching)

    def _filter_by_range(self, field, lower, upper):
        low, high = _number(self._get(*lower)), _number(self._get(*upper))
        # si llegan invertidos (máximo menor que mínimo) se entienden al derecho
        if low is not None and high is not None and low > high:
            low, high = high, low
        if low is not None:
            self.queryset = self.queryset.filter(**{f'{field}__gte': low})
        if high is not None:
            self.queryset = self.queryset.filter(**{f'{field}__lte': high})

    def _filter_by_color(self):
        color = self._get('color')
        if color:
            self.queryset = self.queryset.filter(color__iexact=color)

    def _ordered(self):
        """Disponibles primero; luego los que mejor coinciden y los más recientes."""
        order = ['-is_available']
        text = self._get('search', 'text')
        if text:
            self.queryset = self.queryset.annotate(relevance=Case(
                When(model__iexact=text, then=Value(0)),
                When(make__name__iexact=text, then=Value(1)),
                When(model__istartswith=text, then=Value(2)),
                default=Value(3),
                output_field=IntegerField(),
            ))
            order.append('relevance')
        return self.queryset.order_by(*order, '-year', 'make__name', 'model', 'pk')
