import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import pool from './db.js';
import { auth, sign } from './auth.js';
import * as svc from './service.js';

const r = Router();
const h = (fn) => (req, res, next) => fn(req, res).catch(next);
const anyUser = auth();
const gestor = auth(['GESTOR']);

r.get('/health', h(async (_q, res) => { await pool.query('SELECT 1'); res.json({ ok: true }); }));

// ---- Público (AC anônimo: totem e painel; nenhum dado pessoal é coletado - LGPD)
r.post('/tickets', rateLimit({ windowMs: 60_000, max: 60 }), h(async (req, res) =>
  res.status(201).json(await svc.emitTicket(req.body.type))));
r.get('/panel', h(async (_q, res) => res.json(await svc.panel())));

// ---- Login (AA / gestor)
r.post('/auth/login', rateLimit({ windowMs: 15 * 60_000, max: 30 }), h(async (req, res) => {
  const { username, password, counter } = req.body;
  const [[u]] = await pool.query('SELECT * FROM users WHERE username=? AND active=1', [username || '']);
  if (!u || !(await bcrypt.compare(password || '', u.password_hash)))
    return res.status(401).json({ error: 'Usuário ou senha inválidos' });
  const user = { id: u.id, name: u.name, role: u.role, counter: Math.min(Math.max(Number(counter) || 1, 1), 99) };
  res.json({ token: sign(user), user });
}));

// ---- Atendente
r.get('/attendant/queue', anyUser, h(async (_q, res) => res.json(await svc.queueCounts())));
r.get('/attendant/current', anyUser, h(async (req, res) => res.json(await svc.current(req.user))));
r.post('/attendant/next', anyUser, h(async (req, res) => res.json(await svc.callNext(req.user))));
r.post('/tickets/:id/:action', anyUser, h(async (req, res) =>
  res.json(await svc.act(req.user, Number(req.params.id), req.params.action))));

// ---- Gestor
r.get('/reports', gestor, h(async (req, res) => {
  const { kind = 'daily', ref } = req.query;
  const ok = kind === 'monthly' ? /^\d{4}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/;
  if (!['daily', 'monthly'].includes(kind) || !ok.test(ref || '')) return res.status(400).json({ error: 'Período inválido' });
  res.json(await svc.report(kind, ref));
}));
r.get('/users', gestor, h(async (_q, res) =>
  res.json((await pool.query('SELECT id,name,username,role,active FROM users ORDER BY id'))[0])));
r.post('/users', gestor, h(async (req, res) => {
  const { name, username, password, role } = req.body;
  if (!name || !username || (password || '').length < 6) return res.status(400).json({ error: 'Informe nome, usuário e senha (mín. 6)' });
  try {
    await pool.query('INSERT INTO users (name,username,password_hash,role) VALUES (?,?,?,?)',
      [name, username, await bcrypt.hash(password, 10), role === 'GESTOR' ? 'GESTOR' : 'ATENDENTE']);
    res.status(201).json({ ok: true });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Usuário já existe' });
    throw e;
  }
}));

export default r;
