import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

const OPTIONS = [
  { type: 'SP', label: 'Prioritária', hint: 'Idosos, gestantes, PCD' },
  { type: 'SG', label: 'Atendimento geral', hint: 'Coleta e demais serviços' },
  { type: 'SE', label: 'Retirada de exames', hint: 'Resultados prontos' },
];

export default function Totem() {
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ticket) return;
    const id = setTimeout(() => setTicket(null), 10000); // volta ao início sozinho
    return () => clearTimeout(id);
  }, [ticket]);

  async function emit(type) {
    setBusy(true); setError('');
    try { setTicket(await api.emit(type)); }
    catch (e) { setError(e.offline ? 'Sistema indisponível. Procure a recepção.' : e.message); }
    finally { setBusy(false); }
  }

  if (ticket) return (
    <section className="center" aria-live="assertive">
      <p>Sua senha</p>
      <p className="code">{ticket.code}</p>
      <p className="muted">Acompanhe a chamada no painel e dirija-se ao guichê indicado.</p>
    </section>
  );

  return (
    <section>
      <h1>Qual atendimento você precisa?</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="grid3">
        {OPTIONS.map((o) => (
          <button key={o.type} className={`big ${o.type}`} disabled={busy} onClick={() => emit(o.type)}>
            <span>{o.label}</span><small>{o.hint}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
