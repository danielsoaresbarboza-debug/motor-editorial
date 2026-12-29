// TikTok: envia o carrossel como RASCUNHO para a caixa de entrada do TikTok (Content Posting API, MEDIA_UPLOAD).
// O Daniel abre a notificação no TikTok, escolhe a música e posta. O token fica CIFRADO no repositório
// (automacao/tiktok.token.enc), com a chave no segredo TIKTOK_CHAVE, porque o TikTok troca o refresh token a cada renovação.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const RAIZ = process.env.D27_RAIZ || process.cwd();
const ARQ = path.join(RAIZ, 'automacao', 'tiktok.token.enc');
const KEY = process.env.TIKTOK_CLIENT_KEY || '', SECRET = process.env.TIKTOK_CLIENT_SECRET || '', CHAVE = process.env.TIKTOK_CHAVE || '';
const REPO = process.env.GITHUB_REPOSITORY || 'danielsoaresbarboza-debug/motor-editorial';
export const REDIRECT = process.env.TIKTOK_REDIRECT || `https://${REPO.split('/')[0]}.github.io/${REPO.split('/')[1]}/tiktok/`;
const API = 'https://open.tiktokapis.com/v2';
export const configurado = () => !!(KEY && SECRET && CHAVE);
export const conectado = () => configurado() && fs.existsSync(ARQ);

const k32 = () => crypto.createHash('sha256').update(CHAVE).digest();
function cifra(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k32(), iv);
  const dados = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]).toString('base64');
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), dados }) + '\n';
}
function decifra(txt) {
  const j = JSON.parse(txt), d = crypto.createDecipheriv('aes-256-gcm', k32(), Buffer.from(j.iv, 'base64'));
  d.setAuthTag(Buffer.from(j.tag, 'base64'));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(j.dados, 'base64')), d.final()]).toString('utf8'));
}
const guarda = t => fs.writeFileSync(ARQ, cifra(t));

// http (pode ser trocado por um falso nos testes)
let http = async (url, opt) => { const r = await fetch(url, opt); const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch { j = { bruto: txt.slice(0, 200) }; } return { ok: r.ok, status: r.status, j }; };
export function usaHttp(f) { http = f; }

async function pedeToken(campos) {
  const { j } = await http(`${API}/oauth/token/`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Cache-Control': 'no-cache' }, body: new URLSearchParams({ client_key: KEY, client_secret: SECRET, ...campos }).toString() });
  if (!j.access_token) throw new Error(`TikTok recusou o token: ${j.error_description || j.error || j.message || 'sem detalhe'}`);
  const agora = Date.now();
  return { access_token: j.access_token, expira: agora + (j.expires_in || 86400) * 1000, refresh_token: j.refresh_token, refresh_expira: agora + (j.refresh_expires_in || 31536000) * 1000, open_id: j.open_id, scope: j.scope };
}
// troca o código do login (página /tiktok/) por tokens e guarda cifrado
export async function conectar(codigo) {
  if (!configurado()) throw new Error('faltam os segredos TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET e TIKTOK_CHAVE');
  const code = decodeURIComponent(String(codigo).trim().replace(/^.*[?&]code=/, '').replace(/&.*$/, ''));
  const t = await pedeToken({ code, grant_type: 'authorization_code', redirect_uri: REDIRECT });
  guarda(t); return t;
}
// access token válido (renova só quando vence: o refresh token muda a cada renovação)
async function acesso() {
  const t = decifra(fs.readFileSync(ARQ, 'utf8'));
  if (t.access_token && t.expira - Date.now() > 10 * 60000) return t;
  if (!t.refresh_token || t.refresh_expira < Date.now()) throw new Error('a conexão com o TikTok venceu: conecte de novo pela página /tiktok/');
  const n = await pedeToken({ grant_type: 'refresh_token', refresh_token: t.refresh_token });
  guarda(n); return n;
}

const urlPages = (pasta, arq) => `https://${REPO.split('/')[0]}.github.io/${REPO.split('/')[1]}/fila/${encodeURIComponent(pasta)}/${encodeURIComponent(arq)}`;
const espera = ms => new Promise(r => setTimeout(r, ms));

export async function publicaTikTok(pasta, post, imgs, legenda) {
  if (!conectado()) throw new Error('TikTok não conectado (veja automacao/LEIA-ME.md)');
  if (!imgs.length) { const e = new Error('o TikTok só recebe posts com imagens'); e.pular = true; throw e; }
  // o TikTok baixa as fotos pelo GitHub Pages; logo depois do envio elas podem ainda não estar no ar
  const u0 = urlPages(pasta, imgs[0]);
  const teste = await http(u0, { method: 'HEAD' }).catch(() => ({ ok: false }));
  if (!teste.ok) { const e = new Error('as imagens ainda não estão no GitHub Pages; tento na próxima rodada'); e.adiar = true; throw e; }
  const t = await acesso();
  const corpo = {
    post_info: { title: String(post.titulo || '').slice(0, 90), description: String(legenda || '').replace(/\n*Fotos: .*$/s, '').slice(0, 4000) },
    source_info: { source: 'PULL_FROM_URL', photo_cover_index: 0, photo_images: imgs.slice(0, 35).map(f => urlPages(pasta, f)) },
    post_mode: 'MEDIA_UPLOAD', media_type: 'PHOTO',
  };
  const ini = await http(`${API}/post/publish/content/init/`, { method: 'POST', headers: { Authorization: `Bearer ${t.access_token}`, 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(corpo) });
  const pid = ini.j && ini.j.data && ini.j.data.publish_id;
  if (!pid) throw new Error(`TikTok: ${(ini.j && ini.j.error && (ini.j.error.message || ini.j.error.code)) || 'envio recusado'}`);
  // espera o TikTok baixar as fotos (só então dá para apagar do repositório)
  for (let k = 0; k < 24; k++) {
    await espera(5000);
    const st = await http(`${API}/post/publish/status/fetch/`, { method: 'POST', headers: { Authorization: `Bearer ${t.access_token}`, 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify({ publish_id: pid }) });
    const d = (st.j && st.j.data) || {};
    if (d.status === 'SEND_TO_USER_INBOX' || d.status === 'PUBLISH_COMPLETE') return { id: pid, link: '', rascunho: true };
    if (d.status === 'FAILED') throw new Error(`TikTok recusou: ${d.fail_reason || 'sem motivo'}`);
  }
  return { id: pid, link: '', rascunho: true, aviso: 'o TikTok ainda estava processando' };
}
