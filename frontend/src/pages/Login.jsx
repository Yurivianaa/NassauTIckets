import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ username: '', password: '', counter: 1 });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try { await login(form); nav('/atendente'); }
    catch (err) { setError(err.message); }
  }

  return (
    <section className="narrow">
      <h1>Entrar</h1>
      <form onSubmit={submit}>
        <label>Usuário<input value={form.username} onChange={set('username')} autoComplete="username" required /></label>
        <label>Senha<input type="password" value={form.password} onChange={set('password')} autoComplete="current-password" required /></label>
        <label>Número do guichê<input type="number" min="1" max="99" value={form.counter} onChange={set('counter')} required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary">Entrar</button>
      </form>
    </section>
  );
}
