/* Um vídeo, várias headlines. Codifica o começo de cada versão e o resto uma vez só; cada arquivo é montado juntando os dois. */
(() => {
  const L = RXLib, M = RXMotor, W = 1080, H = 1920, BITS = 12e6;
  const fpsBom = (f) => { f = f > 45 ? f / 2 : f; return [24, 25, 30].reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a)); };
  /** Trechos que ficam, com o instante em que cada um entra. */
  function linha(trechos) { let t = 0; const l = trechos.map((p) => { const o = { t, a: p.a, b: p.b }; t += p.b - p.a; return o; }); return { dur: t, l, em(s) { let c = l[0]; for (const f of l) { if (f.t > s + 1e-6) break; c = f; } return Math.min(c.b, c.a + s - c.t); } }; }
  /** React: a cada instante, dividida ou tela inteira. O material só anda enquanto aparece.
      marcas = [{ t, cheia }] no tempo do vídeo pronto. */
  function cenas({ dur, mat, marcas = [], comeca = false, depois = 'cheia', divisao = 0.46 }) {
    const m = [{ t: 0, cheia: comeca }, ...[...marcas].sort((a, b) => a.t - b.t).filter((x) => x.t < dur)];
    return (t) => { let g = 0, cheia = comeca; for (let i = 0; i < m.length && m[i].t <= t + 1e-6; i++) { cheia = m[i].cheia; if (!cheia) g += Math.min(t, m[i + 1]?.t ?? dur) - m[i].t; } if (cheia) return { corte: 0, s: null }; if (mat.dur) { if (g >= mat.dur - 0.04) { if (depois === 'cheia') return { corte: 0, s: null }; g %= mat.dur - 0.04; } return { corte: divisao, s: g }; } return { corte: divisao, s: 0 }; };
  }
  function juntaSom(a, mat, cena, dur, vol) { if (!mat.som || !vol) return; const n = a.E.length, g = vol * mat.ganho, passo = Math.round(M.TAXA * 0.02); let forca = 0; for (let k = 0; k < n; k += passo) { const c = cena(k / M.TAXA), ini = c.s == null ? -1 : Math.round(c.s * M.TAXA), quer = ini < 0 ? 0 : g; for (let j = 0; j < passo && k + j < n; j++) { forca += (quer - forca) * 0.004; if (ini >= 0) { a.E[k + j] = M.limita(a.E[k + j] + (mat.som.E[ini + j] || 0) * forca); a.D[k + j] = M.limita(a.D[k + j] + (mat.som.D[ini + j] || 0) * forca); } } } }
  function som(s, plano, ganho) {
    const n = Math.round(plano.dur * M.TAXA), E = new Float32Array(n), D = new Float32Array(n), r = Math.round(0.006 * M.TAXA);
    if (s) for (const f of plano.l) { const h = Math.round(f.a * M.TAXA), m = Math.min(Math.round((f.b - f.a) * M.TAXA), s.E.length - h), e = Math.round(f.t * M.TAXA); for (let b = 0; b < m && e + b < n; b++) { const g = ganho * Math.min(1, (b + 1) / r, (m - b) / r); E[e + b] += s.E[h + b] * g; D[e + b] += s.D[h + b] * g; } }
    for (let k = 0; k < n; k++) { E[k] = M.limita(E[k]); D[k] = M.limita(D[k]); }
    return { E, D };
  }
  function esmaece(h, a) { const c = new OffscreenCanvas(h.w, h.h), x = c.getContext('2d'); x.globalAlpha = a; x.drawImage(h.im, 0, 0); return { ...h, im: c, chave: h.chave + a }; }

  /** segs = [{ de, ate (em quadros), arte }]. Devolve os pacotes de cada pedaço. */
  async function codifica({ video, plano, segs, fps, codec, foco, inteiro, forca, cor, some, audio, rosto, react, passou, parou }) {
    const cv = new OffscreenCanvas(W, H), T = M.criaTela(cv), pac = segs.map(() => []), meta = segs.map(() => null), aud = []; let am = null, ult = null, feito = 0;
    const ini = []; let q = 0; for (const s of segs) { ini.push(q); q += s.ate - s.de; }
    const fonte = new L.FonteTela(cv, { codec, bitrate: BITS, keyFrameInterval: 2, latencyMode: 'quality', hardwareAcceleration: 'no-preference', onEncodedPacket: (p, m) => { const k = Math.round(p.timestamp * fps); let i = ini.length - 1; while (i && ini[i] > k) i--; if (m?.decoderConfig) ult = m; if (!pac[i].length) meta[i] = ult; pac[i].push({ p, k: k - ini[i] }); } });
    const sai = new L.Saida({ format: new L.FormatoMp4({ fastStart: false }), target: new L.AlvoNada() });
    sai.addVideoTrack(fonte, { frameRate: fps });
    let fs = null;
    if (audio) { const cfg = { numberOfChannels: 2, sampleRate: M.TAXA, bitrate: 192e3 }; let aac = await L.gravaSom('aac', cfg); if (!aac) { L.ligaAac(); aac = await L.gravaSom('aac', cfg); } fs = new L.FonteSom({ codec: aac ? 'aac' : 'opus', bitrate: 192e3, onEncodedPacket: (p, m) => { if (m?.decoderConfig) am = m; aud.push(p); } }); sai.addAudioTrack(fs); fs.nome = aac ? 'aac' : 'opus'; }
    let leitor = null, leMat = null;
    try {
      await sai.start();
      if (fs) { const n = audio.E.length; for (let a = 0; a < n; a += M.TAXA) { const t = Math.min(M.TAXA, n - a), b = new AudioBuffer({ length: t, numberOfChannels: 2, sampleRate: M.TAXA }); b.copyToChannel(audio.E.subarray(a, a + t), 0); b.copyToChannel(audio.D.subarray(a, a + t), 1); await fs.add(b); } fs.close(); }
      const im = new OffscreenCanvas(video.w, video.h), ic = im.getContext('2d', { alpha: false });
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i], tempos = []; for (let k = s.de; k < s.ate; k++) tempos.push(plano.em((k + 0.001) / fps));
        leitor = new L.LeitorQuadros(video.v).samplesAtTimestamps(tempos); let n = 0, antes = -1, tem = false;
        const cs = react && tempos.map((_, j) => react.cena((s.de + j + 0.001) / fps)), ms = react?.mat.m ? cs.filter((c) => c.s != null).map((c) => Math.min(c.s, react.mat.dur - 0.03)) : []; let mAntes = -1, mTem = false;
        leMat = ms.length ? new L.LeitorQuadros(react.mat.m.v).samplesAtTimestamps(ms) : null;
        for (let k = s.de; k < s.ate; k++, n++) {
          if (parou?.()) throw Object.assign(Error('Cancelado.'), { cancelou: true });
          const { value: a } = await leitor.next();
          if (a) { if (a.timestamp !== antes) { a.draw(ic, 0, 0, video.w, video.h); antes = a.timestamp; tem = true; } a.close(); }
          let leg = s.arte;
          if (leg && some) { const falta = (some - k) / (fps * 0.25); if (falta <= 0) leg = null; else if (falta < 1) leg = esmaece(s.arte, falta); }
          const q = tem && { im, w: video.w, h: video.h, foco, rosto };
          const ce = cs?.[n];
          if (ce?.corte) {
            const R = react.mat; if (leMat) { const { value: z } = await leMat.next(); if (z) { if (z.timestamp !== mAntes) { z.draw(R.ctx, 0, 0, R.w, R.h); mAntes = z.timestamp; mTem = true; } z.close(); } }
            const ma = (mTem || !leMat) && { im: R.cv, w: R.w, h: R.h, foco: R.foco, inteiro: R.inteiro }, me = q && { ...q, foco: react.foco };
            T.desenha(react.embaixo ? { eu: ma, mat: me, corte: 1 - ce.corte, forca, cor: 0, leg } : { eu: me, mat: ma, corte: ce.corte, forca, cor, leg });
          } else T.desenha({ eu: q && !inteiro ? q : null, mat: q && inteiro ? { ...q, inteiro: true } : null, corte: inteiro ? 1 : 0, forca, cor: inteiro ? 0 : cor, leg });
          await fonte.add((ini[i] + n) / fps, 1 / fps, { keyFrame: n === 0 });
          if (++feito % 5 === 0) { passou?.(feito); if (feito % 30 === 0) await M.respira(); }
        }
        await leitor.return?.(); await leMat?.return?.();
      }
      await sai.finalize();
    } catch (e) { try { await sai.cancel(); } catch {} throw e; }
    finally { T.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    return { pac, meta, aud, am, somCodec: fs?.nome, inteiros: pac.every((l, i) => l.length === segs[i].ate - segs[i].de && l[0]?.p.type === 'key') };
  }

  /** Devolve { dur, fps, arquivo(i) } . arquivo(i) monta o mp4 da versão i na hora. */
  async function gera({ video, somOrig, trechos, ganho, artes, segundos, foco, inteiro, forca, cor, rosto, react, anda, parou }) {
    const plano = linha(trechos), fps = fpsBom(video.fps), total = Math.max(1, Math.floor(plano.dur * fps)), codec = await M.escolheCodec(W, H, fps, 'avc');
    if (!codec) throw Error('Este aparelho não consegue gravar vídeo por aqui. Abra no Chrome.');
    // com menos de 1 s de sobra não vale a pena separar
    const some = segundos && segundos * fps < total - fps ? Math.round(segundos * fps) : 0, cabeca = some || total, audio = som(somOrig, plano, ganho); if (react) { react = { ...react, cena: cenas({ ...react, dur: plano.dur }) }; juntaSom(audio, react.mat, react.cena, plano.dur, react.volume); }
    const com = { video, plano, fps, codec, foco, inteiro, forca, cor, some, rosto, react, parou };
    const t0 = performance.now(), quadros = artes.length * cabeca + (total - cabeca);
    const avisa = (base, tot) => (f) => { const p = Math.min(1, (base + f) / tot); anda?.(p, ((performance.now() - t0) / 1e3 / p) * (1 - p)); };
    const segs = artes.map((arte) => ({ de: 0, ate: cabeca, arte })); if (total > cabeca) segs.push({ de: cabeca, ate: total, arte: null });
    let r = await codifica({ ...com, segs, audio, passou: avisa(0, quadros) }), partes;
    if (r.inteiros && !window.__semEmenda) partes = artes.map((_, i) => (total > cabeca ? [[i, 0], [artes.length, cabeca]] : [[i, 0]]).map(([s, soma]) => ({ l: r.pac[s], soma, meta: r.meta[s] })));
    else {
      // este aparelho não aceitou emendar: codifica cada versão inteira
      partes = []; const tot = quadros + artes.length * total;
      for (let i = 0; i < artes.length; i++) { const q = await codifica({ ...com, segs: [{ de: 0, ate: total, arte: artes[i] }], audio: null, passou: avisa(quadros + i * total, tot) }); partes.push([{ l: q.pac[0], soma: 0, meta: q.meta[0] }]); }
    }
    anda?.(1, 0);
    return {
      dur: total / fps, fps, codec, emendou: r.inteiros,
      async arquivo(i) {
        const alvo = new L.AlvoMemoria(), sai = new L.Saida({ format: new L.FormatoMp4({ fastStart: 'in-memory' }), target: alvo }), v = new L.PacoteImagem(codec), a = new L.PacoteSom(r.somCodec);
        sai.addVideoTrack(v, { frameRate: fps }); sai.addAudioTrack(a); await sai.start();
        const vai = async () => { for (const p of partes[i]) for (const { p: q, k } of p.l) await v.add(q.clone({ timestamp: (p.soma + k) / fps, duration: 1 / fps }), p.meta); v.close(); };
        const soa = async () => { for (const q of r.aud) await a.add(q, r.am); a.close(); };
        await Promise.all([vai(), soa()]); await sai.finalize();
        return new Blob([alvo.buffer], { type: 'video/mp4' });
      },
    };
  }
  window.RXGera = { gera, linha, cenas };
})();
