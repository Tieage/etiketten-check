# Etiketten-Check

Erklärt Zutatenlisten von Lebensmitteln in einfacher Sprache: Zusatzstoffe, E-Nummern, Fachbegriffe, Allergene – mit Hinweisen passend zum eigenen Profil.

## Stand
**Phase 2 – Web-App mit Barcode-Scan** (kein Build-Schritt, reine HTML/CSS/JS-Module):
- Barcode scannen per Kamera, Nummer eintippen oder Barcode-Foto wählen (funktioniert auch auf dem iPhone dank zxing-wasm)
- Produktdaten aus Open Food Facts: Name, Marke, Zutaten, Allergene, Zusatzstoffe, Nutri-Score, NOVA, Nährwerte
- Nährwert-Ampel (Schwellenwerte der britischen Food Standards Agency, getrennt für Speisen und Getränke)
- Verlauf der letzten 8 Produkte, offline lesbar; als App installierbar (Manifest + Service Worker)
- Direktaufruf mit `?code=4006381333931`
- Bessere Alternativen: gleiche Kategorie, besserer Nutri-Score, in Deutschland verkauft (Open-Food-Facts-Suche)

- Schlanke App-Oberfläche: Start, Ergebnis, Lexikon und Profil als eigene Ansichten mit Navigation unten

Online: https://tieage.github.io/etiketten-check/

Aus Phase 1:
- Zutatenliste einfügen oder Etikett fotografieren (Foto-Erkennung über Claude, nur in der Claude-Artifact-Ansicht)
- Lexikon mit ~130 Einträgen (Zusatzstoffe, Zutaten, Funktionsklassen, Etikett-Wissen)
- 14 Hauptallergene inkl. „Kann Spuren enthalten“, Vegan/Vegetarisch-Check
- Profil (Allergien, Ernährung, Kinder, Asthma, Niere, PKU, Schwangerschaft) – nur im Browser gespeichert

## Fahrplan
1. **Phase 1 (fertig):** Prototyp mit Lexikon
2. **Phase 2 (fertig, ungetestet mit echten Geräten):** Eigenständige Web-App (PWA): Barcode-Scan per Kamera + Open Food Facts API
3. **Phase 3 (in Arbeit):** ✅ Alternativen mit besserem Nutri-Score, ✅ Lexikon auf 210 Einträge (149 Zusatzstoffe), ✅ Quellenübersicht – offen: Quellen pro Eintrag, Mehrsprachigkeit, fachliches Gegenlesen
4. **Phase 4:** Nutzertests, Veröffentlichung, fehlende Produkte an Open Food Facts zurückmelden

## Hinweis
Die Texte fassen Bewertungen von EFSA, BfR, Verbraucherzentrale und EU-Recht (VO 1333/2008, VO 1169/2011) vereinfacht zusammen. Kein Ersatz für ärztliche oder Ernährungsberatung. Vor einer Veröffentlichung fachlich gegenlesen lassen.

## Aufbau
| Datei | Inhalt |
|---|---|
| `index.html` | Seitengerüst |
| `css/app.css` | Gestaltung |
| `js/lexikon.js` | Lexikon, Allergene, Erkennungsmuster |
| `js/wirkung.js` | Mögliche Gesundheitswirkungen mit Belegstufe (belegt / wird diskutiert) und Quellen |
| Zucker in Würfeln | Animierte Würfel pro 100 g oder ganze Packung (`sugarViz`, `drawSugar` in `js/app.js`), 1 Würfel ≈ 3 g, Farben nach WHO-Werten 25 g / 50 g |
| Salz in Teelöffeln | Löffel füllen sich bis zur WHO-Tagesmenge (5 g = 1 Teelöffel), `saltViz`, `drawSalt` in `js/app.js` |
| Energieverteilung | `metrics` in `js/app.js`: % Energie nach Atwater-Faktoren (LMIV), Energiedichte, Zucker- und SFA-Anteil, Protein- und Ballaststoffdichte, Natrium – mit Referenzwerten |
| `js/quiz.js` | Etiketten-Quiz: 10 Fragen pro Runde (Zucker-Vergleich, Würfel schätzen, E-Nummern, Stimmt das?), Rekord in `ec-quiz` |
| `js/analyse.js` | Zerlegt Zutatenlisten, gleicht mit dem Lexikon ab |
| `js/off.js` | Open-Food-Facts-Abfrage, Barcode-Prüfziffer |
| `js/scanner.js` | Kamera- und Foto-Barcode-Erkennung |
| `js/app.js` | Oberfläche |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installierbare App, offline |
| `vendor/barcode-detector/` | barcode-detector 3.2.4 + zxing-wasm 3.1.7 (MIT), siehe LICENSES.txt |

## Lokal starten
Die App nutzt JavaScript-Module und braucht deshalb einen kleinen Webserver (nicht per Doppelklick öffnen):

```bash
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen. Die Kamera funktioniert nur über `https://` oder `localhost`.

## Datenquellen
Produktdaten: [Open Food Facts](https://world.openfoodfacts.org), Open Database License (ODbL) – Quelle muss genannt bleiben.
