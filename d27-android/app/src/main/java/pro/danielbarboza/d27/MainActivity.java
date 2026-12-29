package pro.danielbarboza.d27;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.IntentFilter;
import android.provider.Settings;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;

/**
 * Motor D27: abre o app do GitHub Pages num WebView próprio.
 * O conteúdo se atualiza sozinho (o site muda, o APK não precisa mudar).
 * Ponte "D27App" para o site salvar PNGs na galeria, compartilhar e colar.
 */
public class MainActivity extends Activity {
    static final String URL = "https://danielsoaresbarboza-debug.github.io/motor-editorial/d27/";
    static final String HOST = "danielsoaresbarboza-debug.github.io";
    static final int PEDE_ARQUIVO = 7;

    WebView web;
    ValueCallback<Uri[]> retornoArquivo;
    long baixando = -1;          // download do APK novo
    Uri apkPendente = null;      // espera a permissão de instalar

    /** Quando o APK novo termina de baixar, abre a instalação. */
    final BroadcastReceiver fimDownload = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            long id = i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
            if (id != baixando) return;
            baixando = -1;
            DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            Uri u = dm.getUriForDownloadedFile(id);
            if (u == null) { aviso("O download falhou. Tente de novo."); js("window.d27ApkFalhou&&d27ApkFalhou()"); return; }
            instala(u);
        }
    };

    void instala(Uri u) {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            apkPendente = u;
            aviso("Permita instalar atualizações do Motor D27 e volte");
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            } catch (Exception e) { }
            return;
        }
        apkPendente = null;
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(u, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(i); } catch (Exception e) { aviso("Não consegui abrir a instalação: " + e.getMessage()); }
    }

    void js(final String codigo) {
        runOnUiThread(new Runnable() { public void run() { if (web != null) web.evaluateJavascript(codigo, null); } });
    }

    int codigoVersao() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (apkPendente != null && (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls())) instala(apkPendente);
        js("window.d27Confere&&d27Confere()");   // confere versão nova toda vez que o app volta para a frente
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(fimDownload); } catch (Exception e) { }
        super.onDestroy();
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0E0B08);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " MotorD27App/" + codigoVersao());

        web.addJavascriptInterface(new Ponte(), "D27App");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) {
                    v.loadDataWithBaseURL(null,
                        "<html><body style='background:#0E0B08;color:#F3E9DC;font-family:sans-serif;padding:40px 24px'>"
                        + "<h2>Sem conexão</h2><p>O Motor D27 precisa de internet na primeira vez que abre.</p>"
                        + "<p><a style='color:#FBA122;font-size:20px' href='" + URL + "'>Tentar de novo</a></p></body></html>",
                        "text/html", "utf-8", null);
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (retornoArquivo != null) retornoArquivo.onReceiveValue(null);
                retornoArquivo = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("image/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Escolher foto"), PEDE_ARQUIVO);
                } catch (Exception e) {
                    retornoArquivo = null;
                    return false;
                }
                return true;
            }
        });

        if (Build.VERSION.SDK_INT < 29) {
            try { requestPermissions(new String[]{"android.permission.WRITE_EXTERNAL_STORAGE"}, 1); } catch (Exception e) { }
        }
        IntentFilter f = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(fimDownload, f, Context.RECEIVER_EXPORTED);
        else registerReceiver(fimDownload, f);
        if (b != null) web.restoreState(b); else web.loadUrl(URL);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PEDE_ARQUIVO) {
            Uri[] r = null;
            if (res == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    ClipData c = data.getClipData();
                    r = new Uri[c.getItemCount()];
                    for (int k = 0; k < c.getItemCount(); k++) r[k] = c.getItemAt(k).getUri();
                } else if (data.getData() != null) {
                    r = new Uri[]{data.getData()};
                }
            }
            if (retornoArquivo != null) retornoArquivo.onReceiveValue(r);
            retornoArquivo = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        web.saveState(b);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    /** Grava na galeria (Imagens/Motor D27 ou Filmes/Motor D27) e devolve o endereço. PNG, JPG ou MP4 pelo nome do arquivo. */
    Uri gravaImagem(String nome, byte[] bytes) throws Exception {
        String n = nome.toLowerCase();
        boolean video = n.endsWith(".mp4");
        String mime = video ? "video/mp4" : (n.endsWith(".jpg") || n.endsWith(".jpeg")) ? "image/jpeg" : "image/png";
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.MediaColumns.DISPLAY_NAME, nome);
            cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            cv.put(MediaStore.MediaColumns.RELATIVE_PATH, (video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Motor D27");
            Uri u = getContentResolver().insert(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
            if (u == null) throw new Exception("sem espaço");
            OutputStream o = getContentResolver().openOutputStream(u);
            o.write(bytes);
            o.close();
            return u;
        } else {
            File pasta = new File(Environment.getExternalStoragePublicDirectory(video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES), "Motor D27");
            pasta.mkdirs();
            File f = new File(pasta, nome);
            FileOutputStream o = new FileOutputStream(f);
            o.write(bytes);
            o.close();
            MediaScannerConnection.scanFile(this, new String[]{f.getAbsolutePath()}, new String[]{mime}, null);
            return Uri.fromFile(f);
        }
    }

    void aviso(final String t) {
        runOnUiThread(new Runnable() { public void run() { Toast.makeText(MainActivity.this, t, Toast.LENGTH_SHORT).show(); } });
    }

    class Ponte {
        @JavascriptInterface
        public boolean salvar(String nome, String b64) {
            try {
                gravaImagem(nome, Base64.decode(b64, Base64.DEFAULT));
                aviso("Salvo na galeria: " + nome);
                return true;
            } catch (Exception e) {
                aviso("Não consegui salvar: " + e.getMessage());
                return false;
            }
        }

        @JavascriptInterface
        public boolean compartilhar(String json, String texto) {
            try {
                JSONArray a = new JSONArray(json);
                final ArrayList<Uri> uris = new ArrayList<>();
                boolean temVideo = false;
                for (int k = 0; k < a.length(); k++) {
                    JSONObject o = a.getJSONObject(k);
                    if (o.getString("nome").toLowerCase().endsWith(".mp4")) temVideo = true;
                    uris.add(gravaImagem(o.getString("nome"), Base64.decode(o.getString("b64"), Base64.DEFAULT)));
                }
                final Intent i = new Intent(uris.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
                i.setType(temVideo ? "*/*" : "image/*");
                if (uris.size() == 1) i.putExtra(Intent.EXTRA_STREAM, uris.get(0));
                else i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
                if (texto != null && texto.length() > 0) i.putExtra(Intent.EXTRA_TEXT, texto);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(new Runnable() { public void run() { startActivity(Intent.createChooser(i, "Compartilhar carrossel")); } });
                return true;
            } catch (Exception e) {
                aviso("Não consegui compartilhar: " + e.getMessage());
                return false;
            }
        }

        @JavascriptInterface
        public String colar() {
            try {
                ClipboardManager c = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (c.hasPrimaryClip() && c.getPrimaryClip().getItemCount() > 0) {
                    CharSequence t = c.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this);
                    return t == null ? "" : t.toString();
                }
            } catch (Exception e) { }
            return "";
        }

        @JavascriptInterface
        public boolean copiar(String t) {
            try {
                ClipboardManager c = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                c.setPrimaryClip(ClipData.newPlainText("legenda", t));
                aviso("Copiado");
                return true;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public String versao() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public int versaoCodigo() { return codigoVersao(); }

        /** Baixa o APK novo (com aviso na barra de notificações) e abre a instalação no fim. */
        @JavascriptInterface
        public boolean atualizarApk(String url) {
            try {
                if (baixando != -1) { aviso("A atualização já está baixando"); return true; }
                File destino = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "motor-d27.apk");
                if (destino.exists()) destino.delete();
                DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
                r.setTitle("Motor D27");
                r.setDescription("Baixando a versão nova do aplicativo");
                r.setMimeType("application/vnd.android.package-archive");
                r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                r.setDestinationInExternalFilesDir(MainActivity.this, Environment.DIRECTORY_DOWNLOADS, "motor-d27.apk");
                DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                baixando = dm.enqueue(r);
                aviso("Baixando a atualização…");
                return true;
            } catch (Exception e) {
                aviso("Não consegui baixar: " + e.getMessage());
                return false;
            }
        }
    }
}
