# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

Rekensterren is een reken- en teloefenspel voor kinderen van ± 5 tot 8. Het
wordt uitgeleverd als één bestand zonder bibliotheek, dat je opent en dat het
dan doet — ook vanaf `file://`. De code schrijf je in `src/` en `npm run bouw`
zet hem erin. `README.md` legt uit wát het spel is en noemt de vijf begrippen
(wereld, show, ster, grens, diamant); dit bestand gaat over hóe je eraan werkt
zonder iets stuk te maken.

## Draaien en testen

```sh
npm run studio     # de gewone manier van werken — http://localhost:8099/studio
npm run bouw       # src/ -> het stijl- en scriptblok van index.html. Na élke wijziging
npm run check      # de keuring: seconden, kaal Node, géén npm install nodig
npm test           # alles, inclusief echte Chromium — minuten, vereist npm install
open index.html    # het spel zelf, zonder meer
```

**`npm run check` is de poort waar élke wijziging doorheen moet** (de
Node-suites `inhoud`, `kern`, `vragen`, `saves` en `kleedkamer`, op kaal Node; hoeveel
controles het zijn zegt hij zelf). `npm test` doet die en daarna elk ander
`test/*.test.js`, een paar tegelijk en wat omvalt nog één keer alleen, behalve
na een JavaScript-fout in de pagina: die is nooit "druk" (zie `test/suites.js`); de meeste starten een echte Chromium — `hub` en `overzetten`
draaien ook op kaal Node. De studio (Publiceren) duwt main niet zelf: hij maakt
een PR met auto-merge aan (`openPr` in `test/versie.js`, hub zaak N), dus ook een
wereld gaat langs de keuring op GitHub.
Eén suite draaien gaat met `npm run test:<naam>`, bijvoorbeeld
`npm run test:reis`; de hele lijst staat in `docs/TESTEN.md`.

Op GitHub draait bij elke PR en elke push naar main dezelfde keuring, plus
élke browsersuite in een eigen job, naast elkaar (`.github/workflows/keuring.yml`;
bij het binnenhalen van een PR op main alleen de snelle helft, want de browser
zag die samenvoeging al in de PR). Live gaan doet de job `live` in diezelfde
workflow: na de keuring op main, één deploy tegelijk, en hij is pas groen als
rekensterren.be het `versie.txt` van die commit geeft. Een nieuwe suite zet je daar in de matrix;
vergeet je dat, dan valt `inhoud` zaak X om. De testbrowser staat op een vaste
Playwright-versie in `package.json`: een nieuwe is een eigen PR. Dat is het vangnet voor
wat níét via de studio gaat; het vervangt `npm test` op je eigen machine niet.

Main mergen in je tak, en dan `npm run bouw`: dat is altijd de volgorde.
`index.html` voegt vanzelf samen (de blokken volgen `src/` regel voor regel), en
`versie.txt` botst niet meer -- `.gitattributes` houdt daar de eigen kant en de
bouw zet het goede getal neer. Die regel moet wel in de kloon staan; `npm run
bouw` en de studio zetten hem zelf (`test/samenvoegen.js`). Vergeet je de bouw,
dan valt zaak H om.

Raak je aan het uiterlijk, draai dan ook `npm run shots` (schermafdrukken om
mee te vergelijken) of `npm run achtergrondproef`.

Bij elke PR legt de job **beelden** dezelfde schermen van main en van de PR
naast elkaar (`test/shots.js --vast`, `test/beeldverschil.js`) en zet in de
samenvatting welke er anders uitzien; voor, na en het verschil staan in het
artefact `beeldverschil`. Hij blokkeert niets. Kijk de lijst wel na: staat er
een scherm in dat je PR niet hoort te raken, dan heb je in de cascade iets
verschoven. Zelf: `node test/shots.js voor --vast --app=<kloon van main>`,
`node test/shots.js na --vast`, `node test/beeldverschil.js shots/voor shots/na shots/verschil`.

## De harde regels

Dit zijn de valkuilen die je niet aan de code ziet. Vier ervan zijn ooit
omgevallen; regel 0 is er om te voorkomen dat er een vijfde bijkomt.

