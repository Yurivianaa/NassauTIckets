import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { usePolling } from '../hooks/usePolling.js';
import { useAuth } from '../context/AuthContext.jsx';
import { speak } from '../services/speech.js';
import Banner from '../components/Banner.jsx';

const LABEL = { CHAMADA: 'Chamada', CHAMADA_NOVAMENTE: 'Chamada novamente', EM_ATENDIMENTO: 'Em atendimento' };

export default function Attendant() {
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: queue, offline } = usePolling(api.queue, 3000);

  useEffect(() => { api.current().then(setTicket).catch((e) => setError(e.message)); }, []);

  async function run(fn, announce) {
    setBusy(true); setError('');
    try {
      const t = await fn();
      setTicket(['ATENDIDA', 'NAO_COMPARECEU'].includes(t.status) ? null : t);
      if (announce) speak({ code: t.code, type: t.type, counter: t.counter, recall: t.status === 'CHAMADA_NOVAMENTE' });
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  const s = ticket?.status;
  return (
    <section>
      <Banner show={offline}>Servidor indisponível. As ações serão liberadas quando a conexão voltar.</Banner>
      <h1>Guichê {user.counter}</h1>
      <p className="muted">Na fila: Prioritárias {queue?.SP ?? '–'} · Exames {queue?.SE ?? '–'} · Gerais {queue?.SG ?? '–'}</p>
      {error && <p className="error" role="alert">{error}</p>}

      {ticket ? (
        <div className={`now ${ticket.type}`}>
          <p>{LABEL[s]}</p>
          <p className="code">{ticket.code}</p>
        </div>
      ) : <p>Nenhuma senha em atendimento.</p>}

      <div className="actions">
        {!ticket && <button className="primary" disabled={busy || offline} onClick={() => run(api.next, true)}>Chamar próxima</button>}
        {s === 'CHAMADA' && <button disabled={busy} onClick={() => run(() => api.act(ticket.id, 'recall'), true)}>Chamar novamente</button>}
        {(s === 'CHAMADA' || s === 'CHAMADA_NOVAMENTE') && <button className="primary" disabled={busy} onClick={() => run(() => api.act(ticket.id, 'start'))}>Iniciar atendimento</button>}
        {s === 'CHAMADA_NOVAMENTE' && <button className="danger" disabled={busy} onClick={() => run(() => api.act(ticket.id, 'noshow'))}>Não compareceu</button>}
        {s === 'EM_ATENDIMENTO' && <button className="primary" disabled={busy} onClick={() => run(() => api.act(ticket.id, 'finish'))}>Finalizar atendimento</button>}
      </div>
    </section>
  );
}
