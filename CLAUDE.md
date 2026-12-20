# Projektkontext für Claude

- Sprache des Projekts und der UI: Deutsch, einfache Sprache.
- Aufbau siehe README-Tabelle. Lexikon im Array `L` in `js/lexikon.js` (Format: [typ, codes, aliase, name, funktion, status, flags, text]), Analyse in `analyze()` (`js/analyse.js`), Allergene in `AL`.
  - typ: e=Zusatzstoff, z=Zutat, k=Funktionsklasse, w=Wissen; status: ok|info|warn|ban
  - flags: v- nicht vegan, v? evtl. tierisch, k Kinder, a Asthma/Sulfit, n Niere, p PKU, s Schwangerschaft, l abführend
- Gesundheitswirkungen in `js/wirkung.js` (Objekt `W`, Schlüssel = Eintragsname): Punkte mit Belegstufe b (belegt: Behörde hat gehandelt/warnt) oder d (wird diskutiert: Studienhinweise), dazu Quellen; `m:1` = hängt von der Menge ab (Zucker, Salz). Ohne Eintrag gilt „Kein Risiko bekannt“. Neue Aussagen nur mit Quelle; Zusammenhang ≠ Ursache klar benennen. Quellen-Links teils als EFSA-Journal-Suche, weil DOIs hier nicht prüfbar waren – vor breiter Veröffentlichung fachlich gegenlesen lassen.
- Läuft auch als Claude-Artifact: https://claude.ai/artifact/8PVpfXaeMgrwpju62Jn7ub (Capability `sample` mit Bildern für Foto-Erkennung und KI-Erklärungen). Im Artifact sind Kamera und externe fetch-Aufrufe gesperrt.
- Inhaltliche Regeln: sachlich, keine Panikmache, jede Aussage durch EFSA/BfR/EU-Recht gedeckt; Unsicheres als solches kennzeichnen.
- `window.claude` vorhanden = Claude-Vorschau: Barcode-Teil wird ausgeblendet, Foto/KI über `sample` eingeblendet. Außerhalb ist es umgekehrt.
- Testen: `python3 -m http.server` im Repo. In der Cloud-Umgebung „etiketten-check“ sind world.openfoodfacts.org und tieage.github.io erreichbar (Produktbilder nicht); für Grenzfälle Open Food Facts in Playwright per `route()` simulieren. Kamera-Test mit `--use-file-for-fake-video-capture` und einem Barcode-Video (.y4m).
- UI: vier Ansichten per Hash (`#` Start, `#ergebnis`, `#lexikon`, `#profil`), Steuerung über `go()`/`view()` in `js/app.js`. Einträge (Ergebnis und Lexikon) nutzen eine gemeinsame Funktion `item()` (aufklappbare Zeile). Design: mobile-first im Stil einer Nährwerttabelle – schwarze Linien und Trennbalken statt Karten, eckige Formen (Radius 2–3 px), keine Pillen, Überschriften in Archivo schmal (font-stretch 72 %), Schwarz als Hauptfarbe, Status-Farben nur für Punkte und Hinweise. Navigation unten (ab 900 px oben in der Kopfzeile).
- Service Worker (`sw.js`) lädt immer zuerst frisch aus dem Netz (`cache:no-cache`), Offline-Speicher nur als Ersatz; bei Änderungen trotzdem `V` erhöhen. Nie wieder „Cache zuerst“ – das hat auf dem iPhone alte und neue Dateien gemischt.
- Nächster Schritt: Phase 3 (Lexikon ausbauen, Quellen pro Eintrag, Alternativen), siehe README.