0. **Code én stijlblad staan in `src/`, niet in `index.html`.** De blokken
   `<style>` en `<script>` daar zijn het resultaat van `npm run bouw` — bewerk je
   ze met de hand, dan is je wijziging weg zodra er voor iets anders gebouwd
   wordt. `npm run check` vergelijkt ze en zegt meteen wélk blok is afgedreven en
   op welke regel (zaak H). De markup tussen `<body>` en `</body>` is wél gewoon
   van jou; die staat niet in `src/`.
   De bronbestanden worden op naam gesorteerd achter elkaar geplakt, zonder iets
   ertussen — dus de cijfers in de naam zíjn de leesvolgorde, en elk bestand
   eindigt op een regeleinde.
   **Die volgorde is dragend en niet cosmetisch.** Functies worden gehesen en
   mogen dus overal staan, maar een `const` of `let` op het hoogste niveau niet:
   wie die leest vóórdat zijn regel gedraaid heeft, krijgt een ReferenceError en
   een lege pagina. Zo horen `10-feestjes.js` en `15-kaart-en-weg.js` vóór
   de spelbestanden (`20-` tot en met `80-`): `stilStaan` leest `MOVE_CLASSES` en `goMap` leest
   `pendingTravel`, en allebei gebeurt al bij het opstarten. Zet je zo'n bestand
   erachter, dan valt de pagina meteen om met "Cannot access ... before
   initialization" — voor allebei nagemeten in een echte browser.
   **`npm run check` ziet dit soort fouten niet** — die keuring draait met een
   nagebootst scherm waar geen pop in zit, en komt dan vrolijk op alles-geslaagd uit
   terwijl de pagina in een browser meteen omvalt. Verander je de volgorde of
   verplaats je een `const`, draai dan óók een browsersuite
   (`npm run test:sterren` is de kortste die het beginscherm echt opbouwt).
   **Bij de CSS is de volgorde de cascade.** In het hele stijlblad staan drie
   `!important`, dus vrijwel élke voorrang komt uit "wie staat er later". Een
   stuk verhangen is daar geen opruiming maar een wijziging in het uiterlijk, en
   hij is stil: er breekt niets, er ziet alleen iets er anders uit. `bouw.js`
   kijkt per CSS-bestand of de accolades kloppen en of het commentaar dichtgaat,
   zodat een knip midden in een regel of een uitleg niet door kan glippen — maar
   wát je verhangt, kan hij niet weten.
1. **Er is precies één kále `<script>`, ook in commentaar — en elke afsluiting
   hoort bij een opening.** `test/app.js` knipt de app uit het gebouwde
   `index.html` vanaf `indexOf('<script>')` tot de eerste `</script>` erna en
   draait hem in een `vm`; `inhoud.test.js` zaak H kijkt het na. Schrijf het in
   proza als "scriptblok" — staat de kale vorm er een tweede keer, dan vallen
   álle Node-suites om met een syntaxfout op een regel Nederlandse tekst. Een
   scripttag mét attributen mag er wél bij: onderin `<body>` staat er één (zie
   regel 2). Daarom wordt er niet meer op de láátste afsluiting geknipt, en is
   het vangnet nu dat de aantallen openingen en afsluitingen gelijk zijn.
   (De tests draaien dus tegen het uitgeleverde bestand en niet
   tegen `src/` — dat is met opzet: ze horen te meten wat een kind draait.)
2. **Het spel moet blijven draaien vanaf `file://`.** De browsertests openen
   `file://…/index.html?debug` (zie `test/browser.js`). **Dus geen
   `<script type="module">` waar het spel op leunt**: ES-modules worden met CORS
   opgehaald en een `file://`-herkomst is ondoorzichtig, dus dat mislukt.
   Klassieke `<script>` en `<link rel="stylesheet">` kunnen wel.
   De ene uitzondering staat vlak vóór `</body>`: het meetscriptje van
   **Cloudflare Web Analytics**, een `<script type="module" src="…">` naar
   buiten. Het spel leunt er niet op — mislukt het, dan draait alles gewoon
   door — maar het is wél het enige stuk pagina dat zonder net omvalt, en het
   laat dan een `Failed to load resource` in de console achter. De suites
   rekenen élke consolefout aan als een fout in de pagina, dus vangt
   `cacheFonts` in `test/browser.js` die ene aanvraag af met een leeg antwoord.
   Zet er niets bij dat het spel zelf nodig heeft.
