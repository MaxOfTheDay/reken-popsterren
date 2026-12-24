/*
 * De app in Node, zonder browser.
 *
 * De andere suites starten een echte Chromium (zie browser.js) en dat hoort ook:
 * wat een kind ziet en tikt is alleen in een browser te controleren. Maar de
 * regels waar dit bestand voor bestaat -- welke wereld is uit, welke is de grens,
 * wat krijg je ervoor, en wat gebeurt er met een oude save -- zijn puur rekenwerk
 * op p.stars en WORLDS. Daar is geen scherm voor nodig.
 *
 * Wat hier gebeurt: het <script>-blok van index.html wordt er letterlijk uit
 * geknipt en in een vm-context gedraaid, met een nagebootste browser eromheen die
 * net genoeg kan om het bestand door te komen. Er wordt niets nagebouwd en niets
 * gekopieerd -- het is dezelfde code die een kind draait. Gaat er in index.html
 * iets kapot aan de voortgang, dan valt het hier om.
 *
 * De nabootsing is met opzet krenterig: alleen de browser-globals die in de lijst
 * BROWSER hieronder staan bestaan. Gaat index.html morgen iets anders gebruiken,
 * dan komt er een ReferenceError en niet stilletjes een doe-niets-object -- dan
 * weten we dat deze harnas bijgewerkt moet worden, in plaats van dat de tests
 * iets anders meten dan ze denken.
 *
 * Gebruik:
 *   const { laadApp, heropen } = require('./app');
 *   const app = laadApp();                       // verse opslag
 *   const app = laadApp({ opslag: {...} });      // met een bestaande save
 *   const na  = heropen(app);                    // app afsluiten en opnieuw openen
 *
 * app is een gewoon kaartje met de functies en tabellen uit index.html erin
 * (WORLDS, worldDone, frontierWorld, grantWorldRewards, load, save, ...), plus:
 *   app.opslag()        de localStorage van deze sessie, als kaartje
 *   app.bestand()       wat er onder LS_KEY staat, ontleed
 *   app.opslagZelf      de opslag zelf: geef hem aan laadApp om hem te delen
 *   app.herladen()      hoe vaak de app de pagina opnieuw wilde laden
 *   app.run(code)       een stukje code in de app draaien (voor let-variabelen)
 *   app.zetSpeler(key)  cur zetten zonder de schermen (selectProfile doet DOM)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Normaal het spel zelf. RP_INDEX wijst hem naar een ander bestand -- dat is hoe
// je controleert of deze tests een echte fout ook zien: zet een kopie met een
// bewust gebroken regel neer en draai de suite ertegen (zie docs/TESTEN.md).
const INDEX = process.env.RP_INDEX
  ? path.resolve(process.env.RP_INDEX)
  : path.resolve(__dirname, '..', 'index.html');

/* Het scriptblok van het spel. Er is er precies één in index.html, onderaan het
   bestand, en het is de kále vorm: <" + "script> zonder één attribuut. Dit knipt
   van die opening tot de éérste afsluiting erna.

   Dat het er één is, wordt hier nagekeken en niet aangenomen. Het viel eerder
   stil om: er kwam een opmerking in het stijlblad te staan waar het woord
   letterlijk in voorkwam, en toen begon het knipsel honderden regels te vroeg.
   Wat je dan krijgt is een syntaxfout op een regel Nederlandse tekst, in élke
   node-suite tegelijk, en niets dat naar de oorzaak wijst. Nu staat de oorzaak
   in de melding. (De keuring kijkt er ook naar -- zie zaak H in inhoud.test.js --
   maar die komt pas aan de beurt nádat dit bestand de app heeft ingeladen.)

   Een tag mét attributen is niet dit blok en telt dus niet mee. Onderin <body>
   staat er één: het meetscriptje van Cloudflare Web Analytics. Daarom wordt er
   niet meer op de láátste afsluiting geknipt -- dat zou die van het meetscriptje
   zijn en het halve bestand meenemen. Wat er wél overblijft van het oude
   vangnet: elke afsluiting hoort bij een opening, dus de aantallen moeten
   gelijk zijn. Eén </" + "script> te veel -- bijvoorbeeld in een opmerking
   binnen het blok -- valt hier alsnog om. */
