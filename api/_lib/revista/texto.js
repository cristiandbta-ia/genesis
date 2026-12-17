// Revista · texto seguro. Todo lo que escriben las personas se escapa; el formato es un Markdown mínimo:
//   ## Subtítulo · ### Pregunta (entrevistas) · > Cita · - Lista · ```prompt … ``` (bloque para copiar)
//   **negrita** · *cursiva* · `código` · [texto](https://enlace)
export const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function enlaceSeguro(v) {
  try { const u = new URL(String(v || '').trim()); return u.protocol === 'https:' ? u.toString() : ''; } catch { return ''; }
}

// Solo videos de YouTube (tráiler, demo o video promocional): la revista no enlaza a tiendas ni a donde jugar juegos externos.
export function enlaceYouTube(v) {
  const u = enlaceSeguro(v); if (!u) return '';
  const h = new URL(u).hostname.replace(/^(www|m)\./, '');
  return h === 'youtube.com' || h === 'youtu.be' ? u : '';
}

export function slugDe(titulo) {
  return String(titulo || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/g, '') || 'articulo';
}

// Texto en línea: primero se escapa todo, luego se aplican las marcas sobre el texto ya escapado.
export function enLinea(t) {
  const partes = [];
  // Código y enlaces se apartan antes para que las otras marcas no los toquen.
  let s = String(t || '').replace(/`([^`]+)`/g, (_, c) => { partes.push(`<code>${esc(c)}</code>`); return `\u0000${partes.length - 1}\u0000`; });
  s = s.replace(/\[([^\]]{1,200})\]\(([^)\s]{1,400})\)/g, (_, txt, url) => {
    const u = enlaceSeguro(url);
    partes.push(u ? `<a href="${esc(u)}" rel="noopener nofollow" target="_blank">${esc(txt)}</a>` : esc(txt));
    return `\u0000${partes.length - 1}\u0000`;
  });
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => partes[Number(i)]);
}

// Bloques. Devuelve { html, parrafos } para poder poner un anuncio después del tercer párrafo.
export function bloques(md) {
  const lineas = String(md || '').replace(/\r/g, '').split('\n');
  const salida = []; let i = 0;
  while (i < lineas.length) {
    const l = lineas[i];
    if (!l.trim()) { i += 1; continue; }
    const cerca = /^```\s*([a-z]*)\s*$/i.exec(l.trim());
    if (cerca) {
      const tipo = cerca[1].toLowerCase(); const dentro = []; i += 1;
      while (i < lineas.length && lineas[i].trim() !== '```') { dentro.push(lineas[i]); i += 1; }
      i += 1;
      const texto = dentro.join('\n');
      if (tipo === 'prompt') salida.push({ tipo: 'prompt', html: `<figure class="rv-prompt"><figcaption>Prompt para copiar</figcaption><pre>${esc(texto)}</pre><button class="rv-copiar" type="button">Copiar</button></figure>` });
      else salida.push({ tipo: 'codigo', html: `<pre class="rv-codigo"><code>${esc(texto)}</code></pre>` });
      continue;
    }
    if (/^###\s+/.test(l)) { salida.push({ tipo: 'h3', html: `<h3>${enLinea(l.replace(/^###\s+/, ''))}</h3>` }); i += 1; continue; }
    if (/^##\s+/.test(l)) { salida.push({ tipo: 'h2', html: `<h2>${enLinea(l.replace(/^##\s+/, ''))}</h2>` }); i += 1; continue; }
    if (/^>\s?/.test(l)) {
      const c = []; while (i < lineas.length && /^>\s?/.test(lineas[i])) { c.push(lineas[i].replace(/^>\s?/, '')); i += 1; }
      salida.push({ tipo: 'cita', html: `<blockquote>${enLinea(c.join(' '))}</blockquote>` }); continue;
    }
    if (/^[-*]\s+/.test(l)) {
      const c = []; while (i < lineas.length && /^[-*]\s+/.test(lineas[i])) { c.push(`<li>${enLinea(lineas[i].replace(/^[-*]\s+/, ''))}</li>`); i += 1; }
      salida.push({ tipo: 'lista', html: `<ul>${c.join('')}</ul>` }); continue;
    }
    if (/^\d+[.)]\s+/.test(l)) {
      const c = []; while (i < lineas.length && /^\d+[.)]\s+/.test(lineas[i])) { c.push(`<li>${enLinea(lineas[i].replace(/^\d+[.)]\s+/, ''))}</li>`); i += 1; }
      salida.push({ tipo: 'lista', html: `<ol>${c.join('')}</ol>` }); continue;
    }
    const p = []; while (i < lineas.length && lineas[i].trim() && !/^(#{2,3}\s|>|[-*]\s|\d+[.)]\s|```)/.test(lineas[i])) { p.push(lineas[i].trim()); i += 1; }
    salida.push({ tipo: 'p', html: `<p>${enLinea(p.join(' '))}</p>` });
  }
  return salida;
}

export const textoPlano = (md) => String(md || '').replace(/```[\s\S]*?```/g, ' ').replace(/[#>*`_[\]()-]/g, ' ').replace(/\s+/g, ' ').trim();
export const minutosDeLectura = (md) => Math.max(1, Math.round(textoPlano(md).split(' ').length / 200));
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLarga = (iso) => { const [a, m, d] = String(iso || '').slice(0, 10).split('-').map(Number); return a ? `${d} de ${MESES[m - 1]} de ${a}` : ''; };