3. **Twee blokken in `src/` worden door een machine geschreven — bewerk ze niet
   met de hand.** `WORLDS` staat tussen `/* WERELDEN-BEGIN` en
   `/* WERELDEN-EINDE */`, `SCHERMKUNST` tussen `/* SCHERMKUNST-BEGIN` en
   `/* SCHERMKUNST-EINDE */`. De studio stuurt het wereldconcept naar
   `test/preview.js` (`/api/concept`), die het keurt met `wereldControle`, het
   blok met `worldsSource()` opnieuw opbouwt, het vervangt in het bronbestand waar
   de markering staat en daarna bouwt. Zie `docs/UITBREIDEN.md`. Let op: *Opslaan
   in het project* schrijft het blok opnieuw uit de gegevens, dus handgeschreven
   commentaar erbinnen overleeft dat niet — zet een toelichting bóven
   `WERELDEN-BEGIN`, want dat stuk blijft staan. Een wereldveld dat
   `worldsSource` niet kent gaat wél ongeschonden mee (als JSON).
   Een **getekende wereldschat** (`schat: { … svg }`) staat als SVG-tekst ín dat
   blok, en dus in het scriptblok (regel 1). `schatFouten` laat daarom alleen
   vormen toe — geen scripttag, stijl, verwijzing of `&` — en `wereldControle`
   blokkeert erop. Verruim die lijst niet zonder regel 1 in je achterhoofd.
   Een wereld mét de hand bijgezet? Draai daarna `npm run werelden:netjes`: die
   schrijft het blok opnieuw zoals de studio dat doet, anders valt hub zaak K
   erover.
4. **`src/00-vh-lock.js` moet het eerste bronbestand blijven.** Het legt de
   vensterhoogte vast vóór de Android-statusbalk wegvaagt, en alles wat erna komt
   rekent erop. Het volgnummer 00 is wat dat garandeert — geen afspraak maar de
   sorteervolgorde.

Verder: **geen framework, geen bundler, geen TypeScript, geen bibliotheek.** De
app moet het doen op een oude tablet in een woonkamer, zonder net. Alles wat het
spel nodig heeft ligt naast `index.html` (ook het lettertype staat in
`assets/font/`); houd dat zo. Er gaat bij een gewone start nog precies één
verzoek naar buiten en dat is het meetscriptje uit regel 2 — niets van het spel
wacht erop, dus zonder net mist er niets dan een telling. **Overzetten** (de
sterren met een code naar een ander toestel, `= Overzetten` in `src/70-ouderdeel.js`)
praat alleen met zijn Worker als een ouder daar zelf op tikt; zie
`docs/OVERZETTEN.md`.

## Waar de dingen staan

In `src/` is ongeveer de helft commentaar; de code eronder is klein. Wat er in
`index.html` belandt is dezelfde code zónder dat commentaar (zie `npm run bouw`):
de uitleg lees je dus in `src/`, niet in het gebouwde bestand. Waar het staat,
en waarop je het vindt:

