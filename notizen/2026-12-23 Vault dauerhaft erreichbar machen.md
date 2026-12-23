---
datum: 2026-12-23
tags: [claude, obsidian, einrichtung, hilfe]
---

# Vault dauerhaft erreichbar machen

Wunsch: Der Vault-Ordner soll aus jeder Claude-Sitzung erreichbar sein und es auch bleiben. Baut auf [[2026-12-14 Claude und der Obsidian-Vault]] auf und nennt jetzt die genauen Schalter.

## Woran es liegt (geprüft am 23.12.2026)
- Der Vault-Ordner ist in der Claude-App am PC **nicht freigegeben**. Er fehlt in der Liste, deshalb kann eine Cloud-Sitzung ihn nicht einmal anfragen.
- Der PC selbst ist bekannt, lässt aber zurzeit gar keine Cloud-Sitzung an seine Ordner. Wahrscheinlich ist der Schalter dafür aus oder die App zu alt. Sicher ist das nicht.
- Freigeben geht nur am PC selbst, Claude kann das aus der Cloud nicht übernehmen.

## Weg 1: Ordner am PC freigeben
In der Claude-App am PC, Einstellungen → **Claude Code** (oder **Code**) → Abschnitt **Remote Control**:
1. **Use Remote Control from your phone and other devices** auf **Continue and start new sessions** stellen.
2. Unter **Cloud sessions on this computer** den Schalter **Let cloud sessions use this computer** einschalten und mit **Allow** bestätigen.
3. Bei **Folders** auf **Add folder** klicken und den Vault-Ordner auswählen.
4. Damit der PC nicht einschläft: Einstellungen → **Desktop app** (oder **This computer → System**) → **Keep computer awake** an.

Klappt es nicht, steht der Grund in einer Zeile unter der Ordnerliste. Windows braucht mindestens App-Version 19.28495.0, und Anthropic schaltet die Funktion dort erst nach und nach frei.

Gut zu wissen:
- Es geht nur, solange der PC an und die Claude-App offen ist. Jede neue Sitzung fragt einmal um Erlaubnis.
- Nach der Erlaubnis kann Claude am PC Dateien ändern und Befehle ausführen, auch außerhalb des Ordners. Also nur in eigenen Sitzungen bestätigen.
- Eine Sitzung mit verbundenem PC lässt sich nicht teilen und öffnet sich nur auf vertrauten Geräten.

## Weg 2: privater Spiegel bei GitHub (Empfehlung für „bleibt erreichbar“)
- Der Vault wird mit einem **privaten** GitHub-Repository abgeglichen. Jede Sitzung kommt dann an die Notizen, auch vom Handy und bei ausgeschaltetem PC.
- Am PC gleicht das Obsidian-Plugin „Git“ automatisch ab, solange Obsidian offen ist. Neue Notizen von Claude kommen so in den Vault.
- Die Notizen liegen dann zusätzlich bei GitHub, nur für das eigene Konto sichtbar. Passwörter gehören vorher aus dem Vault heraus.
- Liegt der Vault in einem Ordner, den schon ein anderer Dienst abgleicht (z. B. OneDrive), kommen die Git-Verwaltungsdaten außerhalb davon hin, sonst stören sich beide.
- **Entscheidung offen.** Noch nicht ausprobiert ist, ob Cloud-Sitzungen dort direkt in den Hauptzweig schreiben dürfen.

## Verworfen
- Microsoft-365-Anbindung für OneDrive: Sie kann laut ihrer Werkzeugliste nur suchen und lesen, also keine Notizen speichern.

## Quellen
- https://code.claude.com/docs/en/claude-code-on-the-web (Abschnitt „Use a folder on your computer from a cloud session“)
- https://code.claude.com/docs/en/desktop-scheduled-tasks („Keep computer awake“)
