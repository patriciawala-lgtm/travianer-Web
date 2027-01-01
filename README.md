# Dorfpfad

Dorfpfad ist ein eigenständiger, spielbarer Browser-Prototyp im Comic-Stil. Das Projekt verwendet keine Originalgrafiken, Texte oder Codebestandteile von Travianer.

## Enthaltene Spielfunktionen

- Namensvergabe und drei Berufe mit unterschiedlichen Sammelboni
- Vier Sammelorte mit Holz, Erz, Getreide und Lehm
- Aktionen pro Tag sowie die Bedürfnisse Sättigung, Energie und Spaß
- Kochen, Ausruhen und Tag-Nacht-Wechsel
- Vier Hauserweiterungen mit dauerhaften Spielvorteilen
- Marktplatz zum Kaufen und Verkaufen
- Becherspiel in der Taverne
- Fünf Quests mit überprüfbaren Zielen und Belohnungen
- Automatischer lokaler Spielstand und Dorfchronik
- Responsive Bedienung für Desktop und Smartphone

Arena, Gilden und Mehrspielerfunktionen sind nicht Teil dieses Prototyps.

## Lokal starten

Voraussetzung ist Python 3:

```bash
npm start
```

Danach ist die App unter `http://127.0.0.1:8080` erreichbar. Alternativ kann jeder statische Webserver den Projektordner bereitstellen. Es sind keine Packages zu installieren und keine externen Assets zu laden.

## Prüfen

Für Syntaxprüfungen und Tests wird Node.js 22 oder neuer benötigt:

```bash
npm run check
npm test
```

## Projektstruktur

- `index.html` – Einstiegspunkt der statischen Web-App
- `src/main.js` – Oberfläche, Ereignisse und lokaler Spielstand
- `src/styles.css` – responsives Comic-Design und originale SVG-Grafik
- `src/game/data.js` – Berufe, Rohstoffe, Erweiterungen und Quests
- `src/game/engine.js` – unabhängige, testbare Spielregeln
- `tests/game.test.js` – Tests mit dem integrierten Node-Testrunner

Der Spielstand liegt ausschließlich im `localStorage` des Browsers unter dem Schlüssel `dorfpfad-save-v1`.
