# Studio Galassia

**Sito online:** https://matthiasdantone-3ds.github.io/StudioGalassia/

App web che trasforma il tempo di studio in una galassia. Scegli una materia e un pianeta, avvia il timer e, a fine sessione, il pianeta vola e si aggiunge alla tua galassia.

## Come funziona

1. Scegli la **materia** e il **pianeta** (8 pianeti con colori, pattern e anelli diversi, disegnati in SVG).
2. Scegli la **durata**: 15, 25, 45 o 60 minuti.
3. Avvia la sessione. Puoi mettere in **pausa** e riprendere quando vuoi.
4. A fine sessione il pianeta si aggiunge alla galassia con un'animazione e le ore vengono contate per materia e in totale.

Il timer usa i timestamp reali (`Date.now()`), quindi resta preciso anche se cambi scheda o chiudi e riapri la pagina. Se una sessione finisce mentre la pagina è chiusa, viene registrata alla riapertura.

## Dati e sicurezza

- Non ci sono account né password.
- Nessuna chiave o segreto nel codice del browser.
- Tutti i dati (sessioni, pianeti, preferenze) restano nel `localStorage` del dispositivo.
- Il sito è statico: non contatta nessun server.

## File

- `index.html` – struttura della pagina
- `css/styles.css` – grafica responsive per telefono e computer
- `js/app.js` – logica dell'app (timer, pianeti SVG, galassia, statistiche, salvataggio)

## Pubblicazione

Il sito è pubblicato con GitHub Pages dal branch `main`.
