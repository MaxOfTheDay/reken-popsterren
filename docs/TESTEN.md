# Testen

Het spel wordt uitgeleverd als één bestand (`index.html`) dat zonder bouwstap
draait; de code en het stijlblad ervoor staan in `src/` en gaan er met
`npm run bouw` in. De tests zijn zo kaal mogelijk gehouden: gewone
Node-scripts, geen testframework, geen configuratie. Ze draaien tegen het
gebouwde `index.html` en niet tegen `src/` — ze horen te meten wat een kind
werkelijk draait. Er staan twee soorten naast elkaar.

| soort | draait in | wat het bewijst | kosten |
|---|---|---|---|
| **keuring** (`inhoud`, `kern`, `saves`, `kleedkamer`) | Node, zonder browser | de regels en de tabellen: voortgang, beloningen, opslag, catalogus, configuratie | seconden, geen installatie |
| **browsertests** (de rest) | echte Chromium via Playwright | wat een kind ziet en tikt: schermen, animaties, spelverloop | minuten, vereist `npm install` |

## Draaien

```sh
npm run check      # alleen de snelle keuring -- geen browser, geen npm install nodig
npm test           # alles: eerst de keuring, daarna de browsertests, drie tegelijk
TEGELIJK=1 npm test  # één voor één, zoals vroeger
```

`npm test`, `npm run test:snel` (hetzelfde) en de knop Publiceren in de studio
draaien alle drie via `test/suites.js`. Daar staat geen lijst: elk
`test/*.test.js` doet vanzelf mee. De keuring gaat eerst en stopt bij de eerste
fout; de browsersuites draaien daarna een paar tegelijk. De suites meten op
enkele beeldjes, en op een drukke machine kan een overgang een beeldje te laat
zijn. Daarom draait een suite die omvalt nog één keer, alléén. Slaagt hij dan,
dan telt hij als geslaagd maar meldt het verslag "pas bij de tweede keer" --
gebeurt dat vaker bij dezelfde suite, dan wiebelt er een controle: laat die
wachten op een stand in plaats van op een aantal milliseconden.

Een JavaScript-fout in de pagina krijgt die tweede kans niet. Een drukke machine
maakt een beeldje te laat, geen TypeError: die zit in het spel, en een kind dat
op dat moment tikt krijgt hem ook. Elke suite zet er `PAGEERROR` voor, en daar
kijkt `test/suites.js` naar (hub zaak O, inhoud zaak Y).

**Na het laden: `rust(page)`, geen vaste tel.** Een scherm komt binnen met een
overgang, en hoe lang die duurt hangt af van de machine. `rust(page)` uit
`test/browser.js` wacht tot er geen animatie meer loopt. Een vaste
`waitForTimeout` direct na een `goto` of `reload` meet op een drukke machine een
scherm dat nog schuift: zo werd main drie keer rood op de wereldpil, en viel "het
formulier verspringt" alleen om als alle suites tegelijk draaiden (niet door
gedeelde toestand: elke suite heeft een eigen proces en browser, ze delen alleen
de processor). `inhoud` zaak Y telt de vaste tellen die er nog staan; dat mag
minder worden, niet meer. Wie met opzet midden in een opkomst meet, zet
`// vast:` met de reden op die regel. Hetzelfde geldt na een tik: wacht op de
stand die je wilt meten (de lade aan, het licht stil), niet op een aantal ms.
En tel geen beeldjes waar de app in milliseconden plant: één beeldje duurt op
een drukke machine soms langer dan de 140 ms tussen twee pasjes.

De browserjobs op GitHub (`.github/workflows/keuring.yml`) gaan ook via
`test/suites.js`, met `node test/alles.js <bestand>`: één suite per job, met
dezelfde tweede kans. Slaagt hij pas de tweede keer, dan blijft de PR groen en
staat er een gele waarschuwing op de run met de controle die wiebelde. Zie je
dezelfde controle daar vaker staan, maak hem dan vast zoals hierboven.

Wachten tot een scherm binnen is doe je met `rust(page)` uit `test/browser.js`:
die wacht tot er geen korte animatie meer loopt, in plaats van een vaste tel die
op de ene machine te lang en op de andere te kort is. Binnen een suite mogen
zaken naast elkaar draaien als ze elk een eigen context hebben: `schuiven` doet
alle maten tegelijk, `sterren` acht zaken tegelijk (met `zaak.eerst` voor de
lange en `zaak.alleen` voor wie op de milliseconde meet).

Losse suites:

```sh
npm run test:inhoud      # kloppen de werelden, spullen en trofeeën nog?
npm run test:kern        # voortgang, uitgespeeld, perfect, beloningen
npm run test:vragen      # klopt elk antwoord, en een hele show volgens de regels
npm run test:saves       # bestaande saves, heropenen, meerdere kinderen
npm run test:kleedkamer  # de catalogus en de volgorde in het rek
npm run test:tellen      # ... en de bestaande browsersuites, ongewijzigd
npm run test:rekenen
npm run test:sterren
npm run test:ouder       # het ouderdeel: instellingen, wissen, back-up
npm run test:rondgang
npm run test:voortgang
npm run test:reis
npm run test:vlucht     # de zoom tussen de wereldkaart en Werelden
npm run test:flits      # niets half zien: beginscherm, somkaart, eerst bouwen dan bewegen
npm run test:robuust    # de tik komt eerst (en meet niet na), tikstormen, wie vertrekt is inert, offline na het eerste bezoek, geen zware waas, elke tik telt, een scherm in rust doet niets
npm run test:beloning
npm run test:studio      # de wereldstudio (?debug&mapedit)
npm run test:onderrand   # de zwevende bediening onderaan blijft staan
npm run test:schuiven    # geen scherm schuift verder dan er iets te zien valt
npm run test:kop         # de kop van de kaart: niets overlapt, op geen enkele maat
npm run test:toestel     # wat het toestel stil laat mislukken geeft een teken of een briefje
npm run test:hub         # de Dev Studio (npm run studio) — kaal Node
npm run test:overzetten  # de ontvanger van Overzetten (worker/overzetten.js) — kaal Node
npm run test:tekeningen  # een vervangen tekening liet ART_CACHE omhoog gaan — kaal Node, tegen origin/main
```

`npm run check` heeft geen `node_modules` nodig: het draait op kaal Node. Wie
alleen aan de voortgang, de beloningen of de opslag komt, heeft daar genoeg aan.
Wie aan een scherm komt draait `npm test`.

Elke suite stopt met afsluitcode 1 als er iets fout is en print dan per zaak hoeveel
controles er omvielen, met de eerste fouten eronder.

## Wat waar getest wordt

### `test/inhoud.test.js` — de inhoudskeuring

Leest de tabellen één keer in en loopt ze na. Dit is de enige suite die geen spel
draait. Ze vangt de fouten die stil zijn: een wereld die naar een spulletje wijst
dat niet bestaat deelt gewoon niets uit, een beloning met een prijs erbij staat
ineens in de winkel, en een wereld met acht haltes maar `levels: 10` gooit zijn
handgezette kaart weg en slingert er een standaardweg overheen. Geen van drieën
geeft een foutmelding.

- **werelden** — unieke, nette id's; een naam, een icoon en een geheel aantal
  shows; `released` is weggelaten of een echte boolean; de levelnummering loopt
  aaneengesloten door; er staat geen uitgebrachte wereld achter een dichte
  (dan zou hij onbereikbaar zijn); evenveel haltes als shows en één stuurpunt
  minder dan haltes; `LEGACY_TOUR_END` staat nog op 48.