| zoek op | wat |
|---|---|
| `src/00-vh-lock.js` | de vensterhoogte vastleggen. Moet als eerste draaien — vandaar het volgnummer |
| `src/05-foutmelder.js` | de **foutmelder**: telt anoniem de scriptfouten die kinderen tegenkomen, voor de zondagrapportage. Zo vroeg mogelijk, zodat ook een fout bij het opstarten meetelt. Zie `docs/FOUTEN.md` |
| `src/10-feestjes.js` | de **gedeelde feestjes**: `motionOff`, toast, praise, confetti, sparkle, danspasjes, confirm/notice. Wat élk scherm mag gebruiken om te zeggen dat er iets gebeurd is |
| `src/12-emoji.js` | **emoji op elk toestel**: meet één keer hoe dit toestel emoji tekent, zet ze op Windows terug in het midden en wisselt wat een oud toestel niet kent voor een reserve (`EMOJI_RESERVE`) |
| `src/15-kaart-en-weg.js` | de **vormleer van de wereldkaart**: haltes, de weg erlangs, het streeppatroon, `ZONE`, `showWorld`. Rekent in procenten van de tekening en kent geen scherm. De kaart, de reis én de wereldstudio leunen erop |
| `src/17-kaartstand.js` | de **kaartstand**: de namen die zeggen waar de kaart naar kijkt (`viewWorldIdx`), wat de eerstvolgende opbouw moet doen (`pendingTravel`, `reisDoel`, `kaartFocus`, `netAf`) en wat er nu loopt (`overgangBezig`, `vluchtOp`, `wereldReisOp`). Begin hier als je aan een overgang werkt |
| `src/20-gegevens.js` | **het spel** begint hier: bovenaan de inhoudsopgave van álle secties tot en met `80-start.js`, met het bestand waar elk in staat. Daaronder de tabellen: `ITEMS`, `WORLDS` (het machinale blok), `wereldControle` |
| `src/25-kern.js` | de regels zonder scherm: de voortgang, wereldbeloningen, podia, `TROPHIES`, de opslag |
| `src/30-zintuigen.js` | trillen, geluid, de stem, de pop tekenen |
| `src/35-schermen.js` | `show()`, de sterrenkeuze, de logo-intro, wat er geladen wordt |
| `src/40-beweging.js` | wereld naar wereld, de bewegingstaal kaart ⇄ zaal, `goMap` |
| `src/45-tournee.js` | de hele tournee |
| `src/50-kast.js` | de trofeeënkast en het wereldfeest |
| `src/55-vragen.js` | de vragen: rekenen, telmodus, memory, extra uitdagingen |
| `src/60-spel.js` | de show zelf: `renderQuestion`, `submitAnswer`, `endLevel`, de som die dichtvalt |
| `src/65-kleedkamer.js` | de kleedkamer en de wens |
| `src/70-ouderdeel.js` | nieuwe ster, Voor ouders, back-up, Overzetten, Speel als app |
| `src/80-start.js` | terug-navigatie, het opstarten, alles achter `?debug` |
| `src/90-wereldstudio.js` | de **wereldstudio** — alleen bereikbaar met `?debug&mapedit`. Ruim een vijfde van de JavaScript, en het gewone spel raakt het nooit aan. De bouw zet hem niet in `index.html` maar in `studio.js` ernaast, dat pas opgehaald wordt als de studio opengaat (`laadStudio`). Sla het over tenzij je er expliciet aan werkt |
| `src/99-servicewerker.js` | het aanmelden van `sw.js` en het doorgeven van de tekeningenlijst |
| `src/css/*.css` | **het stijlblad**, in dertien stukken (zie hieronder) |
| `<body` | de tien schermen als markup, in `index.html` zelf, allemaal tegelijk aanwezig; `.screen.active` bepaalt wat je ziet |
| `<style>` / `<script>` | het resultaat van de bouw, zonder commentaar. Bewerk het niet; de uitleg staat in `src/` |

Het stijlblad, in leesvolgorde — en die volgorde is de cascade, dus verhang er
niets zonder reden:

| bestand | wat erin staat |
|---|---|
| `00-afspraak.css` | `@font-face` en **DE AFSPRAAK**: kleur, letter, vlakken, beweging, plus de reset. Lees dit vóórdat je een kleur of een maat kiest |
| `10-basis.css` | de letterladder, de twee soorten scherm, de sterrenkeuze, het spelogo |
| `20-schil.css` | de schil buiten de werelden om, het vak waar een gebruiksscherm in staat, de schermtekeningen |
| `30-onderdelen.css` | de sterrentegel, het tandwielmenu, het podium en de danspasjes |
| `40-kaart.css` | home, de wereldkaart met zijn topbalk en vaste navigatie, de carrière-ladder |
| `50-zaal.css` | de zaal en de show: telmodus, stippenraam, memory, de wereldtournee, de camera |
| `55-haltes.css` | de haltes op de kaart en het sterrentabje |
| `60-reis.css` | de hele tournee: baan, route, bestemmingen, de vijf standen, de mist |
| `65-kast.css` | de trofeeënkast en de drie standen van een trofee |
| `70-feest.css` | de feestjes: claim, ster-status, wereldfeest, trofee, het eindscherm |
| `75-kleedkamer.css` | de kleedkamer, de spiegel, de wereldschatten |
| `80-ouderdeel.css` | het ouderdeel: dashboard, fasekiezer, maakformulier, statistiek, modal |
| `90-stilstand.css` | wie geen beweging wil |

