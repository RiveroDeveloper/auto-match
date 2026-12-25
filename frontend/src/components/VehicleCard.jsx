import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './VehicleCard.css';
import CarPhoto from './CarPhoto';
import { CartButton, CompareButton } from './VehicleActions';
import { useCurrency } from '../contexts/CurrencyContext';
import { translateCategory, translateColor } from '../i18n/translateVehicleData';
import { vehiclePath } from '../paths';

const VehicleCard = ({ vehicle }) => {
  const { t } = useTranslation();
  const { formatPrice } = useCurrency();
  return (
    <article className="custom-vehicle-card">
      <Link className="card-main" to={vehiclePath(vehicle.id)}>
        <span className="card-photo">
          <CarPhoto vehicle={vehicle} decorative />
          {!vehicle.isAvailable && <span className="card-sold">{t('vehicle.notAvailable')}</span>}
        </span>
        <span className="card-title">{vehicle.name}</span>
        <span className="card-price">{formatPrice(vehicle.price)}</span>
        <span className="card-meta">
          {[vehicle.year, translateCategory(vehicle.category, t), translateColor(vehicle.color, t)].join(', ')}
        </span>
      </Link>
      <div className="card-actions">
        <CartButton vehicle={vehicle} />
        <CompareButton vehicle={vehicle} />
      </div>
    </article>
  );
};

export default VehicleCard;
