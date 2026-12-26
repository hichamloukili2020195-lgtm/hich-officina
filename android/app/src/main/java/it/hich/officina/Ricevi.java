package it.hich.officina;

import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * Un file mandato da un'altra app ("Condividi" o "Apri con" in posta, messaggi, archivio): apre CNC Toolbox e glielo passa.
 * Non ha una schermata sua. Resta aperta, trasparente, finche il file non e letto: il permesso di leggerlo dura quanto lei.
 * L'app si apre sempre nella sua finestra di prima: due insieme userebbero la stessa memoria.
 */
public class Ricevi extends Activity {
    @Override
    protected void onCreate(Bundle stato) {
        super.onCreate(stato);
        if (stato != null) { finish(); return; }
        final Intent i = getIntent();
        startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClass(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
        new Thread(() -> {
            try {
                Uri u = file(i);
                CharSequence testo = u == null ? i.getCharSequenceExtra(Intent.EXTRA_TEXT) : null;   // un programma scritto in un messaggio
                if (u != null) leggi(this, u, false);
                else if (testo != null) Arrivo.file(cartella(this), "", new ByteArrayInputStream(testo.toString().getBytes(StandardCharsets.UTF_8)), false);
            } catch (Exception e) {
                Arrivo.errore("Il file non si legge: " + e.getMessage(), false);
            }
            runOnUiThread(this::finish);
        }).start();
    }

    /** Il file dentro la richiesta dell'altra app. */
    @SuppressWarnings("deprecation")
    private static Uri file(Intent i) {
        if (Intent.ACTION_VIEW.equals(i.getAction())) return i.getData();
        android.os.Parcelable p = i.getParcelableExtra(Intent.EXTRA_STREAM);
        if (p instanceof Uri) return (Uri) p;
        ClipData c = i.getClipData();
        return c != null && c.getItemCount() > 0 ? c.getItemAt(0).getUri() : null;
    }

    private static File cartella(Context c) { return new File(c.getCacheDir(), "arrivi"); }

    /** Legge il file e lo mette in attesa della pagina. Solo quelli che un'altra app da apposta (content://), mai un percorso del telefono. Non nel filo principale. */
    static void leggi(Context c, Uri u, boolean scelto) {
        try (InputStream in = "content".equals(u.getScheme()) ? c.getContentResolver().openInputStream(u) : null) {
            if (in == null) Arrivo.errore("Il file non si legge: " + u.getLastPathSegment(), scelto);
            else Arrivo.file(cartella(c), nome(c, u), in, scelto);
        } catch (Exception e) {
            Arrivo.errore("Il file non si legge: " + e.getMessage(), scelto);
        }
    }

    /** Il nome del file come lo mostra l'altra app; se non lo dice, l'ultima parte dell'indirizzo. */
    private static String nome(Context c, Uri u) {
        try (Cursor q = c.getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (q != null && q.moveToFirst() && q.getString(0) != null) return q.getString(0);
        } catch (Exception e) { /* senza nome */ }
        return u.getLastPathSegment();
    }
}
