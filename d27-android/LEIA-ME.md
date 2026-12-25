# Motor D27 — APK (WebView)

App Android que abre https://danielsoaresbarboza-debug.github.io/motor-editorial/d27/ num WebView próprio.

- Compilado pelo GitHub Actions (`.github/workflows/apk-d27.yml`) a cada mudança nesta pasta.
- Assinado com a chave guardada no segredo `D27_KEYSTORE` (nunca no repositório). Sem o segredo, o APK compila mas não é publicado.
- Para publicar um APK novo: aumente `versionCode` em `app/build.gradle` e o campo `apk` em `d27/version.json`. O app avisa e se atualiza sozinho.
- Ponte JavaScript `window.D27App`: `salvar`, `compartilhar`, `colar`, `copiar`, `versao`, `versaoCodigo`, `atualizarApk`.
