---
tags: [spiel, arena-clash, mehrspieler, freunde]
erstellt: 2026-12-31
---
# Arena Clash 5.2: Freundesliste, Einladungen, neue Lobby

Wunsch vom 30.12.2026: „verbessere auch die mit freunden spielen Funktion“.

## Was neu ist
- **Freundesliste ohne Konto:** Wer mit dir in einem Raum war, steht danach in der Liste. Du siehst, wer gerade spielt, und lädst mit einem Tipp ein. Beim Freund geht sofort ein Fenster auf. Spielt er gerade, kommt es nach der Runde.
- **QR-Code:** Sitzt ihr nebeneinander, reicht die Handykamera.
- **Lobby als Bühne:** Alle stehen mit ihrer Figur da und können sich Sprechblasen zeigen. Tippen auf eine Figur zeigt, wie oft ihr zusammen gespielt und gewonnen habt.
- **Raum bleibt offen:** Geht der Gastgeber, macht der Nächste weiter, mit demselben Code, denselben Teams und allen Siegen. Klappt auch mitten in der Runde.
- **Rauswerfen:** Der Gastgeber kann jemanden aus dem Raum nehmen, dann bleibt der Raum für ihn zu.

## Wie Freunde sich finden
- Solange das Spiel offen ist, ist jedes Gerät unter einer eigenen, zufälligen Kennung zu finden, so wie ein Raum unter seinem Code.
- Sind zwei Freunde da, steht zwischen ihren Geräten eine direkte Leitung. Darüber läuft alles: wer was macht, Einladungen, Antworten.
- Abgenommen wird nur bei Leuten aus der eigenen Liste. Wer jemanden entfernt, ist für ihn unsichtbar.
- Beide Geräte sehen dabei die Internet-Adresse des anderen, genau wie in einem gemeinsamen Raum. Wer das nicht möchte, stellt in den Einstellungen „Freunde sehen, ob ich da bin“ aus. Das gehört später auch in die Datenschutzerklärung für die Stores.

## Was ich dabei gelernt habe
- **Nachgebaute Dienste reichen nicht.** Zuerst habe ich kleine eigene Nachrichten über den Vermittler von PeerJS geschickt. Mit meinem Nachbau klappte alles, der echte hat sie nie zugestellt. Seitdem spielt GitHub den ganzen Ablauf mit dem echten Dienst durch.
- **Fremde Dienste nur so benutzen, wie sie gedacht sind.** Statt auszuprobieren, was sie sonst noch durchlassen, habe ich auf normale PeerJS-Verbindungen umgebaut. Das ist einfacher und merkt sofort, wenn jemand geht.
- Stürzt ein Gerät ab, merkt der Browser das erst nach fast einer Minute. Das frühe Zeichen „unterbrochen“ kommt nach fünf Sekunden, danach richtet sich das Spiel jetzt.
- Alle Bildschirme teilen sich ein Stylesheet. Kurze Klassennamen wie `plus` oder `lob` haben an ganz anderer Stelle etwas verschoben.

## Offen
- **Umweg-Server:** In strengen Netzen (manche Mobilfunknetze, Schulen) braucht es einen Server, der alles weiterleitet. Der freie im Spiel hat bei der Prüfung nicht geantwortet. Verlässlich wäre nur ein eigener Zugang bei einem Anbieter.
- Auf echten Handys in verschiedenen Netzen nie gemessen.
- Als Nächstes: Turnier im Raum („Wer zuerst drei Siege hat“), danach die Stores.

Siehe auch: [[2026-12-23 Arena Clash v3.3 – Flüssiger mit Freunden]], [[2026-12-23 Arena Clash v3.8 – Besser mit Freunden, Weltauswahl]], [[2026-12-31 Arena Clash v5.1 – Eigene Körper, Namen, Ur-Look]]
