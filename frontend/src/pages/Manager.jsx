import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import Table from '../components/Table.jsx';

const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD (local)
const mmss = (s) => `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, '0')}s`;
const NAMES = { SP: 'Prioritária', SG: 'Geral', SE: 'Exames' };

export default function Manager() {
  const [kind, setKind] = useState('daily');
  const [ref, setRef] = useState(today());
  const [rep, setRep] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { setRef(kind === 'daily' ? today() : today().slice(0, 7)); setRep(null); }, [kind]);

  async function load(e) {
    e.preventDefault(); setError('');
    try { setRep(await api.report(kind, ref)); } catch (x) { setError(x.message); }
  }

  const s = rep?.summary;
  return (
    <section>
      <h1>Relatórios</h1>
      <form className="row" onSubmit={load}>
        <label>Tipo
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="daily">Diário</option><option value="monthly">Mensal</option>
          </select>
        </label>
        <label>Período
          <input type={kind === 'daily' ? 'date' : 'month'} value={ref} onChange={(e) => setRef(e.target.value)} required />
        </label>
        <button className="primary">Gerar</button>
        {rep && <button type="button" onClick={() => window.print()}>Imprimir</button>}
      </form>
      {error && <p className="error" role="alert">{error}</p>}

      {s && (
        <>
          <h2>Resumo</h2>
          <p>Emitidas: <b>{s.issued}</b> · Atendidas: <b>{s.attended}</b> · Não compareceram: <b>{s.noShow}</b> ({s.noShowRate}%) · Descartadas: <b>{s.discarded}</b></p>
          <p>Tempo médio de atendimento: <b>{mmss(s.avgServiceSec)}</b> · Tempo médio de espera: <b>{mmss(s.avgWaitSec)}</b></p>
          <Table cols={[['Tipo', (r) => NAMES[r.t]], ['Emitidas', 'issued'], ['Atendidas', 'attended'], ['Tempo médio', (r) => mmss(r.avgServiceSec)]]}
            rows={Object.entries(s.byType).map(([t, v]) => ({ t, ...v }))} />
          <h2>Senhas (detalhado)</h2>
          <Table cols={[['Senha', 'code'], ['Tipo', 'type'], ['Situação', 'status'], ['Emissão', 'issuedAt'], ['Atendimento', 'servedAt'], ['Guichê', 'counter']]} rows={rep.details} />
          <h2>Auditoria</h2>
          <Table cols={[['Atendente', 'attendant'], ['Guichê', 'counter'], ['Senha', 'code'], ['1ª chamada', 'call1At'], ['2ª chamada', 'call2At'], ['Início', 'startAt'], ['Fim', 'endAt']]} rows={rep.audit} />
        </>
      )}
      <Users />
    </section>
  );
}

function Users() {
  const empty = { name: '', username: '', password: '', role: 'ATENDENTE' };
  const [form, setForm] = useState(empty);
  const [users, setUsers] = useState([]);
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const load = () => api.users().then(setUsers).catch(() => {});
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    try { await api.addUser(form); setForm(empty); setMsg('Usuário cadastrado.'); load(); }
    catch (x) { setMsg(x.message); }
  }

  return (
    <>
      <h2>Cadastro de atendentes</h2>
      <form className="row" onSubmit={submit}>
        <label>Nome<input value={form.name} onChange={set('name')} required /></label>
        <label>Usuário<input value={form.username} onChange={set('username')} required /></label>
        <label>Senha<input type="password" minLength="6" value={form.password} onChange={set('password')} required /></label>
        <label>Perfil
          <select value={form.role} onChange={set('role')}><option value="ATENDENTE">Atendente</option><option value="GESTOR">Gestor</option></select>
        </label>
        <button className="primary">Cadastrar</button>
      </form>
      {msg && <p role="status">{msg}</p>}
      <Table cols={[['Nome', 'name'], ['Usuário', 'username'], ['Perfil', 'role']]} rows={users} />
    </>
  );
}
