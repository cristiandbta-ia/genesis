// BitQuest · minero dentro de un Worker: busca un nonce cuyo hash empiece con tantos ceros.
// Recibe { semilla, direccion, ceros, inicio, paso } y prueba inicio, inicio + paso, inicio + 2·paso…
// Avisa cada tanto cuántos intentos lleva y el último hash; al encontrarlo manda { nonce, prueba }.
import { shaPalabras, shaHex, cumple, textoPrueba } from './bq-sha.js';

let corriendo = false;
self.onmessage = (ev) => {
  const m = ev.data || {};
  if (m.parar) { corriendo = false; return; }
  corriendo = true;
  const { semilla, direccion, ceros, inicio = 0, paso = 1 } = m;
  let nonce = inicio; let intentos = 0;
  const tanda = () => {
    if (!corriendo) return;
    const fin = intentos + 20000;
    while (intentos < fin) {
      const texto = textoPrueba(semilla, direccion, ceros, nonce);
      if (cumple(shaPalabras(texto), ceros)) {
        corriendo = false;
        self.postMessage({ hallado: true, nonce: String(nonce), prueba: shaHex(texto), intentos: intentos + 1 });
        return;
      }
      nonce += paso; intentos += 1;
    }
    self.postMessage({ intentos, ultimo: shaHex(textoPrueba(semilla, direccion, ceros, nonce)) });
    setTimeout(tanda, 0);
  };
  tanda();
};