- **tekeningen** — wat een wereld bij `art` noemt staat ook echt op schijf.
- **beloningen** — elke wereld deelt een bestaand spulletje uit, geen twee
  werelden hetzelfde, en precies de beloningen hebben géén prijs (een prijsloos
  winkelitem zou gratis zijn; een beloning mét prijs zou te koop staan).
- **de zes id's in omloop** — `acc_wereld_muziek`, `_snoep`, `_jungle`,
  `_piraten`, `_ijs`, `_tover` bestaan, hebben geen prijs, hangen aan een wereld
  en hebben hun eigen tekening. Ze staan met naam en toenaam in de test: een id
  hernoemen betekent dat het spulletje verdwijnt bij iedereen die het verdiend
  had, en dat hoort een bewuste daad te zijn. `acc_tovenaarshoed` (de winkelhoed
  uit fase 4D.2) mag niet terugkomen, want `migrate()` ruimt die id op.
- **spullen** — unieke id's, bestaande categorieën, gehele prijzen vanaf nul, en
  alles wat een verse ster meekrijgt bestaat en zit in de juiste categorie.
- **trofeeën** — unieke id's, elke trofee hangt op precies één plank, elke
  plank-id bestaat, gepensioneerde trofeeën staan niet terug in de kast, en per
  wereld hangen er een wereldbadge en een perfecte-wereldtrofee. Elke `has()` en
  `progress()` wordt één keer echt aangeroepen met een leeg en een volgespeeld
  profiel -- een trofee die naar een verdwenen teller wijst valt hier om in plaats
  van in de kast van een kind.
- **de app zelf** — wat de service worker meeneemt staat ook op schijf (een
  naam die niet bestaat laat `addAll()` mislukken en dan installeert de service
  worker helemaal niet), de cache heeft een versienummer, en het manifest wijst
  naar bestaande iconen.
- **op het beginscherm** — niets in de code luistert naar `beforeinstallprompt`
  of vraagt het voorstel op: installeren is van de browser. Met sterren is het de
  rij *Als app ›* onder Geluid op het overzicht, die het blad opent; zonder
  sterren de uitlegkaart op de lege pagina. Die geeft per browser de juiste zin
  (Android-Chrome, Safari op iPhone en iPad, iOS buiten Safari, Chrome of Edge
  op een computer, een ingebouwde browser, de rest), verdwijnt in alle vier de
  app-standen (`fullscreen`, `standalone`, `minimal-ui`, `navigator.standalone`)
  en na `appinstalled`, en schrijft niets weg -- niet in `db` en dus niet in de
  back-up.
- **de studiokeuring** (zaak K) — `wereldControle` uit het spel, met dezelfde
  bestandslijst als de studio krijgt, mag geen punt opleveren dat de studio
  "blokkeert" noemt. Zo zijn de wereldstudio en deze keuring het per constructie
  eens over wat "klaar" is: er is één lijst regels. Plus de proef dat de brug
  draagt: een uitgebrachte wereld zonder schat blokkeert, een dichte niet, en een
  winkelspulletje als schat altijd. Hetzelfde voor de haltes: zonder eigen haltes
  (de standaardslinger) mag een wereld dicht naar main, maar niet uit.
- **een getekende schat** (zaak L) — een wereld met `schat: { naam, emoji, view,
  svg }` krijgt zijn spulletje van `rebuildWereldschatten()`: zonder prijs, met
  een tekening en een miniatuur. De tekening gaat als tekst het scriptblok in,
  dus `schatFouten` houdt veertien soorten kwaad tegen (een scripttag, `<style>`,
  `<image>`, `url(…)`, `href`, `on…=`, een onbekend element, te groot, ...) en
  `wereldControle` blokkeert erop; na opslaan staat er geen tweede scripttag in
  het blok. Een id dat al aan een handgeschreven spulletje hangt blokkeert ook.
  En de maat, zonder browser: onder de nek, boven de pop uit, twee keer zo hoog
  of drie keer zo breed als de andere houdt `schatMaatFouten` tegen, op de
  uitsnede (`view`). Elke vorm uit `SCHAT_VORMEN` mag vooraan staan.
- **de over-pagina** (zaak M) — alles wat `over/index.html` aanwijst bestaat
  (ook de staande versie van het filmpje), er is een weg terug naar het spel,
  het filmpje laadt pas bij afspelen, het deelbeeld heeft een volledig adres, het
  ouderdeel en de regel op het lege beginscherm linken ernaar (zonder `target`), `sw.js` laat `/over/`, `/promo/` en `.mp4` buiten de
  voorraad, en de filmpjes op de site zijn de lichte webversies (≤ 4,5 MB).
- **privacy** (zaak AA) — elk vreemd adres in wat we uitleveren hoort bij een zin
  op `over/privacy.html`, en "na een kwartier" is wat de Worker doet. Valt dit om,
  schrijf dan eerst op die pagina wat er weggaat, en zet het adres daarna in
  `PRIVACY_ADRES`.

`kern`, `saves` en `kleedkamer` laden het spel met `alleenUitgebracht` (zie
`test/app.js`): ze gaan over het spel zoals een kind het heeft. Een wereld die al
in `WORLDS` staat maar nog `released: false` is — zo komt een nieuwe wereld uit de
studio — hoort daar niet bij, en zonder die stand viel elke proef met "er komt
later een wereld bij" erop om. `inhoud` en het wereldoverzicht laden wél alles.

**Een wereld erbij gooit geen test om.** Geen zaak telt "zes werelden", "48
levels" of "18 trofeeën": ze rekenen uit `WORLDS` (wat geschreven is) en
`WORLD_AVAIL` (wat uitgebracht is), en een zaak die zelf een wereld achteraan
zet, brengt eerst uit wat er al staat. Nagemeten door een zevende wereld in een
kopie te zetten — één keer uitgebracht, één keer nog dicht, allebei via
`worldsSource()` zoals de studio schrijft — en daar alle suites op te draaien.
Dat de zes eerste werelden op level 1, 9, … 41 beginnen ligt wél vast (profiles):
daar staan de sterren van elk kind op.

### `test/kern.test.js` — de voortgangsregels

Fase 4A en 4D, rechtstreeks door de functies heen: `worldDone`, `frontierWorld`,
`continueWorld`, `allWorldsDone`, `worldProgress`, `grantWorldRewards`.

- verse ster, halverwege, en alles uit (de toegift: geen grens, "verder" wijst
  naar de laatste échte wereld, en er wordt geen zevende wereld verzonnen);
- er komt later een wereld bij -- die is leeg, wordt de nieuwe grens, en de oude
  voortgang blijft staan; twee werelden tegelijk erbij slaat de tweede niet over;
- terugbladeren en vooruitkijken veranderen geen voortgang;
- **uit is uit**: voltooiing mag niet af te leiden zijn uit de positie, uit "al
  gezien", uit de sterren van de oude staart, of uit het overspelen van de laatste
  wereld; nul sterren is geen gespeelde show;
- een nog niet uitgebrachte wereld bestaat niet voor een kind -- ook niet met
  sterren erin -- en is gewoon uit zodra hij opengaat;
- **perfect** is elke show op drie sterren, niet eerder, en een behaalde trofee
  gaat nooit meer weg (ook niet als de teller later iets anders zegt);
- **beloningen**: uitspelen geeft het spulletje, perfect maken de trofee, allebei
  precies één keer -- ook na overspelen, na het vangnet, en na heropenen;
