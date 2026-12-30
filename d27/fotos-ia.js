/* Motor D27: compara foto com descrição, dentro do próprio aparelho.
   Modelo CLIP (OpenAI, licença MIT) pelo Transformers.js (Apache 2.0). Nenhuma foto nem texto sai daqui.
   Recebe {n, texto, urls}; devolve uma nota de semelhança por foto. */
import { env, AutoTokenizer, CLIPTextModelWithProjection, AutoProcessor, CLIPVisionModelWithProjection, RawImage } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0';
env.allowLocalModels = false;
const M = 'Xenova/clip-vit-base-patch32';
let pronto = null; const VISTAS = new Map();
function liga(){
  if (pronto) return pronto;
  const tam = {};
  const progress_callback = p => { if (p.status === 'progress' && p.total > 1e6){ tam[p.file] = [p.loaded, p.total]; const v = Object.values(tam); postMessage({ baixando: v.reduce((a, x) => a + x[0], 0) / 1e6 }); } };
  pronto = Promise.all([
    AutoTokenizer.from_pretrained(M), CLIPTextModelWithProjection.from_pretrained(M, { dtype: 'q8', progress_callback }),
    AutoProcessor.from_pretrained(M), CLIPVisionModelWithProjection.from_pretrained(M, { dtype: 'q8', progress_callback }),
  ]).catch(e => { pronto = null; throw e; });
  return pronto;
}
const norma = v => { let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s) || 1; return Float32Array.from(v, x => x / s); };
const ponto = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
let fila = Promise.resolve();
onmessage = ({ data }) => { fila = fila.then(() => atende(data)); };
async function atende({ n, texto, urls }){
  try{
    const [tok, tm, proc, vm] = await liga();
    const t = norma((await tm(tok(['a photo of ' + texto], { padding: true, truncation: true }))).text_embeds.data);
    const notas = [], vet = [], img = urls.map(() => null); let prox = 0;
    // baixa várias ao mesmo tempo; a comparação é uma por vez
    const chega = urls.map((u, i) => new Promise(ok => { img[i] = ok; }));
    const baixa = async () => { while (prox < urls.length){ const i = prox++; try{ if (VISTAS.has(urls[i])){ img[i](null); continue; } const r = await fetch(urls[i], { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw 0; img[i](await RawImage.fromBlob(await r.blob())); }catch(e){ img[i](null); } } };
    for (let k = 0; k < 8; k++) baixa();
    for (let i = 0; i < urls.length; i++){
      let v = VISTAS.get(urls[i]);
      if (!v) try{ const im = await chega[i]; if (!im) throw 0; v = norma((await vm(await proc(im))).image_embeds.data); if (VISTAS.size > 600) VISTAS.clear(); VISTAS.set(urls[i], v); }catch(e){ v = null; }
      vet.push(v); notas.push(v ? ponto(t, v) : null);
      postMessage({ n, feito: i + 1, total: urls.length });
    }
    // fotos quase iguais: fica só a de nota maior
    const igual = notas.map((a, i) => a != null && notas.some((b, j) => b != null && j !== i && (b > a || (b === a && j < i)) && ponto(vet[i], vet[j]) > 0.965));
    postMessage({ n, notas, igual });
  }catch(e){ postMessage({ n, erro: String(e && e.message || e) }); }
}
