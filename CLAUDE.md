# Projektkontext für Claude

- Sprache des Projekts und der UI: Deutsch, einfache Sprache.
- `index.html` ist die ganze App (Phase 1): Lexikon im Array `L` (Format: [typ, codes, aliase, name, funktion, status, flags, text]), Analyse in `analyze()`, Allergene in `AL`.
  - typ: e=Zusatzstoff, z=Zutat, k=Funktionsklasse, w=Wissen; status: ok|info|warn|ban
  - flags: v- nicht vegan, v? evtl. tierisch, k Kinder, a Asthma/Sulfit, n Niere, p PKU, s Schwangerschaft, l abführend
- Läuft auch als Claude-Artifact: https://claude.ai/artifact/8PVpfXaeMgrwpju62Jn7ub (Capability `sample` mit Bildern für Foto-Erkennung und KI-Erklärungen). Im Artifact sind Kamera und externe fetch-Aufrufe gesperrt.
- Inhaltliche Regeln: sachlich, keine Panikmache, jede Aussage durch EFSA/BfR/EU-Recht gedeckt; Unsicheres als solches kennzeichnen.
- Nächster Schritt: Phase 2 (PWA mit Barcode-Scan + Open Food Facts), siehe README.
