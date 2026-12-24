package pro.danielbarboza.d27;

import android.app.Activity;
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
        s.setUserAgentString(s.getUserAgentString() + " MotorD27App/2");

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

    /** Grava um PNG na galeria (Imagens/Motor D27) e devolve o endereço. */
    Uri gravaImagem(String nome, byte[] bytes) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Images.Media.DISPLAY_NAME, nome);
            cv.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
            cv.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Motor D27");
            Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
            if (u == null) throw new Exception("sem espaço");
            OutputStream o = getContentResolver().openOutputStream(u);
            o.write(bytes);
            o.close();
            return u;
        } else {
            File pasta = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "Motor D27");
            pasta.mkdirs();
            File f = new File(pasta, nome);
            FileOutputStream o = new FileOutputStream(f);
            o.write(bytes);
            o.close();
            MediaScannerConnection.scanFile(this, new String[]{f.getAbsolutePath()}, new String[]{"image/png"}, null);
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
                for (int k = 0; k < a.length(); k++) {
                    JSONObject o = a.getJSONObject(k);
                    uris.add(gravaImagem(o.getString("nome"), Base64.decode(o.getString("b64"), Base64.DEFAULT)));
                }
                final Intent i = new Intent(uris.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
                i.setType("image/png");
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
        public String versao() { return "2.0"; }
    }
}
