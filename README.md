# Kletterplan

Trainingspläne, Termine, Trainingstagebuch und Supplemente für Max und Paul, als App fürs Handy.

- **Hier liegt nur der Code.** Pläne und Tagebuch liegen im privaten Repository `kletterplan-daten`.
- Die App spricht direkt mit der GitHub-API. Jedes Handy bekommt einmal einen Link bzw. QR-Code mit einem Fine-grained Token, das nur `kletterplan-daten` lesen und schreiben darf.
- Änderungen werden zuerst auf dem Handy gespeichert und gehen dann zu GitHub. Ohne Empfang warten sie und werden später übertragen.

Entwicklung: `python3 werkzeuge/testserver.py ORDNER_MIT_DATEN` startet die App lokal mit einem Ordner als Daten-Repository (Schlüssel `testschluessel123`). Vor jedem Commit `python3 werkzeuge/version.py` ausführen.

Schriften: Barlow Condensed (SIL Open Font License). QR-Code: qrcode-generator von Kazuhiko Arase (MIT).
