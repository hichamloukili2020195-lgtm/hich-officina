package it.hich.officina;

import android.util.Base64;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;

/**
 * Quello che aspetta la pagina: un file scelto da "Scegli un file" o mandato da un'altra app (Ricevi), o il testo letto da una foto.
 * Il file sta su disco e la pagina lo prende a pezzi: una copia dei dati con tante foto (50 MB e oltre) non riempie la memoria.
 * Se intanto il telefono ha chiuso la pagina non si perde: appena riaperta lo chiede lei (app.js, __ricevuto).
 */
final class Arrivo {
    private static final int MB = 1048576, PEZZO = 3 * 512 * 1024;

    /** Avvisa la pagina che c'e qualcosa da prendere (MainActivity). */
    static volatile Runnable avvisa;

    private static String attesa;      // che cosa aspetta, in JSON: {nome, misura, scelto}, {errore, scelto} o {foto}
    private static File pronto;        // il file di "attesa"
    private static File aperto;        // il file che la pagina sta prendendo a pezzi
    private static int numero;         // conta gli arrivi: vale solo l'ultimo

    private Arrivo() { }

    /** Prende il file: 20 MB al massimo (oltre non e un programma ne un disegno), 300 se e una copia dei dati (comincia con una graffa: dentro ci sono le foto). */
    static void file(File cartella, String nome, InputStream da, boolean scelto) {
        int mio = nuovo();
        File f = null;
        try {
            cartella.mkdirs();
            pulisci(cartella);
            f = File.createTempFile("arrivo", null, cartella);
            long n = 0, massimo = 20L * MB;
            byte[] b = new byte[65536];
            int k;
            try (OutputStream o = new FileOutputStream(f)) {
                while ((k = da.read(b)) > 0) {
                    if (n == 0 && graffa(b, k)) massimo = 300L * MB;
                    n += k;
                    if (n > massimo) { f.delete(); errore(mio, "Il file è troppo grande (massimo 20 MB)", scelto); return; }
                    o.write(b, 0, k);
                }
            }
            metti(mio, "{\"nome\":" + JSONObject.quote(nome == null ? "" : nome) + ",\"misura\":" + n + ",\"scelto\":" + scelto + "}", f);
        } catch (Exception e) {
            if (f != null) f.delete();
            errore(mio, "Il file non si legge: " + e.getMessage(), scelto);
        }
    }

    /** Il testo letto da una foto quando la pagina che lo aspettava non c'e piu (il telefono ha chiuso l'app mentre era aperta la fotocamera). */
    static void foto(String testo) { metti(nuovo(), "{\"foto\":" + JSONObject.quote(testo) + "}", null); }

    static void errore(String testo, boolean scelto) { errore(nuovo(), testo, scelto); }

    private static void errore(int mio, String testo, boolean scelto) { metti(mio, "{\"errore\":" + JSONObject.quote(testo) + ",\"scelto\":" + scelto + "}", null); }

    private static synchronized int nuovo() { return ++numero; }

    private static void metti(int mio, String cosa, File f) {
        synchronized (Arrivo.class) {
            if (mio != numero) { if (f != null) f.delete(); return; }   // intanto ne e arrivato un altro
            if (pronto != null) pronto.delete();
            attesa = cosa;
            pronto = f;
        }
        Runnable r = avvisa;
        if (r != null) r.run();
    }

    /** La pagina prende quello che aspetta, una volta sola; vuoto = niente. */
    static synchronized String prendi() {
        String a = attesa;
        if (a == null) return "";
        if (aperto != null) aperto.delete();
        aperto = pronto;
        attesa = null;
        pronto = null;
        return a;
    }

    /** Un pezzo del file preso, dal byte "da", in base64. Vuoto = non si legge. Dopo l'ultimo pezzo il file si toglie. */
    static synchronized String pezzo(int da) {
        if (aperto == null) return "";
        try (RandomAccessFile r = new RandomAccessFile(aperto, "r")) {
            r.seek(da);
            byte[] b = new byte[(int) Math.max(0, Math.min(PEZZO, r.length() - da))];
            r.readFully(b);
            if (da + b.length >= r.length()) { aperto.delete(); aperto = null; }
            return Base64.encodeToString(b, Base64.NO_WRAP);
        } catch (IOException e) {
            return "";
        }
    }

    /** Toglie i file rimasti da una volta prima. */
    private static synchronized void pulisci(File cartella) {
        File[] F = cartella.listFiles();
        if (F != null) for (File f : F) if (!f.equals(pronto) && !f.equals(aperto) && System.currentTimeMillis() - f.lastModified() > 3600000) f.delete();
    }

    /** Il primo segno che si vede e una graffa: dati dell'app (JSON). */
    private static boolean graffa(byte[] b, int n) {
        int i = n > 2 && b[0] == (byte) 0xEF && b[1] == (byte) 0xBB && b[2] == (byte) 0xBF ? 3 : 0;
        while (i < n && (b[i] == ' ' || b[i] == '\t' || b[i] == '\r' || b[i] == '\n')) i++;
        return i < n && b[i] == '{';
    }
}