function appScript() {
  const html = fs.readFileSync(INDEX, 'utf8');
  const open = html.split('<script>').length - 1;
  const koppen = html.split('<script').length - 1;
  const dicht = html.split('</' + 'script>').length - 1;
  if (open !== 1) {
    throw new Error(`${INDEX} hoort precies één scriptblok te hebben, maar de kale opening staat er `
      + `${open}x in -- ook in commentaar telt het mee. `
      + `Zoek de tweede en schrijf hem anders (bijvoorbeeld "scriptblok").`);
  }
  if (koppen !== dicht) {
    throw new Error(`in ${INDEX} staan ${koppen} openingen tegenover ${dicht} afsluitingen van een `
      + `scripttag -- ook in commentaar telt het mee. Er is er dus één te veel of te weinig; `
      + `schrijf hem in proza (bijvoorbeeld "scriptblok").`);
  }
  const begin = html.indexOf('<script>') + '<script>'.length;
  const eind = html.indexOf('</' + 'script>', begin);
  if (eind < 0) throw new Error('geen scriptblok gevonden in ' + INDEX);
  return html.slice(begin, eind);
}

/* Een doe-alsof-element. Alles wat je eraan vraagt bestaat en doet niets; wat je
   erin zet verdwijnt. Genoeg voor de regels die index.html bij het inlezen zelf
   uitvoert (knoppen ophangen, een lijstje tekenen) -- en meer hoeft het niet te
   zijn, want geen enkele test hieronder roept iets aan dat een scherm aanraakt. */
function nepElement() {
  const el = {
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
    dataset: {}, value: '', textContent: '', innerHTML: '', checked: false,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {}, appendChild(k) { return k; },
    removeChild(k) { return k; }, insertBefore(k) { return k; }, remove() {},
    setAttribute() {}, removeAttribute() {}, getAttribute() { return null; },
    hasAttribute() { return false; }, closest() { return null; }, matches() { return false; },
    focus() {}, blur() {}, click() {}, scrollIntoView() {}, animate() { return { cancel() {}, finished: Promise.resolve() }; },
    getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 }; },
    querySelector() { return nepElement(); }, querySelectorAll() { return []; },
    getContext() { return null; },
    get children() { return []; }, get firstChild() { return null; }, get parentNode() { return null; },
    get offsetWidth() { return 0; }, get offsetHeight() { return 0; },
  };
  return el;
}

function nepDocument() {
  const doc = {
    documentElement: nepElement(), body: nepElement(), head: nepElement(),
    getElementById() { return nepElement(); },
    querySelector() { return nepElement(); },
    querySelectorAll() { return []; },
    getElementsByClassName() { return []; },
    createElement() { return nepElement(); },
    createElementNS() { return nepElement(); },
    createTextNode() { return nepElement(); },
    createDocumentFragment() { return nepElement(); },
    addEventListener() {}, removeEventListener() {},
    hidden: false, visibilityState: 'visible', readyState: 'complete', title: '',
    fonts: { ready: Promise.resolve(), load() { return Promise.resolve(); } },
    activeElement: null, cookie: '',
  };
  return doc;
}

// Een opslag die zich als localStorage gedraagt, maar in het geheugen staat en
// per app-instantie vers is. Dezelfde kanten als de echte: alles is tekst.
function nepOpslag(start) {
  const m = new Map(Object.entries(start || {}).map(([k, v]) => [k, String(v)]));
  return {
    map: m,
    getItem: k => (m.has(String(k)) ? m.get(String(k)) : null),
    setItem: (k, v) => { m.set(String(k), String(v)); },
    removeItem: k => { m.delete(String(k)); },
    clear: () => m.clear(),
    key: i => Array.from(m.keys())[i] || null,
    get length() { return m.size; },
  };
}

/* Dobbelsteen met een vast begin. De voortgangsregels gebruiken geen toeval,
   maar index.html doet bij het inlezen wel een paar rnd()-aanroepen (een kleurtje
   hier, een volgorde daar). Met een vaste reeks is elke draaibeurt hetzelfde en
   kan een test nooit "soms" omvallen. */
