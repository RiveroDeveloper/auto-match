import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import VehicleForm from '../../components/VehicleForm';
import VehicleList from '../../components/VehicleList';
import { Loading } from '../../components/Status';
import { useAuth } from '../../contexts/AuthContext';
import { PATHS } from '../../paths';
import './Admin.css';

const Admin = () => {
  const { t } = useTranslation();
  const { isStaff, canSeeAdmin, isAuthenticated, loading } = useAuth();
  const [tab, setTab] = useState('manage');
  const [editing, setEditing] = useState(null);
  const top = useRef(null);
  const open = (next, vehicle = null) => { setTab(next); setEditing(vehicle); top.current?.scrollIntoView({ block: 'start' }); };

  if (loading) return <div className="admin-page"><div className="admin-container"><Loading /></div></div>;

  return (
    <div className="admin-page" ref={top}>
      <div className="admin-container">
        <h1>{t('admin.title')}</h1>
        {!isStaff && (
          <p className="admin-note">
            {t(isAuthenticated ? 'admin.staffOnly' : 'admin.readOnly')} {!isAuthenticated && <Link to={PATHS.login} state={{ from: PATHS.admin }}>{t('auth.login')}</Link>}
          </p>
        )}
        {isStaff && (
          <div className="admin-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'manage'} className="tab-button" onClick={() => open('manage')}>{t('admin.manageVehicles')}</button>
            <button role="tab" aria-selected={tab === 'form'} className="tab-button" onClick={() => open('form')}>{t(editing ? 'admin.editVehicle' : 'admin.addVehicle')}</button>
          </div>
        )}
        {isStaff && tab === 'form' && <VehicleForm key={editing?.id || 'new'} vehicle={editing} onDone={() => open('manage')} />}
        {canSeeAdmin && (!isStaff || tab === 'manage') && <VehicleList canEdit={isStaff} onEdit={(v) => open('form', v)} />}
      </div>
    </div>
  );
};

export default Admin;
