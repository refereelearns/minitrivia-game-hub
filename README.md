# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

# Minitrivia Game Hub

Minitrivia ist eine kleine, tägliche Trivia-App mit zwei Welten:

- **Olympus** — helle, alpine Atmosphäre mit zum Aufstieg passenden Spielen.
- **Hades** — dunklere, tiefer gelegene Atmosphäre mit Wissens-, Zahlen- und Geschicklichkeitsspielen.

Die Startseite führt zur Weltenauswahl. Jede Welt zeigt ihre eigenen Spiele und verwendet separate Landschaften, Farben, Texturen und Übergänge. Die Welt Hades ist beispielsweise für Mathematik, Sprachen und Kunst konzipiert; Olympus enthält Sprach- und Zahlenspiele.

Die App ist auf Englisch ausgelegt und für englische Nutzer gedacht

## Spiele

| Spiel | Welt | Kategorie | Tagesmechanik |
|---|---|---|---|
| Synonyms | Olympus | Language | Ein Wort, eine freie Antwort und seltenere Treffer bringen mehr Punkte. |
| Estimate the Summit | Olympus | Numbers | Sieben tägliche Schätzfragen aus wechselnden Themengebieten mit Quellenlinks; Genauigkeit und Antwortzeit werden getrennt ausgewertet. Die Ranglisten sind vorläufig nur lokal im Browser sichtbar. |
| Math Decide | Hades | Numbers | Mehrere Zahlenvergleiche unter Zeitdruck; Punkte für Richtigkeit und Geschwindigkeit. |
| Guess the Language | Hades | Language | Zehn Wörter werden einer Sprache zugeordnet, indem ein Ort auf der Karte gesetzt wird. |
| Masterpiece or Millions? | Hades | Art | Zu zwei Kunstwerken werden Künstler, Entstehungsjahr und dokumentierter Auktionspreis geschätzt. |

Die Spiele sind als tägliche Challenges gedacht. Mehrere Spiele verwenden den Datumsschlüssel des jeweiligen Tages zusammen mit der Berliner Ortszeit. Fortschritt und Ergebnisse werden dort, wo das Spiel bereits implementiert ist, lokal im Browser gespeichert. Ein neues Starten oder Zurücksetzen eines Spieltags darf bestehende Spielstände nicht still überschreiben.

## Produktkontext aus der Mindmap

Die ursprüngliche Spielidee kann in sechs Bereiche eingeordnet werden:

- **Welt und Bildsprache:** Olympus und Hades bilden einen klaren thematischen Rahmen. Landschaft, Vordergrund und Oberfläche sind getrennte Ebenen.
- **Wissensbereiche:** Sprache, Mathematik, Geografie, Kunst und weitere mögliche Themenbereiche.
- **Tägliche Spiele:** Kurze, wiederholbare Challenges statt langer Sitzungen.
- **Bewertung und Fortschritt:** Klare Punktesysteme, seltene oder besonders gute Antworten, Zeitboni und verständliche Ergebnisübersichten.
- **Wiederspielbarkeit:** Neue tägliche Aufgaben, lokale Speicherung, Wiederaufnahmen und klare Hinweise auf den nächsten Challenge-Zeitpunkt.
- **Struktur und Erweiterung:** Neue Spiele sollten modular, katalogbasiert und routierbar sein. Jede Erweiterung braucht Daten, UI, Scoring und Tests.

Die Mindmap ist eine Ideenquelle, kein starres Datenmodell. Vor einer Umsetzung sind die bestehenden Implementierungen und die Regeln in `AGENTS.md` maßgebend.

## Technische Struktur

Die zentrale Struktur lebt an wenigen festgelegten Stellen:

- `src/games/catalog.ts` — einzige Liste aller Spiele; hier werden ID, Name, Beschreibung, Kategorie, Welt und React-Komponente registriert.
- `src/games/<spiel-id>/` — Implementierung eines Spiels, inklusive Daten, täglicher Aufgabe, Scoring und Game-CSS.
- `src/worlds/config.ts` — Name, Titel, Farbwerte, Landschaften und Übergangskonfiguration jeder Welt.
- `src/worlds/transitions.tsx` — Weltwechsel-Animation.
- `src/routes/` — TanStack-Router-Routen für Weltenauswahl, Weltenseite und einzelne Spiele.
- `src/components/hub/` — gemeinsam genutzte Hub-Komponenten.
- `src/test/` — Vitest-Tests für Routing, Katalog und einzelne Spiele.

## Routennamen

- `/` — Auswahl zwischen Olympus und Hades.
- `/olympus` und `/hades` — Spielübersicht der jeweiligen Welt.
- `/olympus/<game-id>` und `/hades/<game-id>` — Spielansicht.
- Bei einer falschen Welt-Game-Kombination korrigiert die Route automatisch auf die im Katalog festgelegte Welt.