- werelden hoeven geen acht shows te zijn (vijf en twaalf doen hetzelfde);
- de trofeeplanken groeien mee met de werelden zonder dubbele kaartjes, en een
  wereld die nog dicht is hangt er niet in -- pas als hij uitgebracht is;
- **geluid** -- niet hóé het klinkt (dat hoort een mens op een toestel te doen),
  maar de twee harde eisen eronder: `playSfx()` gooit nooit, ook niet als de
  browser geen WebAudio heeft, en "geluid uit" maakt geen context en geen knoop.
  Daarnaast de eigenschappen van de `SFX`-tabel die je niet ziet: elke noot heeft
  een aanzet-helling, elke noot gaat via de hoofdkraan naar buiten, geen toon
  zakt onder de band van een tabletluidspreker, de herhaalrem maakt van drie
  tikken in één beeldje één tik, "einde show" is uit vóórdat de eerste ster
  landt, en een stilgelegde context wordt weer wakker gemaakt. Plus de vorm die
  de klankjes bedoeld zijn te hebben, voor zover die te meten is: vertrekken ligt
  onder aankomen en trilt niet (de reis heeft één tik), een wereld die opengaat
  begint niet op dezelfde noot als een wereld die uit is, en iets aandoen ligt
  onder de tikken.

### `test/vragen.test.js` — nagerekend door iemand anders

De vraagmaker geeft bij elke vraag ook het antwoord, en een test die dat antwoord
naast de knoppen legt, merkt niets als het fout is. Deze suite rekent daarom zelf:
`test/orakel.js` leest de som, de munten, de wijzers, het kalenderblad of de
telkaart zoals een kind ze ziet, en kent `q.ans` niet.

- **A, B** elke soort vraag op elke rij, en elke fase van Tellen: het antwoord
  klopt, het staat één keer op een knop, elke knop zegt wat hij waard is, de hint
  wijst de goede kant op, en niets gaat over de grens;
- **C** hele shows met de echte `startLevel`, `submitAnswer` en `nextStep`
  (`zonderScherm` in `test/app.js`), tot in de opslag: sterren, 💎, gemist, nog
  eens, "Bijna!", en een oude show minder goed overdoen;
- **D, E** wat ze mist komt terug en wat ze kent later ook; wie moeite heeft
  krijgt het makkelijker, en de ladders schuiven alleen door als het lukt;
- **F** de trofeeën van het spelen, en kopen met 💎.

Een nieuwe soort vraag? Schrijf in `test/orakel.js` hoe je hem naleest; tot dan
valt zaak A om met "onbekende soort vraag". Zet in deze suite geen sterren of
tellers zelf: speel ernaartoe.

### `test/saves.test.js` — bestaande bestanden

Draait op de handgeschreven saves in `test/saves.js`: bestanden in de vorm die de
app vroeger schreef, met de velden die er toen nog niet waren bewust weggelaten.

- een leeg toestel, net begonnen, halverwege;
- **het oude einde van de content**: elf shows in de oude oneindige staart gaan
  één keer opzij naar `tourStars`, blijven meetellen, en geven hun levelnummers
  terug;
- **en dan een wereld erbij**: hetzelfde bestand, maar geopend in een versie waar
  wereld 7 al ín zit -- de wereld hoort leeg te zijn en de nieuwe grens;
- van vóór de beloningen: zes spulletjes en twee perfecte-wereldtrofeeën komen er
  stil bij, en een tweede keer openen deelt niets dubbel uit;
- **twee kinderen op één toestel**: niets erft over, spelen met de een laat de
  ander byte voor byte onaangeroerd (ook na heropenen), een derde ster raakt de
  twee bestaande niet, en allebei de profielen worden bij het openen bijgewerkt;
- de eenmalige Clara-inhaalslag gebeurt precies één keer;
- een onleesbaar bestand geeft een verse start én blijft bewaard onder
  `rekenPopsterren_v1.broken` -- er wordt niet overheen geschreven;
- **de rondreis**: openen, bewaren en opnieuw openen komt tot rust -- de tweede en
  derde keer geven exact hetzelfde bestand en dezelfde afgeleide voortgang;
- **alles uit, en dan een wereld erbij** (zaak L): de Wereldtournee die nog klaar
  lag om te openen, gaat terug naar "bezig" tot ook de nieuwe wereld uit is; wie
  hem al geopend had, houdt hem; de andere trofeeën die klaarlagen blijven liggen.

### Waar de naadcontroles staan (fase 7A)

Twee illustraties die op een andere ondergrond eindigden gaven allebei een
zichtbare horizontale lijn. De controles erop zitten bij het onderwerp en niet bij
elkaar:

- `rondgang.test.js` — **de zaal is één ruimte**: `.venue` dekt het spelscherm en
  het spelscherm dekt het venster, en géén laag in de zaal heeft een verloop dat op
  zijn eigen rand gecentreerd staat. Dat laatste is de regel achter de bug: een
  verloop dooft uit naar buiten, dus een middelpunt op de rand van het doosje
  betekent dat de helft wordt afgeknipt — en die knip is een lijn.
- `profiles.test.js` — **de wereldtekening dekt het scherm op elke schuifstand**:
  `.world-frame` is nooit lager dan het scrollvak en er staat niets ónder het
  kader, gemeten op de twee uitersten van het schuifbereik, over alle werelden en
  zes schermmaten.

Allebei meten ze dozen en stijlen, geen pixels: een nieuwe wereld of een nieuwe
laag valt er dan om zonder dat een schermafdruk hoeft te kloppen.

### `test/ouder.test.js` — het ouderdeel

Een browsersuite (fase 5D). `profiles.test.js` gaat over sterren *maken* en
*verwijderen*; deze gaat over alles wat er daarna in `👨‍👩‍👧 Voor ouders` gebeurt.
Het risico zit hier niet in het rekenen maar in de eigendom van gegevens: één
instelling die per ongeluk op `db` in plaats van op het profiel schrijft, of een
reset die de oefeninstellingen meesleept, merkt een ouder pas als haar kind
vastloopt.

- **het tandwiel en het geluid** — het tandwiel opent meteen Voor ouders; de
  geluidsrij (het overzicht, onder de sterren, en in "Show stoppen?") zet `db.sound` om,
  zegt in woorden én in `aria-checked` welke stand dat is, en overleeft een
  herstart;
- **oefeninstellingen zijn van één kind** — instellen bij Anna laat Bas byte voor
  byte staan, het paneel toont bij een wissel de waarden van het gekozen kind, van
  modus wisselen schakelt alleen dát kind om, en na heropenen klopt het nog;
- **het overzicht en één ster** — ⚙️ opent het overzicht (elk kind een rij, dan
  wat voor alle sterren geldt); een rij opent dat kind op Voortgang, met twee
  tabbladen; een tik op haar naam in de kop opent haar blad (naam, meisje of
  jongen, wissen, verwijderen), en ← (of Android-terug) sluit eerst dat blad,
  gaat dan naar het overzicht en pas dan het ouderdeel uit;
- **startfase en hoogste fase** — een start boven het plafond duwt het plafond mee
  omhoog, een plafond onder de start trekt de start mee omlaag, de zichtbare band
  (`.chip.bereik`) loopt in béide rijen precies van start tot plafond, en cijfers
  uitzetten beperkt het aanbod tot vijf fases zonder de gekozen bovengrens weg te
  gooien;
