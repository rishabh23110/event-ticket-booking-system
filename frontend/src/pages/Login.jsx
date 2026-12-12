import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form);
      navigate(location.state?.from || '/events');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-art"><div className="auth-art-inner"><div className="eyebrow"><span className="eyebrow-line" /> COME ON IN</div><p>Every good story starts with <em>showing up.</em></p><span className="auth-art-stamp">GATHER<br />TOGETHER</span><div className="auth-art-orbit" /></div><span className="auth-art-foot">GOOD PEOPLE. GOOD PLANS.</span></div>
      <section className="auth-form-wrap">
        <div className="auth-form-heading"><span className="form-kicker">WELCOME BACK</span><h1>Let’s get you <em>out there.</em></h1><p>Log in to find your next plan.</p></div>
        <form className="auth-form" onSubmit={submit}>
          {error && <div className="notice notice-error">{error}</div>}
          <label className="field-label" htmlFor="email">Email address</label><input className="text-input" id="email" type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" />
          <label className="field-label" htmlFor="password">Password</label><input className="text-input" id="password" type="password" autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Your password" />
          <button className="button button-coral auth-submit" disabled={busy}>{busy ? 'Logging you in…' : 'Log in'} <span>↗</span></button>
        </form>
        <p className="auth-switch">New around here? <Link to="/register">Make an account</Link></p>
      </section>
    </div>
  );
}