function dobbel(zaad) {
  let s = zaad >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/* Alles wat index.html van een browser mag verwachten. Staat het er niet in en
   staat het niet in de context hieronder, dan geeft de app een ReferenceError --
   met opzet, zie de kop van dit bestand. */
const BROWSER = [
  'window', 'document', 'navigator', 'location', 'localStorage', 'sessionStorage',
  'history', 'screen', 'performance', 'console', 'setTimeout', 'clearTimeout',
  'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame',
  'addEventListener', 'removeEventListener', 'dispatchEvent', 'matchMedia',
  'getComputedStyle', 'alert', 'confirm', 'prompt', 'fetch', 'speechSynthesis',
  'SpeechSynthesisUtterance', 'AudioContext', 'webkitAudioContext', 'Image',
  'URLSearchParams', 'CustomEvent', 'Event', 'innerWidth', 'innerHeight',
  'devicePixelRatio', 'scrollTo', 'scrollY', 'open', 'Blob', 'URL', 'FileReader',
  'requestIdleCallback', 'visualViewport', 'CSS', 'btoa', 'atob', 'structuredClone',
  'queueMicrotask',
];

// De symbolen uit index.html die de tests nodig hebben. `const` en `let` uit een
// vm-script komen niet op de global terecht, dus worden ze hier expliciet
// doorgegeven; wat meebeweegt (WORLD_AVAIL, db, cur) gaat als getter mee zodat
// een test altijd de huidige waarde ziet en geen momentopname.
const BRUG = `globalThis.__api = {
  // tabellen
  WORLDS, WORLDS_SHIPPED, SCHERMKUNST, ITEMS, TROPHIES, TROPHY_SHELVES, TROPHY_LADDERS, TRAP_NAMEN, RETIRED_TROPHIES, CATS,
  EMOJI_RESERVE,
  BASES, DEFAULT_BASE, START_HAIR, START_DRESS, COUNT_OPTS,
  LS_KEY, SCHEMA_V, LEGACY_TOUR_END, WERELD_BADGE, PERFECT_BADGE, MAX_PROFILES,
  get WORLD_START() { return WORLD_START; },
  get WORLD_LAST()  { return WORLD_LAST; },
  get WORLD_AVAIL() { return WORLD_AVAIL; },
  get db()  { return db; },
  get cur() { return cur; },
  // werelden en voortgang
  item, itemOr, worldReleased, rebuildWorldStarts, rebuildWorldBadges,
  // de versie-afdruk (zie "Een nieuwe versie" in 99-servicewerker.js)
  versieVan,
  // de studio: id/pad uit een naam, en de controle die zegt wat er mis is.
  // Staan hier omdat het uitspraken over een wereld zijn en geen paneelwerk --
  // test/werelden.js kijkt er de werelden mee na zonder een browser te openen.
  wereldId, vrijWereldId, wereldArtPad, wereldKleinPad, wereldControle, worldsSource, ZONE,
  worldNodes, worldCurve, WORLD_DRAFT_KEY, uitgebrachtTot,
  // het concept: bewaren met zijn basis, en op het spel van nu leggen. De server
  // doet hiermee precies wat de studio in de browser doet (zie test/werelden.js).
  WORLD_DRAFT_BASIS_KEY, rebaseWorldDraft, loadWorldDraft, saveWorldDraft, applyWorldDraft,
  sameWorld, get WORLD_DRAFT_INFO() { return WORLD_DRAFT_INFO; },
  // de getekende wereldschat: gegevens bij de wereld, een spulletje in ITEMS
  schatFouten, schatItem, rebuildWereldschatten, SCHAT_ELEMENTEN, beloningThumb,
  SCHAT_VORMEN, SCHAT_RAND, schatMaatFouten, schatUitsnede, schatUitsneden,
  worldFor, worldForIndex, worldProgress, worldAvailable, worldDone,
  frontierWorld, allWorldsDone, continueWorld, hereLevel,
  laatsteZichtbareWereld, meerWereldenVooruit, worldSeen, markWorldSeen,
  // beloningen en trofeeen
  beloningItem, beloningWereld, isBeloning, awardTrophy,
  PODIA_CAT, podiumStukken, podiumVanJou, podiumRest, podiumPrijs, podiumOpSlot, zichtbarePodia, podiumVan, bezit, tagStand,
  grantWorldRewards, grantHistoricRewards, checkTrophies,
  activeTrophies, isRetiredTrophy, earnedActiveCount, trophyProgress, unitText, trophyStatus,
  trophyBoog, ladderStand, pwNaam, spreekbaar, telLeer, telThema, leerTel, telModus,
  // tellers
  totalStarCount, perfectCount, playedCount, doneWorldCount, beterTel, boughtCount, bouwThemaTrofeeen, THEMA_TROFEE, applyShowResult,
  // opslag
  defaultProfile, migrate, normalizeProfiles, load, save, profileKeys, nextProfileKey, P,
  // de sterren veiligstellen: de regel in de back-upkaart, en de browser vragen ze te houden
  backupStandHtml, backupWanneer, opslagVasthouden,
  // de telmodus: de klim, het plafond, en de stem
  COUNT_OPTS, COUNT_STAGE_MAX, countTopRung, countMaxStage, countLiveStage,
  updateCountAcc, advanceCountStage, telPlafondTel, telPlafondOpnieuw, stemAan, somZin,
  // het ouderrapport: de laatste shows
  RECENT_N, onthoudUitkomst, uitdagingStand, groeiMoment, cijfersBladHtml, wenPlafond, grensOmhoog, WEN_SHOWS, moeilijkheid,
  wereldAccent, planSpecials, plafondNu,
  // het leerpad: de rijen, waar ze staat, en hoe ze verder gaat
  LEERPAD, PAD_IDX, PAD_MIN_SHOWS, PAD_MAX_SHOWS, PAD_TELT, PAD_REEKS, PAD_MIS, PAD_VAST_VRAGEN, rijVerder, rijKan, rijVast, rijVlot, rijStand, rijAntwoorden, somPaar, vraagIsNieuw, padRijen, padTotOp, padBlok, padNu, padNa, padStand, padVanafRij, vraagInst, padUitOudeStap,
  genTriple, genMissing, genChain, genBouwen,
  // Zelf kiezen: precies wat de ouder aanvinkt
  zelfGekozen, kiesRijen, kiesInst, kiesStart, kiesFasen, telFase,
  THEMAS, THEMA, PLAATJE, themaAan, themasAan, themaZet, themaInst, themaPlan, themaSterren, showOpzet, hintVoor, hintTeken, genMissing, genChain, buildQuestion, TAFELPAD, GELDPAD, LADDERS, ladderRijen, ladderNu, ladderSpeelt, ladderNa, KLOKPAD, KALENDERPAD, LIJNPAD, genLijn, lijnRaak, SEIZOENEN, DAGEN, MAANDEN, genKalender, vraagIsNieuw, defaultProfile, tafelInst, rijenInst, rijenVraag, genGeld, genKlok, klokWoorden, klokDigitaal, klokSvg, euro, toonAntwoord, toonKeuze, rijenKiesStart, kiesTafel, beurt,
  // de antwoordknoppen
  genQuestion, keuzeGrens, makeChoices,
  // herhalen wat bewaard staat: alleen wat nog bij de instellingen past
  pastNog, pickWeak, pickRefresh, buildQuestion, memSomDeck,
};`;

/* EEN SCHERM DAT ALLES GOEDVINDT. nepElement hierboven is met opzet karig: een
   test die per ongeluk iets tekent, hoort om te vallen. Wie een hele show wil
   spelen (startLevel tot en met het eindscherm, met de echte submitAnswer en
   nextStep) heeft het omgekeerde nodig: elk element bestaat, elke vraag eraan
   heeft een antwoord, en er gebeurt niets. Zo hoeft er geen regel van het spel
   vervangen te worden, en meet de test wat er in een browser ook draait.
   Er loopt geen klok (setTimeout doet hier niets), dus de test roept nextStep
   zelf. Geeft een kaartje waarin `knoppen` de laatst getekende antwoordknoppen
   zijn, zoals een kind ze krijgt. */
function zonderScherm(app) {
  const zicht = { knoppen: [] };
  const el = new Proxy(function () {}, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (k === 'then') return undefined;                 // geen belofte: await zou anders blijven hangen
      if (k === 'length' || /^(offset|client|scroll)(Width|Height|Top|Left)$/.test(String(k))) return 0;
      if (k === 'innerHTML' || k === 'textContent' || k === 'className') return '';
      if (/^(firstChild|offsetParent|parentElement|nextSibling)$/.test(String(k))) return null;   // wie een boom afloopt, komt hier meteen aan het eind
      if (k === 'getAnimations' || k === 'querySelectorAll') return () => [];
      return el;
    },
    set(t, k, v) {
      if (k === 'innerHTML' && /class="(choice-btn|count-tile)/.test(v)) zicht.knoppen = [...v.matchAll(/data-v="(\d+)"/g)].map(m => +m[1]);
      return true;
    },
    has: () => true,
    apply: () => el,
  });
  app.__ctx.document.getElementById = () => el;
  app.__ctx.document.querySelector = () => el;
  app.__ctx.document.createElement = () => el;
  app.__ctx.document.createRange = () => el;
  return zicht;
}

