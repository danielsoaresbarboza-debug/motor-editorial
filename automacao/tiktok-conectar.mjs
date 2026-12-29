// Usado pelo workflow "Conectar TikTok": troca o código do login por tokens e guarda cifrado.
import { conectar } from './tiktok.mjs';
const codigo = process.env.CODIGO || process.argv[2] || '';
if (!codigo) { console.log('Cole o código que a página /tiktok/ mostrou.'); process.exit(1); }
conectar(codigo).then(t => console.log(`TikTok conectado. Permissões: ${t.scope || '?'}. Conexão válida até ${new Date(t.refresh_expira).toISOString().slice(0, 10)}.`))
  .catch(e => { console.log('Não consegui conectar:', e.message); process.exit(1); });
