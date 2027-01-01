/* Lê o que Daniel cola: JSON do chat (com ``` ou texto em volta) ou uma headline por linha. Puro, sem tela. */
(() => {
  const FUNDOS = ['preto', 'amarelo', 'branco'], MAX = 12;
  const txt = (v, n) => String(v ?? '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
  /** Primeiro objeto ou lista completo dentro de um texto qualquer. */
  function acha(t) {
    for (let i = 0; i < t.length; i++) {
      if (t[i] !== '{' && t[i] !== '[') continue;
      let f = 0, s = false;
      for (let j = i; j < t.length; j++) {
        const c = t[j];
        if (s) { if (c === '\\') j++; else if (c === '"') s = false; continue; }
        if (c === '"') s = true;
        else if (c === '{' || c === '[') f++;
        else if ((c === '}' || c === ']') && --f === 0) {
          const p = t.slice(i, j + 1);
          for (const q of [p, p.replace(/,\s*([}\]])/g, '$1')]) try { const o = JSON.parse(q); if (o && typeof o === 'object' && (o.versoes || o.headlines || Array.isArray(o))) return o; } catch {}
          break;
        }
      }
    }
    return null;
  }
  /** Põe == == em volta do trecho de destaque, se ele existir no texto. */
  function marca(t, d) {
    if (!t || /==/.test(t) || !d) return t;
    const i = t.toLocaleLowerCase('pt').indexOf(String(d).trim().toLocaleLowerCase('pt'));
    return i < 0 ? t : t.slice(0, i) + '==' + t.slice(i, i + String(d).trim().length) + '==' + t.slice(i + String(d).trim().length);
  }
  const limpo = (t) => String(t || '').replace(/==|\*\*/g, '');
  function le(t) {
    t = String(t || '').replace(/^\uFEFF/, '').trim();
    if (!t) throw Error('Cole aqui a resposta do chat ou uma headline por linha.');
    let o = acha(t);
    // teclado e chat de celular trocam as aspas
    if (!o && /[“”]/.test(t)) o = acha(t.replace(/[“”]/g, '"'));
    if (!o) {
      if (/[{}]/.test(t)) throw Error('O JSON veio incompleto. Copie de novo a resposta inteira do chat.');
      o = { versoes: t.split('\n').map((l) => l.replace(/^\s*(?:\d+\s*[.)-]|[-•*])\s*/, '').trim()).filter(Boolean).map((headline) => ({ headline })) };
    }
    const l = Array.isArray(o) ? o : o.versoes || o.headlines;
    if (!Array.isArray(l)) throw Error('Não achei as headlines neste texto.');
    const versoes = l.map((v, k) => {
      if (typeof v === 'string') v = { headline: v };
      const headline = txt(v?.headline || v?.tela || v?.capa, 160);
      if (!headline) return null;
      return {
        n: k + 1, headline: marca(headline, v.destaque || (/==(.+?)==/.exec(v.capa || '') || [])[1]), capa: marca(txt(v.capa, 120) || limpo(headline), v.destaqueCapa || v.destaque),
        fundo: FUNDOS.includes(v.fundo) ? v.fundo : FUNDOS[k % 3], etiqueta: txt(v.etiqueta, 28), complemento: txt(v.complemento, 110),
        itens: (Array.isArray(v.itens) ? v.itens : []).map((x) => txt(x, 90)).filter(Boolean).slice(0, 5), legenda: String(v.legenda || '').trim(), original: v.n ?? k + 1,
      };
    }).filter(Boolean).slice(0, MAX);
    if (!versoes.length) throw Error('Não achei as headlines neste texto.');
    versoes.forEach((v, k) => (v.n = k + 1));
    const m = versoes.findIndex((v) => v.original === o.melhor);
    return { modo: ['falado', 'curto'].includes(o.modo) ? o.modo : null, tema: txt(o.tema, 200), legenda: String(o.legenda || '').trim(), melhor: Math.max(0, m), versoes, cortadas: Math.max(0, l.length - MAX) };
  }
  const P = { le, marca, limpo, FUNDOS, MAX };
  if (typeof module === 'object' && module.exports) module.exports = P; else globalThis.RXPedido = P;
})();