- **wissen** — de knop bestaat pas als de openklapper open is, vraagt dan nog een
  keer, noemt het kind bij naam, zegt wat er *blijft*, doet niets bij "nee", en
  laat na "ja" de naam, de plek in de rij én alle oefeninstellingen staan;
- **verwijderen** — zelfde grendel, en de vraag noemt de ster die verdwijnt;
- **back-up** — met de knoppen van de ouder: het gedownloade bestand is precies
  wat het toestel bewaart; terugzetten vraagt eerst (met de sterren van beide
  kanten), verandert tot dat moment niets, en zet daarna elk veld uit het bestand
  terug. Tweemaal hetzelfde bestand geeft tweemaal hetzelfde resultaat;
- **de vorige stand** — wat een terugzetting of overzetting verving is later nog
  terug te halen, ook na herladen, en ook dat is weer terug te draaien;
- **een kapotte back-up** — onleesbaar, half, of leeg: een melding, en de opslag
  blijft onaangeraakt;
- **de plakkende kop** — krimpt bij scrollen en wordt bovenaan weer ruim, maar
  welk kind gekozen is, welk onderdeel je leest en de weg terug blijven alle drie
  in beeld;
- **een ster maken vanuit het overzicht** — komt terug in het ouderdeel, bij de
  nieuwe ster, en begint niet stilletjes háár spel; afbreken brengt je terug op
  het overzicht en maakt niets.

Fase 5D.1 heeft er vier zaken bij gezet:

- **enkelvoud en meervoud** — één show is "1 show gespeeld" en niet "1 shows";
  nul is meervoud (dat is Nederlands), twee weer ook, en in de telmodus heet een
  som een vraag. Eén regel (`mv`), dus dit bewaakt de regel en niet de tekst;
- **de trofeeteller heeft één bron** — de noemer op Voortgang, de kop van de kast
  en `activeTrophies().length` zijn hetzelfde getal, en er staat geen tweede
  trofeelijst naast `TROPHIES`. Zonder deze controle lopen ze stil uit elkaar
  zodra er een wereld bijkomt (`rebuildWorldBadges` zet er dan een trofee bij);
- **de inschatting zonder percentage** — in het niveau-blok staat geen `%` en
  geen balk meer, wél waar het kind nú aan werkt, en `p.perf` staat nog gewoon in
  de opslag en beweegt nog gewoon mee met goede en foute antwoorden. Beide kanten
  liggen vast: de presentatie is veranderd, het algoritme niet;
- **drie weergavekeuzes op één regel** — op 390, 360 en 320px drie gelijke
  kolommen met elk woord op één regel en een raakvlak van minstens 44px; op een
  onmogelijk smal venster (280px) wikkelt de rij in plaats van de woorden.

En één voor de uitlegkaart over installeren:

- **op het beginscherm** — op 412×920, met een nagedane user agent en
  display-mode: de kaart staat als laatste, direct na *Back-up & herstel* (ook
  zonder sterren), zonder knop; Android, iPhone, iPad-als-Mac, computer en
  Firefox krijgen elk hun eigen zin; de iOS-waarschuwing is een gewone noot, niet
  groter dan de uitleg; in `fullscreen`, `standalone`, `minimal-ui` en met
  `navigator.standalone` is de kaart weg en de back-up niet; `appinstalled` haalt
  haar meteen weg, schrijft niets in de opslag, en na herladen vraagt het spel
  het gewoon weer aan de browser.

### `test/kleedkamer.test.js` — de catalogus en het rek

De laag ónder wat een kind in de kleedkamer ziet: `ITEMS`, `CATS` en de volgorde
die `shopItems()` teruggeeft. Puur rekenwerk, dus zonder browser.

- elk spulletje is óf te koop (een gewoon, niet-negatief getal) óf te verdienen
  (helemaal geen prijs) -- nooit allebei en nooit geen van beide;
- de zes wereldbeloningen zijn precies wat `WORLDS` uitdeelt, en een aanroep van
  `confirmShopBuy` erop kost niets en levert niets;
- **geen lege categorie en geen categorie met één obscuur stuk**; podia staan niet
  meer in de winkel maar bestaan nog wel als decor;
- **een verse ster kan in élke categorie meteen iets kiezen** met wat ze meekrijgt;
- de volgorde in het rek is van jou → te koop (op prijs) → te verdienen, en een
  net gekocht spulletje blijft tijdens zijn "Nieuw!"-moment staan waar het kind
  het aantikte;
- een verdiende wereldbeloning schuift mee naar "van jou" en staat niet meer op
  slot achteraan;
- een oude save met podia houdt ze (en haar diamanten), maar ziet ze nergens in
  de kledinglades terug;
- **Podia**: elke uitgebrachte wereld heeft één podium van drie stukken (de schat
  plus twee koopstukken in andere plekken, geen stuk in twee podia); van jou is
  afgeleid uit `p.owned`; de lade houdt de horizon van de reis; een podium kopen
  koopt de ontbrekende stukken, en zonder schat valt er niets te kopen. De
  stukjes in de podiumbalk doen wat een kaartje in het rek doet (kiezen, aandoen,
  los kopen) zonder dat je Podia uit gaat, en de keuze schuift na een koop door.
  Podia staat in de kop (👕 | 🎪) en niet in de categorierij; in Podia gaat die rij weg.

### `test/hub.test.js` — de Dev Studio

Een Node-suite (geen browser) over het gereedschap achter `npm run studio`; zie
`DEV-STUDIO.md`. De beloftes:

- **elke knop levert een URL op die het spel wérkelijk begrijpt** — de vlaggen in
  `test/scenario.js` worden nagelopen tegen de `dbg.get(...)`-lijst in
  `index.html`, de schermnamen tegen de `go`-tabel en de standen tegen
  `zetKijkstand`. Een knop met een vlag die niemand leest doet niets, en dat merk
  je anders pas als je naar het verkeerde scherm staat te kijken;
- **en die URL zet het spel in de stand die op de knop staat** — vers, op slot,
  halverwege, bijna, uit, perfect en alles, elk nagerekend op `p.stars`, `p.level`
  en wat `frontierWorld()` daarvan maakt;
- **kijken kost nooit een save** — na elke voorkeuze wordt `save()` aangeroepen en
  moet de opslag leeg blijven;
- **de snelkoppeling start déze kloon** — de bestanden die `npm run snelkoppeling`
  op je bureaublad zet, worden voor alle drie de platformen nagekeken: wijzen ze
  naar deze map en deze node, starten ze de server met `--open`, en breekt een
  spatie in het pad niets. Het is er één, die eerst het nieuwste ophaalt en
  vraagt waarheen (`--naar=vraag`); de suite kijkt na dat `preview.js` die vlag
  ook werkelijk kent en hem langs `versie.wissel` laat lopen, die op open werk
  weigert, en dat het oude tweede icoontje wordt opgeruimd — maar alleen als het
  van ons is;
- **de versieregel zegt eerlijk wat er draait**, en **een wissel weigert als er
  werk openstaat** (dat laatste alleen als je werkmap op dat moment vuil is —
  de suite checkt nooit zelf iets uit);
- **het wereldoverzicht komt uit het spel zelf** — naam, id, shownummers, trofee
  en beloning komen uit `WORLDS` en `worldForIndex`, en een kapotte beloning of
  een ontbrekende tekening wordt gezien;