**Navigeren doe je op sectienaam, niet op regelnummer.** Zoek op bijvoorbeeld
`= Telmodus` of `= De hele tournee`; het stijlblad heeft dezelfde soort koppen.
Staat er nog maar één bronbestand op je zoekterm, dan weet je meteen ook in welk
stuk je zit.

En zet hier geen regelnummers neer. In dit bestand stond eerst een tabel met
vier regelbereiken erin; alle vier waren nog dezelfde dag verlopen, omdat er
negen commits in main bij kwamen. Dat is precies waar de inhoudsopgave in
`index.html` al voor waarschuwt — "die verouderen meteen". Een zoekterm
verjaart niet.

### Waar je voorzichtig moet zijn

* **`goMap`** lost zes elkaar uitsluitende manieren van aankomen op: uit een
  show, een reis, een onthulling, de tabbalk, een herhaalde tik, of gewoon
  "verder". Hij leest dat nu in drie stappen, en die staan elk apart:
  `kaartOpdracht` zegt wat er moet gebeuren (en maakt de vier briefjes op),
  `kaartVertrek` laat het vorige scherm weggaan, en de staart van `goMap` zelf
  doet de aankomst. Het verbruiken van `tourMapVoltooi` moet in dezelfde taak
  gebeuren als `show()`, vóór de eerste verf. `kaartVertrek` krijgt `uitShow`
  als argument, dus die hangt niet meer af van wie `kaartFocus` het eerst leest.
  Wat de vlaggen zelf betekenen staat in `src/17-kaartstand.js`.
* **De overgangen** (`= Bewegingstaal`, `= De reis`, `= Wereld naar wereld`)
  zijn op enkele beeldjes afgeregeld. Verplaats er niets zonder het op een
  telefoon te bekijken; headless ziet dit soort fouten niet.
  Twee regels gelden voor élke overgang:
  **eerst bouwen, dan bewegen** — wie een scherm opbouwt en in dezelfde taak een
  animatie start, ziet op een trage tablet het eerste beeldje pas halverwege die
  animatie (de klok liep al tijdens het opbouwen). Bouw, laat het vertrekkende
  scherm als `.wegvallend` bovenop staan, en start de beweging in `naOpbouw`
  (`= Bewegingstaal`).
  En **haal nooit een deklaag weg voordat wat eronder ligt geverfd is** — een
  grote tekening die nog niet gedecodeerd is, tekent op Android één beeldje leeg.
  `npm run test:flits` bewaakt de vorm hiervan.
  En een derde: **een knop die van scherm wisselt, doet dat via `naTik`**, een
  beeldje na de tik -- nooit binnen de tik zelf, anders tekent een trage tablet
  de tik pas als het nieuwe scherm al gebouwd is. `npm run test:robuust` tikt
  elke knop aan en valt om op een `show()` binnen de tik.
  En een vierde: **meet in een tik niet wat die tik net veranderde.** Een
  `getBoundingClientRect` of `offsetHeight` na een schrijfactie dwingt het hele
  scherm midden in de tik op te maken. Meet eerst en schrijf daarna, meet na de
  verf (`naOpbouw`), of laat een ResizeObserver het zeggen. Dezelfde ronde van
  `test:robuust` vangt het (met `MEET_MAG` voor wie het met reden doet).
  En een vijfde: **wat je kunt aantikken, is een knop** -- een `<button>`, of
  `knopRol(el)` op een kaartje. Dan vangt "= Elke tik telt" (`10-feestjes.js`)
  de tik ook als er een duim op het glas ligt of de vinger rolt, komt Tab
  erop, en is hij minstens `--tik-kind` raak. `test:robuust` zaak G en
  `test:schuiven` zaak L kijken het na.
