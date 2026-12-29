# Postagem automática do Motor D27 (Instagram, Threads e TikTok)

**Fluxo:**
1. O app (aba Fila) grava cada post em `fila/<data>-<título>/`:
   - `01.jpg…` em 1080×1350;
   - `legenda.txt`;
   - `post.json` com status e horário.
2. Você aprova no app.
3. O robô (`.github/workflows/postar-instagram.yml` + `automacao/publicar.mjs`) roda a cada 15 min e publica pela API oficial o post aprovado cujo horário chegou. Publica um post por rodada.

## Configuração (uma vez só, ~15 min)

1. **Conta do Instagram Profissional:** no app do Instagram, Configurações → Tipo de conta e ferramentas → Mudar para conta profissional (Criador serve).
2. **App na Meta:**
   - Em https://developers.facebook.com/apps, toque em Criar app.
   - Escolha o caso de uso "Gerenciar mensagens e conteúdo no Instagram".
3. **Token:**
   - No painel do app, abra Instagram → Configuração da API com login do Instagram.
   - Em "Gerar tokens de acesso", toque em Adicionar conta e entre com o seu Instagram (aceite o convite de testador, se pedir).
   - Toque em Gerar token e copie. Ele vale 60 dias e o robô renova toda semana.
   - O app pode ficar em modo de desenvolvimento: para postar na sua própria conta não precisa de revisão da Meta.
4. **Segredo no GitHub:**
   - Abra https://github.com/danielsoaresbarboza-debug/motor-editorial/settings/secrets/actions e toque em New repository secret.
   - Nome: `IG_ACCESS_TOKEN`. Valor: o token copiado.
   - O ID da conta é opcional (`IG_USER_ID`): o robô descobre sozinho.
5. **Token do GitHub para o app:**
   - Abra https://github.com/settings/personal-access-tokens/new.
   - Em Repository access, marque Only select repositories → `motor-editorial`.
   - Em Permissions, coloque Contents como Read and write.
   - Copie o token e cole no app em Fila → Conexão com o GitHub → Testar conexão.
6. **Teste:**
   - No GitHub, abra Actions → Postar no Instagram → Run workflow, marcando "Só conferir a fila". Isso não publica nada.
   - Depois, envie um post do app, aprove com o horário de daqui a 5 minutos e espere a próxima rodada.

## Threads (opcional, ~10 min)
1. No mesmo app da Meta, adicione o caso de uso **"Acessar a API do Threads"**, com as permissões `threads_basic` e `threads_content_publish`.
2. Em Funções do app → **Testadores do Threads**, adicione a sua conta do Threads. Depois aceite o convite no app do Threads: Configurações → Conta → Permissões de sites → Convites.
3. Nas configurações do caso de uso do Threads, gere o **token de acesso do usuário** (longo, 60 dias) e copie.
4. No GitHub, crie o segredo `THREADS_ACCESS_TOKEN` com esse token. O robô renova toda semana.
5. No app, aba Fila → Redes:
   - marque **Threads** para os carrosséis também saírem lá;
   - os posts de texto vêm no JSON (`"threads":[...]`, veja o guia do JSON).
   - Em "Postar sozinho os temas comuns", o que tiver as palavras da lista de temas sensíveis continua esperando a sua aprovação.

## TikTok (opcional, ~20 min): carrossel como rascunho na caixa do TikTok
Sem auditoria do TikTok, posts diretos saem só como privados. Por isso o robô manda **rascunho**: chega uma notificação no TikTok, você escolhe a música e posta.

1. **Criar o app:** em https://developers.tiktok.com, abra Manage apps → Connect an app. Preencha:
   - **Terms of Service URL:** https://danielsoaresbarboza-debug.github.io/motor-editorial/tiktok/termos.html
   - **Privacy Policy URL:** https://danielsoaresbarboza-debug.github.io/motor-editorial/tiktok/privacidade.html
   - **Plataforma:** Web. **Site:** https://danielsoaresbarboza-debug.github.io/motor-editorial/
2. **Produtos:**
   - **Login Kit**, com o Redirect URI `https://danielsoaresbarboza-debug.github.io/motor-editorial/tiktok/`;
   - **Content Posting API**, com os escopos `user.info.basic` e `video.upload`. Não precisa ligar "Direct Post".
3. **Verificar o endereço das fotos:**
   - Em URL properties, adicione o prefixo `https://danielsoaresbarboza-debug.github.io/motor-editorial/`.
   - O TikTok entrega um arquivo de assinatura: mande o arquivo para o Claude colocar no repositório e depois toque em Verify.
4. **Sandbox (para usar já, sem revisão):** crie um Sandbox no app e adicione a sua conta do TikTok como Target user.
5. **Segredos no GitHub (Settings → Secrets → Actions):**
   - `TIKTOK_CLIENT_KEY` e `TIKTOK_CLIENT_SECRET`, que estão na página do app;
   - `TIKTOK_CHAVE`, uma senha longa qualquer, inventada por você. Ela cifra o acesso guardado no repositório e não pode mudar depois.
6. **Conectar:**
   - Abra https://danielsoaresbarboza-debug.github.io/motor-editorial/tiktok/, cole a client key, entre com o TikTok e copie o código.
   - No GitHub, abra Actions → **Conectar TikTok** → Run workflow e cole o código. O código vale por poucos minutos.
7. **No Motor:** aba Fila → Redes → marque **TikTok**.

A conexão vale 1 ano e o robô renova sozinho. Se vencer, repita o passo 6.

## Status de um post
| Status | Significado |
|---|---|
| `aguardando` | Esperando a sua aprovação. |
| `aprovado` | Sai no horário marcado. |
| `publicando` | O robô está postando agora. |
| `publicado` | Saiu. Tem o link e as imagens foram apagadas do repositório. |
| `falhou` | Uma rede recusou. O motivo aparece no app. Ao aprovar de novo, só a rede que falhou é tentada outra vez. |
| `atrasado` | Passou mais de 6 h do horário sem publicar. Escolha outro horário. |
| `conferir` | A publicação foi interrompida. Veja no Instagram se saiu antes de reaprovar. |

## Limites do Instagram
- Pela API: só JPEG, de 4:5 a 1,91:1 (o app exporta 1080×1350).
- Até 100 posts por dia.
- Sem música.

Threads: até 500 caracteres por parte, 250 posts por dia.

O repositório é público: as imagens ficam visíveis no GitHub entre o envio e a publicação.