- **er zijn twee werkbladen en één hoekje** — Testomgeving en Wereldstudio staan
  in de kiezer met de zin die erbij hoort, App & merk staat ernaast en is bewust
  geen derde. Daarbij de woordenlijst (Opgeslagen, Gewijzigd, Waarschuwing, Fout,
  Opgehaald, Up-to-date, Main is nieuwer…): dezelfde stand hoort overal hetzelfde
  te heten, en ontwikkelaarstaal hoort niet op een knop;
- **de globale beelden komen uit `scene.js` en `merk.js`** — `test/beelden.js` zet
  die twee naast elkaar, en de suite kijkt na dat elk afgeleid bestand aan zijn
  meester hangt en dat de schrijflijst eng blijft: `index.html` en `sw.js` mogen
  nooit via `/asset` beschreven worden. Die lijst wordt afgeleid uit
  `scene.SLOTS`, dus een plek erbij kan niet meer half worden aangesloten;
- **een schermtekening staat op één plek** — `scene.js` zegt waar hij heen gaat,
  `SCHERMKUNST` in `index.html` zegt of de app hem gebruikt, en de kandidaat in de
  studio wordt met dezelfde `scene.css()` getekend als de productieregel. Zo kan
  "wat je in de studio ziet" niet uiteenlopen met "wat er op een telefoon staat";
- **het concept** (zaak K) — de studiopagina leest het wereldconcept onder de
  sleutels van het spel; een nieuwe wereld uit het concept staat in het
  overzicht, als nieuw en dicht; een oud concept draait geen nieuwere wereld
  terug (`rebaseWorldDraft`) en meldt een botsing; en het blok dat *Opslaan*
  schrijft geeft precies terug wat erin ging, ook een veld dat nog niemand kent
  (`blokTerug` in `test/werelden.js`, dezelfde proef die de server doet). Wijkt
  het blok af, dan noemt de melding de eerste regel die anders is en de weg
  terug: `npm run werelden:netjes`, voor een wereld die met de hand is bijgezet;
- **de prompts kloppen met de code** (zaak L) — `docs/prompts/*.txt` hebben
  hun invulplekken, de 9:16 van de kaartprompt is `ART_W`/`ART_H`, en de
  schatprompt noemt alleen elementen uit `SCHAT_ELEMENTEN` en het hoofd waar het
  werkelijk staat. Een prompt die iets anders vraagt dan de studio aanneemt,
  levert een tekening op die de studio weer weggooit;
- **de tekeningenvoorraad gaat alleen omhoog voor wat al uitgeleverd is** (zaak
  M) — `geleverd()` in `test/beelden.js` vraagt git of een bestand in de laatste
  commit staat, en de studio hoogt `ART_CACHE` daarop op en niet op "staat op de
  schijf". Anders kostte twee keer slepen van een nieuwe wereldkaart elk gezin een
  volle download. Zonder git zegt hij `null` en valt de studio terug op de schijf;
- **de servicewerker staat uit in het kijkvak** — een volgordecontrole op
  `panel()` in `test/preview.js`. `sw.js` bewaart alles onder `/assets/`
  voorraad-eerst en negeert de query, dus blijft hij staan, dan is een vervangen
  tekening onzichtbaar — ook na herladen, en ook in het voorbeeldje op een
  kaartje, want zijn bereik is `/` en hij bedient dus ook de studiopagina.

### `test/overzetten.test.js` — de ontvanger van Overzetten

De Worker in `worker/overzetten.js` draait bij Cloudflare, waar geen test bij
kan. Hij is gewone JavaScript met `fetch`, `Request` en `Response`, en zijn twee
Durable Objects worden hier nagebootst (een opslag in het geheugen, een wekker
die de test zelf laat aflopen). Zo gaan herkomst, neerleggen, één keer ophalen,
verlopen, de stand voor de eigenaar, het remmen per adres en botsende codes er
allemaal door, op kaal Node. De app-kant (de bladen, dat er niets verandert vóór
"Zet op dit toestel") staat in `test/ouder.test.js` zaak T, met een nagebootste
ontvanger via `page.route` en `?debug&overzet`.

### `test/onderrand.test.js` — de zwevende bediening onderaan

Een browsersuite over één ding dat geen enkele andere test uitlokt: een venster
dat alleen in de hóógte verandert. Op Android staat de statusbalk bij het
opstarten van de fullscreen-PWA nog even in beeld en vervaagt hij een fractie
later — dan wordt het venster hóger terwijl de breedte gelijk blijft, en dat doet
een bureaubladvenster nooit uit zichzelf. `setViewportSize` doet het wel, en
daarmee is op een laptop na te meten wat anders alleen op een telefoon te zien
is. De beloftes, op de kaart, in de kleedkamer, in de kast en op de reis:

- **de zwevende bediening onderaan beweegt niet mee** — `.main-nav`,
  `.dress-bar`, `.reis-terug` en `.mem-fab` staan na de groei nog op dezelfde
  plek. Één pixel speling, want `--nav-h` gaat in hele pixels de deur uit; het
  verschil dat deze suite zoekt is de hele hoogte van een statusbalk;
- **en het slot zelf blijft ook staan** — `--vh-lock` en de hoogte van `<body>`
  veranderen niet, en `--vh-drift` is precies de balk die wegging;
- **een kleiner venster houdt de bediening in beeld** — `--vh-drift` loopt nooit
  onder nul, anders zou een openschuivend toetsenbord de bediening er juist áchter
  duwen in plaats van ervoor;
- **draaien is wel een échte andere maat** — een andere bréédte legt het slot
  opnieuw vast en zet de drift terug op nul;
- **alleen de hoogte, maar écht** (zaak H) — split-screen of een pc-venster dat
  je alleen in de hoogte trekt legt het slot ook opnieuw vast; met een tekstveld
  open is een kleiner venster het toetsenbord en blijft het slot staan; systeembalken
  die na een druk op terug even terugkomen (een klein stukje lager) ook; en de
  groei van de statusbalk wordt bij de volgende `show()` alsnog overgenomen,
  zodat er geen strook onder de app blijft.
- **de memory-knop springt niet na een terugkeer naar de kaart** (zaak I) — de
  kaart zoomt bij aankomst in, en een transform maakt van `position: fixed`
  stilletjes "tegen het scherm". Per beeldje gemeten (ná de verf) moet de knop op
  zijn rustplek staan, meegeschaald met het scherm, en daarna met zijn onderrand
  op de navigatiebalk landen — ook als het venster en het slot niet even hoog zijn.

Zie `docs/LADEN.md`, "Venster, veilige zone en toetsenbord", voor de maten zelf.

### `test/schuiven.test.js` — schuiven alleen waar er iets te zien is

Alleen een lijst schuift (`.lijst`: kleedkamer, kast, reis, ouderdeel,
maakformulier, sterrenkeuze); de rest is één beeld en staat stil (zie `.screen` in
`10-basis.css`). En een lijst schuift precies tot de hoogste balk die er nú
onderaan staat (`--onder-vrij`, "= De ruimte onder de balken" in
`35-schermen.js`). Een scrollvak schuift al bij een paar pixels te veel, en dan
voelt de app los onder je vinger: een kleedkamerlade waar alles in
past kon toch de lege ruimte in, en een kaart op een liggende tablet schoof 46px
op. Niets breekt, dus geen andere suite zag het. Deze suite opent de schermen op
zeven maten (van 320 tot een liggende tablet) en meet per scrollvak hoe ver het
schuift tegen hoe ver het moet om het onderste echte ding 8px boven de navigatie
(of een plakkende voet) te krijgen. Hij draait ook op GitHub, bij elke PR. De
beloftes:

