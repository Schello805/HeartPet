# Änderungsprotokoll

Alle wesentlichen Änderungen an HeartPet werden hier absteigend dokumentiert.

## 0.10.108 - 11.12.2026

- Commit-Hook und GitHub Actions verwenden dieselbe vollständige Prüfrunde. Die Shell-Syntaxprüfung kontrolliert jetzt jedes Skript einzeln.
- Rassenauswahl und medizinische Formulare sind in eigene Browsermodule ausgelagert. Drawer-Stile sind in einer gemeinsamen Komponentendatei zusammengeführt.
- Das Dashboard zeigt Tierdaten sofort und lädt Wetter und CCU-Messwerte separat nach. Gleichzeitige Geräte teilen sich Abfragen; bei Ausfällen bleiben die letzten erfolgreichen Werte mit ihrem Abrufzeitpunkt sichtbar.
- Tagesgrenzen, Faktenwechsel, Erinnerungsanzeigen, Impfdatums-Abfragen und Kalenderexporte verwenden die Instanz-Zeitzone, einschließlich Sommerzeitwechseln.
- Sicherheitsupdates für Uploads, E-Mail-Versand und HTTP-Parser beheben die beim Produktions-Audit gemeldeten Schwachstellen.

## 0.10.107 - 23.10.2026

- Die GitHub-Prüfung nutzt einen festen Ubuntu-Runner und lädt nur den Playwright-Browser. Das langsame erneute Installieren von Systemschriftarten entfällt, damit die App-Tests nicht am Job-Zeitlimit scheitern.

## 0.10.106 - 23.10.2026

- Sicherheitsupdate der transitiven Abhängigkeit `ip-address` auf 10.7.4; der Produktions-Audit läuft wieder ohne Befund.

## 0.10.105 - 23.10.2026

- Der Schließen-Button im mobilen Drawer hat nun ein sichtbares, kontrastreiches Symbol und eine 44-Pixel-Tippfläche.

## 0.10.104 - 15.10.2026

- Vorhandene Hühner-Tierarten erhalten im Tierformular auch ohne vorherigen API-Import eine lokale Rassenauswahl. Ein späterer Import ersetzt die Grundliste durch den vollständigen Katalog mit verfügbaren Bildern.

## 0.10.103 - 07.10.2026

- Der Dashboard-Countdown wurde aus der zentralen Browserdatei in das Dashboard-Modul verschoben. Damit bleibt die Qualitätsgrenze eingehalten und GitHub Verify läuft wieder durch.

## 0.10.102 - 07.10.2026

- Der Countdown unter Tagesfakten ist jetzt tatsächlich klein und kursiv; ohne Fakt erscheint dezent „Leider keine API verfügbar.“
- Die Rassenauswahl steht sichtbar bei den Tier-Grunddaten. Vorhandene Katalograssen können gewählt werden, bei fehlendem Katalog bleibt eine eigene Eingabe möglich.

## 0.10.101 - 07.10.2026

- Unter dem Tagesfakt zeigt das Dashboard einen kleinen, kursiven Countdown bis zum nächsten Fakt.

## 0.10.100 - 07.10.2026

- Sicherheitsupdates für `sharp` (0.35.5) und die transitive Express-Abhängigkeit `proxy-addr` (2.0.8); der Produktions-Audit meldet keine bekannten Schwachstellen mehr.

## 0.10.99 - 07.10.2026

- Der Schlüssel für The Cat API lässt sich jetzt unter Verwaltung > Allgemein speichern. Er wird im Formular nicht erneut ausgegeben und steht dem Katzenrassenimport ohne Dienstneustart zur Verfügung.

## 0.10.98 - 07.10.2026

- Tierarten können Rassen aus Dog API, Chicken API beziehungsweise The Cat API importieren. Der lokale Katalog bietet im Tierformular eine Auswahl mit Bildvorschau und Bildquelle, sofern ein Bild vorhanden ist.
- Auf dem Dashboard wechselt täglich eine Rasse aus dem importierten Katalog. Ohne Import werden für Hund, Katze und Huhn lokale Fakten angezeigt; eigene Fakten sind pro Tierart pflegbar.

## 0.10.97 - 25.09.2026

- Die Schnellerfassung ist auf dem Dashboard jetzt als kompakter Button verfügbar und öffnet die Aktionen in einem übersichtlichen Modal.
- Beim Start einer Aktion schließt sich das Modal sauber, bevor der eigentliche Eingabedrawer geöffnet wird.

## 0.10.96 - 25.09.2026

- Bei einer Impfung können jetzt mehrere Standardimpfungen per Checkbox ausgewählt und gemeinsam gespeichert werden.
- Jede ausgewählte Impfung bleibt als eigener Akteneintrag unabhängig bearbeitbar; Datum, Notiz, Tierarzt und Impfnachweis werden gemeinsam übernommen.

## 0.10.95 - 25.09.2026

- Impfungen stehen jetzt als erster und direkter Einstieg in der Schnellerfassung auf dem Dashboard bereit.

## 0.10.94 - 25.09.2026

- Der Dashboard-Bereich „Demnächst“ zeigt nur noch Erinnerungen, die innerhalb der nächsten sieben Tage fällig werden, statt bereits Jahrestermine aufzulisten.

## 0.10.93 - 24.09.2026

