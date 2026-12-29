// Robô de postagem do Motor D27.
// Roda no GitHub Actions a cada 15 min. Lê fila/<post>/post.json e publica, pelas APIs oficiais,
// o post APROVADO cujo horário já chegou (no máximo um post por execução), em cada rede pedida:
//   Instagram (imagem ou carrossel), Threads (texto, imagem, carrossel ou fio) e TikTok (rascunho na caixa de entrada).
// Segredos (Settings → Secrets → Actions): IG_ACCESS_TOKEN, THREADS_ACCESS_TOKEN. Nunca são impressos.
import fs from 'node:fs';
import path from 'node:path';
import * as tiktok from './tiktok.mjs';

const RAIZ = process.env.D27_RAIZ || process.cwd();
const FILA = path.join(RAIZ, 'fila');
const ESTADO = path.join(RAIZ, 'automacao', 'estado.json');
const SECO = process.argv.includes('--teste');                 // só confere, não publica
const ATRASO_MAX_H = +(process.env.D27_ATRASO_MAX_H || 6);       // passou disso, não posta (evita post fora de hora)
const REPO = process.env.GITHUB_REPOSITORY || 'danielsoaresbarboza-debug/motor-editorial';
const SHA = process.env.D27_SHA || process.env.GITHUB_SHA || 'main';

const IG_TOKEN = process.env.IG_ACCESS_TOKEN || ''; let IG_USER = process.env.IG_USER_ID || '';
const IG_VERSAO = process.env.IG_API_VERSION || 'v23.0';
// Token do "Login do Instagram" (IG...) usa graph.instagram.com; token do Facebook (EAA...) usa graph.facebook.com
const IG_HOST = process.env.IG_HOST || (IG_TOKEN.startsWith('EAA') ? 'https://graph.facebook.com' : 'https://graph.instagram.com');
const TH_TOKEN = process.env.THREADS_ACCESS_TOKEN || ''; let TH_USER = process.env.THREADS_USER_ID || '';
const TH_HOST = 'https://graph.threads.net/v1.0';

