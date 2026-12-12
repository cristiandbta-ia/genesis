// Genesis · canal en tiempo real para las salas (Supabase Realtime, mensajes «broadcast»).
// Cliente mínimo del protocolo de Realtime sobre WebSocket, sin librerías.
export async function conectar(tema, alMensaje, alCerrar, datos = null) {
  let cfg = datos;
  if (!cfg) {
    const r = await fetch('/api/config');
    cfg = await r.json().catch(() => ({}));
    if (!r.ok || !cfg.url) throw new Error(cfg.error || 'Las salas en línea no están disponibles.');
  }
  const ws = new WebSocket(`${cfg.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(cfg.clave)}&vsn=1.0.0`);
  const topic = `realtime:${tema}`;
  let ref = 0; const joinRef = '1'; let latido = null; let abierto = false;
  const mandar = (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  await new Promise((listo, falla) => {
    const t = setTimeout(() => falla(new Error('No se pudo conectar a la sala.')), 10000);
    ws.onerror = () => { clearTimeout(t); falla(new Error('No se pudo conectar a la sala.')); };
    ws.onopen = () => mandar({ topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '', enabled: false }, postgres_changes: [], private: false }, access_token: cfg.clave }, ref: joinRef, join_ref: joinRef });
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
      if (!abierto && m.event === 'phx_reply' && m.ref === joinRef) {
        clearTimeout(t);
        if (m.payload && m.payload.status === 'ok') { abierto = true; listo(); } else falla(new Error('La sala no aceptó la conexión.'));
        return;
      }
      if (m.event === 'broadcast' && m.payload) alMensaje(m.payload.event, m.payload.payload || {});
      if (m.event === 'phx_error' || m.event === 'phx_close') { if (alCerrar) alCerrar(); }
    };
  });
  ws.onclose = () => { clearInterval(latido); if (alCerrar) alCerrar(); };
  latido = setInterval(() => mandar({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 25000);
  return {
    enviar(evento, datos) { mandar({ topic, event: 'broadcast', payload: { type: 'broadcast', event: evento, payload: datos }, ref: String(++ref), join_ref: joinRef }); },
    cerrar() { clearInterval(latido); alCerrar = null; try { ws.close(); } catch (_) {} },
  };
}
