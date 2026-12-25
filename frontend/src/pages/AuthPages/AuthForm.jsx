import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Auth.css';
import { useAuth } from '../../contexts/AuthContext';
import { useServices } from '../../contexts/ServicesContext';
import apiError from '../../utils/apiError';
import { PATHS } from '../../paths';

/** Entrar y crear cuenta comparten formulario; al terminar se vuelve a donde se estaba. */
const AuthForm = ({ creating = false }) => {
  const { t } = useTranslation();
  const { auth } = useServices();
  const { refresh, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (isAuthenticated) navigate(state?.from || '/', { replace: true }); }, [isAuthenticated, navigate, state]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (creating) await auth.signup(form);
      await auth.login({ username: form.email, password: form.password });
      await refresh();
    } catch (err) {
      setError(!creating && err.response?.status === 401 ? t('auth.invalidCredentials') : apiError(err, t));
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, props) => (
    <div className="form-field">
      <label htmlFor={`auth-${name}`}>{label}</label>
      <input id={`auth-${name}`} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} required {...props} />
    </div>
  );

  return (
    <section className="auth-page">
      <div className="auth-container">
        <h1 className="auth-title">{t(creating ? 'auth.createAccount' : 'auth.login')}</h1>
        {error && <div className="error-message" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={submit}>
          {creating && field('name', t('auth.fullName'), { type: 'text', autoComplete: 'name', maxLength: 150 })}
          {field('email', t(creating ? 'auth.email' : 'auth.emailOrUser'), { type: creating ? 'email' : 'text', autoComplete: creating ? 'email' : 'username', autoCapitalize: 'none', maxLength: 150 })}
          {field('password', t('auth.password'), { type: 'password', autoComplete: creating ? 'new-password' : 'current-password', minLength: creating ? 8 : undefined, 'aria-describedby': creating ? 'password-hint' : undefined })}
          {creating && <p className="field-hint" id="password-hint">{t('auth.passwordHint')}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {t(creating ? (loading ? 'auth.creating' : 'auth.createAccount') : loading ? 'auth.loggingIn' : 'auth.login')}
          </button>
        </form>
        <p className="auth-footer">
          {t(creating ? 'auth.hasAccount' : 'auth.noAccount')}{' '}
          <Link className="link-button" to={creating ? PATHS.login : PATHS.signup} state={state}>{t(creating ? 'auth.loginHere' : 'auth.signup')}</Link>
        </p>
      </div>
    </section>
  );
};

export default AuthForm;
