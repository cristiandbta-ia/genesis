// Íconos de línea para seguir, avisos y reportar. Mismo trazo que los botones del Perfil.
const dibujo = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const PERSONA = '<circle cx="9.500" cy="7.500" r="4"/><path d="M2.500 20.500c0-4.200 3-6.800 7-6.800s7 2.600 7 6.800"/>';
export const ICONO_SEGUIR = dibujo(`${PERSONA}<path d="M19 6v7M15.500 9.500h7"/>`);
export const ICONO_SIGUIENDO = dibujo(`${PERSONA}<path d="M15.500 10l2.500 2.500 4.500-5.500"/>`);
export const ICONO_BANDERA = dibujo('<path d="M5 21.500V3.500M5 4.500c4-2.500 8 2.500 13.500 0v9.500c-5.500 2.500-9.500-2.500-13.500 0"/>');
export const ICONO_CAMPANA = dibujo('<path d="M12 3.200c-3.700 0-6 2.700-6 6.300 0 5-2.300 6.300-2.300 8h16.600c0-1.700-2.300-3-2.300-8 0-3.600-2.300-6.300-6-6.300ZM9.700 20.500c.5.800 1.300 1.200 2.300 1.200s1.800-.4 2.300-1.200"/>');
export const ICONOS_REDES = {
  instagram: dibujo('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M16.8 7.2h.01"/>'),
  youtube: dibujo('<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.3 9.3v5.4l4.7-2.7Z"/>'),
};
export const conIcono = (nodo, icono, texto) => { nodo.innerHTML = icono; const t = document.createElement('span'); t.textContent = texto; nodo.append(t); return nodo; };