- **niemand schuift veel verder dan nodig** (zaak A), elke kleedkamerlade apart;
- **de kleedkamer en de kast zijn tot onderaan te schuiven** (zaak B) — liggend
  breed bleef de onderste rij van het rek eerst onder de navigatie;
- **een balk krijgt ruimte zodra hij opengaat, en houdt die tot een andere lade
  of een ander scherm** (zaak C, de kleedkamer en de kast) — bij het dichtgaan
  teruggeven liet het rek springen;
- **wat geen lijst is, past** (zaak D) — op elke maat en in elke stand: een
  beeldscherm schuift niet, dus wat er niet past valt weg. Met `?debug` zegt de
  console het ook (`[schuiven] … past niet`), zodat je het in de studio al ziet.
- **een show springt niet** (zaak E) — op zes maten, kiezen, typen en "allebei"
  met elk thema door elkaar, en elke fase van de telmodus: zij, de bovenkant van
  de kaart en de onderkant van de knoppen staan bij elke vraag op dezelfde plek.
  Het cijferblok en vier knoppen wisselden elkaar af, en dan schoof alles tot
  86px op; in de telmodus sprong zij tot 83px. Staand vullen kaart en knoppen
  samen één vak (`vakVullen`), en daarom kijkt E ook dat er boven de knoppen geen
  lege band staat (`VAK_LUCHT`). Liggend telt het antwoordvak op zijn midden;
- **kindermaat buiten de som** (zaak L) — op elk scherm van het kind is elke
  knop minstens `--tik-kind` (44px) raak, gemeten op het raakvlak met
  `elementFromPoint`. Ligt er een buurknop direct tegenaan (de laden van de
  kleedkamer), dan mag de eigen maat tot `BUUR_MIN` zakken: ernaast tikken is
  dan de buur tikken, niet het niets;
- **elk antwoord past** (zaak F) — elk thema uit `THEMAS` en de telmodus, elke
  stap, kiezen en typen, op acht maten (ook twee staande tablets): de kaart en elke knop staan in beeld. En
  wat je pas ziet als je echt speelt: een som is even hoog met het antwoord erin
  als met het vraagteken ("400 + 500 = 900" brak pas als de 900 erin viel), een
  telsom staat op één regel binnen zijn kaart, en de klokjes bij "zoek de klok"
  zijn minstens `KLOK_ZOEK_MIN` hoog. Een gouden vraag maakt de kaart niet smaller
  (liggend stond de gouden regel mee in de rij);
- **niets wordt afgeknipt** (zaak G) — in dezelfde ronde als F: geen vorm van een
  tekening op de kaart of een knop valt buiten zijn viewBox, en niets op de kaart
  of in het antwoordvak steekt buiten een kader dat knipt (de kaart heeft
  `overflow: hidden`, een svg knipt altijd). De top van de klok was overal recht
  afgesneden, en liggend op een kleine telefoon vielen het eerste vijfvak en het ?
  van een telsom half van de kaart. Voor de klok rekent `kern` zaak KS het al
  zonder browser na;
- **haar gezicht blijft vrij** (zaak Z) — op drie hoge telefoons valt de 🤔 in de
  telmodus, een klokshow en een kalendershow niet op haar ogen (`zaalPast`).

### `test/kop.test.js` — de kop van de wereldkaart

Een browsersuite over de drie dingen bovenaan de kaart: portretje, wereldpil en
💎-pil. De wereldpil hoorde bij te weinig ruimte zijn naam in te korten, maar
liep in werkelijkheid over zijn buren heen (zie `.world-pick` in
`src/css/40-kaart.css`) — met Onderwaterwereld al op een gewone iPhone. Een
gewone test zag dat niet, want die speelt in Muziekwereld met dertig diamanten.

- **niets overlapt** — op zes maten van 320 breed tot een liggende tablet, met
  de langste wereldnaam, 30 tot 12.345 diamanten en een wens;
- **de kop zegt de korte naam** — "Onderwater" en niet "Onderwaterwereld"
  (`korteNaam`), met de volle naam in het label voor een schermlezer;
- **liggend dimt de kop maar half** — en alleen als je ster er echt achter
  staat, niet als je naar een andere wereld kijkt.

### `test/studio.test.js` — de wereldstudio

Een browsersuite over het gereedschap achter `?debug&mapedit` (zie
`docs/UITBREIDEN.md`). Wat hier vastligt is niet hoe het paneel eruitziet maar de
beloftes die het doet — en de belangrijkste daarvan gaat over de opslag van een
gezin:

- **een concept staat apart van het spel** — een half afgemaakte wereld leeft in
  `localStorage` onder een eigen sleutel en wordt alleen met `?debug` ingelezen,
  dus hij kan nooit bij een kind terechtkomen; en een oud concept legt alleen
  jouw wijzigingen op het spel van nu (zaak O);
- **een nieuwe wereld, van naam tot proberen** (zaak N) — `&nieuw=<naam>` maakt
  hem één keer, achteraan en niet uitgebracht; herladen maakt er geen tweede van;
  proberen opent déze wereld (`&wereld=`, `&onuitgebracht`) en in het spel speel
  je hem, terwijl hij zonder die vlag dicht blijft; en *✕ weg* haalt een nieuwe
  wereld in twee tikken weer uit het concept;
- **een naam is genoeg** — het id, het pad van de tekening en de twee trofeeën
  rollen daaruit; je hoeft niets over de binnenkant te weten;
- **de beloning hoort bij de wereld** — alleen vrije wereldschatten staan in de
  lijst (geen winkelspulletjes), en de controle zegt welke fout blokkeert: een
  schat die niet bestaat of in de winkel staat altijd, geen schat alleen in een
  uitgebrachte wereld;
- **een geplakte schat wordt schoon en past** (zaak P) — een rommelig AI-antwoord
  (tekst eromheen, een script, een stijl, een verloop, een eigen `viewBox`) wordt
  een tekening met alleen vormen, en de studio zegt wat er weg is; hij wordt op
  het hoofd gezet binnen de maatfamilie van de andere schatten; *✓ Maak dit de
  schat* zet hem in de wereld en in de kleedkamer; en wat niet schoon te krijgen
  is, houdt de knop dicht;
- **slepen verandert die ene wereld** en niets anders;
- **de standen zijn de échte standen** van het spel (`p.stars`, `p.level`), geen
  nagemaakte studioplaatjes;
- **de controle loopt álle werelden na** en zegt erbij waar je het oplost;
- **elke knop van de Dev Studio komt ergens uit** — elke voorkeuze en elk scherm
  uit `test/scenario.js` wordt één keer geopend in een echte browser: er moet een
  scherm staan, de console moet stil blijven, en er mag níéts zijn opgeslagen;
- **een beeld telt mee als verandering** (fase 7A) — een tekening gaat meteen naar
  schijf, maar hij hoort wél in "Wat verandert er" en in het chipje bovenin te
  staan, of het nu een wereldkaart is of het startscherm. De lijst komt van
  `gewijzigdeAssets()` in `test/preview.js`, die het aan git vraagt; de suite spuit
  hem in zoals die server dat doet, zodat er geen server nodig is;
- **een globaal beeld heeft geen wereld nodig** — het startscherm kijk je na op
  het landingsscherm, en daar is met opzet geen ster actief. Vroeger viel het
  paneel daar om (`Cannot read properties of undefined (reading 'level')`) en
  wees de melding naar de énige stap die wél gelukt was. Deze zaak loopt die weg
  helemaal af over een wegwerpservertje dat nooit schrijft: geen uitzondering,
  geen onterechte verwijzing naar `npm run preview`, een melding die zegt dat het
  gelukt is, en een paneel dat daarna gewoon doorwerkt.

