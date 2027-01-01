(() => {
  const M = RXMotor, A = RXArte, P = RXPedido, $ = (s) => document.querySelector(s), esc = (t) => String(t).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
  const PADRAO = { modo: 'falado', lugar: 'auto', tempo: 4, nivel: 'normal', fundo: 'alterna', capas: 'uma', quadro: 'encher', cor: 'natural', estilo: 'd27', estiloCurto: 'branca', posicao: 'cima', comeca: 'dividida', depois: 'cheia', volume: 0.12 };
  const react = () => conf.modo === 'react';
  let conf = { ...PADRAO }; try { conf = { ...conf, ...JSON.parse(localStorage.reactexReels || '{}') }; } catch {}
  const guarda = () => { try { localStorage.reactexReels = JSON.stringify(conf); } catch {} };
  let mat = null, marcas = [], ponto = 0, vEu = null, vMat = null;
  let vid = null, som = null, vol = null, ganho = 1, quadros = [], qual = 0, pedido = null, feito = null, aberta = -1, vez = 0, ocupado = false;
  const diz = (id, t, erro) => { const e = $(id); e.textContent = t; e.classList.toggle('erro', !!erro); };
  const segs = (t) => (t < 60 ? `${Math.round(t)} s` : `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`);
  const trechos = () => (conf.modo !== 'curto' && vol ? M.achaFala(vol, vid.dur, conf.nivel) : [{ a: 0, b: vid.dur }]);
  const duracao = () => trechos().reduce((s, t) => s + t.b - t.a, 0);

  /* ---------- opções ---------- */
  const OPC = [
    ['tempo', 'Headline na tela', [[3, '3 s'], [4, '4 s'], [6, '6 s'], [0, 'O vídeo todo']], () => conf.modo !== 'curto'],
    ['posicao', 'O vídeo comentado fica', [['cima', 'Em cima'], ['baixo', 'Embaixo']], () => react()],
    ['comeca', 'O vídeo começa', [['dividida', 'Dividido'], ['cheia', 'Você em tela inteira']], () => react()],
    ['depois', 'Quando o vídeo comentado acabar', [['cheia', 'Você em tela inteira'], ['repete', 'Repete e continua dividido']], () => react() && mat?.dur],
    ['volume', 'Som do vídeo comentado', [[0, 'Mudo'], [0.12, 'Baixinho'], [0.4, 'Alto']], () => react() && mat?.som],
    ['estilo', 'Letra da headline', [['d27', 'Dos carrosséis'], ['branca', 'Caixa branca'], ['preta', 'Caixa preta']], () => conf.modo !== 'curto'],
    ['estiloCurto', 'Letra da headline', [['branca', 'Caixa branca'], ['preta', 'Caixa preta'], ['d27', 'Dos carrosséis']], () => conf.modo === 'curto'],
    ['lugar', 'Lugar da headline', [['auto', 'Automático'], ['cima', 'Em cima'], ['meio', 'No meio'], ['baixo', 'Embaixo']], () => 1, 'O automático desvia do rosto.'],
    ['nivel', 'Cortar silêncios', [['leve', 'Leve'], ['normal', 'Normal'], ['forte', 'Forte'], ['nao', 'Não']], () => conf.modo !== 'curto' && vol],
    ['fundo', 'Fundo das capas', [['alterna', 'Alternar'], ['preto', 'Preto', '#111'], ['amarelo', 'Amarelo', '#ffb21d'], ['branco', 'Branco', '#f3f3f2']], () => 1],
    ['capas', 'Capas', [['uma', 'Uma por headline'], ['mesma', 'A mesma em todas']], () => 1, 'A mesma usa a headline mais forte, que é a primeira.'],
    ['quadro', 'Imagem', [['encher', 'Encher a tela'], ['inteiro', 'Mostrar inteira']], () => vid && !react() && vid.w / vid.h > 0.6],
    ['cor', 'Cor e luz', [['natural', 'Como gravou'], ['cinema', 'Cinema']], () => conf.quadro === 'encher'],
  ];
  function pintaOpcoes() {
    $('#opcoes').innerHTML = OPC.filter((o) => o[3]()).map(([k, t, l, , s]) => `<div class="op"><span>${t}</span><div class="sg">${l.map(([v, n, c]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(conf[k]) === String(v)}">${c ? `<i style="background:${c}"></i>` : ''}${n}</button>`).join('')}</div>${s ? `<small>${s}</small>` : ''}</div>`).join('');
  }
  $('#opcoes').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; conf[k] = ['tempo', 'volume'].includes(k) ? +b.dataset.v : b.dataset.v; if (k === 'fundo' && pedido) pedido.versoes.forEach((v, i) => (v.fundo = conf.fundo === 'alterna' ? P.FUNDOS[i % 3] : conf.fundo)); guarda(); mudou(); };

  /* ---------- modo ---------- */
  function pintaModo() {
    const c = conf.modo === 'curto'; $('#sMat').hidden = !react();
    document.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.modo === conf.modo));
    $('#dicaModo').textContent = react() ? 'Você comenta um vídeo ou print. A tela fica dividida e volta para você em tela inteira quando quiser.' : c ? 'Cena de 8 a 10 segundos, com o texto na tela o tempo todo. No estilo da Kathy Bartz.' : 'Só você, em tela inteira do início ao fim. Corta os silêncios e mostra a headline no começo. Ganchos da Bárbara Torres e do Penoni.';
    $('#rotDesc').textContent = c ? 'O que acontece no vídeo, em uma linha' : 'O roteiro que você leu, ou o assunto em uma linha';
    $('#desc').placeholder = c ? 'Eu caminhando em Buenos Aires de manhã' : 'Cole o roteiro aqui';
  }
  document.querySelector('.abas').onclick = (e) => { const b = e.target.closest('[data-modo]'); if (!b || b.dataset.modo === conf.modo) return; conf.modo = b.dataset.modo; guarda(); pintaModo(); mudou(); };

  /* ---------- vídeo ---------- */
  async function nitido(x, w, h) { const c = new OffscreenCanvas(160, Math.round((160 * h) / w)), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(x, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 4; i < d.length; i += 4) s += Math.abs(d[i + 1] - d[i - 3]); return s / (d.length / 4); }
  async function abre(f) {
    const eu = ++vez; ocupado = true; feito = null; botao();
    try {
      diz('#anda', 'Abrindo o vídeo…'); const v = await M.abreVideo(f);
      if (v.dur > 181) throw Error('Este vídeo passa de 3 minutos. Corte antes de trazer.');
      diz('#anda', 'Ouvindo…'); const s = await M.leSom(v).catch(() => null); if (eu !== vez) return;
      diz('#anda', 'Procurando o melhor quadro para a capa…');
      const n = 14, t = Array.from({ length: n }, (_, i) => (v.dur * (i + 0.5)) / n), l = [], k = Math.min(1, 1440 / Math.max(v.w, v.h));
      for await (const a of new RXLib.LeitorQuadros(v.v).samplesAtTimestamps(t)) {
        if (!a) continue; const c = document.createElement('canvas'); c.width = Math.round(v.w * k); c.height = Math.round(v.h * k); a.draw(c.getContext('2d'), 0, 0, c.width, c.height); a.close();
        const r = M.achaRosto(c, c.width, c.height); l.push({ im: c, w: c.width, h: c.height, rosto: r, nota: await nitido(c, c.width, c.height) }); await M.respira();
      }
      if (!l.length) throw Error('Não consegui ler as imagens deste vídeo.'); if (eu !== vez) return;
      const r = M.rostoMedio(l.map((q) => q.rosto)), perto = (q) => q.rosto && r && Math.hypot(q.rosto.x - r.x, q.rosto.y - r.y) < r.t * 1.5, max = Math.max(...l.map((q) => q.nota));
      // rosto bem visto e imagem nítida primeiro; detecção longe das outras costuma ser engano
      for (const q of l) { q.ordem = (perto(q) ? 100 + q.rosto.q : 0) + (40 * q.nota) / max; if (r && !perto(q)) q.rosto = null; }
      vid = v; vid.nome = f.name; som = s; vol = s && M.volumes(M.mono(s), s.taxa); ganho = vol ? M.ganhoIdeal(vol) : 1; vid.rosto = r && { x: r.x / k, y: r.y / k, t: r.t / k, w0: v.w }; vid.foco = M.enquadra(vid.rosto, v.w, v.h, 1080, 1920);
      // vertical fica como gravou; deitado centra no rosto, sem aproximar, para a cena não sumir
      vid.foco = v.w / v.h < 0.6 ? { x: 0.5, y: 0.5, z: 1 } : { ...vid.foco, z: 1 };
      quadros = l.sort((a, b) => b.ordem - a.ordem).slice(0, 8); qual = 0;
      $('#sVid').classList.add('tem'); $('#sVid b').textContent = f.name; $('#sVid span').textContent = `${segs(v.dur)}, toque para trocar`;
      vid.avisos = [!s && 'O vídeo está sem som.', !r && 'Não achei um rosto. A capa usa a imagem inteira da cena.', v.hdr && 'O vídeo está em HDR e vai sair com cor comum.'].filter(Boolean).join(' '); ocupado = false;
      vEu ||= document.createElement('video'); if (vEu.src) URL.revokeObjectURL(vEu.src); Object.assign(vEu, { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(f), onseeked: pintaPonto, onloadeddata: pintaPonto }); marcas = []; ponto = 0;
      pintaRostos(); mudou();
    } catch (e) { if (eu === vez) diz('#anda', e.message, true); } finally { if (eu === vez) { ocupado = false; botao(); } }
  }
  /* ---------- material do react e os pontos de tela inteira ---------- */
  async function abreMat(f) {
    ocupado = true; botao(); diz('#anda', 'Abrindo o que você comenta…');
    try {
      let m; const cv = document.createElement('canvas');
      if (f.type.startsWith('image/')) { const b = await createImageBitmap(f), k = Math.min(1, 2400 / Math.max(b.width, b.height)); m = { w: cv.width = Math.round(b.width * k), h: cv.height = Math.round(b.height * k), dur: 0 }; cv.getContext('2d').drawImage(b, 0, 0, m.w, m.h); b.close(); }
      else { const v = await M.abreVideo(f); if (v.dur > 600) throw Error('O vídeo comentado passa de 10 minutos.'); const s = await M.leSom(v, null, 240).catch(() => null); m = { m: v, w: v.w, h: v.h, dur: v.dur, som: s, ganho: s ? Math.min(4, M.ganhoIdeal(M.volumes(M.mono(s), s.taxa))) : 1 }; cv.width = v.w; cv.height = v.h; for await (const a of new RXLib.LeitorQuadros(v.v).samplesAtTimestamps([Math.min(0.5, v.dur / 2)])) if (a) { a.draw(cv.getContext('2d'), 0, 0, v.w, v.h); a.close(); } }
      const r = M.achaRosto(cv, m.w, m.h); m.foco = { x: r ? r.x / m.w : 0.5, y: r ? r.y / m.h : 0.45, z: 1 }; m.inteiro = m.w / m.h > 2 || m.w / m.h < 0.5; m.cv = cv; m.ctx = cv.getContext('2d'); m.capa = document.createElement('canvas'); m.capa.width = m.w; m.capa.height = m.h; m.capa.getContext('2d').drawImage(cv, 0, 0);
      vMat = null; if (m.dur) { vMat = document.createElement('video'); Object.assign(vMat, { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(f), onseeked: pintaPonto, onloadeddata: pintaPonto }); }
      mat = m; $('#sMat').classList.add('tem'); $('#sMat b').textContent = f.name; $('#sMat span').textContent = m.dur ? `${segs(m.dur)}, toque para trocar` : 'Imagem, toque para trocar'; ocupado = false; if (vid) mudou(); else diz('#anda', 'Agora escolha o seu vídeo.');
    } catch (e) { diz('#anda', e.message, true); } finally { ocupado = false; botao(); }
  }
  $('#fMat').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) abreMat(f); };
  const mm = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  function vaiPonto() { const c = cenaEm(ponto), a = RXGera.linha(trechos()).em(ponto); if (Math.abs(vEu.currentTime - a) > 0.03) vEu.currentTime = a; if (vMat && c.s != null && Math.abs(vMat.currentTime - c.s) > 0.03) vMat.currentTime = c.s; $('#pt').textContent = mm(ponto); $('#pd').textContent = mm(duracao()); pintaPonto(); }
  function pintaPonto() { if (!react() || !mat || !vid) return; const q = quadros[0]; pintaReact($('#pv'), vEu.readyState > 1 ? { im: vEu, w: vEu.videoWidth } : q, vMat?.readyState > 1 ? { im: vMat, w: vMat.videoWidth, h: vMat.videoHeight } : { im: mat.capa, w: mat.w, h: mat.h }, cenaEm(ponto)); }
  function pintaMesa() {
    const m = $('#mesa'); m.hidden = !(react() && mat && vid); if (m.hidden) return; const d = duracao(); marcas = marcas.filter((x) => x.t < d); ponto = Math.min(ponto, d - 0.05); $('#pos').value = (ponto / d) * 1000;
    let h = '', ini = null; const cena = RXGera.cenas({ dur: d, mat, marcas, comeca: conf.comeca === 'cheia', depois: conf.depois, divisao: DIV }); for (let k = 0; k <= 200; k++) { const s = k < 200 && cena((k / 200) * d).corte > 0; if (s && ini == null) ini = k; if (!s && ini != null) { h += `<i style="left:${ini / 2}%;width:${(k - ini) / 2}%"></i>`; ini = null; } }
    $('#faixa').innerHTML = h; $('#marcas').innerHTML = marcas.map((x, i) => `<button data-i="${i}">${mm(x.t)} ${x.cheia ? 'tela inteira' : 'dividida'} ✕</button>`).join(''); vaiPonto();
  }
  $('#pos').oninput = (e) => { ponto = (e.target.value / 1000) * (duracao() - 0.05); vaiPonto(); };
  $('#mesa').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.marca) { marcas = marcas.filter((x) => Math.abs(x.t - ponto) > 0.4); marcas.push({ t: ponto, cheia: b.dataset.marca === '1' }); marcas.sort((a, c) => a.t - c.t); } else marcas.splice(+b.dataset.i, 1); mudou(); };
  $('#fVid').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) abre(f); };
  function pintaRostos() { const d = $('#rostos'); d.innerHTML = ''; quadros.forEach((q, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = 144; c.height = 192; const k = Math.max(144 / q.w, 192 / q.h); c.getContext('2d').drawImage(q.im, (144 - q.w * k) / 2, (192 - q.h * k) / 2, q.w * k, q.h * k); b.append(c); b.setAttribute('aria-label', `Quadro ${i + 1}`); b.setAttribute('aria-pressed', i === qual); b.onclick = () => { qual = i; [...d.children].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); mudou(); }; d.append(b); }); }

  /* ---------- headlines ---------- */
  const copia = async (t) => { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } };
  const pisca = (b, t) => { const a = b.textContent; b.textContent = t; setTimeout(() => (b.textContent = a), 1800); };
  $('#prompt').onclick = async (e) => { const d = $('#desc').value.trim(); await copia(RXPrompts[conf.modo === 'curto' ? 'curto' : 'falado'].replace('[DESCREVA O VÍDEO AQUI]', () => d || '[DESCREVA O VÍDEO AQUI]')); pisca(e.target, d ? 'Copiado' : 'Copiado. Falta descrever o vídeo'); };
  function usa() {
    try {
      const p = P.le($('#json').value); pedido = p; aberta = -1; feito = null;
      if (conf.fundo !== 'alterna') p.versoes.forEach((v) => (v.fundo = conf.fundo));
      if (p.melhor) { p.versoes.unshift(...p.versoes.splice(p.melhor, 1)); p.versoes.forEach((v, i) => (v.n = i + 1)); }
      let t = `${p.versoes.length} ${p.versoes.length > 1 ? 'headlines prontas' : 'headline pronta'}.`; if (p.cortadas) t += ` Usei as ${P.MAX} primeiras.`;
      if (p.modo && p.modo !== conf.modo && !(p.modo === 'falado' && react())) { conf.modo = p.modo; guarda(); pintaModo(); t += ` Mudei para a aba ${p.modo === 'curto' ? 'Curto' : 'Falado'}.`; }
      if (!vid) t += ' Agora escolha o vídeo.'; diz('#leu', t); mudou(); if (vid) $('#ajustes').scrollIntoView({ behavior: 'smooth' });
    } catch (e) { diz('#leu', e.message, true); }
  }
  $('#usa').onclick = usa;
  $('#cola').onclick = async () => { try { $('#json').value = await navigator.clipboard.readText(); usa(); } catch { $('#json').focus(); diz('#leu', 'O navegador não deixou colar. Segure o dedo no campo e toque em Colar.', true); } };

  /* ---------- versões ---------- */
  const area = () => { const c = M.recorte(vid.w, vid.h, 1080, 1920, vid.foco), k = 1080 / c.w; return { c, k }; };
  const rostoTela = () => { if (!vid.rosto) return null; if (conf.quadro === 'inteiro' && vid.w / vid.h > 0.6) { const k = Math.min(1080 / vid.w, 1920 / vid.h); return { y: (1920 - vid.h * k) / 2 + vid.rosto.y * k, t: vid.rosto.t * k }; } const { c, k } = area(); return { y: (vid.rosto.y - c.y) * k, t: vid.rosto.t * k }; };
  const DIV = 0.46, divisa = () => (conf.posicao === 'cima' ? DIV : 1 - DIV);
  const arteDe = (v) => A.headline(v, { estilo: conf.modo === 'curto' ? conf.estiloCurto : conf.estilo, lugar: conf.lugar, rosto: rostoTela(), divisa: react() && mat && conf.comeca === 'dividida' ? divisa() : 0 });
  const metade = () => M.enquadra(vid.rosto, vid.w, vid.h, 1080, 1920 * (1 - DIV));
  const cenaEm = (t) => RXGera.cenas({ dur: duracao(), mat, marcas, comeca: conf.comeca === 'cheia', depois: conf.depois, divisao: DIV })(t);
  /** Desenha um instante do react em qualquer tela 9:16. */
  function pintaReact(c, eu, ma, cena) {
    const x = c.getContext('2d'), w = c.width, h = c.height; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    const cola = (im, iw, W0, H0, foco, y, hh) => { if (!im || !iw) return; const r = M.recorte(W0, H0, 1080, (1080 * hh) / w, foco), k = iw / W0; x.drawImage(im, r.x * k, r.y * k, r.w * k, r.h * k, 0, y, w, hh); };
    if (!cena.corte) return cola(eu.im, eu.w, vid.w, vid.h, vid.foco, 0, h);
    const a = Math.round(h * DIV), em = conf.posicao === 'cima'; cola(eu.im, eu.w, vid.w, vid.h, metade(), em ? a : 0, h - a);
    const y = em ? 0 : h - a; if (mat.inteiro) { const k = Math.min(w / ma.w, a / ma.h); x.drawImage(ma.im, (w - ma.w * k) / 2, y + (a - ma.h * k) / 2, ma.w * k, ma.h * k); } else cola(ma.im, ma.w, mat.w, mat.h, mat.foco, y, a);
  }
  const capaDe = (v) => A.capa(conf.capas === 'mesma' ? pedido.versoes[0] : v, quadros[qual]);
  function previa(v) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), q = quadros[0], s = 0.4; c.width = 432; c.height = 768; x.fillStyle = '#000'; x.fillRect(0, 0, 432, 768); const e = q.w / vid.w;
    if (react() && mat) pintaReact(c, q, { im: mat.capa, w: mat.w, h: mat.h }, cenaEm(0));
    else if (conf.quadro === 'inteiro' && vid.w / vid.h > 0.6) { const k = Math.min(432 / q.w, 768 / q.h); x.drawImage(q.im, (432 - q.w * k) / 2, (768 - q.h * k) / 2, q.w * k, q.h * k); } else { const r = area().c; x.drawImage(q.im, r.x * e, r.y * e, r.w * e, r.h * e, 0, 0, 432, 768); }
    const h = arteDe(v); x.drawImage(h.im, 0, h.y * s, 432, h.h * s); return c;
  }
  const menor = (c) => { const m = document.createElement('canvas'); m.width = 432; m.height = 768; const x = m.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 432, 768); return m; };
  const legendaDe = (v) => v.legenda || pedido.legenda;
  let pintando = 0;
  async function pintaLista() {
    const eu = ++pintando, d = $('#lista'); await A.pronto; if (eu !== pintando) return;
    d.innerHTML = pedido.versoes.map((v, i) => `<article class="vs" data-i="${i}"><div class="top"><b>Versão ${v.n}</b><button class="liso" data-a="edita" aria-expanded="${aberta === i}">${aberta === i ? 'Fechar' : 'Mudar'}</button></div><div class="par"><figure><figcaption>No vídeo</figcaption><div data-v></div></figure><figure><figcaption>Capa</figcaption><div data-c></div></figure></div>${aberta === i ? editor(v) : ''}<div class="ac" ${feito ? '' : 'hidden'}><button data-a="ve">Assistir</button><button data-a="capa">Salvar capa</button><button data-a="salva">Salvar vídeo</button><button data-a="legenda" ${legendaDe(v) ? '' : 'disabled'}>Copiar legenda</button><button data-a="manda" class="cheio forte">Enviar para o Instagram</button></div></article>`).join('');
    $('#grade').innerHTML = '<canvas></canvas>'.repeat(pedido.versoes.length);
    for (let i = 0; i < pedido.versoes.length; i++) { if (eu !== pintando) return; pintaUma(i); await M.respira(); }
  }
  const pintaUma = (i) => { const c = $(`#lista [data-i="${i}"]`), v = pedido.versoes[i]; c.querySelector('[data-v]').replaceChildren(previa(v)); c.querySelector('[data-c]').replaceChildren(menor(capaDe(v))); const g = $('#grade').children[i]; if (g) corta(g, c.querySelector('[data-c] canvas')); };
  // o Instagram mostra só o meio da capa
  let razao = 1; const corta = (g, c) => { g.width = 432; g.height = Math.round(432 / razao); g.getContext('2d').drawImage(c, 0, -(768 - g.height) / 2); };
  document.querySelector('#perfil .sg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; razao = +b.dataset.r; [...b.parentElement.children].forEach((x) => x.setAttribute('aria-pressed', x === b)); [...$('#grade').children].forEach((g, i) => { const c = $(`#lista [data-i="${i}"] [data-c] canvas`); if (c) corta(g, c); }); };
  const editor = (v) => `<div class="ed">${[['headline', 'Headline no vídeo'], ['capa', 'Headline da capa'], ['complemento', 'Linha de apoio da capa'], ['etiqueta', 'Etiqueta da capa']].map(([k, t]) => `<label class="cp"><span>${t}</span><textarea data-t="${k}" rows="${k === 'etiqueta' ? 1 : 2}">${esc(v[k])}</textarea></label>`).join('')}<small class="dica">O que fica entre == == sai em amarelo.</small><div class="sg" style="margin-top:10px">${[['preto', 'Preto', '#111'], ['amarelo', 'Amarelo', '#ffb21d'], ['branco', 'Branco', '#f3f3f2']].map(([k, n, c]) => `<button data-f="${k}" aria-pressed="${v.fundo === k}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>${pedido.versoes.length > 1 ? '<button class="segundo" data-a="tira">Tirar esta versão</button>' : ''}</div>`;
  let espera = 0;
  $('#lista').oninput = (e) => { const k = e.target.dataset.t; if (!k) return; const i = +e.target.closest('.vs').dataset.i; pedido.versoes[i][k] = e.target.value; if (k === 'headline') velho(); clearTimeout(espera); espera = setTimeout(() => (conf.capas === 'mesma' && !i ? pedido.versoes.forEach((_, j) => pintaUma(j)) : pintaUma(i)), 250); };
  // trocar o texto do vídeo pede gerar de novo; a capa sai na hora
  function velho() { if (!feito) return; feito = null; document.querySelectorAll('.ac').forEach((a) => (a.hidden = true)); botao(); }
  const nome = (v, fim) => `Reel_${String(v.n).padStart(2, '0')}_${P.limpo(v.capa).normalize('NFD').replace(/[^\w ]/g, '').trim().split(/\s+/).slice(0, 5).join('-').toLowerCase() || 'versao'}${fim}`;
  const baixa = (b, n) => { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  const jpg = (v) => new Promise((r) => capaDe(v).toBlob(r, 'image/jpeg', 0.94));
  const videos = new Map(), video = async (i) => { const f = feito; if (!videos.has(i)) { videos.clear(); videos.set(i, await f.arquivo(i)); } return videos.get(i); };
  $('#lista').onclick = async (e) => {
    const b = e.target.closest('button'), c = e.target.closest('.vs'); if (!c) return; const i = +c.dataset.i, v = pedido.versoes[i];
    if (b?.dataset.f) { v.fundo = b.dataset.f; b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); return conf.capas === 'mesma' && !i ? pedido.versoes.forEach((_, j) => pintaUma(j)) : pintaUma(i); }
    const a = b?.dataset.a; if (!a && !e.target.closest('.par')) return;
    if (!a || a === 'edita') { aberta = aberta === i ? -1 : i; await pintaLista(); return $(`#lista [data-i="${i}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    if (a === 'tira') { pedido.versoes.splice(i, 1); pedido.versoes.forEach((x, j) => (x.n = j + 1)); aberta = -1; return mudou(); }
    if (a === 'legenda') { await copia(legendaDe(v)); return pisca(b, 'Copiada'); }
    b.disabled = true;
    try {
      if (a === 'capa') { baixa(await jpg(v), nome(v, '_capa.jpg')); pisca(b, 'Salva'); }
      else {
        const m = await video(i);
        if (a === 'salva') { baixa(m, nome(v, '.mp4')); pisca(b, 'Salvo'); }
        if (a === 've') { const u = URL.createObjectURL(m), d = $('#fim'); $('#fimc').innerHTML = `<video controls playsinline autoplay src="${u}"></video><button class="segundo" id="fe">Fechar</button>`; d.showModal(); $('#fe').onclick = () => d.close(); d.onclose = () => { $('#fimc').innerHTML = ''; URL.revokeObjectURL(u); d.onclose = null; }; }
        if (a === 'manda') {
          const f = new File([m], nome(v, '.mp4'), { type: 'video/mp4' });
          if (!navigator.canShare?.({ files: [f] })) { baixa(m, f.name); pisca(b, 'Salvo no aparelho'); }
          else { if (legendaDe(v)) await copia(legendaDe(v)); await navigator.share({ files: [f] }); }
        }
      }
    } catch (x) { if (x.name === 'NotAllowedError') pisca(b, 'Toque de novo para enviar'); else if (x.name !== 'AbortError') { console.error(x); pisca(b, 'Não deu. Tente de novo'); } } finally { b.disabled = false; }
  };

  /* ---------- gerar ---------- */
  function botao() { const g = $('#gera'), n = pedido?.versoes.length || 0; $('#pe').hidden = !(vid && n && (!react() || mat)); g.disabled = ocupado; g.textContent = feito ? `Salvar tudo (${n} vídeos e capas)` : n > 1 ? `Gerar ${n} vídeos` : 'Gerar vídeo'; }
  function mudou() {
    feito = null; videos.clear(); pintaOpcoes(); $('#novo').hidden = !vid && !pedido; $('#ajustes').hidden = !vid; $('#versoes').hidden = !(vid && pedido); botao();
    if (vid && !ocupado) {
      const d = duracao(), m = vid.dur - d, t = conf.modo === 'curto' || !vol ? '' : m > 0.3 ? `O vídeo fica com ${segs(d)}, ${m.toFixed(1).replace('.', ',')} s a menos de silêncio.` : 'Não há silêncio para cortar.';
      diz('#anda', [t, vid.avisos, react() && !mat && 'Falta escolher o que você comenta.', conf.modo === 'falado' && vid.dur < 12 && 'Se for uma cena sem roteiro, use a aba Curto.'].filter(Boolean).join(' '));
    }
    pintaMesa(); if (vid && pedido) pintaLista();
  }
  let parou = false;
  async function salvaTudo() {
    const g = $('#gera'); g.disabled = true;
    try { for (let i = 0; i < pedido.versoes.length; i++) { const v = pedido.versoes[i]; g.textContent = `Salvando ${i + 1} de ${pedido.versoes.length}…`; baixa(await feito.arquivo(i), nome(v, '.mp4')); await new Promise((r) => setTimeout(r, 700)); baixa(await jpg(v), nome(v, '_capa.jpg')); await new Promise((r) => setTimeout(r, 700)); } } catch (e) { console.error(e); diz('#anda', 'Não deu para salvar tudo. Salve um por um.', true); }
    botao();
  }
  $('#gera').onclick = async () => {
    if (feito) return salvaTudo();
    parou = false; const d = $('#fim'), c = $('#fimc'); d.onclose = null; c.innerHTML = '<h2>Gerando os vídeos</h2><p id="gd">Preparando…</p><div class="barra"><i></i></div><p>Deixe esta tela aberta até terminar.</p><button class="segundo" id="cancela">Cancelar</button>'; d.oncancel = (e) => e.preventDefault(); d.showModal(); $('#cancela').onclick = () => (parou = true);
    let luz = null; try { luz = await navigator.wakeLock?.request('screen'); } catch {}
    try {
      await A.pronto; const inteiro = !react() && conf.quadro === 'inteiro' && vid.w / vid.h > 0.6;
      feito = await RXGera.gera({ video: vid, somOrig: som, trechos: trechos(), ganho: conf.modo !== 'curto' ? ganho : 1, react: react() ? { mat, marcas, comeca: conf.comeca === 'cheia', depois: conf.depois, divisao: DIV, volume: conf.volume, embaixo: conf.posicao === 'baixo', foco: metade() } : null, artes: pedido.versoes.map(arteDe), segundos: conf.modo !== 'curto' ? conf.tempo : 0, foco: vid.foco, inteiro, forca: M.FORCAS.nitido, cor: +(conf.cor === 'cinema'), rosto: vid.rosto, parou: () => parou, anda: (p, f) => { c.querySelector('.barra i').style.width = p * 100 + '%'; $('#gd').textContent = `${Math.round(p * 100)}%, faltam ${f > 75 ? Math.ceil(f / 60) + ' min' : Math.max(1, Math.round(f)) + ' s'}`; } });
      videos.clear(); d.close(); document.querySelectorAll('.ac').forEach((a) => (a.hidden = false)); diz('#leu', ''); $('#versoes').scrollIntoView({ behavior: 'smooth' });
    } catch (e) { if (e.cancelou) d.close(); else { console.error(e); c.innerHTML = `<h2>Não deu para gerar</h2><p>${esc(e.message)}</p><button class="segundo" id="fe">Voltar</button>`; $('#fe').onclick = () => d.close(); } } finally { d.oncancel = null; luz?.release?.(); botao(); }
  };
  $('#novo').onclick = () => location.reload();
  pintaModo(); pintaOpcoes();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__reels = { ver: () => ({ mat, marcas, vid, pedido, conf, feito, quadros, ocupado }), pronto: () => !ocupado && !!vid };
})();
