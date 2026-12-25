"""
Ficha de referencia de los modelos del catálogo de ejemplo.

Son valores APROXIMADOS de una versión representativa de cada modelo: sirven para
que la comparación tenga sentido, pero cambian según año, versión y país.
"""
from decimal import Decimal

_FIELDS = (
    'category', 'base_price', 'engine_type', 'fuel_type', 'transmission', 'drivetrain', 'power_hp', 'torque_nm',
    'length_mm', 'width_mm', 'height_mm', 'curb_weight_kg', 'fuel_consumption_city', 'fuel_consumption_highway', 'seats',
)
G, H = 'Gasolina', 'Híbrido'
A, C, M = 'Automática', 'CVT', 'Manual'
F, R, X = 'Delantera', 'Trasera', '4x4'

_ROWS = {
    ('Toyota', 'Corolla'): ('Sedán', 23000, '2.0 L, 4 cil.', G, C, F, 169, 205, 4630, 1780, 1435, 1340, '7.6', '5.9', 5),
    ('Toyota', 'Camry'): ('Sedán', 28500, '2.5 L, 4 cil.', G, A, F, 203, 249, 4880, 1840, 1445, 1500, '8.4', '6.0', 5),
    ('Toyota', 'Prius'): ('Hatchback', 27500, '1.8 L, 4 cil.', H, C, F, 121, 142, 4575, 1760, 1470, 1380, '4.4', '4.7', 5),
    ('Toyota', 'RAV4'): ('SUV', 30000, '2.5 L, 4 cil.', G, A, F, 203, 249, 4600, 1855, 1685, 1540, '8.7', '6.7', 5),
    ('Toyota', 'Highlander'): ('SUV', 39500, '3.5 L, V6', G, A, F, 295, 357, 4950, 1930, 1730, 1880, '11.2', '8.1', 8),
    ('Honda', 'Civic'): ('Sedán', 24500, '2.0 L, 4 cil.', G, C, F, 158, 187, 4675, 1800, 1415, 1305, '7.6', '5.9', 5),
    ('Honda', 'Accord'): ('Sedán', 29000, '1.5 L turbo, 4 cil.', G, C, F, 192, 260, 4970, 1860, 1450, 1465, '8.1', '6.4', 5),
    ('Honda', 'CR-V'): ('SUV', 31000, '1.5 L turbo, 4 cil.', G, C, F, 190, 243, 4695, 1865, 1680, 1590, '8.4', '6.9', 5),
    ('Honda', 'Pilot'): ('SUV', 40500, '3.5 L, V6', G, A, F, 285, 355, 5080, 1995, 1800, 1860, '12.4', '8.7', 8),
    ('Honda', 'Fit'): ('Hatchback', 17500, '1.5 L, 4 cil.', G, C, F, 130, 155, 4100, 1700, 1525, 1165, '7.1', '6.0', 5),
    ('Nissan', 'Sentra'): ('Sedán', 21500, '2.0 L, 4 cil.', G, C, F, 149, 198, 4640, 1815, 1445, 1385, '8.1', '6.0', 5),
    ('Nissan', 'Altima'): ('Sedán', 27000, '2.5 L, 4 cil.', G, C, F, 188, 244, 4900, 1850, 1445, 1460, '8.4', '6.0', 5),
    ('Nissan', 'Rogue'): ('SUV', 29500, '2.5 L, 4 cil.', G, C, F, 181, 245, 4650, 1840, 1700, 1550, '8.7', '7.1', 5),
    ('Nissan', 'Pathfinder'): ('SUV', 37500, '3.5 L, V6', G, A, F, 284, 351, 5005, 1980, 1770, 1945, '11.8', '9.0', 7),
    ('Nissan', 'Versa'): ('Sedán', 17500, '1.6 L, 4 cil.', G, C, F, 122, 155, 4495, 1740, 1455, 1200, '7.4', '5.9', 5),
    ('Nissan', 'Frontier'): ('Pickup', 32000, '3.8 L, V6', G, A, R, 310, 381, 5340, 1850, 1825, 2000, '13.1', '9.8', 5),
    ('Mazda', 'Mazda3'): ('Sedán', 24500, '2.5 L, 4 cil.', G, A, F, 186, 252, 4660, 1795, 1440, 1395, '9.0', '6.5', 5),
    ('Mazda', 'Mazda6'): ('Sedán', 26500, '2.5 L, 4 cil.', G, A, F, 187, 252, 4865, 1840, 1450, 1470, '9.0', '6.7', 5),
    ('Mazda', 'CX-5'): ('SUV', 30000, '2.5 L, 4 cil.', G, A, X, 187, 252, 4575, 1845, 1680, 1620, '9.8', '7.8', 5),
    ('Mazda', 'CX-9'): ('SUV', 39000, '2.5 L turbo, 4 cil.', G, A, X, 227, 420, 5075, 1970, 1715, 1920, '10.7', '8.4', 7),
    ('Mazda', 'MX-5'): ('Convertible', 30000, '2.0 L, 4 cil.', G, M, R, 181, 205, 3915, 1735, 1235, 1060, '9.0', '6.9', 2),
    ('Hyundai', 'Elantra'): ('Sedán', 22000, '2.0 L, 4 cil.', G, C, F, 147, 179, 4675, 1825, 1415, 1270, '7.6', '5.7', 5),
    ('Hyundai', 'Sonata'): ('Sedán', 27500, '2.5 L, 4 cil.', G, A, F, 191, 245, 4900, 1860, 1445, 1445, '8.7', '6.2', 5),
    ('Hyundai', 'Tucson'): ('SUV', 29000, '2.5 L, 4 cil.', G, A, F, 187, 241, 4630, 1865, 1665, 1530, '9.0', '7.1', 5),
    ('Hyundai', 'Santa Fe'): ('SUV', 34000, '2.5 L, 4 cil.', G, A, F, 191, 246, 4785, 1900, 1685, 1645, '9.4', '8.4', 5),
    ('Hyundai', 'Accent'): ('Sedán', 17500, '1.6 L, 4 cil.', G, C, F, 120, 153, 4385, 1730, 1450, 1165, '7.1', '5.7', 5),
    ('Hyundai', 'Veloster'): ('Hatchback', 20500, '2.0 L, 4 cil.', G, A, F, 147, 179, 4240, 1800, 1400, 1235, '8.7', '6.9', 4),
    ('Kia', 'Forte'): ('Sedán', 20500, '2.0 L, 4 cil.', G, C, F, 147, 179, 4640, 1800, 1435, 1260, '8.1', '6.0', 5),
    ('Kia', 'Optima'): ('Sedán', 25500, '2.4 L, 4 cil.', G, A, F, 185, 241, 4855, 1860, 1465, 1460, '9.4', '7.1', 5),
    ('Kia', 'Sorento'): ('SUV', 32500, '2.5 L, 4 cil.', G, A, F, 191, 246, 4810, 1900, 1695, 1700, '9.8', '8.1', 7),
    ('Kia', 'Sportage'): ('SUV', 28500, '2.5 L, 4 cil.', G, A, F, 187, 241, 4660, 1865, 1660, 1535, '9.4', '7.4', 5),
    ('Kia', 'Rio'): ('Sedán', 17000, '1.6 L, 4 cil.', G, C, F, 120, 153, 4385, 1725, 1450, 1215, '7.1', '5.7', 5),
    ('Chevrolet', 'Spark'): ('Hatchback', 14500, '1.4 L, 4 cil.', G, C, F, 98, 128, 3635, 1595, 1485, 1050, '7.8', '6.2', 4),
    ('Chevrolet', 'Aveo'): ('Sedán', 15000, '1.6 L, 4 cil.', G, A, F, 103, 144, 4310, 1710, 1505, 1150, '9.4', '6.7', 5),
    ('Chevrolet', 'Cruze'): ('Sedán', 20500, '1.4 L turbo, 4 cil.', G, A, F, 153, 240, 4665, 1795, 1460, 1300, '8.4', '6.2', 5),
    ('Chevrolet', 'Malibu'): ('Sedán', 25500, '1.5 L turbo, 4 cil.', G, C, F, 160, 250, 4935, 1855, 1465, 1420, '8.1', '6.5', 5),
    ('Chevrolet', 'Equinox'): ('SUV', 28500, '1.5 L turbo, 4 cil.', G, A, F, 175, 275, 4650, 1845, 1660, 1500, '9.0', '7.6', 5),
    ('Ford', 'Fiesta'): ('Hatchback', 16500, '1.6 L, 4 cil.', G, A, F, 120, 152, 4055, 1720, 1475, 1175, '8.7', '6.4', 5),
    ('Ford', 'Focus'): ('Hatchback', 19500, '2.0 L, 4 cil.', G, A, F, 160, 198, 4360, 1825, 1465, 1320, '9.0', '6.2', 5),
    ('Ford', 'Fusion'): ('Sedán', 25000, '2.5 L, 4 cil.', G, A, F, 175, 237, 4870, 1850, 1475, 1555, '11.2', '7.6', 5),
    ('Ford', 'Escape'): ('SUV', 29000, '1.5 L turbo, 3 cil.', G, A, F, 181, 257, 4585, 1880, 1680, 1495, '8.7', '7.1', 5),
    ('Ford', 'Explorer'): ('SUV', 39500, '2.3 L turbo, 4 cil.', G, A, R, 300, 420, 5050, 2005, 1775, 1970, '11.2', '8.4', 7),
}
REFERENCE = {key: dict(zip(_FIELDS, row)) for key, row in _ROWS.items()}