## Regeln für Änderungen

Diese Regeln gelten auch für KI-generierte Änderungen:

1. Spiele ausschließlich in `src/games/catalog.ts` registrieren. Weltseiten dürfen keine separaten Spiellisten führen.
2. Weltdaten ausschließlich in `src/worlds/config.ts` verwalten. Weltwechsel-Animationen bleiben in `src/worlds/transitions.tsx`.
3. Landschaft, Vordergrund und UI getrennt halten. Text und Bedienelemente gehören nicht in Bildassets.
4. Routen-Kontext serialisierbar halten: Katalogeinträge werden in der Komponente anhand der ID nachgeschlagen, nicht in `beforeLoad` als nicht serialisierbare Daten zurückgegeben.
5. Bestehende Komponenten- und Styling-Muster wiederverwenden. Keine parallele Implementierung desselben Spiels oder derselben Weltlogik.
6. Tägliche Daten deterministisch nach Tag erzeugen. Nicht zufällig pro Rendering wechseln.
7. Lokale Spielstände robust validieren und Fehler verständlich anzeigen.
8. Keine Secrets, API-Schlüssel oder Lovable-/Gateway-Spezifika in Browser-Code oder Repository-Dateien aufnehmen.

## Neues Spiel hinzufügen

Für ein neues Spiel werden mindestens folgende Schritte benötigt:

1. Einen stabilen, URL-tauglichen ID-Namen festlegen.
2. Daten und Determinismus für den jeweiligen Tag in `src/games/<spiel-id>/` definieren.
3. Eine React-Komponente mit der Schnittstelle `GameViewProps` erstellen.
4. Einen Eintrag in `src/games/catalog.ts` ergänzen.
5. Die Welt über das Feld `world` festlegen.
6. Eine passende, responsive Spielansicht und klare Scoring-Erklärung ergänzen.
7. Leere Daten, ungültige lokale Spielstände, Tageswechsel und Mehrfachklicks berücksichtigen.
8. Einen UI-Test und gezielte Unit-Tests für Daten, Scoring und Randfälle ergänzen.

## Kontext für KI-Assistenz

Eine KI sollte vor einer Aufgabe mindestens folgende Informationen erhalten oder selbst aus dem Repository lesen:

- Ziel der Änderung und gewünschtes sichtbares Verhalten.
- Betroffene Welt, Spiel-ID und Route.
- Ob das Verhalten für alle Welten oder nur für Olympus/Hades gelten soll.
- Ob Daten deterministisch, täglich oder dauerhaft sein sollen.
- Ob localStorage, neue Datenstrukturen oder externe Inhalte betroffen sind.
- Desktop- und Mobile-Anforderungen.
- Bestehende Tests und der kleinste passende Validierungsbefehl.

Vor Codeänderungen zuerst `AGENTS.md`, `src/games/catalog.ts`, `src/worlds/config.ts` sowie die betroffenen Spielmodule und Tests prüfen. Änderungen sollen die zentrale Quellenstruktur nicht unterlaufen.

## Entwicklung und Tests

```sh
npm i
npm run dev
npm run test
npm run lint
npm run build
npm run preview
```

Die kleinste sinnvolle Prüfung richtet sich nach dem geänderten Bereich:

- Katalog oder Routing: `npm run test -- src/test/catalog.test.ts src/test/app-routing.test.tsx`
- Einzelnes Spiel: passendes `*-ui.test.tsx` oder `*.test.ts` unter `src/test/`
- Gesamtsuite: `npm run test`
- Produktionsprüfung: `npm run build`

## Lovable und Repository

- Lovable verwaltet Datenbankschema und Migrationen über das Lovable-Produkt. Keine Dateien unter `supabase/migrations/` oder `drizzle/` manuell bearbeiten.
- Lovable-Änderungen werden mit dem verbundenen GitHub-Repository synchronisiert.
- Bereits gepushte Git-Historie nicht durch Force-Push, Rebase, Amend oder Squash umschreiben.
- Secrets bleiben in Lovable-Secrets oder der vorgesehenen Projektkonfiguration und gehören nicht in Browser-Code.

## Internal AI Game Director V0.1

The isolated, dormant control center is at `/admin/game-director`, with internal sign-in at `/admin/login`. Public navigation and games do not depend on it. Only explicitly owner-provisioned administrators have access; there is no public administrative registration. Rules remain non-executable drafts, and AI generation, scheduling and publishing are disabled.

See [AI Game Director documentation](docs/AI_GAME_DIRECTOR.md) for the actual architecture, JSON workflow, Cloud tables, security boundaries, first-administrator setup, verification and future GitHub extension points.
