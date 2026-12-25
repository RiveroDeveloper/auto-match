import React from 'react';
import i18n from '../i18n/config';

/** Si una pantalla falla, el resto del sitio sigue disponible. */
class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error, info) { console.error(error, info.componentStack); }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="wrap no-results" role="alert">
        <h1>{i18n.t('errors.crash')}</h1>
        <p>{i18n.t('errors.crashHint')}</p>
        <button className="btn-primary" onClick={() => window.location.reload()}>{i18n.t('errors.reload')}</button>
      </div>
    );
  }
}

export default ErrorBoundary;
