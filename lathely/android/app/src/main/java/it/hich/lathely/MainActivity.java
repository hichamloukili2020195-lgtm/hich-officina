package it.hich.lathely;

import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Apre Lathely (assets/www) in una WebView e le da vibrazione, salvataggio, condivisione, scelta dei file e tasto Indietro. */
public class MainActivity extends Activity {
    private static final int SCEGLI = 1;
    private static final int SALVA = 2;
    private WebView web;
    private ValueCallback<Uri[]> attesa;            // <input type=file> della pagina
    private String daSalvare;                       // testo in attesa della cartella scelta

    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setBackgroundColor(0xff1d5c4d);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (attesa != null) attesa.onReceiveValue(null);
                attesa = cb;
                // i programmi (.nc, .txt) non hanno un tipo riconosciuto: si mostrano tutti i file
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, SCEGLI); } catch (Exception e) { attesa = null; return false; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            /** Il motore delle pagine si e fermato (poca memoria): si riapre la schermata invece di chiudere l'app. */
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                if (v == web) { web = null; recreate(); }
                v.destroy();
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !"file".equals(r.getUrl().getScheme());
            }
        });
        web.addJavascriptInterface(new Ponte(), "Android");
        setContentView(web);
        margini();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::indietro);
        }
        if (stato == null || web.restoreState(stato) == null) web.loadUrl("file:///android_asset/www/index.html");
    }

    /** Android 15 e successivi disegnano sotto le barre: si lasciano i margini del sistema e della tastiera. */
    private void margini() {
        if (Build.VERSION.SDK_INT < 35) return;
        View radice = findViewById(android.R.id.content);
        radice.setOnApplyWindowInsetsListener((v, ins) -> {
            android.graphics.Insets b = ins.getInsets(android.view.WindowInsets.Type.systemBars()
                    | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return android.view.WindowInsets.CONSUMED;
        });
        radice.requestApplyInsets();
    }

    /** Colori delle barre del telefono uguali a quelli dell'app. */
    @SuppressWarnings("deprecation")
    private void barre(boolean scuro) {
        int fondo = scuro ? 0xff0f1815 : 0xffe6ece9, sotto = scuro ? 0xff18241f : 0xfffbfdfc;
        findViewById(android.R.id.content).setBackgroundColor(fondo);
        if (web != null) web.setBackgroundColor(fondo);
        // sotto Android 8 le icone della barra dei tasti restano chiare: la barra si lascia scura
        getWindow().setStatusBarColor(fondo);
        getWindow().setNavigationBarColor(Build.VERSION.SDK_INT >= 26 ? sotto : 0xff0f1815);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (c != null) c.setSystemBarsAppearance(scuro ? 0 : m, m);
        } else {
            int f = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
            getWindow().getDecorView().setSystemUiVisibility(scuro ? 0 : f);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle stato) {
        super.onSaveInstanceState(stato);
        if (web != null) web.saveState(stato);
    }

    @Override
    protected void onPause() {
        if (web != null) { web.evaluateJavascript("window.L && L.salvaOra && L.salvaOra()", null); web.onPause(); }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { indietro(); }

    /** Indietro: chiude quello che sta sopra, poi torna alla schermata prima; dalla prima schermata si esce. */
    private void indietro() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(window.L && L.indietro && L.indietro()) ? 'si' : 'no'", v -> {
            if (v == null || !v.contains("si")) finish();
        });
    }

    @Override
    protected void onActivityResult(int richiesta, int esito, Intent dati) {
        super.onActivityResult(richiesta, esito, dati);
        Uri u = esito == RESULT_OK && dati != null ? dati.getData() : null;
        if (richiesta == SCEGLI) {
            if (attesa != null) attesa.onReceiveValue(u == null ? null : new Uri[]{u});
            attesa = null;
        } else if (richiesta == SALVA) {
            if (u != null && daSalvare != null) {
                try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
                    o.write(daSalvare.getBytes(StandardCharsets.UTF_8));
                    avviso("File salvato");
                } catch (Exception e) { avviso("Non salvato: " + e.getMessage()); }
            }
            daSalvare = null;
        }
    }

    private void avviso(String t) { Toast.makeText(this, t, Toast.LENGTH_SHORT).show(); }

    /** Le funzioni del telefono che la pagina puo chiamare: window.Android. */
    private class Ponte {
        @JavascriptInterface
        public void vibra(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            int t = Math.max(1, Math.min(400, ms));
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(t, VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(t);
        }

        @JavascriptInterface
        public void tema(boolean scuro) { runOnUiThread(() -> barre(scuro)); }

        @JavascriptInterface
        public void salva(String nome, String testo) {
            runOnUiThread(() -> {
                daSalvare = testo;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, pulito(nome));
                try { startActivityForResult(i, SALVA); } catch (Exception e) { daSalvare = null; avviso("Nessuna app per salvare i file"); }
            });
        }

        @JavascriptInterface
        public void condividi(String nome, String testo) {
            runOnUiThread(() -> {
                try {
                    File d = new File(getCacheDir(), "condivisi");
                    d.mkdirs();
                    File[] vecchi = d.listFiles();
                    if (vecchi != null) for (File f : vecchi) f.delete();
                    File f = new File(d, pulito(nome));
                    try (FileOutputStream o = new FileOutputStream(f)) { o.write(testo.getBytes(StandardCharsets.UTF_8)); }
                    Uri u = new Uri.Builder().scheme("content").authority("it.hich.lathely.condivisi").appendPath(f.getName()).build();
                    Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM, u)
                            .putExtra(Intent.EXTRA_SUBJECT, f.getName()).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    i.setClipData(ClipData.newRawUri(f.getName(), u));
                    startActivity(Intent.createChooser(i, "Condividi"));
                } catch (Exception e) { avviso("Non condiviso: " + e.getMessage()); }
            });
        }

        private String pulito(String n) {
            String s = n == null ? "" : n.replaceAll("[^A-Za-z0-9._-]+", "_");
            return s.isEmpty() ? "programma.nc" : s;
        }
    }
}