### `test/vlucht.test.js` — de zoom tussen wereld en Werelden

Een browsersuite over de overgang die van de wereldkaart en `Werelden` één plek
op twee afstanden maakt: de tekening van de wereld krimpt naar het kaartje waar
hij op `Werelden` ligt, en groeit daar vandaan weer uit. Wat hier vastligt is
niet hoe dat voelt — dat is werk voor de ogen en voor `npm run shots` — maar wat
eronder ligt:

- **hij begint waar de wereld stáát** en eindigt waar zijn kaartje ligt: de
  vluchtlaag wordt opgemeten tegen het echte kader van de kaart, op vier
  schermmaten plus een liggend venster;
- **`Werelden` staat al goed vóórdat er iets beweegt** — de schuifstand op het
  eerste beeldje is dezelfde als die aan het eind, dus er wordt nooit eerst een
  scherm getoond dat daarna naar zijn plek schuift;
- **er staat nooit twee keer hetzelfde kaartje in beeld**: zolang de tekening
  vliegt ligt het echte kaartje verborgen;
- **de navigatiebalk en de diamantenpil verroeren zich niet** — het vaste kader
  waar de zoom in het midden zijn richting aan ontleent;
- **hij ruimt zichzelf altijd op**: drie keer tikken geeft één vlucht, vijf keer
  op en neer laat geen laag achter, en de haltes zijn daarna gewoon aan te tikken;
- **hij werkt ook vanuit een eerdere wereld** — kijk je in wereld 1 terwijl je
  ster in wereld 4 staat, dan zoomt de kaart uit naar hét kaartje van wereld 1;
- **wie geen beweging wil krijgt er geen** (`prefers-reduced-motion`) en komt wél
  op precies dezelfde plek uit;
- en **er verschuift geen enkele ster**: uitzoomen is kijken.

### `test/flits.test.js` — wat een kind nooit half mag zien

Een browsersuite die per beeldje (`requestAnimationFrame`, in de pagina zelf)
meet wat er in beeld staat, voor drie fouten die niets breken maar één beeldje
lang iets laten zien wat er niet hoort:

- **het beginscherm staat er in één keer**: de pagina begint onder de nachtlaag
  (`html.opbouw`), en die gaat pas weg als de sterrentegels er staan;
- **de kaart van de som knippert niet** tussen twee vragen: alleen de som
  vervaagt, de kaart (en alles erboven) blijft boven 90 % zichtbaar;
- **eerst bouwen, dan bewegen**: in het eerste beeldje waarin de show actief is
  staat de som er al en beweegt er nog niets (`naOpbouw`). Headless bouwt te snel
  om het halve-overgang-beeldje van een tablet zelf te zien, dus dit meet de vorm:
  wie weer in dezelfde taak bouwt als hij beweegt, valt hier om.

### `test/robuust.test.js` — wat een kind van zes met de app doet

Kinderen tikken snel, dubbel en midden in een overgang. De zaken:

- **de tik komt eerst**: elke zichtbare knop op elk scherm (en op het
  Stoppen?-venster) wordt aangetikt, en `show()` mag nooit lopen terwijl die tik
  nog wordt afgehandeld (`window.event`). Een schermwissel gaat via `naTik`, een
  beeldje later, zodat een trage tablet de tik eerst tekent. In dezelfde tik mag
  ook niets gemeten worden wat de tik al veranderde (een MutationObserver ziet
  of er geschreven is; `offsetWidth` voor een herstarte animatie telt niet, en
  wie het met reden doet staat in `MEET_MAG`). Geen klok, dus geen wiebel: het
  is een ja of nee;
- **wie vertrekt, neemt geen tikken meer aan**: een `.wegvallend` scherm is inert
  (`schermInert`). Haar portret op de kaart en meteen een halte gaf eerst een
  show zonder ster;
- **tikstormen**: zes rondes van vijftig willekeurige tikken met af en toe terug,
  met een vast zaadje. Geen fout, en daarna precies één scherm, geen sluier
  zonder melding en geen overgang die blijft hangen;
- **offline na het eerste bezoek**: over een echte lokale server met de service
  worker. Wat het eerste bezoek al aan tekeningen ophaalde staat in de voorraad
  (`bewaar` in het bericht aan `sw.js`), dus zonder net staat haar kaart er;
- **geen zware waas onder wat beweegt**: op elk scherm, staand en liggend, geen
  CSS-`blur` van `WAAS_MAX` px of meer op iets dat meer dan een derde van het
  venster beslaat. Zo'n filter wordt bij elk beeldje opnieuw uitgerekend zodra
  de pop erover wiegt; een waas hoort dan in de tekening zelf;
- **snel tikken telt** (zaak F): de antwoorden, met echte aanrakingen;
- **elke andere knop telt net zo** (zaak G): op elk scherm van het kind en in
  Voor ouders krijgt elke zichtbare knop een gewone tik, een tik terwijl er een
  duim op het glas blijft liggen, en (buiten de lijsten die schuiven) een tik die
  bij het loslaten 20 px rolt. Elke keer precies één click. Met alleen de click
  van de browser ging de duim en de rol verloren; zie "= Elke tik telt" in
  `10-feestjes.js`. En alles met een onclick is een echte knop: een `<button>`,
  of `knopRol` (Tab komt erop, Enter tikt het aan, een schermlezer noemt het een
  knop).
- **een scherm in rust doet niets** (zaak H): op elk scherm, na de aankomst,
  twee seconden kijken. Geteld en niet getimed: hoe vaak er getekend wordt (een
  scherm dat stilstaat of alleen een laag laat wiegen zit op 0 à 2 per seconde,
  een scherm dat elk beeldje hertekent op 120), geen animatie op iets dat je niet
  ziet, geen `setInterval` dat doortikt. Een scherm waar het met reden mag (haar
  knikkende hoofd in de SVG) staat in `RUST_MAG`, met de reden erbij.

### `test/toestel.test.js` — wat het toestel stil laat mislukken

Het spel leunt op dingen die het niet in de hand heeft: de stem en de
geluidsuitgang van het toestel, de opslag, de voorraad voor zonder net, het
scherm wakker houden, delen en het klembord. Die kunnen weigeren zonder één fout
te gooien -- de spraakdienst van Android die zwijgt terwijl een andere app de
uitvoer vasthoudt, een browser die niets laat bewaren -- en dan slaagt elke
andere suite terwijl het spel er voor een kind stuk uitziet.

Deze suite bootst elke weigering na in Chromium en eist per rij: geen
javascript-fout, en een teken (de 🔇, een toast, een rij bij Voor ouders) of een
briefje voor de foutmelder (`meldFout`, de zondagrapportage). Bovenaan staat de
lijst `TOESTEL`: elke toestelfunctie met de rijen die haar weigering nabootsen.
Gebruikt `src/` een functie uit die lijst zonder rij, dan valt de suite om vóór
er een browser start (zaak A). Iets nieuws van het toestel vragen begint dus met
een rij: wat ziet een kind als het nee zegt? Trillen mag stil mislukken (het
toestel beslist); die rij kijkt alleen dat er niets omvalt.

### `test/beeldverschil.js` — welke schermen zien er anders uit

