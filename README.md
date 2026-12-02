# Orari UniCh — v1.0
Interfaccia studentesca non ufficiale.

## Limiti
- Il catalogo non contiene le sedi, quindi la ricerca è per corso e anno/indirizzo, senza filtro sede non verificato. I nomi delle classi restano quelli della pagina di origine. I lettorati sono voci separate.
- Lezioni in fuso Europe/Rome. Stato P trattato come pubblicato e A come annullato; altri stati sono indicati senza considerarli esportabili. Verificare su un calendario con annullamenti. Sono escluse indisponibilità e impegni inattivi non annullati.
- L'esportazione ICS è un'istantanea delle lezioni pubblicate filtrate, non una sincronizzazione. Le richieste avvengono al cambio calendario/settimana e con Aggiorna; non c'è polling. Il service worker conserva solo i file statici, non gli orari. Senza connessione non è possibile caricare orari.
