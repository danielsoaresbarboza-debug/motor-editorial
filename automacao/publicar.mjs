// Robô de postagem do Motor D27.
// Roda no GitHub Actions a cada 15 min. Lê fila/<post>/post.json e publica no Instagram,
// pela API oficial, o post APROVADO cujo horário já chegou (no máximo um por execução).
// Segredos (Settings → Secrets → Actions): IG_ACCESS_TOKEN e IG_USER_ID. Nunca são impressos.
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = process.env.D27_RAIZ || process.cwd();
const FILA = path.join(RAIZ, 'fila');
const ESTADO = path.join(RAIZ, 'automacao', 'estado.json');
const SECO = process.argv.includes('--teste');                 // só confere, não publica
const ATRASO_MAX_H = +(process.env.D27_ATRASO_MAX_H || 6);       // passou disso, não posta (evita post fora de hora)
const REPO = process.env.GITHUB_REPOSITORY || 'danielsoaresbarboza-debug/motor-editorial';
const SHA = process.env.D27_SHA || process.env.GITHUB_SHA || 'main';
const TOKEN = process.env.IG_ACCESS_TOKEN || ''; let USER = process.env.IG_USER_ID || '';   // o ID é opcional: o robô descobre pelo token
const VERSAO = process.env.IG_API_VERSION || 'v23.0';
// Token do "Login do Instagram" (IG...) usa graph.instagram.com; token do Facebook (EAA...) usa graph.facebook.com
const HOST = process.env.IG_HOST || (TOKEN.startsWith('EAA') ? 'https://graph.facebook.com' : 'https://graph.instagram.com');

