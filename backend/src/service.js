import pool from './db.js';

export const TYPES = { SP: 'Prioritária', SG: 'Geral', SE: 'Exames' };
const err = (status, message) => Object.assign(new Error(message), { status });

async function tx(fn) {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const r = await fn(c);
    await c.commit();
    return r;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}

// Expediente 07h–17h (fuso de Recife). Só é exigido se ENFORCE_HOURS=true.
function checkOffice() {
  if (process.env.ENFORCE_HOURS !== 'true') return;
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'America/Recife' }).format(new Date())) % 24;
  if (h < 7 || h >= 17) throw err(403, 'Fora do expediente (07h às 17h)');
}

const getTicket = async (c, id) => (await c.query('SELECT * FROM tickets WHERE id=?', [id]))[0][0];

// AC: emite senha. A trava em queue_state garante sequência única sem corrida.
export async function emitTicket(type) {
  if (!TYPES[type]) throw err(400, 'Tipo de senha inválido');
  checkOffice();
  return tx(async (c) => {
    await c.query('SELECT id FROM queue_state WHERE id=1 FOR UPDATE');
    const [[r]] = await c.query(
      "SELECT COALESCE(MAX(seq),0)+1 AS n, DATE_FORMAT(CURDATE(),'%y%m%d') AS d FROM tickets WHERE service_date=CURDATE() AND type=?",
      [type]
    );
    const code = `${r.d}-${type}${String(r.n).padStart(3, '0')}`;
    const [ins] = await c.query(
      "INSERT INTO tickets (code,type,seq,status,service_date,issued_at) VALUES (?,?,?,'EMITIDA',CURDATE(),NOW())",
      [code, type, r.n]
    );
    await c.query("UPDATE tickets SET status='AGUARDANDO' WHERE id=?", [ins.insertId]);
    return { id: ins.insertId, code, type, status: 'AGUARDANDO' };
  });
}

// AA: chama a próxima senha.
// Regra: [SP] -> [SE|SG] -> [SP] -> [SE|SG]; se uma fila estiver vazia, cai para a próxima da ordem.
// CONCORRÊNCIA: SELECT ... FOR UPDATE na linha de queue_state serializa as chamadas simultâneas;
// o 2º atendente só prossegue após o commit do 1º e já enxerga a senha como CHAMADA.
export async function callNext(user) {
  checkOffice();
  return tx(async (c) => {
    const [[st]] = await c.query('SELECT * FROM queue_state WHERE id=1 FOR UPDATE');
    const [[open]] = await c.query(
      "SELECT id FROM tickets WHERE attendant_id=? AND status IN ('CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO') LIMIT 1",
      [user.id]
    );
    if (open) throw err(409, 'Finalize o atendimento atual antes de chamar outra senha');

    const [waiting] = await c.query(
      "SELECT DISTINCT type FROM tickets WHERE service_date=CURDATE() AND status='AGUARDANDO'"
    );
    const has = (t) => waiting.some((w) => w.type === t);
    const pref = st.last_nonsp === 'SE' ? 'SG' : 'SE'; // alterna SE e SG
    const other = pref === 'SE' ? 'SG' : 'SE';
    const order = st.last_type === 'SP' ? [pref, other, 'SP'] : ['SP', pref, other];
    const type = order.find(has);
    if (!type) throw err(404, 'Não há senhas aguardando');

    const [[t]] = await c.query(
      "SELECT id FROM tickets WHERE service_date=CURDATE() AND status='AGUARDANDO' AND type=? ORDER BY seq LIMIT 1",
      [type]
    );
    await c.query(
      "UPDATE tickets SET status='CHAMADA', call1_at=NOW(), last_call_at=NOW(3), attendant_id=?, counter=? WHERE id=?",
      [user.id, user.counter, t.id]
    );
    await c.query('UPDATE queue_state SET last_type=?, last_nonsp=? WHERE id=1', [type, type === 'SP' ? st.last_nonsp : type]);
    return getTicket(c, t.id);
  });
}

// Máquina de estados das senhas
const ACTIONS = {
  recall: { from: ['CHAMADA'], set: "status='CHAMADA_NOVAMENTE', call2_at=NOW(), last_call_at=NOW(3)" },
  start: { from: ['CHAMADA', 'CHAMADA_NOVAMENTE'], set: "status='EM_ATENDIMENTO', start_at=NOW()" },
  finish: { from: ['EM_ATENDIMENTO'], set: "status='ATENDIDA', end_at=NOW()" },
  noshow: { from: ['CHAMADA_NOVAMENTE'], set: "status='NAO_COMPARECEU', end_at=NOW()" }, // só após 2 chamadas
};

