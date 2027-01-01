/* Headline que aparece no vídeo e capa com a cara dos carrosséis. Desenha em 1080 x 1920. */
(() => {
  const W = 1080, H = 1920, MX = 108, CW = 864, IMG = {}, { limpo } = RXPedido, D = D27M;
  const TEMA = { preto: 'escuro', branco: 'claro', amarelo: 'amarelo' };
  const pega = (n, ext) => new Promise((r) => { const i = new Image(); i.onload = () => ((IMG[n] = i), r()); i.onerror = () => r(); i.src = `assets/${n}.${ext}`; });
  const serifa = async () => { try { const f = new FontFace('SERIFA', 'url(assets/serifa-500.woff2)', { weight: '500' }); await f.load(); document.fonts.add(f); } catch {} };
  const pronto = Promise.all([D.carregaFontes(), serifa(), pega('bg-escuro', 'webp'), pega('bg-claro', 'webp'), pega('bg-amarelo', 'webp'), pega('perfil-p-claro', 'png'), pega('perfil-p-escuro', 'png'), pega('avatar', 'png')]);
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* Lugar livre dos botões do Instagram: em cima começa em 230, embaixo termina em 1480. */
  const TOPO = 230, PE = 1480;
  /** Devolve { im, w, h, y, chave } para colar em cima do vídeo. rosto = { y, t } em pixels da tela. */
  function headline(v, { estilo = 'd27', lugar = 'auto', rosto = null, divisa = 0 }) {
    if (estilo === 'branca') return poe(branca(v), { lugar, rosto, divisa, sobra: 0 });
    const c = tela(W, 1400), x = c.getContext('2d'), curto = estilo === 'preta', m = curto ? 96 : 84, w = curto ? 800 : 880, pad = curto ? 34 : 0;
    const st = curto
      ? { fam: 'BSC2', wn: 700, wb: 700, tudoB: true, ls: -0.005, lh: 1.18, s: 64, min: 44, par: 0.4, cor: '#fff', corB: '#fff', grad: D.AMARELO }
      : { ...D.E.tituloCaps(100), lh: 0.98, min: 66, cor: '#fff', corB: '#fff', grad: D.AMARELO };
    const si = { fam: 'BSC2', wn: 400, wb: 700, ls: 0, lh: 1.24, s: 44, min: 34, par: 0.4, cor: '#fff', corB: '#fff', grad: D.AMARELO };
    const itens = curto ? v.itens.map((t, k) => `**${k + 1}.** ${t}`).join('\n') : '', h1 = D.bloco(null, v.headline, 0, 0, w, st, 520), h2 = itens ? D.bloco(null, itens, 0, 0, w, si, 560) : { h: 0 }, vao = itens ? 22 : 0;
    const miolo = h1.h + vao + h2.h, h = Math.ceil(miolo + (curto ? pad * 2 : 200)), y0 = curto ? pad : 100;
    if (curto) { x.fillStyle = 'rgba(8,8,9,.74)'; D.rr(x, m - pad, 0, w + pad * 2, h, 26); x.fill(); }
    else { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.24, 'rgba(0,0,0,.6)'); g.addColorStop(0.76, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, h); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 16; x.shadowOffsetY = 3; }
    D.bloco(x, v.headline, m, y0, w, st, 520);
    if (itens) D.bloco(x, itens, m, y0 + h1.h + vao, w, si, 560);
    const im = tela(W, h); im.getContext('2d').drawImage(c, 0, 0);
    return poe(im, { lugar, rosto, divisa, sobra: curto ? 0 : 100 });
  }
  /** Caixa branca com letra preta e serifada, centralizada, do tamanho do texto: o modelo dos vídeos curtos da Kathy Bartz. */
  function branca(v) {
    const c = tela(W, 1400), x = c.getContext('2d'), st = { fam: 'SERIFA', wn: 500, wb: 500, tudoB: true, ls: -0.01, lh: 1.19, s: 60, min: 44, par: 0.35, cor: '#111', corB: '#111', grad: ['#111', '#111'], al: 'c' }, w = 780, t = limpo(v.headline), h1 = D.bloco(null, t, 0, 0, w, st, 520);
    const si = { ...st, s: 48, min: 36, al: 'l', lh: 1.22 }, itens = v.itens.map((q, k) => `${k + 1}. ${limpo(q)}`).join('\n'), h2 = itens ? D.bloco(null, itens, 0, 0, w, si, 620) : { h: 0 }, vao = itens ? 20 : 0, h = Math.ceil(h1.h + vao + h2.h + 52);
    D.bloco(x, t, 150, 24, w, st, 520); if (itens) D.bloco(x, itens, 150, 24 + h1.h + vao, w, si, 620);
    // largura de verdade do texto
    const d = x.getImageData(0, 0, W, h).data; let a = W, b = 0; for (let j = 0; j < h; j += 3) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 40) { if (i < a) a = i; if (i > b) b = i; }
    const r = tela(W, h), y = r.getContext('2d'), L = a; y.fillStyle = '#fff'; D.rr(y, L - 34, 0, b - L + 68, h, 8); y.fill(); y.drawImage(c, 0, 0); return r;
  }
  function poe(im, { lugar, rosto, divisa, sobra }) {
    const h = im.height, cima = TOPO - sobra, baixo = PE - h + sobra;
    let l = lugar;
    if (divisa && l === 'auto') return { im, w: W, h, y: Math.round(H * divisa - h / 2), chave: crypto.randomUUID() };
    if (l === 'auto') { const bate = rosto ? Math.max(0, Math.min(cima + h, rosto.y + rosto.t * 0.72) - Math.max(cima, rosto.y - rosto.t * 0.72)) : 0; l = bate > 24 ? 'baixo' : 'cima'; }
    const y = Math.round(l === 'cima' ? cima : l === 'baixo' ? baixo : (H - h) / 2);
    return { im, w: W, h, y, chave: crypto.randomUUID() };
  }

  /** quadro = { im, w, h, rosto }. Texto e rosto ficam entre 420 e 1500, o corte 1:1. O nome fica logo acima e aparece no corte 3:4 (240 a 1680). */
  function capa(v, quadro) {
    const c = tela(W, H), x = c.getContext('2d'), tema = TEMA[v.fundo] || 'escuro', T = D.COR[tema], env = { W, H, IMG, foto: () => null }, am = tema === 'amarelo', g = am ? ['#1A1006', '#1A1006'] : T.claro ? D.AMARELO_CLARO : D.AMARELO;
    D.efeito(tema === 'escuro' ? 'vidro' : '');
    D.fundo(x, env, tema);
    D.perfil(x, env, MX, 318, am ? 'claro' : tema, am ? { cor: '#1A1006' } : {});
    let y = 452;
    if (v.etiqueta) y += D.etiqueta(x, MX, y, v.etiqueta, 50, am ? { cor: '#17130C', tx: '#FFB21D' } : {}) + 16;
    // no amarelo o destaque não pode ser amarelo: vira uma tarja escura
    const st = { ...D.E.tituloCaps(108), lh: 0.95, min: 66, cor: T.tx, corB: T.txB, grad: g }, cabe = v.complemento ? 300 : 350, t = D.bloco(x, v.capa, MX, y, CW, st, cabe);
    y += t.h + 14;
    if (v.complemento) y += D.bloco(x, v.complemento, MX, y, 800, { ...D.E.corpo(40), lh: 1.28, cor: D.suave(T), corB: T.txB, grad: D.ambar(T) }, 104).h + 4;
    D.efeito('');
    const fy = Math.min(1040, Math.max(y + 26, 800)), fh = H - fy;
    x.save(); D.rr(x, MX, fy, CW, fh + 60, 28); x.clip();
    if (quadro) {
      const { im, w, h, rosto } = quadro, vis = 1500 - fy, k0 = Math.max(CW / w, fh / h);
      // o rosto fica com cerca de 46% da parte que aparece no quadrado
      const k = rosto ? Math.max(k0, Math.min(k0 * 1.9, (vis * 0.46) / rosto.t)) : k0, dw = w * k, dh = h * k;
      const lim = (p, min) => Math.min(0, Math.max(min, p)), px = lim(CW / 2 - (rosto ? rosto.x : w / 2) * k, CW - dw), py = lim(vis * 0.52 - (rosto ? rosto.y : h * 0.42) * k, fh - dh);
      x.imageSmoothingQuality = 'high'; x.drawImage(im, MX + px, fy + py, dw, dh);
    } else { x.fillStyle = T.ph; x.fillRect(MX, fy, CW, fh); }
    x.restore();
    return c;
  }
  window.RXArte = { pronto, headline, capa, limpo, W, H };
})();