function laadApp(opties) {
  opties = opties || {};
  // Een opslag die al een opslag ís (app.opslagZelf van een andere instantie) wordt
  // gedeeld in plaats van gekopieerd: zo staat het spel twee keer open op één
  // toestel (zaak N in saves.test.js).
  const opslag = opties.opslag && typeof opties.opslag.getItem === 'function'
    ? opties.opslag : nepOpslag(opties.opslag);
  let herladen = 0;
  // Geen ?debug: dat is de studio-stand, en die leest een wereldconcept uit
  // localStorage. De tests hieronder draaien op het gewone spel.
  const zoek = opties.zoek == null ? '' : opties.zoek;

  const stil = () => {};
  const ctx = {
    console: opties.stil === false ? console : { log: stil, warn: stil, error: stil, info: stil },
    JSON, Object, Array, String, Number, Boolean, Date, Set, Map, WeakMap, WeakSet,
    RegExp, Error, TypeError, Symbol, Promise, Proxy, Reflect, Intl,
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
    URLSearchParams, Blob: function () {}, URL, structuredClone,
    btoa: s => Buffer.from(String(s), 'binary').toString('base64'),
    atob: s => Buffer.from(String(s), 'base64').toString('binary'),
  };
  const M = Object.create(Math);
  M.random = dobbel(opties.zaad || 20240501);
  ctx.Math = M;

  ctx.localStorage = opslag;
  ctx.sessionStorage = nepOpslag();
  ctx.document = nepDocument();
  ctx.navigator = { userAgent: 'node', vibrate: stil, language: 'nl', onLine: true, serviceWorker: undefined };
  ctx.location = { protocol: 'file:', search: zoek, href: 'file:///index.html' + zoek, hash: '', reload: () => { herladen++; } };
  ctx.history = { state: null, pushState: stil, replaceState: stil, back: stil, length: 1 };
  ctx.screen = { width: 390, height: 844, orientation: { type: 'portrait-primary' } };
  ctx.performance = { now: () => 0 };
  ctx.setTimeout = () => 0; ctx.clearTimeout = stil;
  ctx.setInterval = () => 0; ctx.clearInterval = stil;
  ctx.requestAnimationFrame = () => 0; ctx.cancelAnimationFrame = stil;
  ctx.requestIdleCallback = () => 0;
  ctx.queueMicrotask = stil;
  ctx.addEventListener = stil; ctx.removeEventListener = stil; ctx.dispatchEvent = stil;
  ctx.matchMedia = () => ({ matches: false, addEventListener: stil, removeEventListener: stil, addListener: stil, removeListener: stil });
  ctx.getComputedStyle = () => ({ getPropertyValue: () => '' });
  ctx.alert = stil; ctx.confirm = () => false; ctx.prompt = () => null;
  ctx.fetch = () => Promise.reject(new Error('geen net in de tests'));
  ctx.speechSynthesis = { getVoices: () => [], speak: stil, cancel: stil };
  ctx.SpeechSynthesisUtterance = function () {};
  ctx.AudioContext = function () { throw new Error('geen geluid in de tests'); };
  ctx.webkitAudioContext = ctx.AudioContext;
  ctx.Image = function () { return nepElement(); };
  ctx.CustomEvent = function () {}; ctx.Event = function () {};
  ctx.FileReader = function () {};
  ctx.innerWidth = 390; ctx.innerHeight = 844; ctx.devicePixelRatio = 2;
  ctx.scrollTo = stil; ctx.scrollY = 0; ctx.open = () => null;
  ctx.visualViewport = { width: 390, height: 844, addEventListener: stil };
  ctx.CSS = { supports: () => false };
  /* Infinity en NaN zijn eigenschappen van het globale object, en dat is hier
     de Proxy hieronder: zonder deze twee regels was Infinity in de app
     undefined, en gaf Math.min(Infinity, 50) stil NaN in plaats van een fout. */
  ctx.Infinity = Infinity;
  ctx.NaN = NaN;
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.self = ctx;

  const bekend = new Set(BROWSER);
  const sandbox = new Proxy(ctx, {
    // Alleen wat we echt hebben bestaat; de rest geeft netjes een ReferenceError.
    has(t, p) { return p in t || bekend.has(String(p)); },
    get(t, p) { return t[p]; },
    set(t, p, v) { t[p] = v; return true; },
  });

  const context = vm.createContext(sandbox);
  vm.runInContext(appScript(), context, { filename: 'index.html', timeout: 30000 });
  vm.runInContext(BRUG, context, { filename: 'test/app.js:brug' });

  /* alleenUitgebracht: het spel zoals een kind het heeft. Een wereld die al
     geschreven is maar nog dicht staat (released:false -- zo komt een nieuwe
     wereld uit de wereldstudio) gaat er hier uit, samen met zijn levelnummers en
     zijn trofee. De voortgangssuites hebben dat nodig: die zetten "een wereld die
     later bijkomt" achteraan, en achter een dichte wereld is zo'n proefwereld
     terecht onbereikbaar. Zonder deze stand viel `npm run check` om op precies de
     manier van werken die docs/UITBREIDEN.md aanraadt. De inhoudskeuring en het
     wereldoverzicht laden zonder deze stand: die moeten de dichte werelden juist
     wél zien. */
  if (opties.alleenUitgebracht) {
    // rebuildWereldschatten erbij: een dichte wereld kan een getekende schat
    // hebben (schat:), en die zou anders als prijsloos spulletje zonder wereld in
    // ITEMS blijven staan -- dan leest de kleedkamertest hem als winkelwaar.
    vm.runInContext('(() => { const n = uitgebrachtTot(); WORLDS.splice(n); WORLDS_SHIPPED.splice(n);'
      + ' rebuildWorldStarts(); rebuildWorldBadges(); rebuildWereldschatten(); })()', context, { filename: 'test/app.js:uitgebracht' });
  }
  const api = ctx.__api;
  const app = Object.create(api);
  app.__opties = { alleenUitgebracht: !!opties.alleenUitgebracht };
  app.__ctx = ctx;
  app.run = (code, ms) => vm.runInContext(code, context, { filename: 'test/app.js:run', timeout: ms });
  app.zetSpeler = key => app.run('cur = ' + JSON.stringify(key));
  app.opslag = () => Object.fromEntries(opslag.map);
  app.opslagZelf = opslag;
  app.herladen = () => herladen;   // hoe vaak de app location.reload() vroeg
  // Wat er onder LS_KEY staat, ontleed; null als er nog niets bewaard is. Gooit
  // als het bestand onleesbaar is -- gebruik dan app.opslag() en kijk naar de
  // ruwe tekst (zie zaak I in saves.test.js).
  app.bestand = () => {
    const raw = opslag.getItem(api.LS_KEY);
    return raw == null ? null : JSON.parse(raw);
  };
  return app;
}

// De app afsluiten en opnieuw openen: een nieuwe instantie op dezelfde opslag.
// Dit is wat er gebeurt als een kind de app dichtdoet en morgen weer opent --
// inclusief load(), migrate() en alles wat daaraan hangt.
function heropen(app, opties) {
  return laadApp(Object.assign({}, app.__opties, opties, { opslag: app.opslag() }));
}

module.exports = { laadApp, zonderScherm, heropen, INDEX, appScript };
