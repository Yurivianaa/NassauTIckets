import { useEffect, useState } from 'react';

// Executa fn a cada `ms`. Em caso de falha mantém o último dado e marca offline.
export function usePolling(fn, ms = 3000) {
  const [data, setData] = useState(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const d = await fn();
        if (alive) { setData(d); setOffline(false); }
      } catch {
        if (alive) setOffline(true);
      }
    };
    tick();
    const id = setInterval(tick, ms);
    return () => { alive = false; clearInterval(id); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, offline, setData };
}