Geen test die omvalt maar een lijst. `test/shots.js --vast` neemt de schermen
op met een vast zaadje voor `Math.random` (opnieuw gezaaid vlak voor elk scherm)
en elke animatie op haar eindstand, zodat twee opnames van hetzelfde bestand
pixel voor pixel gelijk zijn. `--app=<map>` neemt dezelfde schermen op van een
andere kloon. `beeldverschil.js` legt twee mappen naast elkaar in Chromium
(canvas, geen extra pakket) en schrijft per veranderd scherm voor | na |
verschil weg, met een samenvatting. Op GitHub doet de job `beelden` dit bij
elke PR tegen main. Een scherm in de lijst dat je PR niet hoort te raken, is
een stille verschuiving in de cascade.

## Hoe de keuring werkt

`test/app.js` knipt het `<script>`-blok uit `index.html` en draait het in een
`vm`-context met een nagebootste browser eromheen. Er wordt niets nagebouwd en
niets gekopieerd: het is dezelfde code die een kind draait, inclusief `load()`,
`migrate()` en `save()`. Een app-instantie kost ± 25 ms, dus elke zaak krijgt een
verse.

```js
const { laadApp, heropen } = require('./app');

const app = laadApp();                        // verse opslag
const app = laadApp({ opslag: {...} });       // met een bestaand bestand erin
const na  = heropen(app);                     // afsluiten en morgen weer openen

app.WORLDS, app.frontierWorld(p), app.grantWorldRewards(p, i)   // gewoon de functies
app.opslag()        // de localStorage van deze sessie
app.run('code')     // iets in de app draaien (voor let-variabelen zoals cur)
```

De nabootsing is met opzet krenterig: alleen de browser-globals in de lijst
`BROWSER` bestaan. Gaat `index.html` morgen iets anders gebruiken, dan komt er een
`ReferenceError` en niet stilletjes een doe-niets-object -- dan moet `test/app.js`
bijgewerkt worden, in plaats van dat de tests iets anders meten dan ze denken.

De keuring raakt bewust geen enkel scherm aan. Wat een kind ziet -- de kaart, de
reis, de kleedkamer, het wereldfeest, de studio -- blijft het terrein van de
browsersuites. Daardoor is er ook geen overlap: aan `index.html` verandert hier
niets, en aan de keuring verandert niets als er een tekening of een kleur anders
wordt.

## Controleren of de tests écht iets vangen

Een suite die altijd groen is, is geen vangnet. `test/app.js` leest daarom
`RP_INDEX` uit: zet een kopie van `index.html` met één bewust gebroken regel neer
en draai de keuring ertegen.

```sh
cp index.html /tmp/kapot.html
# ... breek er één regel in ...
RP_INDEX=/tmp/kapot.html npm run check      # hoort nu te falen
```

Bij het schrijven is dat met twaalf ingrepen gedaan; elke ingreep werd door
minstens één suite opgemerkt:

| ingreep | opgemerkt door |
|---|---|
| `worldDone` leidt voltooiing weer uit de positie af | kern, saves |
| `frontierWorld` geeft de laatste wereld i.p.v. -1 als alles uit is | kern, saves |
| `grantWorldRewards` deelt het spulletje elke keer opnieuw uit | kern, saves |
| perfect al bij één show op drie sterren | kern |
| de staartopruiming loopt mee met `WORLD_LAST` i.p.v. `LEGACY_TOUR_END` | saves |
| `awardTrophy` kent een trofee twee keer toe | kern, saves |
| een wereld wijst naar een beloning met een typefout | kern, saves, inhoud |
| een beloning krijgt een prijs | inhoud, kleedkamer |
| de bezit-groep valt uit de volgorde van het rek | kleedkamer |
| `levels` en het aantal haltes lopen uit de pas | kern, saves, inhoud |
| een uitgebrachte wereld achter een dichte | kern, saves, inhoud |
| bij het openen wordt maar één profiel bijgewerkt | saves |
| `P()` geeft altijd het eerste profiel | saves |
| een oefeninstelling schrijft op `db` i.p.v. op het profiel | ouderdeel |
| wissen neemt de oefeninstellingen mee | ouderdeel |
| de zichtbare fase-band loopt niet van start tot plafond | ouderdeel |
| een teller staat weer vast in het meervoud | ouderdeel |
| de trofeenoemer komt uit een tweede lijstje | ouderdeel |
| het percentage komt terug bij de niveau-inschatting | ouderdeel |
| de weergavekeuzes vallen weer over twee regels | ouderdeel |

## Wat er bij het schrijven opviel

Twee dingen die geen fout zijn maar wel het opschrijven waard, zodat ze later niet
per ongeluk "gerepareerd" worden:

- **Een profiel zonder `equipped` of `stars` laat `migrate()` omvallen.** `load()`
  vangt dat op zoals elk onleesbaar bestand: de tekst blijft staan onder
  `rekenPopsterren_v1.broken` en de app begint leeg. Er gaat dus niets verloren,
  maar de andere kinderen op hetzelfde toestel verdwijnen wél uit beeld tot iemand
  dat bestand terugzet. Zo'n profiel heeft de app zelf nooit geschreven -- het kan
  alleen uit een met de hand bewerkte back-up komen. Het gedrag van vandaag ligt
  vast in `saves.test.js` zaak J; het beter opvangen (per profiel in plaats van
  per bestand) zou een wijziging in `load()`/`migrate()` zijn en is bewust niet in
  deze ronde gedaan.
- **De tekeningcontrole kijkt maar één kant op:** wat een wereld bij `art` noemt
  moet op schijf staan, niet andersom. Een los bestand in `assets/world/` dat bij
  geen enkele wereld hoort valt dus nergens uit. Er lagen er twee
  (`regenboog-map.webp` en `wereld7-map.webp`); ze zijn in fase 6A weggehaald,
  want het waren byte voor byte kopieën van `snoep-map.webp` -- plaatshouders die
  een naam bezet hielden, geen tekeningen die op een wereld wachtten. Leg een
  volgende kandidaat neer in `incoming/` (zie `npm run preview`) in plaats van in
  `assets/`, dan kan hij ook niet stilletjes blijven liggen. Wat een echte
  wereldtekening moet zijn staat in `docs/WORLD-ART-BRIEF.md`.

## Als er iets omvalt

De uitslag noemt de zaak (`A`, `B`, ...) en daaronder de losse controles die
omvielen, met de gemeten waarde erachter. De letters staan met omschrijving in de
kop van elk testbestand.

Een gebroken controle is een vraag, geen verbod: als een regel bewúst verandert,
verandert de test mee -- maar dan wel als losse, zichtbare stap in dezelfde commit.

## Als er iets live kapot is: terugdraaien

Een uitgave terugdraaien is de PR terugdraaien, niets meer:

1. Op GitHub, in de PR die het stuk maakte: **Revert**. Dat maakt een nieuwe PR
   die precies die wijziging ongedaan maakt.
2. Laat de keuring erop groen worden en merge hem, zoals elke andere PR.
3. De site staat er na de deploy weer zoals ervoor. Het spel haalt zijn schil
   netwerk-eerst op (`sw.js`), dus bij de volgende start van de app krijgt elk
   toestel de teruggedraaide versie; bewaarde sterren blijven staan.

Botst de revert (er kwam al iets bovenop), draai dan main in een tak terug met
`git revert <merge-commit> -m 1`, `npm run bouw`, en open daar een PR van. Welke
versie er live staat zie je aan `versie.txt` op de site: dat is dezelfde afdruk
als in de foutmeldingen, en `git log -S <afdruk> -- versie.txt` vindt de commit.
