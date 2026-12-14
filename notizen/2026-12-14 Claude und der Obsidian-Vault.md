---
datum: 2026-12-14
tags: [claude, obsidian, einrichtung]
---
# Claude und der Obsidian-Vault

Wunsch: Claude soll sich mit dem Vault verbinden, alles Gelernte dort ablegen und es immer abrufen können.

## Was ich gelernt habe
- Claude-Code-Sitzungen in der Cloud laufen auf einem fremden Rechner und sehen den eigenen PC nicht. An den Vault kommen sie nur, wenn der Ordner in der Claude-Desktop-App freigegeben ist: **Einstellungen → Claude Code → Remote Control**. Es kann sein, dass diese Seite das Hinzufügen von Ordnern nicht anbietet.
- Danach fragt Claude in jeder neuen Sitzung den Zugriff an, und man bestätigt ihn. Der PC muss an sein und die Claude-App laufen.
- Auch ein freigegebener Ordner kann aus einer Cloud-Sitzung unbrauchbar sein. Dann direkt in der Claude-Desktop-App auf dem PC arbeiten, dort liegt der Vault direkt daneben.
- Möglichkeit für „immer erreichbar, auch wenn der PC aus ist“: den Vault mit einem privaten GitHub-Repository abgleichen (Obsidian-Plugin „Git“). Dann kommt jede Sitzung an die Notizen. Die Notizen liegen dann zusätzlich bei GitHub (privat).

## Ablauf, dem Claude jetzt folgt
1. Zu Beginn den Vault suchen und Zugriff anfragen.
2. Vor dem Antworten passende Notizen lesen und darauf aufbauen.
3. Alles Erarbeitete als neue Notiz im passenden Ordner speichern.
4. Ohne Vault: Notiz im Projekt unter `notizen/` ablegen und später übertragen.

Festgehalten in den Projekt-Hinweisen (`CLAUDE.md`, Abschnitt „Gedächtnis“), damit jede neue Sitzung so arbeitet.
