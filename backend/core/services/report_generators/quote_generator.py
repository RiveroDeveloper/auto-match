import io
from datetime import date

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from xml.sax.saxutils import escape


def generate_quote(vehicles) -> bytes:
    """Cotización en PDF con los vehículos elegidos y su total en USD."""
    buffer = io.BytesIO()
    styles = getSampleStyleSheet()
    rows = [['Vehículo', 'Categoría', 'Color', 'Precio (USD)']]
    for v in vehicles:
        rows.append([
            Paragraph(escape(f'{v.make.name} {v.model} {v.year}'), styles['Normal']),
            v.category.name, v.color, f'{v.price:,.2f}',
        ])
    rows.append(['Total', '', '', f'{sum(v.price for v in vehicles):,.2f}'])
    table = Table(rows, colWidths=[210, 110, 90, 100])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#94202a')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('ALIGN', (3, 0), (3, -1), 'RIGHT'),
        ('LINEBELOW', (0, 0), (-1, -2), 0.5, colors.HexColor('#d5d9de')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 9), ('BOTTOMPADDING', (0, 0), (-1, -1), 9),
    ]))
    SimpleDocTemplate(buffer, pagesize=letter, title='Cotización AutoMatch').build([
        Paragraph('Cotización AutoMatch', styles['Title']),
        Paragraph(f'Fecha: {date.today():%d/%m/%Y}', styles['Normal']),
        Spacer(1, 18), table, Spacer(1, 18),
        Paragraph('Precios de contado en dólares estadounidenses. No incluye impuestos ni trámites.', styles['Normal']),
    ])
    return buffer.getvalue()
