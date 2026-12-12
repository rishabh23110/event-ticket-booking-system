import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
      navigate(location.state?.from || '/events');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-art auth-art-register"><div className="auth-art-inner"><div className="eyebrow"><span className="eyebrow-line" /> THERE’S ROOM FOR YOU</div><p>Your next favorite thing is <em>out there.</em></p><span className="auth-art-stamp">MEET<br />ME THERE</span><div className="auth-art-orbit" /></div><span className="auth-art-foot">FIND YOUR PEOPLE. FIND YOUR THING.</span></div>
      <section className="auth-form-wrap">
        <div className="auth-form-heading"><span className="form-kicker">MAKE YOURSELF AT HOME</span><h1>Good to have <em>you.</em></h1><p>Create an account and start making plans.</p></div>
        <form className="auth-form" onSubmit={submit}>
          {error && <div className="notice notice-error">{error}</div>}
          <label className="field-label" htmlFor="name">Your name</label><input className="text-input" id="name" autoComplete="name" required minLength="2" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="What should we call you?" />
          <label className="field-label" htmlFor="email">Email address</label><input className="text-input" id="email" type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" />
          <label className="field-label" htmlFor="password">Password</label><input className="text-input" id="password" type="password" autoComplete="new-password" required minLength="8" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" />
          <button className="button button-coral auth-submit" disabled={busy}>{busy ? 'Creating your account…' : 'Create account'} <span>↗</span></button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
      </section>
    </div>
  );
}