export async function act(user, id, action) {
  const a = ACTIONS[action];
  if (!a) throw err(400, 'Ação inválida');
  return tx(async (c) => {
    const [[t]] = await c.query('SELECT * FROM tickets WHERE id=? FOR UPDATE', [id]);
    if (!t) throw err(404, 'Senha não encontrada');
    if (t.attendant_id !== user.id) throw err(403, 'Senha em atendimento por outro atendente');
    if (!a.from.includes(t.status)) throw err(409, `Transição inválida a partir de ${t.status}`);
    await c.query(`UPDATE tickets SET ${a.set} WHERE id=?`, [id]);
    return getTicket(c, id);
  });
}

export async function current(user) {
  const [[t]] = await pool.query(
    "SELECT * FROM tickets WHERE attendant_id=? AND status IN ('CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO') LIMIT 1",
    [user.id]
  );
  return t || null;
}

export async function queueCounts() {
  const [rows] = await pool.query(
    "SELECT type, COUNT(*) n FROM tickets WHERE service_date=CURDATE() AND status='AGUARDANDO' GROUP BY type"
  );
  const out = { SP: 0, SG: 0, SE: 0 };
  rows.forEach((r) => (out[r.type] = r.n));
  return out;
}

// Painel: 5 últimas chamadas (nunca expõe a próxima senha)
export async function panel() {
  const [rows] = await pool.query(
    `SELECT code, type, counter, status = 'CHAMADA_NOVAMENTE' AS recall, last_call_at,
            CONCAT(code, '@', last_call_at) AS callKey
       FROM tickets WHERE service_date=CURDATE() AND last_call_at IS NOT NULL
      ORDER BY last_call_at DESC, id DESC LIMIT 5`
  );
  return rows.map((r) => ({ ...r, recall: !!r.recall }));
}

// Fim do expediente / dia anterior: senhas que sobraram são descartadas
export async function discardExpired() {
  const enforce = process.env.ENFORCE_HOURS === 'true';
  await pool.query(
    `UPDATE tickets SET status='DESCARTADA', end_at=NOW()
      WHERE status IN ('EMITIDA','AGUARDANDO')
        AND (service_date < CURDATE() OR (? AND HOUR(NOW()) >= 17))`,
    [enforce]
  );
}

// Relatórios diário (ref=YYYY-MM-DD) e mensal (ref=YYYY-MM)
export async function report(kind, ref) {
  const monthly = kind === 'monthly';
  const [rows] = await pool.query(
    `SELECT t.code, t.type, t.status, t.issued_at, t.call1_at, t.call2_at, t.start_at, t.end_at, t.counter,
            t.attendant_id, u.name AS attendant,
            TIMESTAMPDIFF(SECOND, t.start_at, t.end_at) AS svc,
            TIMESTAMPDIFF(SECOND, t.issued_at, t.call1_at) AS wait
       FROM tickets t LEFT JOIN users u ON u.id=t.attendant_id
      WHERE ${monthly ? "DATE_FORMAT(t.service_date,'%Y-%m')=?" : 't.service_date=?'}
      ORDER BY t.issued_at, t.id`,
    [ref]
  );
  const done = rows.filter((r) => r.status === 'ATENDIDA');
  const avg = (a, k) => (a.length ? Math.round(a.reduce((s, r) => s + (r[k] || 0), 0) / a.length) : 0);
  const byType = {};
  for (const t of Object.keys(TYPES)) {
    const d = done.filter((r) => r.type === t);
    byType[t] = { issued: rows.filter((r) => r.type === t).length, attended: d.length, avgServiceSec: avg(d, 'svc') };
  }
  const noShow = rows.filter((r) => r.status === 'NAO_COMPARECEU').length;
  return {
    kind, ref,
    summary: {
      issued: rows.length, attended: done.length, noShow,
      discarded: rows.filter((r) => r.status === 'DESCARTADA').length,
      noShowRate: rows.length ? +((noShow / rows.length) * 100).toFixed(1) : 0,
      avgServiceSec: avg(done, 'svc'), avgWaitSec: avg(rows.filter((r) => r.call1_at), 'wait'),
      byType,
    },
    details: rows.map((r) => ({
      code: r.code, type: r.type, status: r.status, issuedAt: r.issued_at,
      servedAt: r.status === 'ATENDIDA' ? r.start_at : null,
      counter: r.status === 'ATENDIDA' ? r.counter : null,
    })),
    audit: rows.filter((r) => r.attendant_id).map((r) => ({
      attendant: r.attendant, counter: r.counter, code: r.code,
      call1At: r.call1_at, call2At: r.call2_at, startAt: r.start_at, endAt: r.end_at, status: r.status,
    })),
  };
}
