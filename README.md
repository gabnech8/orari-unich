# Orari UniCh — v2.0
Interfaccia studentesca non ufficiale, statica. 239 collegamenti pubblici raccolti il 2 dicembre 2026, 75 pagine di corsi e 2 attività di lettorato. 54 calendari personali di Economia, estratti dai link pubblici forniti il 2 dicembre 2026. Nessun orario salvato nel repository, nessun cookie o credenziale Cineca.

## Avvio locale (Mac)
Estrarre lo ZIP; aprire Terminale nella cartella estratta (cd + trascinare la cartella), poi `python3 -m http.server 8000`. Aprire http://localhost:8000. Se la porta è occupata usare 8001. Non aprire index.html con doppio clic: il browser potrebbe bloccare il caricamento del JSON.

## GitHub Pages
Creare un repository pubblico (es. orari-unich). Caricare i file **contenuti nella cartella** alla radice del repository, non lo ZIP. In Settings > Pages, scegliere Deploy from a branch, main, / (root), Save. Aprire il link mostrato da Pages. Provare CLEBA primo anno e la ricerca Docente (es. Alessandro Marra). Non occorre configurare Actions, token o backend. Per installare su iPhone: Safari > Condividi > Aggiungi alla schermata Home.

## Limiti
- Il test precedente è riuscito su localhost per un calendario; la nuova app non è stata verificata dal dominio GitHub Pages e gli altri calendari non sono stati interrogati. L'app mostra errori di rete e offre il link originale. La finestra di richiesta usa lunedì–lunedì successivo (il test iniziale usava lunedì–domenica a mezzanotte); confermare il risultato.
- Il catalogo non contiene le sedi, quindi la ricerca è per corso e anno/indirizzo, senza filtro sede non verificato. I nomi delle classi restano quelli della pagina di origine. I lettorati sono voci separate.
- Lezioni in fuso Europe/Rome. Stato P trattato come pubblicato e A come annullato; altri stati sono indicati senza considerarli esportabili. Verificare su un calendario con annullamenti. Sono escluse indisponibilità e impegni inattivi non annullati.
- L'esportazione ICS è un'istantanea delle lezioni pubblicate filtrate, non una sincronizzazione. Le richieste avvengono al cambio calendario/settimana e con Aggiorna; non c'è polling. Il service worker conserva solo i file statici, non gli orari. Senza connessione non è possibile caricare orari.
- Verificare condizioni di riutilizzo e accesso automatico con UniCh/Cineca prima della pubblicazione pubblica; nessuna API è garantita stabile. Per aggiornare il catalogo, ripetere la raccolta pubblica e sostituire calendari.json rispettando lo schema esistente.

## Docenti
- La ricerca docente copre solo i 54 calendari raccolti dal Dipartimento di Economia. Non rappresenta l’intero ateneo, né garantisce che ogni calendario contenga lezioni. I 25 profili senza link non sono inclusi.
- La richiesta POST usa direttamente l’endpoint impegniCalendarioPubblicoDocente con matricolaDocente (stringa, zeri iniziali inclusi), senza credenziali. Il test reale su localhost per Marra è riuscito; la logica JavaScript della v2 è stata verificata con risposte registrate e un DOM simulato. Il test grafico nel browser non è stato possibile per una limitazione dell’ambiente; restano da verificare Safari e GitHub Pages.
- Per ampliare il catalogo, aggiungere a docenti.json solo link ai calendari pubblici effettivamente pubblicati, deduplicando per matricola. Non includere altri dati personali. Il campo dipartimento è opzionale; aggiornare anche il testo di copertura nell’interfaccia se si estende oltre Economia.
- Aggiornamento dalla v1: sostituire index.html, style.css, app.js, sw.js, README.md e aggiungere docenti.json; gli altri file sono invariati. Ricaricare la pagina dopo l’aggiornamento del service worker.