const esconde = t => { let s = String(t); for (const v of [IG_TOKEN, IG_USER, TH_TOKEN, TH_USER]) if (v && v.length > 3) s = s.split(v).join('***'); return s.replace(/access_token=[^&\s"]+/g, 'access_token=***'); };
const log = (...a) => console.log(esconde(a.join(' ')));
const espera = ms => new Promise(r => setTimeout(r, ms));

async function chamaHttp(base, token, metodo, rota, params) {
  const r = await fetch(`${base}/${rota}`, { method: metodo, headers: { Authorization: `Bearer ${token}`, ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, body: params ? new URLSearchParams(params).toString() : undefined });
  const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch { j = { bruto: txt.slice(0, 200) }; }
  if (!r.ok || j.error) throw new Error(`${metodo} ${rota.split('?')[0]}: ${(j.error && (j.error.error_user_msg || j.error.message)) || r.status}`);
  return j;
}
// clientes das APIs (podem ser trocados por falsos nos testes)
let api = { chama: (m, r, p) => chamaHttp(`${IG_HOST}/${IG_VERSAO}`, IG_TOKEN, m, r, p) };
let apiTh = { chama: (m, r, p) => chamaHttp(TH_HOST, TH_TOKEN, m, r, p) };
export function usaApi(falsa) { api = falsa; }
export function usaApiThreads(falsa) { apiTh = falsa; }

async function esperaPronto(cli, id, campo = 'status_code') {
  for (let k = 0; k < 60; k++) {   // vídeo leva mais tempo para processar
    const j = await cli.chama('GET', `${id}?fields=${campo}`);
    const st = j[campo];
    if (st === 'FINISHED' || st === 'PUBLISHED') return;
    if (st === 'ERROR' || st === 'EXPIRED') throw new Error(`a rede recusou a mídia (${st}${j.error_message ? ': ' + j.error_message : ''})`);
    await espera(k < 5 ? 2000 : 5000);
  }
  throw new Error('a rede demorou demais para processar as imagens');
}

const urlPublica = (pasta, arq) => `https://raw.githubusercontent.com/${REPO}/${SHA}/fila/${encodeURIComponent(pasta)}/${encodeURIComponent(arq)}`;

function materiais(pasta) {
  const dir = path.join(FILA, pasta);
  const todos = fs.readdirSync(dir);
  const imgs = todos.filter(f => /^\d+\.jpe?g$/i.test(f)).sort();
  // slide com "movimento": tem também NN.mp4, que vai no lugar da foto no Instagram e no Threads
  const itens = imgs.map(f => { const v = f.replace(/\.jpe?g$/i, '.mp4'); return todos.includes(v) ? { arq: v, video: true } : { arq: f, video: false }; });
  const legenda = fs.existsSync(path.join(dir, 'legenda.txt')) ? fs.readFileSync(path.join(dir, 'legenda.txt'), 'utf8') : '';
  return { imgs, itens, legenda };
}

// ---------- Instagram ----------
async function publicaInstagram(pasta) {
  const { imgs, itens, legenda } = materiais(pasta);
  if (!imgs.length) throw new Error('o Instagram precisa de pelo menos uma imagem');
  if (imgs.length > 10) throw new Error('o Instagram aceita no máximo 10 imagens ou vídeos por carrossel');
  if (!IG_USER) { const eu = await api.chama('GET', 'me?fields=user_id,username'); IG_USER = String(eu.user_id || eu.id || ''); log(`Instagram: @${eu.username || '?'}`); }
  let criacao;
  if (imgs.length === 1) {
    criacao = (await api.chama('POST', `${IG_USER}/media`, { image_url: urlPublica(pasta, imgs[0]), caption: legenda.slice(0, 2200) })).id;
  } else {
    const filhos = [];
    for (const it of itens) filhos.push((await api.chama('POST', `${IG_USER}/media`, it.video ? { media_type: 'VIDEO', video_url: urlPublica(pasta, it.arq), is_carousel_item: 'true' } : { image_url: urlPublica(pasta, it.arq), is_carousel_item: 'true' })).id);
    for (const id of filhos) await esperaPronto(api, id);
    criacao = (await api.chama('POST', `${IG_USER}/media`, { media_type: 'CAROUSEL', children: filhos.join(','), caption: legenda.slice(0, 2200) })).id;
  }
  await esperaPronto(api, criacao);
  const pub = await api.chama('POST', `${IG_USER}/media_publish`, { creation_id: criacao });
  let link = ''; try { link = (await api.chama('GET', `${pub.id}?fields=permalink`)).permalink || ''; } catch {}
  return { id: pub.id, link };
}

// ---------- Threads ----------
// Texto do Threads: post.threads.texto (até 500 caracteres) ou o começo da legenda, cortado numa frase.
export function textoThreads(post, legenda) {
  let t = (post.threads && post.threads.texto) || legenda || '';
  t = t.replace(/\n*Fotos: .*$/s, '').replace(/(^|\s)#[\p{L}\d_]+/gu, '').trim();
  if (t.length <= 500) return t;
  const corte = t.slice(0, 500); const p = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('\n'), corte.lastIndexOf('? '), corte.lastIndexOf('! '));
  return (p > 200 ? corte.slice(0, p + 1) : corte.slice(0, 497) + '…').trim();
}
async function containerThreads(params) {
  const id = (await apiTh.chama('POST', `${TH_USER}/threads`, params)).id;
  await esperaPronto(apiTh, id, 'status');
  return id;
}
async function publicaThreads(pasta, post) {
  if (!TH_USER) { const eu = await apiTh.chama('GET', 'me?fields=id,username'); TH_USER = String(eu.id || ''); log(`Threads: @${eu.username || '?'}`); }
  const { imgs, itens, legenda } = materiais(pasta);
  const texto = textoThreads(post, legenda);
  const ia = post.feito_com_ia ? { is_made_with_ai: 'true' } : {};
  let criacao;
  if (!imgs.length) {
    if (!texto) throw new Error('post do Threads sem texto');
    criacao = await containerThreads({ media_type: 'TEXT', text: texto, ...ia });
  } else if (imgs.length === 1) {
    criacao = await containerThreads({ media_type: 'IMAGE', image_url: urlPublica(pasta, imgs[0]), text: texto, ...ia });
  } else {
    const filhos = [];
    for (const it of itens.slice(0, 20)) filhos.push((await apiTh.chama('POST', `${TH_USER}/threads`, it.video ? { media_type: 'VIDEO', video_url: urlPublica(pasta, it.arq), is_carousel_item: 'true' } : { media_type: 'IMAGE', image_url: urlPublica(pasta, it.arq), is_carousel_item: 'true' })).id);
    for (const id of filhos) await esperaPronto(apiTh, id, 'status');
    criacao = await containerThreads({ media_type: 'CAROUSEL', children: filhos.join(','), text: texto, ...ia });
  }
  const pub = await apiTh.chama('POST', `${TH_USER}/threads_publish`, { creation_id: criacao });
  // fio: as próximas partes saem como respostas ao post anterior (tipo uma newsletter em partes)
  let anterior = pub.id;
  for (const parte of (post.threads && Array.isArray(post.threads.fio) ? post.threads.fio : [])) {
    const t = String(parte || '').trim().slice(0, 500); if (!t) continue;
    const c = await containerThreads({ media_type: 'TEXT', text: t, reply_to_id: anterior });
    anterior = (await apiTh.chama('POST', `${TH_USER}/threads_publish`, { creation_id: c })).id;
  }
  let link = ''; try { link = (await apiTh.chama('GET', `${pub.id}?fields=permalink`)).permalink || ''; } catch {}
  return { id: pub.id, link };
}

const REDES = {
  instagram: { nome: 'Instagram', token: () => IG_TOKEN, segredo: 'IG_ACCESS_TOKEN', publica: publicaInstagram },
  threads: { nome: 'Threads', token: () => TH_TOKEN, segredo: 'THREADS_ACCESS_TOKEN', publica: publicaThreads },
  tiktok: { nome: 'TikTok', token: () => tiktok.conectado(), segredo: 'TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_CHAVE e o workflow Conectar TikTok', publica: async (pasta, post) => { const { imgs, legenda } = materiais(pasta); return tiktok.publicaTikTok(pasta, post, imgs, legenda); } },
};

function lePosts() {
  if (!fs.existsSync(FILA)) return [];
  return fs.readdirSync(FILA, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => {
    try { return { pasta: d.name, post: JSON.parse(fs.readFileSync(path.join(FILA, d.name, 'post.json'), 'utf8')) }; } catch { return null; }
  }).filter(Boolean);
}
const grava = (pasta, post) => fs.writeFileSync(path.join(FILA, pasta, 'post.json'), JSON.stringify(post, null, 2) + '\n');
const redesDo = post => (Array.isArray(post.redes) && post.redes.length ? post.redes : ['instagram']).filter(r => REDES[r]);

async function renovaTokens() {
  // tokens de 60 dias: renovar estende a validade. Uma vez por semana para cada rede.
  if (SECO) return;
  let est = {}; try { est = JSON.parse(fs.readFileSync(ESTADO, 'utf8')); } catch {}
  const alvos = [
    ['instagram', IG_TOKEN && !IG_TOKEN.startsWith('EAA') ? `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(IG_TOKEN)}` : '', IG_TOKEN, 'IG_ACCESS_TOKEN'],
    ['threads', TH_TOKEN ? `https://graph.threads.net/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(TH_TOKEN)}` : '', TH_TOKEN, 'THREADS_ACCESS_TOKEN'],
  ];
  let mudou = false;
  for (const [rede, url, tok, segredo] of alvos) {
    if (!url) continue; const e = est[rede] || {};
    if (e.renovado_em && Date.now() - Date.parse(e.renovado_em) < 7 * 864e5) continue;
    try {
      const j = await (await fetch(url)).json();
      if (j.access_token) {
        est[rede] = { renovado_em: new Date().toISOString(), expira_em: new Date(Date.now() + (j.expires_in || 0) * 1000).toISOString(), token_mudou: j.access_token !== tok }; mudou = true;
        log(`${rede}: token renovado, válido até ${est[rede].expira_em.slice(0, 10)}.` + (est[rede].token_mudou ? ` ATENÇÃO: a rede devolveu um token novo; atualize o segredo ${segredo}.` : ''));
      } else log(`${rede}: não consegui renovar o token agora:`, (j.error && j.error.message) || '');
    } catch (e) { log(`${rede}: não consegui renovar o token agora:`, e.message); }
  }
  if (mudou) fs.writeFileSync(ESTADO, JSON.stringify(est, null, 2) + '\n');
}

export async function roda(agora = new Date()) {
  const posts = lePosts();
  let falhou = false, publicou = null;
  for (const { pasta, post } of posts) {
    if (post.status === 'aprovado' && Date.parse(post.publicar_em) < agora - ATRASO_MAX_H * 36e5) {
      post.status = 'atrasado'; post.erro = `Passou mais de ${ATRASO_MAX_H} h do horário. Escolha outro horário no app.`; grava(pasta, post); log(`Atrasado: ${pasta}`); falhou = true;
    }
  }
  const devidos = posts.filter(({ post }) => post.status === 'aprovado' && Date.parse(post.publicar_em) <= +agora)
    .sort((a, b) => Date.parse(a.post.publicar_em) - Date.parse(b.post.publicar_em));
  log(`Fila: ${posts.length} posts, ${devidos.length} para publicar agora.`);
  if (devidos.length) {
    const { pasta, post } = devidos[0];
    const redes = redesDo(post);
    post.resultados = post.resultados || {};
    const faltam = redes.filter(r => !(post.resultados[r] && ['publicado', 'pulado'].includes(post.resultados[r].status)));
    const semToken = faltam.filter(r => !REDES[r].token());
    if (semToken.length) {
      const msg = 'Falta conectar: ' + semToken.map(r => `${REDES[r].nome} (segredo ${REDES[r].segredo})`).join(', ') + '.';
      log(msg); if (!SECO) { post.status = 'falhou'; post.erro = msg; grava(pasta, post); } return { falhou: true };
    }
    if (SECO) { log(`(teste) publicaria: ${pasta} em ${faltam.join(', ')}`); return { falhou, publicou: pasta }; }
    // marca antes de chamar as APIs: se o robô cair no meio, não publica duas vezes
    post.status = 'publicando'; post.tentativa_em = new Date().toISOString(); grava(pasta, post);
    const erros = []; let adiar = false;
    for (const r of faltam) {
      try {
        const res = await REDES[r].publica(pasta, post);
        post.resultados[r] = { status: 'publicado', id: res.id, link: res.link, em: new Date().toISOString(), ...(res.rascunho ? { rascunho: true } : {}) };
        log(`${REDES[r].nome}: ${res.rascunho ? 'rascunho enviado para a caixa do app' : 'publicado'} ${pasta} ${res.link}`);
      } catch (e) {
        if (e.pular) { post.resultados[r] = { status: 'pulado', motivo: e.message }; log(`${REDES[r].nome}: pulado (${e.message})`); grava(pasta, post); continue; }
        if (e.adiar) { adiar = true; log(`${REDES[r].nome}: ${e.message}`); continue; }
        post.resultados[r] = { status: 'falhou', erro: esconde(e.message), em: new Date().toISOString() };
        erros.push(`${REDES[r].nome}: ${esconde(e.message)}`); log(`${REDES[r].nome}: falhou ${pasta}: ${e.message}`);
      }
      grava(pasta, post);
    }
    const links = redes.map(r => post.resultados[r] && post.resultados[r].link).filter(Boolean);
    if (adiar && !erros.length) { post.status = 'aprovado'; grava(pasta, post); return { falhou: false, publicou: null }; }   // volta na próxima rodada só para a rede que faltou
    if (!erros.length) {
      Object.assign(post, { status: 'publicado', publicado_em: new Date().toISOString(), link: links[0] || '' }); delete post.erro;
      grava(pasta, post); publicou = pasta;
      for (const f of fs.readdirSync(path.join(FILA, pasta))) if (/\.(jpe?g|mp4)$/i.test(f)) fs.unlinkSync(path.join(FILA, pasta, f));   // libera espaço no repositório
    } else {
      // ao aprovar de novo no app, só as redes que falharam são tentadas outra vez
      Object.assign(post, { status: 'falhou', erro: erros.join(' · ') + (links.length ? ' (as outras redes já saíram)' : '') });
      grava(pasta, post); falhou = true;
    }
  }
  for (const { pasta, post } of posts) if (post.status === 'publicando' && pasta !== publicou && Date.now() - Date.parse(post.tentativa_em || 0) > 36e5) {
    post.status = 'conferir'; post.erro = 'A publicação foi interrompida. Veja nas redes se o post saiu antes de aprovar de novo.'; grava(pasta, post); falhou = true;
  }
  await renovaTokens();
  return { falhou, publicou };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  roda().then(r => { if (r.falhou) process.exitCode = 1; }).catch(e => { log('Erro:', e.message); process.exitCode = 1; });
}