# Fotos incluidas en el repositorio, con la generación que de verdad muestran
PHOTOS = {
    ('Toyota', 'Corolla', 'Azul'): (range(2020, 2023), 'vehicles/2022-toyota-corolla_100813659_h.jpg'),
    ('Chevrolet', 'Equinox', 'Rojo'): (range(2025, 2027), 'vehicles/2025-chevrolet-equinox.jpg'),
}


def photo_for(make, model, color, year):
    years, path = PHOTOS.get((make, model, color), ((), None))
    return path if year in years else None


def find(make, model):
    """Referencia de un modelo sin importar mayúsculas ni espacios («Mazda 3»)."""
    wanted = (make.lower(), model.lower().replace(' ', ''))
    for (mk, md), data in REFERENCE.items():
        if (mk.lower(), md.lower().replace(' ', '')) == wanted:
            return data
    return None


def specification_fields(data):
    fields = {k: v for k, v in data.items() if k not in ('category', 'base_price')}
    for key in ('fuel_consumption_city', 'fuel_consumption_highway'):
        fields[key] = Decimal(fields[key])
    return fields


def fair_price(base_price, year, newest, spread=0.0):
    """Precio de ejemplo en USD: pierde cerca de 9 % por año de uso."""
    value = base_price * 0.91 ** max(0, newest - year) * (1 + spread)
    return Decimal(max(2500, round(value / 50) * 50))
