package it.hich.officina;

import android.app.Activity;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import java.util.Collections;
import java.util.List;

/**
 * Hich-Officina Pro: un acquisto unico ("pro") con Google Play Billing.
 * Lo stato per la pagina e "si" (acquistato), "no" (Google Play risponde: non acquistato),
 * "attesa" (pagamento in sospeso) o "incerto" (Google Play non ha ancora risposto o non e raggiungibile).
 * Nota onesta: il controllo e solo sul telefono (niente server): basta per un acquisto unico, ma un APK modificato lo aggira.
 */
class Acquisti implements PurchasesUpdatedListener {
    /** Chiamato (su qualunque thread) quando cambia lo stato o il prezzo. */
    interface Ascolto { void cambiato(String stato, String prezzo); }

    static final String PRODOTTO = "pro";

    private final Activity attivita;
    private final Ascolto ascolto;
    private BillingClient client;
    private ProductDetails prodotto;
    private String stato = "incerto";
    private String prezzo = "";

    Acquisti(Activity attivita, Ascolto ascolto) {
        this.attivita = attivita;
        this.ascolto = ascolto;
    }

    String stato() { return stato; }
    String prezzo() { return prezzo; }

    /** Si collega a Google Play e chiede subito prodotto e acquisti. */
    void avvia() {
        try {
            client = BillingClient.newBuilder(attivita)
                    .setListener(this)
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                    .enableAutoServiceReconnection()
                    .build();
            collega();
        } catch (Exception e) {
            // senza Google Play (telefoni senza servizi): resta "incerto"
        }
    }

    private void collega() {
        if (client == null) return;
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) {
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    chiediProdotto();
                    ripristina();
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // si riprova alla prossima richiesta (e la riconnessione automatica)
            }
        });
    }

    private void chiediProdotto() {
        QueryProductDetailsParams.Product p = QueryProductDetailsParams.Product.newBuilder()
                .setProductId(PRODOTTO).setProductType(BillingClient.ProductType.INAPP).build();
        QueryProductDetailsParams par = QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(p)).build();
        client.queryProductDetailsAsync(par, (r, risultato) -> {
            List<ProductDetails> lista = risultato.getProductDetailsList();
            if (r.getResponseCode() == BillingClient.BillingResponseCode.OK && lista != null && !lista.isEmpty()) {
                prodotto = lista.get(0);
                ProductDetails.OneTimePurchaseOfferDetails o = prodotto.getOneTimePurchaseOfferDetails();
                if (o != null) { prezzo = o.getFormattedPrice(); notifica(); }
            }
        });
    }

    /** Chiede a Google Play gli acquisti fatti (anche su un altro telefono con lo stesso account). */
    void ripristina() {
        if (client == null) return;
        if (!client.isReady()) { collega(); return; }
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (r, lista) -> {
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) return;
            stato = "no";
            esamina(lista);
            notifica();
        });
    }

    /** Apre la schermata di pagamento di Google Play. */
    void acquista() {
        attivita.runOnUiThread(() -> {
            try {
                if (client == null || !client.isReady() || prodotto == null) { collega(); return; }
                BillingFlowParams.ProductDetailsParams pd = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(prodotto).build();
                client.launchBillingFlow(attivita, BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(pd)).build());
            } catch (Exception e) {
                // pagamento non disponibile
            }
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult r, List<Purchase> acquisti) {
        int codice = r.getResponseCode();
        if (codice == BillingClient.BillingResponseCode.OK && acquisti != null) {
            esamina(acquisti);
            notifica();
        } else if (codice == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            ripristina();
        }
    }

    private void esamina(List<Purchase> lista) {
        if (lista == null) return;
        for (Purchase a : lista) {
            if (!a.getProducts().contains(PRODOTTO)) continue;
            if (a.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                stato = "si";
                if (!a.isAcknowledged() && client != null) {
                    client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(a.getPurchaseToken()).build(), x -> { });
                }
            } else if (a.getPurchaseState() == Purchase.PurchaseState.PENDING && !"si".equals(stato)) {
                stato = "attesa";
            }
        }
    }

    private void notifica() {
        ascolto.cambiato(stato, prezzo);
    }

    void chiudi() {
        try { if (client != null) client.endConnection(); } catch (Exception e) { /* gia chiuso */ }
        client = null;
    }
}
