# Dorfpfad

Dorfpfad ist ein eigenständiger, spielbarer Browser-Prototyp im Comic-Stil. Das Projekt verwendet keine Originalgrafiken, Texte oder Codebestandteile von Travianer.

## Direkt als einzelne HTML-Datei spielen

Die Datei **`dorfpfad.html`** enthält das vollständige Spiel einschließlich CSS, JavaScript und Grafik. Sie kann ohne Installation und ohne Webserver direkt in einem aktuellen Browser geöffnet werden.

Um die Einzeldatei nach Änderungen an den Quellen neu zu erzeugen:

```bash
npm run build
```

## Enthaltene Spielfunktionen

- Namensvergabe und drei Berufe mit unterschiedlichen Sammelboni
- Vier Sammelorte mit Holz, Erz, Getreide und Lehm
- Aktionen pro Tag sowie die Bedürfnisse Sättigung, Energie und Spaß
- Kochen, Ausruhen und Tag-Nacht-Wechsel
- Vier Hauserweiterungen mit dauerhaften Spielvorteilen
- Marktplatz zum Kaufen und Verkaufen
- Becherspiel in der Taverne
- **Fünf nacheinander freischaltbare Kapitel mit zehn Quests**
- **Dorfpunkte** für Quests, Kapitelabschlüsse, Sammelmeilensteine und Tavernensiege
- **Prämienladen** mit Titel, Farbmotiv, Dekoration, Kräutertee und dauerhafter Bonusaktion
- Automatischer lokaler Spielstand und Dorfchronik
- Responsive Bedienung für Desktop und Smartphone

Arena, Gilden und Mehrspielerfunktionen sind nicht Teil dieses Prototyps.

## Alternativ mit lokalem Webserver starten

Voraussetzung ist Python 3:

```bash
npm start
```

Danach ist die modulare Version unter `http://127.0.0.1:8080` erreichbar. Es sind keine Packages zu installieren und keine externen Assets zu laden.

## Prüfen

Für Syntaxprüfungen, den Standalone-Build und Tests wird Node.js 22 oder neuer benötigt:

```bash
npm run check
npm test
```

Der Testlauf erzeugt `dorfpfad.html` zunächst neu. Anschließend prüft er die Spielregeln, den UI-Spielfluss, die Migration alter Spielstände und den Start der einzelnen HTML-Datei ohne externe Module.

## Projektstruktur

- `dorfpfad.html` – generierte, vollständig eigenständige Spieldatei
- `index.html` – Einstiegspunkt der modularen Web-App
- `src/main.js` – Oberfläche, Ereignisse und lokaler Spielstand
- `src/styles.css` – responsives Comic-Design und originale SVG-Grafik
- `src/game/data.js` – Berufe, Rohstoffe, Erweiterungen, Kapitel, Quests und Prämien
- `src/game/engine.js` – unabhängige, testbare Spielregeln und Save-Migration
- `scripts/build-standalone.js` – erzeugt die einzelne HTML-Datei
- `tests/` – Spielregel-, UI-, Migrations- und Standalone-Tests

Der aktuelle Spielstand liegt ausschließlich im `localStorage` des Browsers unter dem Schlüssel `dorfpfad-save-v2`. Spielstände mit dem früheren Schlüssel `dorfpfad-save-v1` werden beim Laden automatisch migriert.
