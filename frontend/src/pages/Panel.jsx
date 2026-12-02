import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { usePolling } from '../hooks/usePolling.js';
import { speak } from '../services/speech.js';
import Banner from '../components/Banner.jsx';

const cached = () => JSON.parse(localStorage.getItem('panel-cache') || 'null');

export default function Panel() {
  const { data, offline } = usePolling(api.panel, 2500);
  const [audio, setAudio] = useState(false);
  const lastKey = useRef(null);
  // Se o backend cair, o painel continua mostrando a última informação conhecida
  const calls = data ?? cached()?.calls ?? [];
  const since = cached()?.at;

  useEffect(() => {
    if (!data) return;
    localStorage.setItem('panel-cache', JSON.stringify({ calls: data, at: new Date().toLocaleTimeString('pt-BR') }));
    const top = data[0];
    if (!top) return;
    if (lastKey.current !== null && lastKey.current !== top.callKey && audio) speak(top);
    lastKey.current = top.callKey;
  }, [data, audio]);

  const [top, ...rest] = calls;
  return (
    <section>
      <Banner show={offline}>Conexão instável. Exibindo as últimas chamadas conhecidas{since ? ` (${since})` : ''}. Em caso de dúvida, procure a recepção.</Banner>
      <div className="row">
        <h1>Painel de chamadas</h1>
        <button onClick={() => setAudio((a) => !a)} aria-pressed={audio}>{audio ? 'Áudio ligado' : 'Ativar áudio'}</button>
      </div>
      <div aria-live="polite">
        {top ? (
          <div className={`now ${top.type}`}>
            {top.recall && <p className="last">Última chamada</p>}
            <p className="code">{top.code}</p>
            <p className="counter">Guichê {top.counter}</p>
          </div>
        ) : <p className="muted">Nenhuma senha chamada ainda.</p>}
      </div>
      {rest.length > 0 && (
        <>
          <h2>Chamadas anteriores</h2>
          <ul className="history">
            {rest.map((c) => <li key={c.callKey}><span className="mono">{c.code}</span><span>Guichê {c.counter}</span></li>)}
          </ul>
        </>
      )}
    </section>
  );
}
