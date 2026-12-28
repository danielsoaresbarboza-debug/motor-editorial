# Postagem automática do Motor D27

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

## Status de um post
| Status | Significado |
|---|---|
| `aguardando` | Esperando a sua aprovação. |
| `aprovado` | Sai no horário marcado. |
| `publicando` | O robô está postando agora. |
| `publicado` | Saiu. Tem o link e as imagens foram apagadas do repositório. |
| `falhou` | O Instagram recusou. O motivo aparece no app; mude o horário para tentar de novo. |
| `atrasado` | Passou mais de 6 h do horário sem publicar. Escolha outro horário. |
| `conferir` | A publicação foi interrompida. Veja no Instagram se saiu antes de reaprovar. |

## Limites do Instagram
- Pela API: só JPEG, de 4:5 a 1,91:1 (o app exporta 1080×1350).
- Até 100 posts por dia.
- Sem música.

O repositório é público: as imagens ficam visíveis no GitHub entre o envio e a publicação.
