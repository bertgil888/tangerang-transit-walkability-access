'use client';
import { useEffect, useRef, useState } from 'react';
import { APP_HTML } from './markup';

export default function TransitMap() {
  const started = useRef(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return; // guards React strict-mode double effects
    started.current = true;
    (async () => {
      try {
        const [a, b] = await Promise.all([fetch('/api/map'), fetch('/api/summary')]);
        if (!a.ok || !b.ok) throw new Error('The data API returned an error (' + a.status + '/' + b.status + ')');
        const [D, S] = await Promise.all([a.json(), b.json()]);
        const { initMap } = await import('./initMap');
        initMap(D, S);
      } catch (e: any) {
        setErr(e?.message ?? 'Could not load map data');
      }
    })();
  }, []);

  return (
    <>
      <div className="app" dangerouslySetInnerHTML={{ __html: APP_HTML }} />
      {err && <div className="err" role="alert">{err}</div>}
    </>
  );
}