- Beim Erledigen einer Impf-Erinnerung wird das tatsächliche Impfdatum jetzt auch bei älteren, noch nicht technisch verknüpften Erinnerungen verbindlich abgefragt.
- Impf-Erinnerungen lassen sich nicht mehr über die Massenaktion ohne Impfdatum abschließen.

## 0.10.92 - 24.09.2026

- Die nicht gewünschte Versorgungsverwaltung für Vorräte und Kosten wurde vollständig aus Navigation, Oberfläche, Routing und Neuinstallationen entfernt.

## 0.10.91 - 24.09.2026

- Der Entsorgungshinweis erklärt die Grundstücksbestattung jetzt ohne unklaren Verweis auf eine „Ausnahme“ und grenzt Heimtiere verständlich von Nutz- und landwirtschaftlich gehaltenen Tieren ab.

## 0.10.90 - 23.09.2026

- Tierakte, Benachrichtigungen und Browserlogik sind in kleinere fachliche Module aufgeteilt.
- Laufzeitmessung und Prozessstart sind aus dem Server-Einstiegspunkt ausgelagert.
- Der neue Befehl `./scripts/heartpet.sh` bündelt Status, Diagnose, Update, Backup, Logs, Passwort-Reset und Projektprüfung.
- Engere automatische Größenlimits verhindern, dass zentrale Dateien erneut zu Sammeldateien anwachsen.

## 0.10.89 - 23.09.2026

- Der Entsorgungshinweis in der Historie nennt das ausgewählte Bundesland auch im geöffneten Akkordeon eindeutig.

## 0.10.88 - 23.09.2026

- Atomare Updates starten systemd direkt aus dem unveränderlichen Release-Verzeichnis und prüfen dessen Revision und Commit vor der Aktivierung.
- Fehlgeschlagene Deployments stellen neben dem Release-Link auch den vorherigen systemd-Startpfad wieder her und zeigen den Prozess auf dem App-Port an.

## 0.10.86 - 23.09.2026

- Der Hinweis für einen veralteten Serverprozess funktioniert unabhängig vom Installationsordner.

## 0.10.85 - 23.09.2026

- Bei einem noch laufenden alten Serverprozess wird der Kalenderexport nicht mehr als defekter Link angezeigt.
- Administratoren erhalten bei einem gemischten Versionsstand einen sichtbaren Hinweis mit dem vollständigen Updatebefehl.

## 0.10.84 - 23.09.2026

- Gemischte Versionsstände blenden TBA, Updateprüfung und Web-App-Manifest sicher aus, bis der Serverprozess neu gestartet wurde.
- Web-App-Metadaten verwenden zusätzlich den aktuellen browserübergreifenden Standard.

## 0.10.83 - 23.09.2026

- Der Systemlog bleibt mit älteren Audit-Einträgen und bei unvollständigen optionalen Stammdaten erreichbar.

## 0.10.82 - 23.09.2026

- Der Footer prüft für Administratoren ausfallsicher auf neue GitHub-Versionen und zeigt den benötigten Updatebefehl an.

## 0.10.81 - 23.09.2026

- Beim Erledigen einer Impf-Erinnerung wird das tatsächliche Impfdatum abgefragt und im Impfeintrag gespeichert.

## 0.10.80 - 23.09.2026

- Bei medizinischen Ereignissen mit „Durch Tierarzt“ muss wieder ein konkreter Tierarzt gewählt werden. Fehlt die Auswahl, bietet ein Modal direkt die Auswahl oder das Entfernen des Hakens an.
- Das Bundesland der Instanz kann neben der Zeitzone ausgewählt werden.
- Die Historie enthält einen quellenbasierten Akkordeon-Hinweis zu Bestattung und Tierkörperbeseitigung mit Rechtsstand, amtlichen Links und einer Warnung für Nutztiere und Seuchenverdacht.
- Tierkörperbeseitigungsanlagen können mit Adresse, Kontakt, Website, Öffnungszeiten, Preisen und Abholservice vollständig in den Stammdaten verwaltet werden.

## 0.10.79 - 21.09.2026

- Termine und offene Erinnerungen lassen sich global oder je Tier als Kalenderdatei exportieren.
- Das mobile Dashboard bietet eine kompakte Schnellerfassung.
- Tieralter zeigt Jahre immer zusammen mit den vollen Monaten und keine Tage mehr.
- Profil- und Galeriebilder werden beim Upload automatisch verkleinert und als WebP gespeichert.
- Android- und andere unterstützte Smartphone-Browser bieten die Installation als Web-App an.
- App-Logo, Favicons und Web-App-Icons verwenden einheitlich das konfigurierte Logo.

## 0.10.78 - 20.09.2026

- Zeitzone ist direkt in den Benachrichtigungseinstellungen auswählbar und bleibt bei Altinstallationen verfügbar.
- SMTP-, Telegram- und ntfy-Bereiche sind als geschlossene Akkordeons strukturiert und zeigen ihren Status im Kopf.
- Installation, Einmalpasswort, Passwortwechsel und Passwort-Zurücksetzung wurden vereinfacht und robuster geprüft.
- Sessions bleiben bei atomaren Updates erhalten; Health-Check und aktiver Revisionsstand werden geprüft.
- Profil- und Galeriebilder sind auf Smartphones vollständig anlegbar, änderbar und löschbar.
