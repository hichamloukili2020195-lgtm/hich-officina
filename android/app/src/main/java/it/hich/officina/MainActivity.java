package it.hich.officina;

import android.app.Activity;
import android.content.ClipData;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.graphics.Rect;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.text.TextRecognizer;

import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Apre CNC Toolbox (assets/www) in una WebView e le da salvataggio, condivisione, appunti e scelta dei file. */
public class MainActivity extends Activity {
    private static final int SCEGLI_FILE = 1;
    private static final int SALVA_IN = 2;
    private static final int SCEGLI_INPUT = 3;
    private static final int LEGGI_FOTO = 4;
    private WebView web;
    private WebView stampa;                         // la pagina da stampare resta viva finche la stampa parte
    private ValueCallback<Uri[]> attesaInput;       // <input type=file> della pagina (foto e file)
    private Uri fotoCamera;

    /** Android 15 e successivi disegnano sotto barra di stato e tasti: lascio i margini al sistema,
     *  cosi il contenuto non resta coperto (su Android piu vecchi non cambia nulla). */
    private void margini() {
        if (Build.VERSION.SDK_INT < 35) return;
        final android.view.View radice = findViewById(android.R.id.content);
        radice.setBackgroundColor(0xff0b1220);
        radice.setOnApplyWindowInsetsListener((v, ins) -> {
            android.graphics.Insets b = ins.getInsets(android.view.WindowInsets.Type.systemBars()
                    | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return android.view.WindowInsets.CONSUMED;
        });
        radice.requestApplyInsets();
    }

    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        getWindow().setStatusBarColor(0xff0b1220);
        getWindow().setNavigationBarColor(0xff111a2c);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        web.setBackgroundColor(0xff0b1220);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (attesaInput != null) attesaInput.onReceiveValue(null);
                attesaInput = cb;
                Intent scegli = p.createIntent();
                Intent chooser = Intent.createChooser(scegli, getString(R.string.scegli));
                boolean immagini = false;
                for (String t : p.getAcceptTypes()) if (t != null && t.startsWith("image")) immagini = true;
                fotoCamera = null;
                // "Scatta una foto": il campo ha capture, si apre subito la fotocamera
                if (immagini && p.isCaptureEnabled() && Build.VERSION.SDK_INT >= 29) {
                    try {
                        ContentValues cv = new ContentValues();
                        cv.put(MediaStore.MediaColumns.DISPLAY_NAME, "pezzo_" + System.currentTimeMillis() + ".jpg");
                        cv.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                        cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/CNC Toolbox");
                        fotoCamera = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                        Intent foto = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        foto.putExtra(MediaStore.EXTRA_OUTPUT, fotoCamera);
                        startActivityForResult(foto, SCEGLI_INPUT);
                        return true;
                    } catch (Exception e) { togliFotoVuota(null); }
                }
                if (immagini && Build.VERSION.SDK_INT >= 29) {
                    try {
                        ContentValues cv = new ContentValues();
                        cv.put(MediaStore.MediaColumns.DISPLAY_NAME, "pezzo_" + System.currentTimeMillis() + ".jpg");
                        cv.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                        cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/CNC Toolbox");
                        fotoCamera = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                        Intent foto = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        foto.putExtra(MediaStore.EXTRA_OUTPUT, fotoCamera);
                        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{foto});
                    } catch (Exception e) { fotoCamera = null; }
                }
                try { startActivityForResult(chooser, SCEGLI_INPUT); } catch (Exception e) { attesaInput = null; return false; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            /** Il motore delle pagine si e fermato (poca memoria, 3D pesante): si riapre la schermata invece di chiudere l'app. */
            @Override
            public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                if (v == web) { web = null; recreate(); }
                v.destroy();
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("file".equals(u.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* nessuna app */ }
                return true;
            }
        });
        web.addJavascriptInterface(new Ponte(), "Android");
        Arrivo.avvisa = arrivato;
        setContentView(web);
        margini();
        tastoIndietro();
        // niente da ripristinare (il motore si era fermato: la pagina di prima non c'e piu) = si riapre dalla home, altrimenti lo schermo resterebbe nero
        if (stato != null && stato.getString("fotoCamera") != null) fotoCamera = Uri.parse(stato.getString("fotoCamera"));   // il telefono aveva chiuso l'app mentre si faceva la foto
        if (stato == null || web.restoreState(stato) == null) web.loadUrl("file:///android_asset/www/index.html" + destinazione(getIntent()));
    }

    /** Le scorciatoie dell'icona (hich://vai/cad) aprono direttamente quella schermata. */
    private String destinazione(Intent i) {
        try {
            Uri u = i == null ? null : i.getData();
            if (u != null && "hich".equals(u.getScheme()) && "vai".equals(u.getHost())) {
                String id = u.getLastPathSegment();
                if (id != null && id.matches("cad|calcoli|programma|apri")) return "#" + id;
            }
        } catch (Exception e) { /* si apre dalla home */ }
        return "";
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        String d = destinazione(i);
        if (!d.isEmpty() && web != null) web.evaluateJavascript("location.hash='" + d.substring(1) + "'", null);
    }

    @Override
    protected void onSaveInstanceState(Bundle stato) {
        super.onSaveInstanceState(stato);
        if (web != null) web.saveState(stato);
        if (fotoCamera != null) stato.putString("fotoCamera", fotoCamera.toString());
    }

    /** C'e un file per la pagina (scelto, o mandato da un'altra app). Se la pagina non e ancora pronta lo chiede lei appena aperta. */
    private final Runnable arrivato = () -> js("window.__ricevuto && window.__ricevuto()");

    @Override
    protected void onDestroy() {
        if (Arrivo.avvisa == arrivato) Arrivo.avvisa = null;
        super.onDestroy();
    }

    /** Android 13 e successivi: il gesto Indietro arriva da qui (da Android 16 onBackPressed non viene piu chiamato). */
    private void tastoIndietro() {
        if (Build.VERSION.SDK_INT < 33) return;
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::indietro);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { indietro(); }

    /** Indietro: chiude quello che sta sopra (tastierino, dialogo), poi torna alla schermata prima; dalla home si esce. */
    private void indietro() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(window.App && App.tastoIndietro && App.tastoIndietro()) ? 'si' : 'no'", v -> {
            if (v == null || !v.contains("si")) finish();
        });
    }

    /** Il posto per la foto si prepara prima di aprire la scelta: se poi si sceglie un'immagine gia fatta (o si annulla),
     *  resterebbe un file vuoto nella galleria (Immagini/CNC Toolbox). Si toglie se non e quello usato. */
    private void togliFotoVuota(Uri usata) {
        if (fotoCamera != null && !fotoCamera.equals(usata)) {
            try { getContentResolver().delete(fotoCamera, null, null); } catch (Exception e) { /* niente */ }
        }
        fotoCamera = null;
    }

    @Override
    protected void onActivityResult(int richiesta, int esito, Intent dati) {
        super.onActivityResult(richiesta, esito, dati);
        if (richiesta == SCEGLI_INPUT) {
            Uri[] scelti = null;
            if (esito == RESULT_OK) {
                if (dati != null && dati.getClipData() != null) {
                    scelti = new Uri[dati.getClipData().getItemCount()];
                    for (int i = 0; i < scelti.length; i++) scelti[i] = dati.getClipData().getItemAt(i).getUri();
                } else if (dati != null && dati.getData() != null) scelti = new Uri[]{dati.getData()};
                else if (fotoCamera != null) scelti = new Uri[]{fotoCamera};
            }
            Uri usata = null;
            if (scelti != null) for (Uri x : scelti) if (fotoCamera != null && fotoCamera.equals(x)) usata = x;
            togliFotoVuota(usata);
            if (attesaInput != null) attesaInput.onReceiveValue(scelti);
            attesaInput = null;
            return;
        }
        if (richiesta == LEGGI_FOTO) {
            Uri u = null;
            if (esito == RESULT_OK) u = (dati != null && dati.getData() != null) ? dati.getData() : fotoCamera;
            togliFotoVuota(u);
            if (u == null) { rispostaFoto(null, "Nessuna foto"); return; }
            leggiTesto(u);
            return;
        }
        if (richiesta == SALVA_IN) {
            File f = daSalvare();
            if (esito == RESULT_OK && dati != null && dati.getData() != null) {
                if (!f.exists()) avviso("Non salvato: riprova");
                else try (InputStream in = new FileInputStream(f); OutputStream o = getContentResolver().openOutputStream(dati.getData(), "wt")) {
                    versa(in, o);
                    avviso("File salvato");
                } catch (Exception e) { avviso("Non salvato: " + e.getMessage()); }
            }
            f.delete();
            return;
        }
        if (richiesta != SCEGLI_FILE || esito != RESULT_OK || dati == null || dati.getData() == null) return;
        final Uri scelto = dati.getData();
        new Thread(() -> Ricevi.leggi(this, scelto, true)).start();   // fuori dal filo principale: un file in rete puo farsi aspettare
    }

    /** Legge il testo della foto sul telefono e lo manda alla pagina, riga per riga dall'alto. */
    private void leggiTesto(Uri u) {
        try {
            InputImage img = InputImage.fromFilePath(this, u);
            TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(img)
                .addOnSuccessListener(t -> rispostaFoto(righe(t), null))
                .addOnFailureListener(e -> rispostaFoto(null, "Lettura non riuscita: " + e.getMessage()));
        } catch (Exception e) {
            rispostaFoto(null, "Foto non leggibile: " + e.getMessage());
        }
    }

    /** Le righe del testo letto: i pezzi alla stessa altezza (numero di riga e programma) stanno nella stessa riga. */
    private static String righe(Text t) {
        List<float[]> pos = new ArrayList<>();      // centro y, altezza, sinistra
        List<String> testi = new ArrayList<>();
        for (Text.TextBlock b : t.getTextBlocks()) for (Text.Line l : b.getLines()) {
            Rect r = l.getBoundingBox();
            if (r == null) continue;
            pos.add(new float[]{r.exactCenterY(), r.height(), r.left});
            testi.add(l.getText());
        }
        Integer[] ordine = new Integer[pos.size()];
        for (int i = 0; i < ordine.length; i++) ordine[i] = i;
        java.util.Arrays.sort(ordine, (a, b) -> Float.compare(pos.get(a)[0], pos.get(b)[0]));
        StringBuilder out = new StringBuilder();
        List<Integer> riga = new ArrayList<>();
        float centro = -1, alto = 0;
        for (int k = 0; k <= ordine.length; k++) {
            boolean nuova = k == ordine.length || (centro >= 0 && Math.abs(pos.get(ordine[k])[0] - centro) > Math.max(4, alto * 0.55f));
            if (nuova && !riga.isEmpty()) {
                riga.sort((a, b) -> Float.compare(pos.get(a)[2], pos.get(b)[2]));
                StringBuilder r = new StringBuilder();
                for (Integer i : riga) { if (r.length() > 0) r.append(' '); r.append(testi.get(i)); }
                out.append(r).append('\n');
                riga.clear();
            }
            if (k == ordine.length) break;
            int i = ordine[k];
            if (riga.isEmpty()) { centro = pos.get(i)[0]; alto = pos.get(i)[1]; }
            riga.add(i);
        }
        return out.toString();
    }


    /** Quanto si legge bene: le cifre lette, pesate con la sicurezza del riconoscimento. */
    private static float leggibile(Text t) {
        float s = 0;
        for (Text.TextBlock b : t.getTextBlocks()) for (Text.Line l : b.getLines()) {
            int cifre = 0;
            for (char ch : l.getText().toCharArray()) if (ch >= '0' && ch <= '9') cifre++;
            s += cifre * l.getConfidence();
        }
        return s;
    }

    /** Le righe lette con la posizione sulla foto (in pixel della foto). rot = 90 se lette sulla foto girata. */
    private static void aggiungiRighe(Text t, int rot, int H, JSONArray out, List<float[]> giaBox, List<String> giaTesto) throws Exception {
        for (Text.TextBlock b : t.getTextBlocks()) for (Text.Line l : b.getLines()) {
            Rect r = l.getBoundingBox();
            if (r == null) continue;
            float x0, y0, x1, y1;
            if (rot == 90) { x0 = r.top; x1 = r.bottom; y0 = H - r.right; y1 = H - r.left; }   // foto girata di 90 gradi in senso orario
            else { x0 = r.left; x1 = r.right; y0 = r.top; y1 = r.bottom; }
            String testo = l.getText().trim();
            if (testo.isEmpty()) continue;
            boolean doppia = false;
            for (int i = 0; i < giaBox.size(); i++) {
                float[] g = giaBox.get(i);
                float ix = Math.max(0, Math.min(x1, g[2]) - Math.max(x0, g[0])), iy = Math.max(0, Math.min(y1, g[3]) - Math.max(y0, g[1]));
                float inter = ix * iy, area = Math.min((x1 - x0) * (y1 - y0), (g[2] - g[0]) * (g[3] - g[1]));
                if (area > 0 && inter / area > 0.5f) { doppia = true; break; }
            }
            if (doppia) continue;
            giaBox.add(new float[]{x0, y0, x1, y1}); giaTesto.add(testo);
            JSONObject o = new JSONObject();
            o.put("t", testo); o.put("x", x0); o.put("y", y0); o.put("w", x1 - x0); o.put("h", y1 - y0); o.put("r", rot);
            out.put(o);
        }
    }

    /** La finestra Condividi di Android, senza questa app fra le scelte (dalla 2.83 riceve i file anche lei: Ricevi). */
    private void apriCondividi(Intent i, String nome) {
        Intent scelta = Intent.createChooser(i, getString(R.string.condividi) + " " + nome);
        scelta.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, new android.content.ComponentName[]{new android.content.ComponentName(this, Ricevi.class)});
        startActivity(scelta);
    }

    /** Il tipo che va con l'estensione del nome: con un tipo diverso Android aggiunge la sua (O0001.nc salvato come testo diventa O0001.nc.txt). */
    private static String tipoDi(String nome) {
        int p = nome.lastIndexOf('.');
        String t = p < 0 ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(nome.substring(p + 1).toLowerCase(Locale.ROOT));
        return t == null ? "application/octet-stream" : t;
    }

    /** I byte del testo nella tabella detta dalla pagina (i programmi: una lettera = un byte, come nelle macchine); se una lettera non c'e, in UTF-8. */
    private static byte[] byteDi(String testo, String tabella) {
        try {
            Charset c = Charset.forName(tabella);
            if (c.newEncoder().canEncode(testo)) return testo.getBytes(c);
        } catch (Exception e) { /* tabella che il telefono non conosce */ }
        return testo.getBytes(StandardCharsets.UTF_8);
    }

    /** Il file che aspetta la cartella scelta con "Salva in...": sta su disco perche, se al telefono manca memoria, l'app si chiude mentre si sceglie e poi riparte da capo. */
    private File daSalvare() { return new File(getCacheDir(), "da_salvare"); }

    /** Copia un file, senza tenerlo in memoria. */
    private static void versa(InputStream in, OutputStream o) throws java.io.IOException {
        byte[] b = new byte[65536];
        int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
    }

    /** Nel file ci sono proprio questi byte? */
    private static boolean uguali(InputStream in, byte[] dati) throws java.io.IOException {
        byte[] b = new byte[65536];
        int da = 0, n;
        while ((n = in.read(b)) > 0) for (int i = 0; i < n; i++, da++) if (da >= dati.length || dati[da] != b[i]) return false;
        return da == dati.length;
    }

    /** Il file salvato da qui con questo nome in Download/CNC Toolbox (Android 10 e successivi), oppure null. */
    private Uri cercaInDownload(String nome) {
        if (Build.VERSION.SDK_INT < 29) return null;
        try (Cursor c = getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, new String[]{MediaStore.MediaColumns._ID},
                MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=?",
                new String[]{nome, Environment.DIRECTORY_DOWNLOADS + "/CNC Toolbox/"}, null)) {
            return c != null && c.moveToFirst() ? android.content.ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, c.getLong(0)) : null;
        } catch (Exception e) { return null; }
    }

    /** Scrive un file nuovo in Download/CNC Toolbox (Android 10 e successivi); se non riesce non lascia un file vuoto. */
    private Uri inDownload(String nome, byte[] dati) throws Exception {
        if (Build.VERSION.SDK_INT < 29) throw new Exception("cartella Download non disponibile");
        ContentValues cv = new ContentValues();
        cv.put(MediaStore.MediaColumns.DISPLAY_NAME, nome);
        cv.put(MediaStore.MediaColumns.MIME_TYPE, tipoDi(nome));
        cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/CNC Toolbox");
        Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
        if (u == null) throw new Exception("cartella Download non disponibile");
        try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(dati); }
        catch (Exception e) { getContentResolver().delete(u, null, null); throw e; }
        return u;
    }

    /** Salva e dice dove: il nome e quello vero, perche se c'era gia Android ne da un altro (O0001 (1).nc). */
    private String salva(String nome, byte[] dati, boolean sostituisci) {
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                Uri u = sostituisci ? cercaInDownload(nome) : null;
                if (u != null) { try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(dati); } } else u = inDownload(nome, dati);
                String vero = nome;
                try (Cursor c = getContentResolver().query(u, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null)) { if (c != null && c.moveToFirst() && c.getString(0) != null) vero = c.getString(0); }
                return "Salvato in Download/CNC Toolbox/" + vero;
            }
            File cartella = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), f = new File(cartella, nome);
            int p = nome.lastIndexOf('.') < 0 ? nome.length() : nome.lastIndexOf('.');
            for (int n = 1; !sostituisci && f.exists(); n++) f = new File(cartella, nome.substring(0, p) + " (" + n + ")" + nome.substring(p));
            try (OutputStream o = new FileOutputStream(f)) { o.write(dati); }
            return "Salvato in " + f.getAbsolutePath();
        } catch (Exception e) {
            return "Non salvato: " + e.getMessage();
        }
    }

    private void js(String codice) {
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(codice, null); });
    }

    private void rispostaRighe(String json, String errore) {
        final String js = "window.__righeLette && window.__righeLette(" + (json == null ? "null" : json) + "," + (errore == null ? "null" : JSONObject.quote(errore)) + ")";
        js(js);
    }

    private void rispostaFoto(String testo, String errore) {
        final String js = "window.__fotoLetta ? (window.__fotoLetta(" + (testo == null ? "null" : JSONObject.quote(testo)) + "," + (errore == null ? "null" : JSONObject.quote(errore)) + "), 'si') : 'no'";
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(js, v -> { if (testo != null && (v == null || !v.contains("si"))) Arrivo.foto(testo); });   // la pagina di prima non c'e piu: il testo aspetta la nuova
        });
    }

    private void avviso(String t) {
        // l'avviso lo mostra la pagina (cosi esce nella lingua scelta); se la pagina non c'e, il messaggio di Android
        runOnUiThread(() -> {
            if (web == null) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); return; }
            web.evaluateJavascript("window.App && App.avviso ? (App.avviso(" + JSONObject.quote(t) + "), 'si') : 'no'", v -> {
                if (v == null || !v.contains("si")) Toast.makeText(this, t, Toast.LENGTH_LONG).show();
            });
        });
    }

    /** Le funzioni che la pagina chiama con window.Android. */
    private class Ponte {
        /** Legge il testo di una foto data dalla pagina (data URL), con la posizione di ogni riga; anche le scritte in verticale. */
        @JavascriptInterface
        public void leggiImmagine(String dati) {
            new Thread(() -> {
                try {
                    byte[] by = android.util.Base64.decode(dati.substring(dati.indexOf(',') + 1), android.util.Base64.DEFAULT);
                    Bitmap bmp = BitmapFactory.decodeByteArray(by, 0, by.length);
                    if (bmp == null) { rispostaRighe(null, "Foto non leggibile"); return; }
                    int W = bmp.getWidth(), H = bmp.getHeight();
                    TextRecognizer tr = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
                    JSONArray righe = new JSONArray();
                    List<float[]> box = new ArrayList<>();
                    List<String> testi = new ArrayList<>();
                    Text dritta = Tasks.await(tr.process(InputImage.fromBitmap(bmp, 0)));
                    // foto capovolta: si legge anche girata di 180 gradi e si tiene il verso che si legge meglio
                    Matrix c = new Matrix();
                    c.postRotate(180);
                    Bitmap sotto = Bitmap.createBitmap(bmp, 0, 0, W, H, c, true);
                    Text rovescia = Tasks.await(tr.process(InputImage.fromBitmap(sotto, 0)));
                    boolean capovolta = leggibile(rovescia) > 1.3f * leggibile(dritta) + 1f;
                    if (capovolta) { bmp = sotto; dritta = rovescia; }
                    aggiungiRighe(dritta, 0, H, righe, box, testi);
                    Matrix m = new Matrix();
                    m.postRotate(90);
                    Bitmap girata = Bitmap.createBitmap(bmp, 0, 0, W, H, m, true);
                    aggiungiRighe(Tasks.await(tr.process(InputImage.fromBitmap(girata, 0))), 90, H, righe, box, testi);
                    if (capovolta) for (int i = 0; i < righe.length(); i++) {   // le posizioni tornano quelle della foto com'e
                        JSONObject z = righe.getJSONObject(i);
                        z.put("x", W - z.getDouble("x") - z.getDouble("w")); z.put("y", H - z.getDouble("y") - z.getDouble("h"));
                    }
                    JSONObject o = new JSONObject();
                    o.put("w", W); o.put("h", H); o.put("righe", righe);
                    rispostaRighe(o.toString(), null);
                } catch (Exception | OutOfMemoryError e) {
                    rispostaRighe(null, "Lettura non riuscita: " + e.getMessage());
                }
            }).start();
        }

        /** Schermo intero del disegno: "orizzontale" o "verticale" blocca lo schermo, "libero" segue il sensore. */
        @JavascriptInterface
        public void vibra(int ms) {
            try {
                android.os.Vibrator v = (android.os.Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                int d = Math.max(1, Math.min(ms, 60));
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(android.os.VibrationEffect.createOneShot(d, android.os.VibrationEffect.DEFAULT_AMPLITUDE));
                else v.vibrate(d);
            } catch (Exception e) { /* senza vibrazione */ }
        }

        @JavascriptInterface
        public void orientamento(String modo) {
            runOnUiThread(() -> setRequestedOrientation("orizzontale".equals(modo) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : "verticale".equals(modo) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED));
        }

        /** Schermo sempre acceso (durante la simulazione) oppure normale. */
        @JavascriptInterface
        public void schermoAcceso(boolean si) {
            runOnUiThread(() -> {
                if (si) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        /** Un file con questo nome salvato da qui: "no", "uguale" (stesso testo) o "diverso" (la pagina chiede se sostituirlo). */
        @JavascriptInterface
        public String statoFile(String nome, String testo, String tabella) {
            Uri u = cercaInDownload(nome);
            File f = Build.VERSION.SDK_INT >= 29 ? null : new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), nome);
            if (u == null && (f == null || !f.exists())) return "no";
            try (InputStream in = u != null ? getContentResolver().openInputStream(u) : new FileInputStream(f)) {
                return uguali(in, byteDi(testo, tabella)) ? "uguale" : "diverso";
            } catch (Exception e) { return "no"; }   // il file non c'e piu: se ne fa uno nuovo
        }

        @JavascriptInterface
        public String salvaFile(String nome, String testo, String tabella) { return salva(nome, byteDi(testo, tabella), false); }

        /** Come salvaFile, al posto del file che ha gia quel nome. */
        @JavascriptInterface
        public String sostituisciFile(String nome, String testo, String tabella) { return salva(nome, byteDi(testo, tabella), true); }

        /** Salva un file binario (immagine) dato in base64 in Download/CNC Toolbox. */
        @JavascriptInterface
        public String salvaBase64(String nome, String b64, String tipo) {
            try { return salva(nome, android.util.Base64.decode(b64, android.util.Base64.DEFAULT), false); } catch (Exception e) { return "Non salvato: " + e.getMessage(); }
        }

        @JavascriptInterface
        public void condividi(String nome, String testo) {
            // un testo molto lungo non passa da un'app all'altra (limite di Android): si condivide come file
            if (testo.length() > 200000 && Build.VERSION.SDK_INT >= 29) { condividiFile(nome, testo, "text/plain", false, "UTF-8"); return; }
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, nome);
                i.putExtra(Intent.EXTRA_TEXT, testo);
                try { apriCondividi(i, nome); } catch (Exception e) { avviso("Non condiviso: " + e.getMessage()); }
            });
        }

        @JavascriptInterface
        public boolean copia(String testo) {
            ClipboardManager c = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            if (c == null) return false;
            c.setPrimaryClip(ClipData.newPlainText("CNC Toolbox", testo));
            return true;
        }

        /** "Salva in...": Android fa scegliere la cartella (anche di rete, se un'app la offre). */
        @JavascriptInterface
        public void salvaIn(String nome, String testo, String tabella) {
            runOnUiThread(() -> {
                try (OutputStream o = new FileOutputStream(daSalvare())) { o.write(byteDi(testo, tabella)); } catch (Exception e) { avviso("Non salvato: " + e.getMessage()); return; }
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(tipoDi(nome));
                i.putExtra(Intent.EXTRA_TITLE, nome);
                try { startActivityForResult(i, SALVA_IN); } catch (Exception e) { avviso("Nessuna app per scegliere la cartella"); }
            });
        }

        /** Condivide un file binario (immagine) dato in base64: lo salva in Download/CNC Toolbox e apre il menu Condividi. */
        @JavascriptInterface
        public void condividiBase64(String nome, String b64, String tipo) {
            try {
                byte[] dati = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
                String mime = tipo == null || tipo.isEmpty() ? "application/octet-stream" : tipo;
                if (Build.VERSION.SDK_INT < 29) { avviso(salvaBase64(nome, b64, tipo)); return; }
                Uri u = inDownload(nome, dati);
                runOnUiThread(() -> {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType(mime);
                    i.putExtra(Intent.EXTRA_STREAM, u);
                    i.putExtra(Intent.EXTRA_SUBJECT, nome);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    apriCondividi(i, nome);
                });
            } catch (Exception e) {
                avviso("Non condiviso: " + e.getMessage());
            }
        }

        /** Condivide un file vero (salvato in Download/CNC Toolbox), non solo il testo. "sostituisci": al posto di quello che ha gia quel nome, cosi chi lo riceve legge il nome giusto. */
        @JavascriptInterface
        public void condividiFile(String nome, String testo, String tipo, boolean sostituisci, String tabella) {
            if (Build.VERSION.SDK_INT < 29) { condividi(nome, testo); return; }
            try {
                byte[] dati = byteDi(testo, tabella);
                Uri vecchio = sostituisci ? cercaInDownload(nome) : null;
                if (vecchio != null) { try (OutputStream o = getContentResolver().openOutputStream(vecchio, "wt")) { o.write(dati); } }
                Uri u = vecchio != null ? vecchio : inDownload(nome, dati);
                runOnUiThread(() -> {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType(tipo == null || tipo.isEmpty() ? "text/plain" : tipo);
                    i.putExtra(Intent.EXTRA_STREAM, u);
                    i.putExtra(Intent.EXTRA_SUBJECT, nome);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    apriCondividi(i, nome);
                });
            } catch (Exception e) {
                avviso("Non condiviso: " + e.getMessage());
            }
        }

        /** Manda il programma alla macchina via FTP; la risposta arriva a window.__ftpEsito(ok, messaggio). */
        @JavascriptInterface
        public void inviaFtp(String host, int porta, String utente, String password, String cartella, String nome, String testo, String tabella) {
            new Thread(() -> {
                boolean ok;
                String msg;
                try {
                    msg = Ftp.invia(host, porta, utente, password, cartella, nome, byteDi(testo, tabella), 8000);
                    ok = true;
                } catch (Exception e) {
                    msg = "Non inviato: " + e.getMessage();
                    ok = false;
                }
                final String js = "window.__ftpEsito && window.__ftpEsito(" + ok + "," + JSONObject.quote(msg) + ")";
                js(js);
            }).start();
        }

        /** Stampa (o salva in PDF) una pagina HTML, come il foglio di attrezzaggio. */
        @JavascriptInterface
        public void stampa(String titolo, String html) {
            runOnUiThread(() -> {
                stampa = new WebView(MainActivity.this);
                stampa.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView v, String url) {
                        PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (pm != null) pm.print(titolo, v.createPrintDocumentAdapter(titolo), new PrintAttributes.Builder().build());
                    }
                });
                stampa.loadDataWithBaseURL("file:///android_asset/www/", html, "text/html", "UTF-8", null);
            });
        }

        /** Foto di un programma (fotocamera o galleria): il testo letto arriva a window.__fotoLetta(testo, errore). */
        @JavascriptInterface
        public void leggiFoto() {
            runOnUiThread(() -> {
                Intent galleria = new Intent(Intent.ACTION_GET_CONTENT);
                galleria.setType("image/*");
                galleria.addCategory(Intent.CATEGORY_OPENABLE);
                Intent chooser = Intent.createChooser(galleria, getString(R.string.foto_programma));
                fotoCamera = null;
                if (Build.VERSION.SDK_INT >= 29) {
                    try {
                        ContentValues cv = new ContentValues();
                        cv.put(MediaStore.MediaColumns.DISPLAY_NAME, "programma_" + System.currentTimeMillis() + ".jpg");
                        cv.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                        cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/CNC Toolbox");
                        fotoCamera = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                        Intent foto = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        foto.putExtra(MediaStore.EXTRA_OUTPUT, fotoCamera);
                        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{foto});
                    } catch (Exception e) { fotoCamera = null; }
                }
                try { startActivityForResult(chooser, LEGGI_FOTO); } catch (Exception e) { rispostaFoto(null, "Nessuna app per le foto"); }
            });
        }

        /** Il file che aspetta la pagina, in JSON: {nome, misura, scelto}, {errore} o {foto: testo letto}. Vuoto = niente. Il file si prende con pezzoFile. */
        @JavascriptInterface
        public String inAttesa() { return Arrivo.prendi(); }

        /** Un pezzo del file, dal byte "da", in base64: i byte come sono, la codifica (ANSI, UTF-8, Unicode...) la riconosce la pagina. */
        @JavascriptInterface
        public String pezzoFile(int da) { return Arrivo.pezzo(da); }

        /** Fa scegliere un file: poi la pagina lo trova in attesa (window.__ricevuto). */
        @JavascriptInterface
        public void scegliFile() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try { startActivityForResult(i, SCEGLI_FILE); } catch (Exception e) { avviso("Nessuna app per scegliere i file"); }
            });
        }
    }
}