const esconde = t => { let s = String(t); for (const v of [TOKEN, USER]) if (v && v.length > 3) s = s.split(v).join('***'); return s.replace(/access_token=[^&\s"]+/g, 'access_token=***'); };
const log = (...a) => console.log(esconde(a.join(' ')));
const espera = ms => new Promise(r => setTimeout(r, ms));

// cliente da API (pode ser trocado por um falso nos testes)
let api = {
  async chama(metodo, rota, params) {
    const url = `${HOST}/${VERSAO}/${rota}`;
    const r = await fetch(url, { method: metodo, headers: { Authorization: `Bearer ${TOKEN}`, ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, body: params ? new URLSearchParams(params).toString() : undefined });
    const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch { j = { bruto: txt.slice(0, 200) }; }
    if (!r.ok || j.error) throw new Error(`${metodo} ${rota.split('?')[0]}: ${(j.error && (j.error.error_user_msg || j.error.message)) || r.status}`);
    return j;
  },
};
export function usaApi(falsa) { api = falsa; }

async function esperaPronto(id) {
  for (let k = 0; k < 30; k++) {
    const j = await api.chama('GET', `${id}?fields=status_code`);
    if (j.status_code === 'FINISHED') return;
    if (j.status_code === 'ERROR' || j.status_code === 'EXPIRED') throw new Error(`o Instagram recusou a mídia (${j.status_code})`);
    await espera(k < 5 ? 2000 : 5000);
  }
  throw new Error('o Instagram demorou demais para processar as imagens');
}

const urlPublica = (pasta, arq) => `https://raw.githubusercontent.com/${REPO}/${SHA}/fila/${encodeURIComponent(pasta)}/${encodeURIComponent(arq)}`;

export async function publicaPost(pasta, post) {
  const dir = path.join(FILA, pasta);
  const imgs = fs.readdirSync(dir).filter(f => /^\d+\.jpe?g$/i.test(f)).sort();
  if (!imgs.length) throw new Error('a pasta não tem imagens');
  if (imgs.length > 20) throw new Error('o Instagram aceita no máximo 20 imagens por carrossel');
  const legenda = fs.existsSync(path.join(dir, 'legenda.txt')) ? fs.readFileSync(path.join(dir, 'legenda.txt'), 'utf8').slice(0, 2200) : '';
  let criacao;
  if (imgs.length === 1) {
    criacao = (await api.chama('POST', `${USER}/media`, { image_url: urlPublica(pasta, imgs[0]), caption: legenda })).id;
  } else {
    const filhos = [];
    for (const f of imgs) { filhos.push((await api.chama('POST', `${USER}/media`, { image_url: urlPublica(pasta, f), is_carousel_item: 'true' })).id); }
    for (const id of filhos) await esperaPronto(id);
    criacao = (await api.chama('POST', `${USER}/media`, { media_type: 'CAROUSEL', children: filhos.join(','), caption: legenda })).id;
  }
  await esperaPronto(criacao);
  const pub = await api.chama('POST', `${USER}/media_publish`, { creation_id: criacao });
  let link = '';
  try { link = (await api.chama('GET', `${pub.id}?fields=permalink`)).permalink || ''; } catch {}
  return { id: pub.id, link, n: imgs.length };
}

function lePosts() {
  if (!fs.existsSync(FILA)) return [];
  return fs.readdirSync(FILA, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => {
    try { return { pasta: d.name, post: JSON.parse(fs.readFileSync(path.join(FILA, d.name, 'post.json'), 'utf8')) }; } catch { return null; }
  }).filter(Boolean);
}
const grava = (pasta, post) => fs.writeFileSync(path.join(FILA, pasta, 'post.json'), JSON.stringify(post, null, 2) + '\n');

async function renovaToken() {
  // tokens do Login do Instagram duram 60 dias; renovar estende a validade. Uma vez por semana.
  if (!TOKEN || TOKEN.startsWith('EAA') || SECO) return;
  let est = {}; try { est = JSON.parse(fs.readFileSync(ESTADO, 'utf8')); } catch {}
  if (est.renovado_em && Date.now() - Date.parse(est.renovado_em) < 7 * 864e5) return;
  try {
    const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(TOKEN)}`);
    const j = await r.json();
    if (j.access_token) {
      est.renovado_em = new Date().toISOString(); est.expira_em = new Date(Date.now() + (j.expires_in || 0) * 1000).toISOString();
      est.token_mudou = j.access_token !== TOKEN;
      fs.writeFileSync(ESTADO, JSON.stringify(est, null, 2) + '\n');
      log(`Token renovado; válido até ${est.expira_em.slice(0, 10)}.` + (est.token_mudou ? ' ATENÇÃO: o Instagram devolveu um token novo; atualize o segredo IG_ACCESS_TOKEN.' : ''));
    } else log('Não consegui renovar o token agora:', (j.error && j.error.message) || '');
  } catch (e) { log('Não consegui renovar o token agora:', e.message); }
}

export async function roda(agora = new Date()) {
  const posts = lePosts();
  let falhou = false, publicou = null;
  // posts muito atrasados não saem (o horário perdeu o sentido); ficam marcados para você reagendar no app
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
    if (!TOKEN) { log('Falta o segredo IG_ACCESS_TOKEN.'); return { falhou: true }; }
    if (!USER && !SECO) { try { const eu = await api.chama('GET', 'me?fields=user_id,username'); USER = String(eu.user_id || eu.id || ''); log(`Conta: @${eu.username || '?'}`); } catch (e) { log('Token recusado pelo Instagram:', e.message); return { falhou: true }; } }
    if (SECO) { log(`(teste) publicaria: ${pasta}`); return { falhou, publicou: pasta }; }
    // marca antes de chamar a API: se o robô cair no meio, não publica duas vezes
    post.status = 'publicando'; post.tentativa_em = new Date().toISOString(); grava(pasta, post);
    try {
      const r = await publicaPost(pasta, post);
      Object.assign(post, { status: 'publicado', publicado_em: new Date().toISOString(), media_id: r.id, link: r.link, erro: undefined });
      grava(pasta, post); publicou = pasta; log(`Publicado: ${pasta} (${r.n} imagens) ${r.link}`);
      for (const f of fs.readdirSync(path.join(FILA, pasta))) if (/\.jpe?g$/i.test(f)) fs.unlinkSync(path.join(FILA, pasta, f));   // libera espaço no repositório
    } catch (e) {
      Object.assign(post, { status: 'falhou', erro: esconde(e.message) }); grava(pasta, post); falhou = true; log(`Falhou: ${pasta}: ${e.message}`);
    }
  }
  // um post que ficou "publicando" por mais de 1 h (robô caiu): confira no Instagram antes de reaprovar
  for (const { pasta, post } of posts) if (post.status === 'publicando' && pasta !== publicou && Date.now() - Date.parse(post.tentativa_em || 0) > 36e5) {
    post.status = 'conferir'; post.erro = 'A publicação foi interrompida. Veja no Instagram se o post saiu antes de aprovar de novo.'; grava(pasta, post); falhou = true;
  }
  await renovaToken();
  return { falhou, publicou };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  roda().then(r => { if (r.falhou) process.exitCode = 1; }).catch(e => { log('Erro:', e.message); process.exitCode = 1; });
}