* **Geen grote waas onder wat beweegt.** Een CSS-`filter: blur()` op een laag
  zo groot als het venster rekent de browser bij elk beeldje opnieuw uit zodra
  er iets overheen beweegt. Wil je een kamer uit focus, zet de waas dan in de
  tekening zelf (zoals `--kleed-tekening`). `test:robuust` zaak E bewaakt het.
* **Een scherm in rust doet niets.** Geen animatie die elk beeldje laat
  hertekenen (iets dat ín een SVG beweegt), niets dat beweegt buiten beeld, geen
  `setInterval` dat doortikt. Wiegen en schuiven van een eigen laag kost niets.
  `test:robuust` zaak H telt het; een uitzondering staat in `RUST_MAG` met reden.
* **Duren staan in JavaScript, niet twee keer.** `--t-tik` en `--t-snel` in
  `:root` zijn de twee korte; de twee lange worden uitgerekend in
  `MOTION.totaal` en `VLUCHT.totaal`. Schrijf een duur nooit in een commentaar
  over — dat is eerder uit de pas gaan lopen.

### Waar je met een gerust hart aan werkt

Deze delen zijn zuiver en goed afgebakend; raak wat eromheen zit niet aan:

* **de voortgang** (`= De voortgang, afgeleid`) — `worldDone`, `frontierWorld`,
  `continueWorld` en hun buren. De regel: **alleen `p.stars` wordt bewaard,
  al het andere wordt eruit afgeleid.** Sla nooit "wereld is uit" op.
* **de opslag** (`= Opslag`) — `load`/`save`/`migrate`. `save()` gooit nooit,
  een onleesbaar bestand gaat opzij naar `<sleutel>.broken`. Laat dat staan.
* **de tabellen** — `ITEMS`, `WORLDS`, `TROPHIES`, `RANK_TIERS`. Er bij zetten
  gaat volgens `docs/UITBREIDEN.md`, en `npm run test:inhoud` kijkt het na.
* **`sw.js`** — klein, twee voorraden. De schil is netwerk-eerst, dus voor
  een gewone uitgave hoeft `CACHE` niet omhoog. `ART_CACHE` gaat alléén omhoog
  als een tekening die al uitgeleverd is (in de laatste commit staat) onder
  dezelfde naam vervangen wordt; een nieuw bestand op een nieuw pad staat nog in
  geen enkele voorraad. De studio doet dit zelf (`bumpArtCache`).

## Verder lezen

`README.md` wijst per onderwerp de weg. De drie die als handleiding worden
bijgehouden zijn `docs/UITBREIDEN.md` (een wereld, spulletje of trofee erbij),
`docs/TESTEN.md` en `docs/LADEN.md`. De rest van `docs/` zijn plandocumenten uit
een bepaalde fase: ze zeggen waarom iets besloten is, niet wat er vandaag staat.
**Waar plan en code uit elkaar lopen wint de code.**

Het commentaar in `src/` is de belangrijkste documentatie die er is en het
wordt bijgehouden. Haal het niet weg om regels te besparen -- de bouw laat het
al weg uit wat een kind downloadt -- en laat een uitleg niet achter bij code die
je verandert.

Wat er in een commentaar hoort: **waarom** het zo staat, en waar je over
struikelt als je het anders doet. Wat er vroeger stond en hoe het zo gekomen is
hoort in de commit, niet in de code -- `git log -S` vindt het terug. Een
"hier stond ooit ..." mag alleen blijven als het je tegenhoudt om dezelfde fout
opnieuw te maken; dan is het een valkuil en geen geschiedenis.

En zet in dit soort bestanden geen tellingen neer (controles, regels, suites):
die verjaren net zo snel als regelnummers. Wie het wil weten draait
`npm run check`.
