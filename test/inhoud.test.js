/*
 * De inhoudskeuring: kloppen de werelden, de spullen en de trofeeën nog?
 *
 * Dit is geen gedragstest maar een controle op de tabellen zelf. De meeste
 * inhoudsfouten zijn stil: een wereld die naar een spulletje wijst dat niet
 * bestaat deelt gewoon niets uit, een beloning met een prijs erbij staat ineens
 * in de winkel, en een wereld met acht haltes maar levels: 10 gooit zijn
 * handgezette kaart weg en tekent er een standaardslinger overheen. Geen van
 * drieën geeft een foutmelding; alle drie merk je pas als een kind het tegenkomt.
 *
 * Hier draait dus geen spel: de tabellen worden één keer ingelezen en nagelopen.
 * Dat kost een halve seconde en hoort daarom vooraan in npm test.
 *
 * De keuringen:
 *   A  werelden          -- id's, lengtes, haltes, levelnummering, uitbrengen
 *   B  wereldtekeningen  -- wat een wereld noemt, staat ook op schijf
 *   C  beloningen        -- elke wereld deelt een bestaand, uniek, gratis spulletje uit
 *   D  de zes bekende    -- de beloning-id's die nu in omloop zijn, stuk voor stuk
 *   E  spullen           -- id's, categorieën, prijzen, en wat een verse ster krijgt
 *   F  trofeeën          -- id's, planken, en de twee per wereld
 *   G  de app zelf       -- wat de service worker meeneemt, staat er ook
 *   H  het ene bestand    -- de vorm waar de rest op staat: commentaar dat
 *                           dichtgaat, één scriptblok, en tekeningen van een
 *                           verstandig formaat
 *   I  het merk           -- geen meesters in de app, en de iconen kloppen
 *   J  op het beginscherm -- de uitlegkaart per browser, weg in de app, en het
 *                           installeervoorstel van de browser blijft onaangeroerd
 *   K  de studiokeuring   -- wat de wereldstudio "blokkeert" noemt, houdt ook
 *                           deze keuring tegen; er is één lijst regels
 *   L  de getekende schat -- een schat uit de studio is gegevens bij zijn
 *                           wereld; wat erin mag, en dat hij een gewoon,
 *                           onverkoopbaar spulletje wordt
 *   M  de over-pagina     -- over/ staat op zichzelf: wat hij noemt bestaat, hij
 *                           leidt terug naar het spel, en het filmpje laadt pas
 *                           als iemand het afspeelt
 *   O  de schermwissel    -- een vertrekkend scherm houdt zijn opmaak, en de
 *                           vaste lucht van de schil ligt op een eigen vel
 *   N  twee talen, één regel -- een mediaregel die JavaScript zelf vraagt,
 *                           staat letterlijk zo in het stijlblad
 *   P  vensters dicht     -- een venster (.modal-bg) gaat alleen dicht via
 *                           modalDicht, zodat de tweede tik van een dubbeltik
 *                           niet op het scherm eronder landt
 *   X  wat GitHub draait  -- elke suite in test/ draait ook in de CI, en de
 *                           testbrowser staat op een vaste versie
 *   Y  wachten op rust    -- na het laden van een pagina wacht een test op
 *                           rust(page), niet op een vaste tel; wat er nog zo
 *                           wacht mag alleen minder worden
 *   AA privacy            -- elk adres dat het spel gebruikt staat ook op
 *                           over/privacy.html, met dezelfde bewaartijd
 *
 * Draaien:
 *   npm run test:inhoud      (of: npm test voor alle suites)
 */
const fs = require('fs');
const path = require('path');
const { laadApp } = require('./app');
const { check, zaak, klaar } = require('./meld')('inhoud');

const WORTEL = path.resolve(__dirname, '..');
const app = laadApp();
const { WORLDS, ITEMS, TROPHIES, TROPHY_SHELVES, CATS } = app;

// Een id dat veilig door een trofee-id, een CSS-klasse en een bestandsnaam heen
// komt. De wereldbadges plakken er 'wereld-' en 'perfect-' voor; een spatie of een
// hoofdletter daarin is later niet meer te repareren zonder behaalde trofeeën
// kwijt te raken.
const NET_ID = /^[a-z0-9][a-z0-9_-]*$/;
const dubbel = lijst => lijst.filter((x, i) => lijst.indexOf(x) !== i);

/* ================= A · De werelden ================= */
zaak('A', () => {
  check(WORLDS.length > 0, 'A · er is minstens één wereld', WORLDS.length);
  const ids = WORLDS.map(w => w.id);
  check(dubbel(ids).length === 0, 'A · geen twee werelden met hetzelfde id', JSON.stringify(dubbel(ids)));
  WORLDS.forEach((w, i) => {
    const waar = `wereld ${i} (${w.id})`;
    check(typeof w.id === 'string' && NET_ID.test(w.id), `A · ${waar}: een net id`, JSON.stringify(w.id));
    check(typeof w.name === 'string' && w.name.trim().length > 0, `A · ${waar}: heeft een naam`, JSON.stringify(w.name));
    check(typeof w.icon === 'string' && w.icon.length > 0, `A · ${waar}: heeft een icoon`, JSON.stringify(w.icon));
    check(Number.isInteger(w.levels) && w.levels > 0, `A · ${waar}: een geheel aantal shows`, JSON.stringify(w.levels));
    check(!('released' in w) || typeof w.released === 'boolean',
      `A · ${waar}: released is weggelaten of een echte boolean`, JSON.stringify(w.released));
    check(!('theme' in w) || (w.theme && typeof w.theme === 'object'), `A · ${waar}: theme is een kaartje`, JSON.stringify(w.theme));
    check(!('venue' in w) || (w.venue && typeof w.venue === 'object'), `A · ${waar}: venue is een kaartje`, JSON.stringify(w.venue));
    // De haltes: net zoveel als er shows zijn. Staat er een ander aantal, dan
    // negeert worldNodes() de hele lijst en slingert de weg zichzelf -- stil, en
    // precies het handwerk kwijt waar de wereldstudio voor bestaat.
    if (w.nodes) {
      check(Array.isArray(w.nodes) && w.nodes.length === w.levels,
        `A · ${waar}: evenveel haltes als shows`, `${w.nodes && w.nodes.length} haltes, ${w.levels} shows`);
      check((w.nodes || []).every(n => n && typeof n.x === 'number' && typeof n.y === 'number' &&
              n.x >= 0 && n.x <= 100 && n.y >= 0 && n.y <= 100),
        `A · ${waar}: elke halte staat op de kaart`, JSON.stringify(w.nodes));
    }
    // De stuurpunten liggen tússen de haltes: eentje minder dan er haltes zijn.
    if (w.curve) {
      check(Array.isArray(w.curve) && w.nodes && w.curve.length === w.nodes.length - 1,
        `A · ${waar}: één stuurpunt minder dan haltes`, `${w.curve && w.curve.length} stuurpunten`);
    }
  });
  // De levelnummering: aaneengesloten, in volgorde, en met de echte lengtes.
  let n = 1;
  WORLDS.forEach((w, i) => {
    check(app.WORLD_START[i] === n, `A · wereld ${i} (${w.id}) begint op het juiste level`,
      `${app.WORLD_START[i]} i.p.v. ${n}`);
    n += w.levels;
  });
  // Uitgebracht is een aaneengesloten kop: staat er één dicht, dan is alles
  // daarna óók dicht. Een open wereld achter een dichte zou onbereikbaar zijn.
  const dicht = WORLDS.findIndex(w => !app.worldReleased(w));
  check(dicht < 0 || WORLDS.slice(dicht).every(w => !app.worldReleased(w)),
    'A · geen uitgebrachte wereld achter een dichte', 'er staat een gat in de tournee');
  check(app.WORLD_AVAIL >= 1 && app.WORLD_AVAIL <= WORLDS.length, 'A · er is minstens één speelbare wereld',
    app.WORLD_AVAIL);
  check(app.WORLD_LAST === app.WORLD_START[app.WORLD_AVAIL - 1] + WORLDS[app.WORLD_AVAIL - 1].levels - 1,
    'A · het laatste level is het einde van de laatste open wereld', app.WORLD_LAST);
  // Een historisch getal dat niet met de tournee mee mag groeien (zie migrate).
  check(app.LEGACY_TOUR_END === 48, 'A · het einde van de oude staart staat nog op 48', app.LEGACY_TOUR_END);
});

/* ================= B · De wereldtekeningen ================= */
zaak('B', () => {
  WORLDS.forEach((w, i) => {
    if (!('art' in w)) return;   // mag weg: dan tekent de app de reservekaart
    const waar = `wereld ${i} (${w.id})`;
    check(typeof w.art === 'string' && w.art.indexOf('assets/') === 0, `B · ${waar}: de tekening staat in assets/`,
      JSON.stringify(w.art));
    check(fs.existsSync(path.join(WORTEL, w.art)), `B · ${waar}: en die tekening bestaat ook echt`, w.art);
    /* Het kleine broertje voor de reis. Zonder valt de reis terug op de grote
       tekening -- dat werkt, maar kost op een oude tablet het geheugen dat dit
       bestand moest sparen. De studio maakt hem bij elke kaart mee. */
    const klein = app.wereldKleinPad(w.art);
    if (!klein) return;
    const kleinOp = path.join(WORTEL, klein);
    check(fs.existsSync(kleinOp), `B · ${waar}: en het kleine kaartje voor de reis ook`, klein);
    if (fs.existsSync(kleinOp)) {
      check(fs.statSync(kleinOp).size < fs.statSync(path.join(WORTEL, w.art)).size,
        `B · ${waar}: het kleine kaartje is kleiner dan de tekening`, klein);
    }
  });
});

/* ================= C · De beloningen =================
   Eén regel configuratie per wereld, en daar hangt alles aan: het spulletje dat
   een kind krijgt, de kleedkamer die het als "te verdienen" toont, en de winkel
   die het juist níét mag verkopen. */
zaak('C', () => {
  /* Elke wereld die een kind kan spelen deelt iets uit. Een wereld op
     released:false mag nog zonder: een wereldschat is een tekening in code en
     komt vaak later dan de kaart, en zo kan zo'n wereld al veilig mee naar main
     zonder dat een kind hem ziet. Dezelfde regel als in wereldControle (zie zaak
     K) -- de studio en deze keuring zijn het dus eens over wat "klaar" is. */
  const open = WORLDS.slice(0, app.uitgebrachtTot());
  check(open.every(w => 'beloning' in w), 'C · elke uitgebrachte wereld deelt een spulletje uit',
    JSON.stringify(open.filter(w => !('beloning' in w)).map(w => w.id)));
  const beloningen = WORLDS.filter(w => 'beloning' in w);
  const ids = beloningen.map(w => w.beloning);
  check(dubbel(ids).length === 0, 'C · geen twee werelden die hetzelfde spulletje uitdelen', JSON.stringify(dubbel(ids)));
  beloningen.forEach(w => {
    const it = app.item(w.beloning);
    check(!!it, `C · ${w.id}: het beloningsitem bestaat`, JSON.stringify(w.beloning));
    if (!it) return;
    check(app.beloningItem(w) === it, `C · ${w.id}: en de app vindt hem ook`, JSON.stringify(w.beloning));
    check(it.price == null, `C · ${w.id}: een beloning heeft geen prijs`, JSON.stringify(it.price));
    check(app.isBeloning(it.id), `C · ${w.id}: dus hij staat niet in de winkel`, it.id);
    check(app.beloningWereld(it.id) === w, `C · ${w.id}: en hoort bij precies deze wereld`, it.id);
  });
  // Andersom: alles wat geen prijs heeft is een beloning, en niets anders. Een
  // gewoon winkelitem zonder prijs zou gratis zijn; een beloning mét prijs zou
  // ineens te koop staan.
  const prijsloos = ITEMS.filter(i => i.price == null).map(i => i.id).sort();
  check(prijsloos.join() === ids.slice().sort().join(),
    'C · precies de beloningen hebben geen prijs, en niets anders',
    JSON.stringify({ prijsloos, beloningen: ids }));
});

/* ================= D · De zes id's die nu in omloop zijn =================
   Deze staan in de kleedkamer van kinderen die ze verdiend hebben. Een id
   hernoemen betekent: het spulletje verdwijnt bij iedereen die het had. Daarom
   staan ze hier met naam en toenaam -- niet om ze te bevriezen, maar zodat het
   hernoemen een bewuste daad is en geen typefout. */
zaak('D', () => {
  const BEKEND = ['acc_wereld_muziek', 'acc_wereld_snoep', 'acc_wereld_jungle',
                  'acc_wereld_piraten', 'acc_wereld_ijs', 'acc_wereld_tover'];
  BEKEND.forEach(id => {
    const it = app.item(id);
    check(!!it, `D · ${id} bestaat nog`, 'weg uit ITEMS');
    if (!it) return;
    check(it.price == null, `D · ${id} is te verdienen en niet te koop`, JSON.stringify(it.price));
    const w = app.beloningWereld(id);
    check(!!w, `D · ${id} hangt aan een wereld`, 'geen wereld verwijst er nog naar');
    check(typeof it.name === 'string' && it.name.length > 0, `D · ${id} heeft een naam`, JSON.stringify(it.name));
    check(typeof it.draw === 'function' && typeof it.thumb === 'function',
      `D · ${id} heeft zijn eigen tekening`, JSON.stringify(Object.keys(it)));
  });
  // De winkelhoed die in fase 4D.2 is weggehaald: die id mag niet terugkomen,
  // want migrate() gooit hem uit elke kleedkamer (zie daar).
  check(!app.item('acc_tovenaarshoed'), 'D · de oude winkel-tovenaarshoed is en blijft weg',
    'acc_tovenaarshoed staat weer in ITEMS terwijl migrate() hem opruimt');
});

/* ================= E · De spullen ================= */
zaak('E', () => {
  const ids = ITEMS.map(i => i.id);
  check(dubbel(ids).length === 0, 'E · geen twee spullen met hetzelfde id', JSON.stringify(dubbel(ids)));
  const catIds = CATS.map(c => c.id).concat(['stage']);   // podia zijn geen winkelcategorie meer
  ITEMS.forEach(it => {
    check(NET_ID.test(String(it.id)), `E · ${it.id}: een net id`, JSON.stringify(it.id));
    check(catIds.includes(it.cat), `E · ${it.id}: een bestaande categorie`, JSON.stringify(it.cat));
    check(typeof it.name === 'string' && it.name.length > 0, `E · ${it.id}: heeft een naam`, JSON.stringify(it.name));
    if (it.price != null) {
      check(Number.isInteger(it.price) && it.price >= 0, `E · ${it.id}: een gehele prijs vanaf nul`, JSON.stringify(it.price));
    }
  });
  // Wat een verse ster meekrijgt moet bestaan -- anders staat ze met lege handen
  // of, erger, met een aangetrokken spookitem.
  const vers = app.defaultProfile('Keuring', 'dress_roze');
  vers.owned.forEach(id => check(!!app.item(id), `E · startspullen: ${id} bestaat`, id));
  Object.entries(vers.equipped).forEach(([cat, id]) => {
    if (!id) return;
    const it = app.item(id);
    check(!!it, `E · startkleding: ${id} bestaat`, id);
    check(!it || it.cat === cat, `E · startkleding: ${id} zit in de juiste categorie`, `${it && it.cat} i.p.v. ${cat}`);
  });
  app.START_HAIR.concat(app.START_DRESS).forEach(id =>
    check(!!app.item(id), `E · keuzelijst bij het maken: ${id} bestaat`, id));
  check(vers.owned.every(id => !app.isBeloning(id)), 'E · en een verse ster krijgt geen beloning cadeau',
    JSON.stringify(vers.owned.filter(id => app.isBeloning(id))));
  check(app.boughtCount(vers) === 0, 'E · "spulletjes gekocht" begint op nul', app.boughtCount(vers));
  // De schoenen volgen de kleren van het formulier: elke startkleur heeft zijn paar,
  // het komt gratis mee, en "gekocht" blijft op nul.
  app.START_DRESS.forEach(d => {
    const p = app.defaultProfile('Keuring', d);
    const kleur = d.replace('dress_', '');
    check(p.equipped.shoes === 'shoes_' + kleur && p.owned.includes('shoes_' + kleur) && app.boughtCount(p) === 0,
      `E · ${d}: schoenen in dezelfde kleur, gratis`, `${p.equipped.shoes} / gekocht ${app.boughtCount(p)}`);
  });
  check(app.defaultProfile('Keuring', 'dress_tover').equipped.shoes === 'shoes_roze',
    'E · geen startkleur: dan de roze schoenen van altijd', '');
});

/* ================= F · De trofeeën ================= */
zaak('F', () => {
  const ids = TROPHIES.map(t => t.id);
  check(dubbel(ids).length === 0, 'F · geen twee trofeeën met hetzelfde id', JSON.stringify(dubbel(ids)));
  TROPHIES.forEach(t => {
    check(NET_ID.test(String(t.id)), `F · ${t.id}: een net id`, JSON.stringify(t.id));
    check(typeof t.name === 'string' && t.name.length > 0, `F · ${t.id}: heeft een naam`, JSON.stringify(t.name));
    check(typeof t.desc === 'string' && t.desc.length > 0, `F · ${t.id}: heeft een omschrijving`, JSON.stringify(t.desc));
    check(typeof t.emoji === 'string' && t.emoji.length > 0, `F · ${t.id}: heeft een plaatje`, JSON.stringify(t.emoji));
    check(typeof t.has === 'function', `F · ${t.id}: weet wanneer hij behaald is`, typeof t.has);
  });
  // Elke trofee hangt aan precies één plank, en elke plank-id bestaat.
  const opPlank = TROPHY_SHELVES.reduce((a, s) => a.concat(s.ids), []);
  check(dubbel(opPlank).length === 0, 'F · geen trofee die op twee planken hangt', JSON.stringify(dubbel(opPlank)));
  check(opPlank.every(id => ids.includes(id)), 'F · elke plank-id hoort bij een echte trofee',
    JSON.stringify(opPlank.filter(id => !ids.includes(id))));
  check(TROPHIES.every(t => opPlank.includes(t.id)), 'F · en elke trofee hangt ergens',
    JSON.stringify(TROPHIES.filter(t => !opPlank.includes(t.id)).map(t => t.id)));
  // Gepensioneerde trofeeën staan niet meer in de kast (hun id's blijven wél
  // bestaan voor kinderen die ze behaald hebben -- zie RETIRED_TROPHIES).
  const pensioen = Array.from(app.RETIRED_TROPHIES).filter(id => ids.includes(id));
  check(pensioen.length === 0, 'F · geen gepensioneerde trofee terug in de kast', JSON.stringify(pensioen));
  /* FASE 5C -- de kast is uitgedund en mag niet stilletjes weer volgroeien.
     Hier stond een bovengrens ("hoogstens 24 actieve trofeeën"), en die was fout
     gedacht: elke wereld die erbij komt levert terecht een perfecte-wereldtrofee
     op, dus met genoeg werelden zou een kerngezonde kast deze controle omduwen.
     Zo'n test leert je op den duur alleen het getal op te hogen.

     Dus geen totaal meer, maar de vórm van de kast:
       - het vaste deel (alles wat niet uit WORLDS komt) blijft op VASTE_KAST;
       - er is precies één actieve perfecte wereld per UITGEBRACHTE wereld (een
         wereld die nog released:false is verklapt zich niet in de kast);
       - en samen zijn dat álle actieve trofeeën -- er hangt niets buiten die twee.
     Een wereld erbij verandert alleen het tweede getal, en dat mag. Een trofee die
     iemand er "even bij" zet valt hier onmiddellijk uit, hoeveel werelden er ook
     zijn. */
  /* 12 -> 18 (oktober 2026): Applaus! met pensioen, Goudzoeker kreeg een gouden
     trap (gold50), en er kwamen de plank Nieuwe sommen (vijf, waarvan een kind er
     hoogstens drie ziet: zie t.voor) en Eigen podium bij.
     18 -> 27 (oktober 2026): Sterrenhit, Wereldreiziger en Verzamelaar werden
     medailles die meegroeien, en elke ladder kreeg vier trappen. In de kast zijn
     dat vijf kaartjes in plaats van negentien: het aantal trappen groeide, het
     aantal dingen om naar te kijken niet.
     27 -> 33 (november 2026): Wereldreiziger (4) met pensioen -- de plank Werelden
     telt dat al -- en Doorzetter (4) in zijn plaats; Wens vervuld, en één trofee
     per thema (5, uit THEMAS: een kind ziet er alleen die van haar thema's). */
  const VASTE_KAST = 33;
  const actief = app.activeTrophies();
  const vast = actief.filter(t => !t.perfect);
  const perfect = actief.filter(t => t.perfect);
  check(vast.length === VASTE_KAST, `F · het vaste deel van de kast blijft op ${VASTE_KAST} trofeeën`,
    vast.length + ': ' + JSON.stringify(vast.map(t => t.id)));
  const OPEN = app.WORLD_AVAIL;
  check(perfect.length === OPEN, 'F · en precies één perfecte wereld per uitgebrachte wereld',
    perfect.length + ' bij ' + OPEN + ' uitgebrachte werelden');
  check(actief.length === vast.length + OPEN, 'F · samen is dat de hele kast, er hangt niets buiten',
    actief.length);
  check(perfect.every(t => t.id.indexOf(app.PERFECT_BADGE) === 0),
    'F · en een perfecte wereld is te herkennen aan zijn id',
    JSON.stringify(perfect.filter(t => t.id.indexOf(app.PERFECT_BADGE) !== 0).map(t => t.id)));
  // vijf -> vier (oktober 2026): alle medailles die meegroeien samen, zie TROPHY_SHELVES
  check(TROPHY_SHELVES.length === 4, 'F · en er zijn vier planken', TROPHY_SHELVES.length);
  /* De medailles die meegroeien (TROPHY_LADDERS): elke trap is een echte trofee,
     alle trappen van een ladder hangen op dezelfde plank, en ze lopen op van
     brons naar boven -- trap 0, 1, 2 ... in de volgorde van de ladder, met een
     drempel die telkens hoger ligt (wie de hogere heeft, heeft de lagere ook). */
  app.TROPHY_LADDERS.forEach(l => {
    const trappen = l.ids.map(id => TROPHIES.find(t => t.id === id));
    check(trappen.every(Boolean), `F · ladder ${l.key}: elke trap is een trofee`, JSON.stringify(l.ids));
    if (!trappen.every(Boolean)) return;
    const plankVan = id => TROPHY_SHELVES.filter(sh => sh.ids.includes(id)).map(sh => sh.key)[0];
    check(new Set(l.ids.map(plankVan)).size === 1, `F · ladder ${l.key}: op één plank`, JSON.stringify(l.ids.map(plankVan)));
    check(trappen.every((t, i) => t.trap === i), `F · ladder ${l.key}: trappen 0, 1, 2 ... op volgorde`, JSON.stringify(trappen.map(t => t.trap)));
    check(trappen.every(t => t.trap < app.TRAP_NAMEN.length), `F · ladder ${l.key}: elke trap heeft een metaal`, '');
    check(trappen.every((t, i) => !i || t.progress(app.defaultProfile('L', 'dress_roze')).target > trappen[i - 1].progress(app.defaultProfile('L', 'dress_roze')).target),
      `F · ladder ${l.key}: elke trap vraagt meer dan de vorige`, '');
  });
  /* "Nog 1 sommen" is geen zin. unitText() zet een voortgangslabel in het
     enkelvoud via TROPHY_UNIT_SINGULAR, en dat is een tabel die per trofee
     bijgewerkt moet worden -- precies het soort regel dat vergeten wordt. Dus:
     elk label dat een actieve trofee werkelijk teruggeeft moet bij één stuk iets
     ánders opleveren dan bij twee. Geldt vanzelf ook voor een trofee die er
     later bij komt. */
  const meervoud = new Set();
  actief.forEach(t => { if (t.progress) { try { meervoud.add(t.progress(app.defaultProfile('Enk', 'dress_roze')).label); } catch (e) { /* zie de lakmoesproef hieronder */ } } });
  meervoud.forEach(label => check(app.unitText(label, 1) !== app.unitText(label, 2),
    `F · "${label}" heeft een enkelvoud voor "Nog 1 ..."`,
    'unitText geeft twee keer "' + app.unitText(label, 1) + '" -- vul TROPHY_UNIT_SINGULAR aan'));
  // Een plank met één kaartje is geen plank; elke plank moet er minstens twee hebben.
  TROPHY_SHELVES.forEach(sh => check(sh.ids.filter(id => !app.isRetiredTrophy(id)).length >= 2,
    `F · plank ${sh.key} heeft meer dan één trofee`, sh.ids.length));
  // Eén per wereld, op de perfecte plank -- en géén wereldbadge meer.
  const plank = key => (TROPHY_SHELVES.filter(s => s.key === key)[0] || { ids: [] }).ids;
  WORLDS.forEach((w, i) => {
    /* Een dichte wereld: géén kaartje in de kast. Hier stond er een voor elke
       geschreven wereld, en dan hing de nieuwe wereld al in de kast van elk kind
       zodra hij (dicht) naar main ging -- met naam en icoon. */
    if (i >= OPEN) {
      check(!ids.includes(app.PERFECT_BADGE + w.id) && !plank('perfect').includes(app.PERFECT_BADGE + w.id),
        `F · ${w.id}: nog dicht, dus nog geen trofee in de kast`, w.id);
      return;
    }
    check(ids.includes(app.PERFECT_BADGE + w.id), `F · ${w.id}: er is een perfecte-wereldtrofee`, app.PERFECT_BADGE + w.id);
    check(!ids.includes(app.WERELD_BADGE + w.id), `F · ${w.id}: en géén losse wereldbadge meer`, app.WERELD_BADGE + w.id);
    check(app.isRetiredTrophy(app.WERELD_BADGE + w.id), `F · ${w.id}: de oude badge geldt als gepensioneerd`, w.id);
    check(plank('perfect').includes(app.PERFECT_BADGE + w.id), `F · ${w.id}: en de trofee op de perfecte plank`, w.id);
    const t = TROPHIES.filter(x => x.id === app.PERFECT_BADGE + w.id)[0];
    check(t && t.wereld === w, `F · ${w.id}: de trofee kent zijn eigen wereld (voor het medaillon)`, w.id);
  });
  /* En dan de lakmoesproef: elke has() en progress() een keer echt aanroepen, met
     een leeg profiel en met een volgespeeld profiel. Een trofee die naar een
     verdwenen item of een verdwenen teller wijst valt hier om -- in het spel zou
     hij pas omvallen op het moment dat een kind de kast opent. */
  const leeg = app.defaultProfile('Leeg', 'dress_roze');
  const vol = app.defaultProfile('Vol', 'dress_roze');
  vol.diamonds = 9999; vol.goldHits = 999; vol.encores = 999;
  vol.stats = { correct: 5000, wrong: 10 };
  for (let l = 1; l <= app.WORLD_LAST; l++) vol.stars[l] = 3;
  ITEMS.forEach(i => { if (!vol.owned.includes(i.id)) vol.owned.push(i.id); });
  TROPHIES.forEach(t => {
    try {
      check(t.has(leeg) === false, `F · ${t.id}: een verse ster heeft hem nog niet`, String(t.has(leeg)));
      check(typeof t.has(vol) === 'boolean', `F · ${t.id}: has() geeft ja of nee`, typeof t.has(vol));
      const pr = t.progress ? t.progress(vol) : null;
      if (pr) check(typeof pr.pct === 'number' && pr.pct >= 0 && pr.pct <= 100 && typeof pr.label === 'string',
        `F · ${t.id}: progress() geeft een leesbare stand`, JSON.stringify(pr));
    } catch (e) {
      check(false, `F · ${t.id}: has()/progress() valt niet om`, e && e.message);
    }
  });
  // Wie alles op drie sterren heeft, heeft alle wereldbadges en alle perfecte
  // werelden -- dat zijn precies de trofeeën die uit worldProgress komen.
  WORLDS.forEach((w, i) => {
    if (!app.worldAvailable(i)) return;   // een dichte wereld heeft in dit profiel geen sterren
    const badge = id => TROPHIES.filter(t => t.id === id)[0];
    check(badge(app.PERFECT_BADGE + w.id).has(vol) === true, `F · ${w.id}: de perfecte-wereldtrofee van een volgespeelde wereld`, 'niet behaald');
  });
  /* Wie alles op drie sterren heeft en alles gekocht heeft, heeft de hele kast --
     en dat is precies waar de kastteller op staat. Valt dit om, dan is er een
     trofee bijgekomen die niemand kan halen. */
  check(app.earnedActiveCount({ trophies: actief.map(t => t.id) }) === actief.length,
    'F · de kastteller telt precies de actieve trofeeën', app.earnedActiveCount({ trophies: actief.map(t => t.id) }));
  const oudeSave = { trophies: actief.map(t => t.id).concat(Array.from(app.RETIRED_TROPHIES)).concat(['wereld-muziek']) };
  check(app.earnedActiveCount(oudeSave) === actief.length,
    'F · en gepensioneerde id\'s uit een oude save tellen niet mee', app.earnedActiveCount(oudeSave));
});

/* ================= G · De app zelf =================
   De service worker neemt een handvol bestanden mee voor offline. Staat daar een
   naam bij die niet bestaat, dan mislukt addAll() en installeert de service worker
   helemaal niet -- en dan is er geen offline spel meer, zonder één foutmelding in
   het spel zelf. */
zaak('G', () => {
  const sw = fs.readFileSync(path.join(WORTEL, 'sw.js'), 'utf8');
  const m = sw.match(/const ASSETS = \[([^\]]*)\]/);
  check(!!m, 'G · de service worker heeft een ASSETS-lijst', 'niet gevonden');
  if (!m) return;
  const lijst = m[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
  lijst.forEach(p => {
    if (p === './') return;   // de map zelf
    check(fs.existsSync(path.join(WORTEL, p)), `G · ${p} staat ook echt op schijf`, p);
  });
  const cache = sw.match(/const CACHE = '([^']+)'/);
  check(!!cache && /-v\d+$/.test(cache[1]), 'G · en de cache heeft een versienummer', cache && cache[1]);
  /* FASE 6B -- geen enkele wereldtekening in de vooraf-lijst. Die lijst wordt bij
     het installeren in één keer opgehaald; staat er een wereld in, dan betaalt élk
     kind bij élke uitgave voor élke wereld, ook de werelden waar het nooit komt.
     En het is precies het soort regel dat er per ongeluk bij komt als er een
     wereld wordt toegevoegd. */
  check(!lijst.some(p => p.includes('/assets/')),
    'G · en er staat geen wereldtekening in de vooraf-lijst', lijst.filter(p => p.includes('/assets/')).join(', '));
  /* Het eerste scherm gaat bij het installeren wél mee (EERSTE_BEELD), omdat de
     pagina die bestanden opvraagt vóórdat de service worker er is. Een naam die
     er niet (meer) ligt laat dat stil mislukken -- de installatie gaat door, maar
     zonder net start het spel dan weer zonder logo. En ook hier geen wereld:
     dan betaalt elk kind er bij het eerste bezoek voor. */
  const eerste = sw.match(/const EERSTE_BEELD = \[([^\]]*)\]/);
  check(!!eerste, 'G · de service worker neemt het eerste scherm mee (EERSTE_BEELD)', 'niet gevonden');
  if (eerste) {
    const beelden = eerste[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    beelden.forEach(p => check(fs.existsSync(path.join(WORTEL, p)), `G · ${p} staat ook echt op schijf`, p));
    check(!beelden.some(p => p.includes('/assets/world/')),
      'G · en er staat geen wereldtekening in EERSTE_BEELD', beelden.join(', '));
  }
  /* En de service worker weet niet wélke werelden er zijn. Zodra daar een id of
     een pad in staat is er een tweede plek die bij elke nieuwe wereld bijgewerkt
     moet worden -- en die wordt vergeten. */
  const noemtWereld = WORLDS.map(w => w.id).filter(id => new RegExp("['\"/]" + id + "[-'\"./]").test(sw));
  check(!noemtWereld.length, 'G · en hij noemt geen enkele wereld bij naam', noemtWereld.join(', '));
  /* Elke voorraad die hij aanmaakt moet ook op de bewaarlijst staan. Staat hij er
     niet bij, dan gooit activate() hem bij elke nieuwe versie meteen weer weg --
     stil, en je merkt het alleen aan verkeer dat je niet ziet. */
  const namen = [...sw.matchAll(/^const ([A-Z_]*CACHE) = '([^']+)'/gm)].map(m => m[1]);
  const houd = (sw.match(/const HUIDIG = \[([^\]]*)\]/) || [, ''])[1];
  namen.forEach(n => check(houd.includes(n), `G · ${n} staat op de bewaarlijst van activate`, houd.trim()));
  check(namen.length >= 2, 'G · en er zijn er minstens twee (schil en tekeningen)', namen.join(', '));
  // Het manifest wijst naar bestaande iconen.
  const man = JSON.parse(fs.readFileSync(path.join(WORTEL, 'manifest.json'), 'utf8'));
  man.icons.forEach(ic => check(fs.existsSync(path.join(WORTEL, ic.src)), `G · icoon ${ic.src} bestaat`, ic.src));
  /* De naam die het kind ziet staat op drie plekken: de tabtitel, de kop van het
     keuzescherm en het manifest. Lopen die uit elkaar, dan heet de app op de
     telefoon anders dan in het spel -- en dat merk je pas na het installeren. */
  const NAAM = 'Rekensterren';
  const indexBron = process.env.RP_INDEX ? path.resolve(process.env.RP_INDEX) : path.join(WORTEL, 'index.html');
  const indexHtml = fs.readFileSync(indexBron, 'utf8');
  const titel = (indexHtml.match(/<title>([^<]*)<\/title>/) || [, ''])[1];
  /* De kop van het keuzescherm is een tekening geworden (assets/branding/), dus de
     naam staat daar in de alt. Dát is waar deze controle over gaat: de naam die een
     kind ziet -- en een schermlezer voorleest -- hoort dezelfde te zijn. */
  const kop = (indexHtml.match(/<h1 class="spellogo[^"]*">[\s\S]*?alt="([^"]*)"/) || [, ''])[1];
  check(titel.includes(NAAM), `G · de tabtitel noemt ${NAAM}`, titel);
  check(kop.trim() === NAAM, `G · de kop van het keuzescherm is ${NAAM}`, kop);
  check(man.name === NAAM, `G · het manifest heet ${NAAM}`, man.name);
  check(man.short_name === NAAM, `G · en de korte naam ook`, man.short_name);
  /* Een andere start_url of scope maakt voor een geïnstalleerde app een níéuwe
     app: de oude blijft als dood icoon op het beginscherm staan. Een hernoeming
     hoort daar nooit aan te komen. */
  check(man.start_url === './' && man.scope === './',
    'G · start_url en scope blijven ./ (dezelfde geïnstalleerde app)', `${man.start_url} / ${man.scope}`);
});

/* ================= H · Het ene bestand =================
   index.html is het spel, het stijlblad en de code in één. Dat is met opzet, maar
   het betekent ook dat één verkeerd teken drie dingen tegelijk kan slopen zónder
   dat er ergens een foutmelding komt. Deze drie zijn in fase 6B allemaal een keer
   echt misgegaan bij het schrijven van die fase zelf. */
zaak('H', () => {
  // Dezelfde regel als in app.js: met RP_INDEX kijkt de keuring naar een ander
  // bestand, en deze zaak hoort dan naar dát bestand te kijken en niet naar het
  // spel ernaast (zie docs/TESTEN.md over het nameten van de keuring zelf).
  const bron = process.env.RP_INDEX ? path.resolve(process.env.RP_INDEX) : path.join(WORTEL, 'index.html');
  const html = fs.readFileSync(bron, 'utf8');

  /* 1. Commentaar dat dichtgaat.
     Een /* ... *\/ waarin per ongeluk een tweede *\/ staat sluit hálverwege af.
     De rest van die uitleg wordt dan CSS, en de browser gooit alles weg tot hij
     weer iets herkent -- inclusief de regel die eronder stond. Geen console, geen
     melding, alleen een regel die er wel staat en niets doet. */
  const stijl = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>'));
  let i = 0, open = false, scheef = null, regel = 1;
  while (i < stijl.length && !scheef) {
    if (stijl[i] === '\n') regel++;
    if (!open && stijl.startsWith('/*', i)) { open = true; i += 2; continue; }
    if (!open && stijl.startsWith('*/', i)) { scheef = 'losse */ op regel ' + regel; break; }
    if (open && stijl.startsWith('*/', i)) { open = false; i += 2; continue; }
    if (open && stijl.startsWith('/*', i)) { scheef = '/* binnen commentaar op regel ' + regel; break; }
    i++;
  }
  check(!scheef && !open, 'H · het commentaar in het stijlblad gaat overal weer dicht',
    scheef || 'een /* gaat nooit meer dicht');

  /* 2. Eén scriptblok.
     test/app.js knipt de code eruit vanaf indexOf('<script>') -- de kále opening,
     zonder attributen -- tot de eerste afsluiting erna. Staat díe kale vorm
     ergens anders -- ook in een opmerking -- dan knipt hij op de verkeerde plek
     en vallen álle node-suites om met een syntaxfout die niets met het spel te
     maken heeft.

     Een scripttag mét attributen mag er wél bij staan: onderin <body> staat het
     meetscriptje van Cloudflare Web Analytics. Wat dan nog bewaakt moet worden
     is dat elke afsluiting bij een opening hoort -- anders is er ergens een
     losse </" + "script> in een opmerking terechtgekomen, en dat is precies de
     fout waar deze zaak voor bestaat. */
  const tel = (naald) => html.split(naald).length - 1;
  check(tel('<script>') === 1, 'H · er is precies één kale <' + 'script>', tel('<script>'));
  check(tel('<script') === tel('</' + 'script>'),
    'H · elke afsluiting hoort bij een opening',
    tel('<script') + ' openingen, ' + tel('</' + 'script>') + ' afsluitingen');

  /* 2a. Het meetscriptje staat er precies één keer, en onderin.
     Cloudflare Web Analytics telt bezoekers vanaf de uitgeleverde pagina op
     GitHub Pages. Twee keer hetzelfde beacon telt dubbel, en bóven het
     scriptblok zou het de opbouw van het spel vertragen -- dus hoort het als
     laatste, vlak vóór </body>. Het hangt niet aan de bouw: het staat in de
     markup van index.html zelf en niet in src/. */
  check(tel('static.cloudflareinsights.com/beacon.min.js') === 1,
    'H · precies één Cloudflare-beacon', tel('static.cloudflareinsights.com/beacon.min.js'));
  check(/<!-- Cloudflare Web Analytics -->.*<!-- End Cloudflare Web Analytics -->\s*<\/body>/.test(html),
    'H · en die staat vlak vóór </body>', 'hij staat ergens anders');

  /* 2b. En die twee blokken komen uit src/.
     Sinds de bouw (test/bouw.js) is src/ de bron en zijn het stijlblad én het
     scriptblok in index.html het resultaat. Ze kunnen uit elkaar lopen op
     precies één manier: iemand bewerkt zo'n blok rechtstreeks. Dat werkt -- het
     spel draait er gewoon op -- en het is weg zodra er voor iets anders gebouwd
     wordt. Een wijziging die het een dag later zonder melding begeeft is het
     ergste soort, dus staat de controle hier en niet in de bouw: `npm run check`
     draai je sowieso, `npm run bouw` alleen als je eraan denkt.

     De melding zegt zelf wélk blok is afgedreven en op welke regel ervan, want
     dat is precies wat je wilt weten als dit omvalt.

     Niet met RP_INDEX: dan kijkt de keuring naar een nagemaakt bestand dat
     helemaal niet uit deze src/ hoeft te komen (zie docs/TESTEN.md). */
  if (!process.env.RP_INDEX) {
    const mis = require('./bouw').achterstand();
    check(!mis, 'H · stijlblad en scriptblok komen uit src/ (draai `npm run bouw`)', mis || '');
  }
  /* De versie-afdruk wordt twee keer uitgerekend: door de bouw (versie.txt) en
     door het spel zelf, op zijn eigen stijlblad en scriptblok (zie "Een nieuwe
     versie" in 99-servicewerker.js). Rekenen ze verschillend, dan ziet elk toestel
     na elke lange pauze een "nieuwe" versie en herlaadt het voor niets. */
  {
    const b = require('./bouw');
    const proef = 'Rekensterren ✨ — één, twee, drie\n';
    check(typeof app.versieVan === 'function' && app.versieVan(proef) === b.versieVan(proef),
      'H · het spel en de bouw rekenen dezelfde versie-afdruk uit',
      typeof app.versieVan === 'function' ? app.versieVan(proef) + ' tegen ' + b.versieVan(proef) : 'versieVan ontbreekt');
    const st = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>'));
    const sc = html.slice(html.indexOf('<script>') + 8, html.indexOf('</' + 'script>', html.indexOf('<script>')));
    check(b.versieUit(html) === b.versieVan(st + sc) + '\n',
      'H · de afdruk is die van precies het stijlblad en het scriptblok', 'versieUit leest iets anders');
  }

  /* 3. Tekeningen van een verstandig formaat.
     Geen begroting (die staat bij B, per wereld) maar een vangrail: een bestand
     dat per ongeluk tien keer zo groot wordt, en twee tekeningen die byte voor
     byte hetzelfde zijn. Dat laatste is in fase 6A twee keer gevonden -- kopieën
     van de Snoepwereld die als een eigen wereld in de lijst stonden. */
  /* 3b. De letterladder blijft een ladder.
     Sinds het kleur- en letterstelsel komt élke lettermaat die woorden zet uit
     zeven tokens (zie §5 van de afspraak bovenaan het blad). Wat dit bewaakt is
     niet de ladder zelf maar de manier waarop hij vorige keer verdween: er stonden
     vijfenzeventig maten in het blad, en de helft daarvan was een halve pixel --
     12.5 naast 13, 14.5 naast 15, 16.5 naast 17. Niemand kiest zoiets bewust; het
     ontstaat door één regel te kopiëren en er een tikje aan te draaien tot het
     "goed" staat. Een halve pixel is op geen enkel toestel te zien, dus wie er een
     schrijft heeft in werkelijkheid geen maat gekozen maar een maat vermeden.

     De regel is daarom scherp en makkelijk te volgen: hele pixels, of een token. */
  const LADDER = ['--tx-mini', '--tx-klein', '--tx-label', '--tx-body',
                  '--tx-sub', '--tx-kop', '--tx-groot'];
  LADDER.forEach(t => check(new RegExp(t + ':\\s*\\d+px').test(stijl),
    `H · de letterladder heeft ${t}`, t));
  const halve = [...stijl.matchAll(/font-size:\s*(\d+\.\d+px)/g)].map(m => m[1]);
  check(!halve.length, 'H · geen enkele lettermaat is een halve pixel', halve.join(', '));
  const uitLadder = [...stijl.matchAll(/font-size:\s*var\((--tx-[a-z-]+)\)/g)].map(m => m[1]);
  check(uitLadder.length > 100, 'H · en de ladder wordt ook echt gelezen', uitLadder.length);

  /* 3c. Goud betekent nog iets.
     "Verdiend" stond ooit met eenenveertig verschillende gouden drietallen in het
     blad -- allemaal net naast elkaar, en daarmee betekende goud niets meer. Nu
     zijn er vijf warme gronden met elk een eigen rol (--goud-rgb, --goud-glans-rgb,
     --goud-gloed-rgb, --warm-licht-rgb, --voetlicht-rgb). Deze controle laat ruimte
     voor een handvol echte uitzonderingen en slaat aan zodra het er weer een
     verzameling wordt. Vandaag staan er twee: twee warme bijna-witten die bij wit
     horen en niet bij goud. De grens ligt op vijf, zodat er ruimte is voor een
     echte uitzondering en hij aanslaat ruim voordat het er weer veertig zijn. */
  const gouden = new Set([...stijl.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)]
    .filter(m => +m[1] >= 250 && +m[2] >= 140 && +m[2] <= 250 && +m[3] <= 210)
    .map(m => m.slice(1, 4).join(',')));
  check(gouden.size <= 5, 'H · goud wordt met een handvol gronden geschreven, niet met veertig',
    gouden.size + ': ' + [...gouden].join(' / '));

  /* 3d. De letter komt van de eigen schijf.
     De app moet het doen op een tablet zonder net. Een <link> naar Google is dan
     geen lettertype maar een gok -- en het is meteen het enige verzoek dat deze app
     naar buiten zou doen. Zie de noot bij @font-face bovenaan het blad. */
  const buiten = [...html.matchAll(/(?:href|src)\s*=\s*["']([^"']*fonts\.g[^"']*)["']/g)].map(m => m[1]);
  check(!buiten.length, 'H · de app haalt geen lettertype van buiten', buiten.join(', '));
  const gezichten = [...stijl.matchAll(/@font-face[\s\S]*?src:\s*url\('([^']+)'\)/g)].map(m => m[1]);
  check(gezichten.length >= 1, 'H · en er is minstens één eigen @font-face', gezichten.join(', '));
  gezichten.forEach(f => {
    check(fs.existsSync(path.join(WORTEL, f)), `H · ${f} staat ook echt op schijf`, f);
    if (!fs.existsSync(path.join(WORTEL, f))) return;
    const kb = Math.round(fs.statSync(path.join(WORTEL, f)).size / 1024);
    check(kb < 80, `H · ${f} blijft klein genoeg om mee te sturen`, kb + ' kB');
  });
  /* En de licentie ligt ernaast. Fredoka staat onder de SIL Open Font License, en
     die vraagt om precies één ding: dat de tekst meereist met het bestand. */
  check(fs.existsSync(path.join(WORTEL, 'assets', 'font', 'OFL.txt')),
    'H · de licentie van het lettertype ligt bij het lettertype', 'assets/font/OFL.txt');

  const crypto = require('crypto');
  const map = path.join(WORTEL, 'assets', 'world');
  const bestanden = fs.existsSync(map) ? fs.readdirSync(map).filter(f => /\.(webp|png|jpe?g|avif)$/i.test(f)) : [];
  check(bestanden.length > 0, 'H · er liggen wereldtekeningen', bestanden.length);
  const hashes = {};
  bestanden.forEach(f => {
    const buf = fs.readFileSync(path.join(map, f));
    const kb = Math.round(buf.length / 1024);
    check(kb < 700, `H · ${f} is niet buitensporig groot`, kb + ' kB');
    check(kb > 20, `H · ${f} is geen lege plaatshouder`, kb + ' kB');
    const h = crypto.createHash('sha1').update(buf).digest('hex');
    check(!hashes[h], `H · ${f} is niet dezelfde tekening als een andere`, hashes[h] || '');
    hashes[h] = f;
  });
});

/* ================= I · Het merk =================
   Drie merkbeelden, elk met één meester in assets/branding/source/ en een stel
   afgeleiden die de app écht laadt. De meesters zijn groot en verliesloos bedoeld;
   ze staan in de map om een nieuwe afgeleide van te kunnen maken, niet om over de
   telefoondata van een gezin te gaan.

   Waar dat misgaat, gaat het stil mis: iemand zet het pad van een meester in de
   opmaak omdat dat de scherpste is, en niemand ziet het -- het beeld klopt, alleen
   het laden duurt drie keer zo lang. Vandaar deze zaak. */
zaak('I', () => {
  const merk = require('./merk.js');
  const lees = f => fs.readFileSync(path.join(WORTEL, f), 'utf8');
  const bron = process.env.RP_INDEX ? fs.readFileSync(path.resolve(process.env.RP_INDEX), 'utf8')
    : lees('index.html');
  const runtime = bron + lees('sw.js') + lees('manifest.json');

  merk.AFGELEID.forEach(d => {
    const meester = path.join(merk.BRON, d.bron);
    check(fs.existsSync(meester), `I · de meester ${d.bron} ligt er`, d.bron);
    const uit = path.join(WORTEL, d.uit);
    check(fs.existsSync(uit), `I · en ${d.uit} is ervan gemaakt (npm run merk)`, d.uit);
    if (!fs.existsSync(uit)) return;
    const kb = Math.round(fs.statSync(uit).size / 1024);
    check(kb < 250, `I · ${d.uit} blijft klein genoeg om te laden`, kb + ' kB');
    check(kb > 3, `I · ${d.uit} is geen lege plaatshouder`, kb + ' kB');
  });

  /* Alles wat de app óphaalt: elke src=, href= en url() in index.html, plus de
     iconen uit het manifest en de vooraf-lijst van de service worker. Op de
     áánvraag kijken en niet op het voorkomen van de tekst, want het pad van een
     meester mag best in een opmerking of in de studio-uitleg staan -- alleen niet
     in een regel die hem binnenhaalt. */
  const gevraagd = [
    ...[...runtime.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g)].map(m => m[1]),
    ...[...runtime.matchAll(/url\(\s*["']?([^"')]+)/g)].map(m => m[1]),
    ...[...lees('sw.js').match(/const ASSETS = \[([^\]]*)\]/)[1]
         .split(',').map(x => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)],
    ...[...(lees('sw.js').match(/const EERSTE_BEELD = \[([^\]]*)\]/) || [, ''])[1]
         .split(',').map(x => x.trim().replace(/^['"]|['"]$/g, '').replace(/^\.\//, '')).filter(Boolean)],
  ];
  const meesters = gevraagd.filter(u => u.includes('branding/source'));
  check(!meesters.length, 'I · geen enkele meester wordt door de app opgehaald', meesters.join(', '));

  /* En wat de app wél ophaalt bestaat. Een spelogo dat 404't laat het startscherm
     met een lege regel achter waar de naam van het spel hoort te staan. */
  const genoemd = [...new Set(gevraagd.filter(u => u.startsWith('assets/branding/')))];
  check(genoemd.length > 0, 'I · de app haalt tenminste één merkbestand op', genoemd.join(', '));
  genoemd.forEach(f => check(fs.existsSync(path.join(WORTEL, f)),
    `I · ${f} staat ook echt op schijf`, f));

  /* Het manifest-icoon: één maskeerbaar en minstens één gewoon. Een icoon dat
     álletwee is (purpose "any maskable") wordt op een Android-launcher bijgesneden
     én in een browsertab ongesneden getoond -- één van die twee is dan fout. */
  const man = JSON.parse(lees('manifest.json'));
  const maskeer = man.icons.filter(i => (i.purpose || '').split(/\s+/).includes('maskable'));
  const gewoon = man.icons.filter(i => (i.purpose || 'any').split(/\s+/).includes('any'));
  check(maskeer.length === 1, 'I · het manifest heeft precies één maskeerbaar icoon',
    maskeer.map(i => i.src).join(', '));
  check(gewoon.length >= 1 && !gewoon.some(i => maskeer.includes(i)),
    'I · en de gewone iconen zijn andere bestanden', gewoon.map(i => i.src).join(', '));
  check(man.icons.some(i => i.sizes === '192x192') && man.icons.some(i => i.sizes === '512x512'),
    'I · met 192 en 512 erbij', man.icons.map(i => i.sizes).join(', '));
  /* Het favicon en het iOS-icoon wijzen naar een bestand dat er is. iOS kijkt niet
     in het manifest, dus die regel is de enige die daar iets over zegt. */
  [...bron.matchAll(/<link rel="(?:apple-touch-)?icon" href="([^"]+)"/g)].forEach(m =>
    check(fs.existsSync(path.join(WORTEL, m[1])), `I · ${m[1]} uit de <head> bestaat`, m[1]));
});

/* ================= J · Op het beginscherm =================
   Het installeren is van de browser. Chrome stelt het soms zelf voor, ook bij een
   eerste bezoek, en dat voorstel hoort er onaangeroerd te blijven: wie op
   beforeinstallprompt preventDefault zet (het gewone patroon), zet het stil. De
   app bewaart het event alleen, zodat de knop "Installeren" in het blad van
   "Speel als app" hetzelfde venster kan openen. Verder uitleg: een kaart in
   Beheer, en het knopje linksboven op de sterrenkeuze met zijn blad -- per soort
   browser de juiste zin, en weg zodra het spel als app draait.
   Zie "= Op het beginscherm" en "= Speel als app". */
zaak('J', () => {
  const lees = f => fs.readFileSync(path.join(WORTEL, f), 'utf8');
  const bron = process.env.RP_INDEX ? fs.readFileSync(path.resolve(process.env.RP_INDEX), 'utf8')
    : lees('index.html');
  const alles = bron + lees('sw.js');
  // Op de code kijken en niet op het woord: de uitleg mag het event best noemen.
  // Eén luisteraar, en die doet precies één ding: het event bewaren. Komt er ooit
  // iets bij (preventDefault, of meteen prompt()), dan valt deze regel om.
  const luisteraars = [...alles.matchAll(/^.*addEventListener\(\s*['"]beforeinstallprompt.*$/gm)].map(m => m[0].trim());
  check(luisteraars.length === 1 && luisteraars[0] === "addEventListener('beforeinstallprompt', e => { installVoorstel = e; });",
    'J · één luisteraar op beforeinstallprompt, en die bewaart het event alleen', luisteraars.join(' | '));
  check(!/onbeforeinstallprompt/.test(alles) && !/installVoorstel\.preventDefault/.test(alles),
    'J · en niemand zet het voorstel van de browser stil', '');
  check((alles.match(/\.prompt\(\s*\)/g) || []).length === 1,
    'J · het voorstel wordt op één plek opgevraagd: de knop Installeren in het blad', '');

  const vers = () => {
    const a = laadApp();
    a.run(`db.profiles.p1 = defaultProfile('Anna', 'dress_roze'); db.profiles.p1.order = 0; save();`);
    return a;
  };
  const html = (a, ua, extra) => {
    a.run(`navigator = Object.assign({ userAgent: ${JSON.stringify(ua)}, maxTouchPoints: 0 }, ${JSON.stringify(extra || {})});`);
    // de uitleg zoals het blad "Als app" hem toont; leeg waar er niets uit te
    // leggen valt (in de app zelf, of net geïnstalleerd). Het merkteken vooraan
    // staat voor "hier wordt uitgelegd".
    return a.run(`(beginschermNetErop || speeltAlsApp()) ? '' : 'set-beginscherm ' + beginschermUitleg(beginschermSoort(), true).join(' ')`);
  };
  // het overzicht van het ouderdeel: daar is het een rij die het blad opent
  const overzicht = (a, ua, extra) => { html(a, ua, extra); return a.run('appWideCardsHtml()'); };
  const UA = {
    android: 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
    ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
    iosChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1',
    iosInApp: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]',
    macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
    desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0',
    firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:143.0) Gecko/20100101 Firefox/143.0',
    firefoxOud: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0',
    firefoxMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:144.0) Gecko/20100101 Firefox/144.0',
    firefoxAndroid: 'Mozilla/5.0 (Android 16; Mobile; rv:144.0) Gecko/144.0 Firefox/144.0',
    firefoxIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/144.0 Mobile/15E148 Safari/605.1.15',
    samsung: 'Mozilla/5.0 (Linux; Android 16; SM-S931B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36',
    androidWebView: 'Mozilla/5.0 (Linux; Android 16; Pixel 10; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36',
  };

  // De indeling per browser.
  const a = vers();
  const soort = (ua, extra) => a.run(`beginschermSoort(${JSON.stringify(Object.assign({ userAgent: ua, maxTouchPoints: 0 }, extra || {}))})`);
  [
    ['android', UA.android, 'android'], ['iphone', UA.iphone, 'ios'],
    ['ipad (als Mac, met aanraken)', UA.ipad, 'ios', { maxTouchPoints: 5 }],
    ['een echte Mac met Safari', UA.macSafari, 'anders'],
    ['Chrome op iOS', UA.iosChrome, 'ios-chrome'], ['Firefox op iOS', UA.firefoxIos, 'ios-firefox'],
    ['Facebook op iOS', UA.iosInApp, 'ios-elders'],
    ['Firefox op Android', UA.firefoxAndroid, 'firefox-android'],
    ['Firefox op een Mac', UA.firefoxMac, 'geen'], ['Firefox 140 op Windows', UA.firefoxOud, 'geen'],
    ['Chrome op een computer', UA.desktop, 'desktop'], ['Edge', UA.edge, 'desktop'],
    ['Firefox 143 op Windows', UA.firefox, 'firefox-windows'], ['Samsung Internet', UA.samsung, 'anders'],
    ['een ingebouwde browser op Android', UA.androidWebView, 'inapp'],
  ].forEach(([naam, ua, wil, extra]) => {
    const is = soort(ua, extra);
    check(is === wil, `J · ${naam} krijgt de uitleg voor '${wil}'`, is);
  });

  // Op het overzicht: één kaart met rijen -- Geluid, de back-up, en als laatste
  // "Als app" (die verdwijnt als het spel geïnstalleerd is; dan schuift er niets).
  const ov = overzicht(a, UA.android);
  const geluid = ov.indexOf('id="set-sound"'), back = ov.indexOf('id="set-backup"'), rij = ov.indexOf('id="set-alsapp"');
  check(geluid > -1 && back > geluid && rij > back, 'J · overzicht: Geluid, dan de back-up, dan Als app', `${geluid} / ${back} / ${rij}`);
  check(!ov.includes('<h2>Back-up</h2>') && !ov.includes('id="set-export"'), 'J · overzicht: de back-up is een rij, geen kaart met knoppen', '');
  check(!ov.includes('set-beginscherm'), 'J · overzicht: de uitleg staat in het blad, niet in een kaart', '');
  // Zonder sterren is het hetzelfde overzicht: geen eigen uitlegkaart meer, wel de rij.
  a.run('db.profiles = {}');
  const leegOv = a.run('overzichtHtml()');
  check(!leegOv.includes('set-beginscherm') && leegOv.includes('id="set-alsapp"'),
    'J · zonder sterren: hetzelfde overzicht, met de rij Als app en zonder uitlegkaart', '');
  a.run(`db.profiles.p1 = defaultProfile('Anna', 'dress_roze'); db.profiles.p1.order = 0;`);
  const and = html(a, UA.android), kaart = 0;

  // Per soort de juiste zin.
  check(and.includes('Chrome stelt soms zelf voor') && and.includes('Geen voorstel gezien? Tik op ⋮ en kies ‘App installeren’ of ‘Toevoegen aan startscherm’.'),
    'J · Android: het voorstel van Chrome, en anders het ⋮-menu', and.slice(kaart));
  const ios = html(a, UA.iphone);
  check(ios.includes('Tik in Safari op Deel en kies ‘Zet op beginscherm’.'), 'J · iPhone: Deel → Zet op beginscherm', ios.slice(kaart));
  check(ios.includes('Heb je al gespeeld in Safari? Maak dan hierboven eerst een back-up.'),
    'J · iPhone: met sterren komt de back-upwaarschuwing erbij', ios.slice(kaart));
  a.run(`navigator = { userAgent: ${JSON.stringify(UA.iphone)}, maxTouchPoints: 5 };`);
  check(!a.run('beginschermUitleg(beginschermSoort(), false).join(" ")').includes('Heb je al gespeeld'),
    'J · zonder sterren valt er niets te redden, en blijft de waarschuwing weg', '');
  check(html(a, UA.ipad, { maxTouchPoints: 5 }).includes('Tik in Safari op Deel'), 'J · een iPad die zich als Mac voordoet krijgt de iPad-uitleg', '');
  check(html(a, UA.iosInApp).includes('Open deze pagina in Safari'), 'J · iOS buiten Safari: eerst naar Safari', '');
  check(html(a, UA.desktop).includes('installeer-icoon in de adresbalk'), 'J · computer: het icoon in de adresbalk', '');
  check(html(a, UA.androidWebView).includes('Open hem in Chrome'), 'J · ingebouwde browser: open hem in Chrome', '');
  check(html(a, UA.samsung).includes('Open de pagina dan in Chrome'), 'J · de rest: het menu, en anders Chrome', '');
  // Firefox: nergens "open in Chrome" -- daar blijven de sterren achter.
  [UA.firefox, UA.firefoxAndroid, UA.firefoxIos].forEach(ua => {
    check(!html(a, ua).includes('Chrome'), 'J · Firefox wordt niet naar Chrome gestuurd', html(a, ua));
  });
  check(html(a, UA.firefoxIos).includes('Heb je al gespeeld in Firefox?'), 'J · Firefox op iOS: met sterren de waarschuwing, want de app begint leeg', '');
  // Waar het niet kan (Firefox op een Mac), is er geen rij en geen knop Als app.
  check(!overzicht(a, UA.firefoxMac).includes('set-alsapp') && !a.run('appKnopTonen()'), 'J · Firefox op een Mac: geen Als app, want het kan er niet', '');
  check(overzicht(a, UA.firefox).includes('set-alsapp'), 'J · Firefox 143 op Windows: wel Als app', '');

  // Draait het spel als app, dan is er niets uit te leggen -- in alle vier de standen.
  ['fullscreen', 'standalone', 'minimal-ui'].forEach(stand => {
    const b = vers();
    b.run(`matchMedia = q => ({ matches: q === '(display-mode: ${stand})' });`);
    check(!html(b, UA.android).includes('set-beginscherm'), `J · weg in display-mode: ${stand}`, '');
    check(!overzicht(b, UA.android).includes('set-alsapp'), `J · ook de rij weg in display-mode: ${stand}`, '');
  });
  const iosApp = vers();
  check(!html(iosApp, UA.iphone, { standalone: true }).includes('set-beginscherm'), 'J · weg met navigator.standalone (iOS)', '');
  check(html(iosApp, UA.iphone, { standalone: false }).includes('set-beginscherm'), 'J · en terug in Safari zelf', '');

  // appinstalled: weg voor de rest van deze sessie, en niets bewaard.
  const c = vers();
  const voor = JSON.stringify(c.opslag());
  html(c, UA.android);
  c.run('beginschermNetErop = true');
  check(!html(c, UA.android).includes('set-beginscherm'), 'J · na appinstalled is de kaart weg in deze sessie', '');
  check(JSON.stringify(c.opslag()) === voor, 'J · de kaart schrijft niets weg (geen sleutel, geen db)', JSON.stringify(c.opslag()));
  check(!/beginscherm|install/i.test(JSON.stringify(c.db)), 'J · en db -- dus de back-up -- weet er niets van', Object.keys(c.db).join(', '));
  const morgen = laadApp({ opslag: c.opslag() });
  check(html(morgen, UA.android).includes('set-beginscherm'), 'J · een nieuwe start vraagt het gewoon weer aan de browser', '');

  /* ---- Het knopje "Als app" ----
     Altijd in de browser, ook bij het eerste bezoek, en er wordt niets geteld of
     bewaard. Weg alleen in de app zelf en net na installeren. */
  const een = laadApp();
  check(een.run('appKnopTonen()') === true, 'J · knopje: al bij het eerste bezoek', '');
  check(!('rekenPopsterren_appknop' in een.opslag()), 'J · knopje: er wordt niets geteld of bewaard', JSON.stringify(een.opslag()));
  const oud = laadApp({ opslag: { rekenPopsterren_appknop: JSON.stringify({ bezoek: 9, nee: 3, rustTot: Date.now() + 1e9 }) } });
  check(oud.run('appKnopTonen()') === true && !('rekenPopsterren_appknop' in oud.opslag()),
    'J · knopje: een oude "Niet nu" houdt het niet meer weg, en de oude sleutel gaat weg', JSON.stringify(oud.opslag()));
  for (const [naam, ua] of [['iPhone', UA.iphone], ['Android', UA.android]]) {
    const t = laadApp();
    t.run(`navigator.userAgent = '${ua}'; db.profiles = { p1: defaultProfile('Noor', 'dress_roze') }`);
    check(t.run('appKnopTonen()') === true, `J · knopje: ${naam}, met een ster, eerste bezoek: ook`, '');
  }
  // Onder ?debug alleen met &appknop: de browsersuites openen de pagina vaak opnieuw.
  check(laadApp({ zoek: '?debug' }).run('appKnopTonen()') === false, 'J · knopje: onder ?debug weg', '');
  check(laadApp({ zoek: '?debug&appknop' }).run('appKnopTonen()') === true, 'J · knopje: onder ?debug&appknop wel', '');
  // In de app, of net geïnstalleerd: nergens een knopje of een menuregel.
  const inApp = laadApp();
  inApp.run(`matchMedia = q => ({ matches: q === '(display-mode: fullscreen)' });`);
  check(inApp.run('appKnopTonen()') === false && inApp.run('appUitlegNodig()') === false,
    'J · knopje: weg als het spel als app draait', '');
  const netErop = laadApp();
  netErop.run('beginschermNetErop = true');
  check(netErop.run('appKnopTonen()') === false, 'J · knopje: weg na appinstalled', '');

  /* ---- Een ophaallink ---- */
  const codeVan = t => a.run(`codeUit(${JSON.stringify(t)})`);
  check(codeVan('https://rekensterren.be/#ophalen=482913') === '482913' && codeVan('Rekensterren: 482 913 · een kwartier geldig') === '482913'
    && codeVan('482913') === '482913' && codeVan('12345') === null && codeVan('') === null && codeVan('1234567') === null,
    'J · Plakken vindt de code in een link, een zin of zes cijfers, en niets in de rest', '');
  check(/#ophalen=482913$/.test(a.run(`ozLinkVan('482913')`)), 'J · de link draagt de code na een hekje', a.run(`ozLinkVan('482913')`));

  /* ---- Het blad ---- */
  const blad = (soort, ipad, sterren, kan, nieuw) => a.run(`appBladInhoud(${JSON.stringify(soort)}, ${ipad}, ${sterren}, ${kan}, ${!!nieuw})`);
  const iph = blad('ios', false, true, false);
  check(iph.html.includes('onderaan') && iph.html.includes('ab-balk') && iph.html.includes('Zet op beginscherm') && !iph.installeer && !iph.html.includes('ab-voordelen'),
    'J · blad iPhone: deelknop onderaan, met de nagetekende werkbalk', iph.html);
  // Safari 26: Deel zit achter ···, dus de smalle balk en niet de oude werkbalk.
  const iph26 = blad('ios', false, false, false, true);
  check(iph26.html.includes('···') && iph26.html.includes('ab-balk26') && !iph26.html.includes('"ab-balk"') && iph26.html.includes('Zet op beginscherm'),
    'J · blad iPhone, Safari 26: eerst ···, met de smalle balk', iph26.html);
  check(!blad('ios', true, false, false, true).html.includes('ab-balk26'), 'J · blad iPad, Safari 26: gewoon Deel rechtsboven', '');
  const s26 = ua => a.run(`isSafari26(${JSON.stringify({ userAgent: ua })})`);
  check(s26(UA.iphone.replace('Version/18.5', 'Version/26.0')) && !s26(UA.iphone) && !s26(UA.android),
    'J · Safari 26 wordt herkend aan Version/26 (het systeem staat bevroren op 18_x)', '');
  check(iph.html.includes('Maak eerst een back-up') && !iph.meenemen, 'J · blad iPhone: met sterren, zonder overzetten (file://), de back-upnoot', '');
  check(!blad('ios', false, false, false).html.includes('back-up'), 'J · blad iPhone: zonder sterren geen back-upnoot', '');
  const ipd = blad('ios', true, false, false);
  check(ipd.html.includes('rechtsboven') && !ipd.html.includes('ab-balk'), 'J · blad iPad: deelknop rechtsboven, zonder werkbalk', ipd.html);
  check(blad('android', false, true, true).installeer === true, 'J · blad Android: met voorstel van Chrome een knop Installeren', '');
  const andZonder = blad('android', false, true, false);
  check(!andZonder.installeer && andZonder.html.includes('⋮') && andZonder.html.includes('App installeren') && andZonder.html.includes('ab-nr'),
    'J · blad Android: zonder voorstel genummerde stappen via ⋮', andZonder.html);
  const inap = blad('inapp', false, true, false);
  check(inap.kopieer && /Chrome/.test(inap.html) && blad('ios-elders', false, true, false).kopieer && /Safari/.test(blad('ios-elders', false, true, false).html),
    'J · blad in WhatsApp en co: Kopieer link, naar Chrome (Android) of Safari (iOS)', inap.html);
  check(!blad('anders', false, true, true).installeer, 'J · blad: Installeren alleen in Chrome op Android', '');
  const fxa = blad('firefox-android', false, true, false);
  check(fxa.html.includes('⋮') && fxa.html.includes('Meer') && fxa.html.includes('Toevoegen aan startscherm') && fxa.html.includes('ab-nr') && !fxa.kopieer && !fxa.installeer,
    'J · blad Firefox Android: ⋮ › Meer › Toevoegen aan startscherm, genummerd', fxa.html);
  const fxi = blad('ios-firefox', false, false, false, true);
  check(fxi.html.includes('Tik in Firefox op') && fxi.html.includes('Zet op beginscherm') && !fxi.html.includes('···') && !fxi.kopieer,
    'J · blad Firefox iOS: Deel in Firefox zelf, niet eerst naar Safari', fxi.html);
  check(blad('ios-chrome', false, false, false).html.includes('Tik in Chrome op'), 'J · blad Chrome iOS: Deel in Chrome zelf', '');
  const fxw = blad('firefox-windows', false, true, false);
  check(fxw.html.includes('adresbalk') && !fxw.html.includes('Chrome'), 'J · blad Firefox Windows: het knopje in de adresbalk, zonder Chrome', fxw.html);
  check(isIpadVan(a, UA.ipad, 5) && !isIpadVan(a, UA.iphone, 5) && !isIpadVan(a, UA.macSafari, 0),
    'J · een iPad wordt herkend, ook als hij zich als Mac voordoet', '');
});
function isIpadVan(a, ua, punten) {
  return a.run(`isIpad(${JSON.stringify({ userAgent: ua, maxTouchPoints: punten })})`);
}

/* ================= K · De studiokeuring =================
   De wereldstudio kijkt de werelden na met wereldControle (in src/20-gegevens.js), en
   noemt een punt "blokkeert" als een kind er nu last van heeft. Precies die
   punten horen deze keuring te laten omvallen, en niets anders -- anders zegt de
   studio "in orde" en valt het vastleggen daarna om, of andersom.

   Hiervoor stonden de regels twee keer: in de studio en in de zaken hierboven, en
   ze liepen uiteen. De studio noemde "geen beloning" een opmerking terwijl zaak C
   erop omviel; je merkte het pas bij het vastleggen, na minuten testen. Nu is dit
   de brug: dezelfde functie, dezelfde bestandslijst als de studio krijgt. */
zaak('K', () => {
  const { assetsOpSchijf } = require('./werelden');
  const punten = app.wereldControle(assetsOpSchijf('assets'));
  const blok = punten.filter(p => p.blokkeert);
  check(blok.length === 0, 'K · niets wat de studio blokkerend noemt',
    blok.map(p => p.w + ': ' + p.t).join(' | '));
  check(punten.every(p => p.ernst === 'fout' || !p.blokkeert),
    'K · alleen een fout kan blokkeren', JSON.stringify(punten.filter(p => p.ernst !== 'fout' && p.blokkeert)));

  /* En de brug draagt ook: een echte fout in een uitgebrachte wereld blokkeert,
     dezelfde fout in een wereld die nog dicht is niet. Zonder deze drie zou
     "niets blokkeert" ook waar zijn als er niet gekeken werd.

     Op de eerste wereld (die is altijd open) en op een proefwereld achteraan die
     dicht is -- niet op "de laatste wereld", want staat daar al een wereld die
     nog niet uitgebracht is, dan meet je iets anders. */
  const proef = laadApp();
  proef.run("WORLDS.push({ id: 'proef', name: 'Proefwereld', icon: '🧪', levels: 8, released: false });"
    + 'rebuildWorldStarts(); rebuildWorldBadges();');
  const dicht = proef.wereldControle({}).filter(p => /Proefwereld/.test(p.w));
  check(dicht.some(p => p.waar === 'beloning' && p.ernst === 'fout' && !p.blokkeert),
    'K · een dichte wereld zonder schat: nog te doen, blokkeert niet', JSON.stringify(dicht));
  check(!dicht.some(p => p.blokkeert), 'K · en een dichte wereld achteraan blokkeert niets', JSON.stringify(dicht));
  const schat = proef.WORLDS[0].beloning;
  proef.run('delete WORLDS[0].beloning;');
  check(proef.wereldControle({}).some(p => p.waar === 'beloning' && p.blokkeert && p.w.indexOf(proef.WORLDS[0].name) >= 0),
    'K · een uitgebrachte wereld zonder schat: dat blokkeert', 'niet gezien');
  proef.run("WORLDS[0].beloning = 'pet_poes';");
  check(proef.wereldControle({}).some(p => /winkel/.test(p.t) && p.blokkeert),
    'K · een winkelspulletje als schat blokkeert', 'niet gezien');
  proef.run('WORLDS[0].beloning = ' + JSON.stringify(schat) + ';');
  // een wereld die kinderen al spelen weer dichtzetten
  proef.run('WORLDS[1].released = false; rebuildWorldStarts();');
  check(proef.wereldControle({}).some(p => /al uitgebracht/.test(p.t) && p.blokkeert),
    'K · een uitgebrachte wereld weer dichtzetten blokkeert', 'niet gezien');
  proef.run('delete WORLDS[1].released; rebuildWorldStarts();');
  /* Geen eigen haltes: de standaardslinger zet halte 1 onder de terugknop van een
     kleine telefoon. In een dichte wereld mag dat (hij is speelbaar, en zo maakt de
     studio er een), maar uitbrengen niet -- anders valt pas Publiceren erover. */
  check(dicht.some(p => p.waar === 'haltes' && /eigen haltes/.test(p.t) && !p.blokkeert),
    'K · een dichte wereld zonder eigen haltes: nog te doen, blokkeert niet', JSON.stringify(dicht));
  const haltes = proef.run('JSON.stringify({ n: WORLDS[0].nodes, c: WORLDS[0].curve })');
  proef.run('delete WORLDS[0].nodes; delete WORLDS[0].curve;');
  check(proef.wereldControle({}).some(p => p.waar === 'haltes' && /eigen haltes/.test(p.t) && p.blokkeert
    && p.w.indexOf(proef.WORLDS[0].name) >= 0),
    'K · een uitgebrachte wereld zonder eigen haltes: dat blokkeert', 'niet gezien');
  proef.run('(() => { const h = ' + haltes + '; WORLDS[0].nodes = h.n; WORLDS[0].curve = h.c; })();');
});

/* ================= L · De getekende schat =================
   Een wereldschat uit de studio staat als SVG-tekst bij zijn wereld (w.schat), en
   rebuildWereldschatten() maakt er een spulletje van. Die tekst belandt
   letterlijk in het scriptblok van index.html -- dus de regels van schatFouten
   zijn niet alleen smaak: een scripttag erin en test/app.js knipt het blok op de
   verkeerde plek (CLAUDE.md, regel 1). */
zaak('L', () => {
  const goed = { naam: "Regenboog's kroon", emoji: '🌈', view: '70 10 60 46',
    svg: '<g transform="translate(1 2) scale(0.5)"><path d="M0 0 L10 10 Z" fill="#fff" stroke="#000"/>'
      + '<circle cx="5" cy="5" r="3"/><text x="1" y="2" font-size="9" fill="#ffd54f">★</text></g>' };
  check(app.schatFouten(goed).length === 0, 'L · een nette schat gaat door', JSON.stringify(app.schatFouten(goed)));
  const met = (veld, waarde) => Object.assign({}, goed, { [veld]: waarde });
  [
    ['een scripttag', met('svg', '<g/><script>alert(1)</script>')],
    ['een afsluitende scripttag', met('svg', '<g/></script>')],
    ['een plaatje', met('svg', '<g><image href="x.png"/></g>')],
    ['een url()', met('svg', '<g><path fill="url(#v)" d="M0 0"/></g>')],
    ['een onload', met('svg', '<g onload="x()"><path d="M0 0"/></g>')],
    ['een klasse', met('svg', '<g class="a"><path d="M0 0"/></g>')],
    ['een stijl', met('svg', '<g style="fill:red"><path d="M0 0"/></g>')],
    ['een entiteit', met('svg', '<g><text>&lt;</text></g>')],
    ['een onbekend element', met('svg', '<g><foo/></g>')],
    ['geen vorm vooraan', met('svg', 'tekst<g/>')],
    ['geen naam', met('naam', ' ')],
    ['geen emoji', met('emoji', '')],
    ['een rare uitsnede', met('view', '0 0 abc')],
    ['een te grote tekening', met('svg', '<g>' + '<path d="M0 0"/>'.repeat(900) + '</g>')],
  ].forEach(([wat, s]) => check(app.schatFouten(s).length > 0, 'L · ' + wat + ' wordt tegengehouden', s.svg && s.svg.slice(0, 60)));
  // elke vorm uit SCHAT_VORMEN mag vooraan staan -- dezelfde lijst als beloning.test.js I
  const vooraan = app.SCHAT_VORMEN.filter(v => app.schatFouten(met('svg', '<' + v + ' fill="#fff"/>')).length);
  check(!vooraan.length && app.SCHAT_VORMEN.every(v => app.SCHAT_ELEMENTEN.includes(v)),
    'L · een tekening mag met elke vorm uit SCHAT_VORMEN beginnen', vooraan.join());

  /* De maat, zonder browser (schatMaatFouten): uit de uitsnede. Naast de zes
     handgeschreven schatten -- die zelf allemaal een leesbare uitsnede hebben. */
  const anderen = app.schatUitsneden(null);
  check(anderen.length === app.WORLDS.filter(w => w.beloning).length && anderen.every(v => v[2] > 0 && v[3] > 0),
    'L · elke schat heeft een uitsnede om aan te meten', JSON.stringify(anderen));
  check(app.schatMaatFouten(goed, anderen).length === 0, 'L · de nette schat past in de familie',
    JSON.stringify(app.schatMaatFouten(goed, anderen)));
  [
    ['onder de nek', '70 60 60 46'],               // onderrand 104
    ['boven de pop uit', '70 -30 60 46'],
    ['twee keer zo hoog', '70 5 60 110'],
    ['veel te plat', '70 40 60 12'],
    ['drie keer zo breed', '0 10 200 46'],
  ].forEach(([wat, view]) => check(app.schatMaatFouten(met('view', view), anderen).length > 0,
    'L · een schat ' + wat + ' wordt tegengehouden', view));

  // bij een wereld: een spulletje, prijsloos, van die wereld, en dus niet te koop
  const proef = laadApp();
  // Een naam die geen echte wereld ooit krijgt. Hier stond Regenboogwereld -- het
  // voorbeeld uit de docs -- en wie de echte zevende zo noemde, zag deze zaak
  // omvallen op een dubbel id in plaats van op iets wat er mis was.
  proef.run("WORLDS.push({ id: 'schattest', name: 'Schattestwereld', icon: '🌈', levels: 8, released: false,"
    + " beloning: 'acc_wereld_schattest', schat: " + JSON.stringify(goed) + " });"
    + ' rebuildWorldStarts(); rebuildWorldBadges(); rebuildWereldschatten();');
  const it = proef.item('acc_wereld_schattest');
  check(!!it && it.uitWereld === 'schattest' && it.price === undefined && it.cat === 'acc',
    'L · de schat wordt een spulletje van zijn wereld, zonder prijs', JSON.stringify(it && { id: it.id, cat: it.cat, price: it.price }));
  check(!!it && it.draw('meisje', 1) === goed.svg && it.thumb('meisje').indexOf('<svg viewBox="70 10 60 46"') === 0,
    'L · met de tekening op de pop en de uitsnede in het miniatuur', it ? it.thumb('meisje').slice(0, 60) : 'geen');
  check(proef.isBeloning('acc_wereld_schattest'), 'L · en hij staat dus niet in de winkel', 'wel');
  check(!proef.wereldControle({}).some(p => p.blokkeert), 'L · een nette schat blokkeert niets',
    JSON.stringify(proef.wereldControle({}).filter(p => p.blokkeert)));
  const blok = require('./werelden').blokTerug(proef);
  check(blok.ok && /schat: \{/.test(blok.bron) && blok.bron.indexOf('<' + 'script') < 0,
    "L · het blok geeft hem letterlijk terug (ook een ' in de naam), zonder scripttag", blok.tekst);
  // een kapotte schat: blokkeert, en komt niet in ITEMS
  proef.run("WORLDS[WORLDS.length - 1].schat.svg = '<g/><script>x</script>'; rebuildWereldschatten();");
  check(!proef.item('acc_wereld_schattest') && proef.wereldControle({}).some(p => p.blokkeert && p.waar === 'beloning'),
    'L · een kapotte schat blokkeert en komt niet in het spel', 'toch');
  // ...en de maat telt mee in wereldControle, dus ook in npm run check en Opslaan
  proef.run("WORLDS[WORLDS.length - 1].schat = " + JSON.stringify(Object.assign({}, goed, { view: '70 60 60 46' })) + '; rebuildWereldschatten();');
  check(proef.wereldControle({}).some(p => p.blokkeert && p.waar === 'beloning' && /nek/.test(p.t)),
    'L · een schat onder de nek blokkeert, zonder browser', 'niet gezien');
  // een schat die een handgemaakt id wil: blokkeert, de handgemaakte wint
  proef.run("WORLDS[WORLDS.length - 1].schat = " + JSON.stringify(goed) + ";"
    + " WORLDS[WORLDS.length - 1].beloning = 'acc_kroon'; rebuildWereldschatten();");
  check(proef.item('acc_kroon') && !proef.item('acc_kroon').uitWereld
    && proef.wereldControle({}).some(p => p.blokkeert && /al van een ander spulletje/.test(p.t)),
    'L · een schat met het id van een bestaand spulletje blokkeert', 'niet gezien');
  // en via het concept, zoals in de studio
  const K = app.WORLD_DRAFT_KEY;
  const concept = JSON.parse(JSON.stringify(app.WORLDS)).concat([{ id: 'schattest', name: 'Schattestwereld', icon: '🌈',
    levels: 8, released: false, beloning: 'acc_wereld_schattest', schat: goed }]);
  const viaConcept = laadApp({ opslag: { [K]: JSON.stringify(concept), [K + '_basis']: JSON.stringify(app.WORLDS) } });
  viaConcept.loadWorldDraft();
  check(!!viaConcept.item('acc_wereld_schattest'), 'L · een schat uit het concept staat meteen in ITEMS', 'niet');
});

/* ================= M · De over-pagina ================= */
zaak('M', () => {
  const over = fs.readFileSync(path.join(WORTEL, 'over/index.html'), 'utf8');
  // Alles wat de pagina zelf ophaalt of aanwijst, relatief: een ontbrekend beeld
  // of een dode terugknop geeft geen fout, alleen een gat.
  // (ook de data-staand-*: die zet het scriptje op een telefoon in de plaats)
  const refs = [...over.matchAll(/(?:src|href|poster|data-staand-[a-z]+)="([^"]+)"/g)].map(m => m[1])
    .filter(r => !/^(https?:|mailto:|#|data:)/.test(r));
  check(refs.length >= 8, 'M · de pagina wijst naar zijn eigen bestanden', refs.join(', '));
  const weg = refs.filter(r => !fs.existsSync(path.join(WORTEL, 'over', r.split(/[?#]/)[0])));
  check(!weg.length, 'M · en die bestaan allemaal', weg.join(', '));
  check(/href="\.\.\/index\.html"/.test(over), 'M · er is een weg terug naar het spel', '');
  check(/<video\b[^>]*preload="none"/.test(over), 'M · het filmpje laadt pas bij afspelen (preload="none")', '');
  const og = (over.match(/property="og:image" content="([^"]+)"/) || [])[1] || '';
  check(og.startsWith('https://') && fs.existsSync(path.join(WORTEL, 'over', path.basename(og))),
    'M · het deelbeeld is een volledig adres, en het bestand ligt klaar', og);
  // de kaart in het ouderdeel wijst naar dezelfde pagina
  const bron = process.env.RP_INDEX ? fs.readFileSync(path.resolve(process.env.RP_INDEX), 'utf8')
    : fs.readFileSync(path.join(WORTEL, 'index.html'), 'utf8');
  check(bron.includes('href="over/index.html?van=ouders"'), 'M · het ouderdeel linkt naar over/ (met ?van=ouders: dan staat daar Terug)', '');
  // In hetzelfde venster: een nieuw venster (target="_blank") gooit je in de
  // geïnstalleerde app uit de app, de browser in.
  const overLink = (bron.match(/<a [^>]*id="set-over"[^>]*>/) || [''])[0];
  check(overLink && !/target=/.test(overLink), 'M · en die link blijft in de app (geen target)', overLink);
  // En de stille regel op het lege beginscherm: dezelfde pagina, ook in hetzelfde venster.
  const hintLink = (bron.match(/<a [^>]*id="over-hint"[^>]*>/) || [''])[0];
  check(/href="over\/index\.html\?van=start"/.test(hintLink) && !/target=/.test(hintLink),
    'M · het lege beginscherm linkt ook naar over/, zonder target', hintLink);
  check(/onclick="naarOver\(event\)"/.test(hintLink), 'M · en gebruikt dezelfde handler (bewaren, en zonder net een melding)', hintLink);
  const sw = fs.readFileSync(path.join(WORTEL, 'sw.js'), 'utf8');
  check(/\.mp4\$/.test(sw), 'M · sw.js laat filmpjes buiten de voorraad', '');
  check(sw.includes('(over|promo)'), 'M · en over/ en promo/ helemaal: de voorraad van het spel blijft van het spel', '');
  // Wat de pagina afspeelt is de webversie. Een scherpe -hoog-versie van 7 MB of
  // meer die per ongeluk op de plek van de webversie belandt, merk je anders pas
  // aan de telefoondata van een ouder.
  ['rekensterren-promo.mp4', 'rekensterren-promo-staand.mp4'].forEach(f => {
    const mb = fs.statSync(path.join(WORTEL, 'promo', f)).size / 1e6;
    check(mb <= 4.5, `M · ${f} is de lichte webversie (≤ 4,5 MB)`, `${mb.toFixed(1)} MB`);
  });
});

/* ================= N · Mediaregels in twee talen ================= */
/* Een paar keer moet JavaScript weten wat het stijlblad al besliste: hangt de
   lade naast haar (LADE_NAAST), heeft een wereld een onscherpe rand
   (BREED_PODIUM)? Dat staat dan twee keer, als @media en als matchMedia. Past
   iemand de ene aan en de andere niet, dan breekt er niets hoorbaar: de balk
   staat alleen in de verkeerde kolom, of een vlucht krijgt een rand die er op het
   scherm niet is. Daarom: elke naam hier staat letterlijk als @media in het
   gebouwde stijlblad. DOCK_LAAG hoort er niet bij -- die regel heeft het
   stijlblad niet, alleen het script meet ermee. */
zaak('N', () => {
  const html = fs.readFileSync(path.join(WORTEL, 'index.html'), 'utf8');
  const stijl = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
  for (const naam of ['BREED_PODIUM', 'LADE_NAAST']) {
    const m = html.match(new RegExp(`const ${naam} = '([^']+)'`));
    check(!!m, `N · ${naam} staat nog in het script`, '');
    if (m) check(stijl.includes('@media ' + m[1] + ' {'), `N · ${naam} staat letterlijk zo als @media in het stijlblad`, m[1]);
  }
});

/* ================= O · De schermwissel ================= */
/* Twee flitsen bij het wisselen van tabblad op een bureaublad, allebei in de
   kleedkamer, en allebei zonder dat er iets brak:
   - de opmaak hing aan #screen-dress.active, en show() haalt .active weg op het
     moment dat het scherm nog 140ms wegvalt -- dan klapte het rek tijdens het
     wegdoven terug naar de telefoonopmaak (zie "Hoe een scherm eruitziet" bij
     .wegvallend in 50-zaal);
   - de lucht van de schil werd na elke opkomst opnieuw geschilderd, en dat lukte
     op een groot venster niet in één beeldje (zie .app-sfeer::before in 20-schil).
   Beide zijn een regel in het stijlblad; hier staan ze als regel vast. */
zaak('O', () => {
  const html = fs.readFileSync(path.join(WORTEL, 'index.html'), 'utf8');
  const stijl = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>'));
  // :has(#screen-x.active) gaat over iets búiten het scherm (de navigatie), en
  // dat mag wel: dat verdwijnt ook echt met de tik.
  const zonderHas = stijl.replace(/:has\([^()]*\)/g, '');
  const kaal = zonderHas.match(/#screen-[\w-]+\.active\b[^{,]*/g) || [];
  check(kaal.length === 0, 'O · niets hangt per scherm aan .active alleen (schrijf :is(.active, .wegvallend))',
    kaal.join(' | '));
  for (const sel of ['.app-sfeer::before', '.screen.gebruik.app-sfeer::after']) {
    const m = stijl.match(new RegExp('(?:^|})\\s*' + sel.replace(/[.]/g, '\\.') + '\\s*\\{([^}]*)\\}'));
    check(!!m && /will-change:\s*transform/.test(m[1]), `O · ${sel} ligt op een eigen vel (will-change: transform)`,
      m ? m[1].slice(0, 80) : 'regel niet gevonden');
  }
  check(!/::(?:before|after)[^{]*\{[^}]*will-change:\s*auto/.test(stijl), 'O · en geen latere regel zet dat weer uit', '');
  // De derde: een schuifbalkgoot op een scherm liet tijdens de wissel aan beide
  // randen de kale gloed van <body> zien (zie .screen.lijst in 10-basis). De
  // browsermeting staat in onderrand zaak K; dit is de regel zelf.
  check(!/scrollbar-gutter/.test(stijl), 'O · geen scrollbar-gutter in het stijlblad', '');
  // in de schuifregel (= Schuiven in 10-basis), waar elk schuifvak in staat
  const lijst = stijl.match(/(?:^|})\s*\.screen\.lijst,[^{]*\{([^}]*)\}/);
  check(!!lijst && /scrollbar-width:\s*none/.test(lijst[1]) && /\.screen\.lijst::-webkit-scrollbar[^{]*\{\s*display:\s*none/.test(stijl),
    'O · een scherm dat schuift heeft geen eigen schuifbalk (en dus geen goot)', lijst ? lijst[1].slice(0, 120) : 'regel niet gevonden');
});

zaak('P', () => {
  const html = fs.readFileSync(path.join(WORTEL, 'index.html'), 'utf8');
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  const stijl = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>'));
  const vensters = [...html.matchAll(/class="modal-bg"[^>]*id="([\w-]+)"|id="([\w-]+)"[^>]*class="modal-bg"/g)].map(m => m[1] || m[2]);
  check(vensters.length >= 2, 'P · de vensters gevonden', vensters.join(','));
  for (const id of vensters) {
    const kaal = script.match(new RegExp(`(?:\\$\\('${id}'\\)|getElementById\\('${id}'\\))\\.classList\\.(?:remove\\('open'|toggle\\('open')`, 'g')) || [];
    check(!kaal.length, `P · #${id} gaat alleen dicht via modalDicht (schild tegen een dubbeltik)`, kaal.join(' | '));
  }
  check(/\.modal-bg\.schild:not\(\.open\)\s*\{[^}]*display:\s*block/.test(stijl), 'P · het schild ligt er echt (.modal-bg.schild in het stijlblad)', '');
});

/* Q · DE KLEURWACHT. Paars kwam er telkens bij met een nieuw scherm: een
   tweede, rodere paarse familie in het ouderdeel, de plaatjesthema's met hun
   eigen inkt, en tientallen bijna-zwarten die niemand uit elkaar kon houden.
   Dat is opgeruimd naar de tokens in
   00-afspraak.css (de violetfamilie, --nacht-*-rgb, --plaatje-*), en deze zaak
   houdt het zo: buiten 00-afspraak.css staat geen paarse waarde meer, alleen
   var(). Een tekening die echt zijn eigen tinten nodig heeft (een podiumpatroon,
   een geschilderde lucht) zet het commentaar kunst op dezelfde regel.
   En: geen font-weight boven 700. Fredoka houdt op bij 700 en een 900 tekent er
   pixel voor pixel hetzelfde als -- de regel zegt dan iets wat niet gebeurt.
   En de letterladder (§5 van de afspraak): kleine tekst, onder de 17px, krijgt
   een --tx-token en geen eigen getal. Daar liepen losse 10, 12 en 14px-labels
   naast de ladder. Een maat die geen tekst is -- een emoji, een vinkje in een
   rondje, een invoerveld dat op 16px moet blijven tegen de iOS-zoom -- zet het
   commentaar teken op dezelfde regel. Vanaf 17px is het vrij: de spelletters en
   de tekens staan per breekpunt afgeregeld. */
zaak('Q', () => {
  const map = path.join(WORTEL, 'src', 'css');
  const re = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g;
  const paars = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2;
    if (M === m) return false;
    const d = M - m, s = l > .5 ? d / (2 - M - m) : d / (M + m);
    let h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    return s > .15 && h >= 255 && h <= 320 && l > .03 && l < .97;
  };
  const kleur = [], zwaar = [], klein = [];
  let bestanden = 0;
  for (const f of fs.readdirSync(map).filter(f => f.endsWith('.css')).sort()) {
    bestanden++;
    let inC = false;
    fs.readFileSync(path.join(map, f), 'utf8').split('\n').forEach((regel, i) => {
      let code = '', j = 0;
      while (j < regel.length) {
        if (inC) { const e = regel.indexOf('*/', j); if (e < 0) j = regel.length; else { inC = false; j = e + 2; } }
        else { const b = regel.indexOf('/*', j); if (b < 0) { code += regel.slice(j); j = regel.length; } else { code += regel.slice(j, b); inC = true; j = b + 2; } }
      }
      const waar = `${f}:${i + 1}`;
      if (/font-weight:\s*[89]00\b/.test(code)) zwaar.push(waar);
      if (f !== '00-afspraak.css' && !/\/\*\s*teken\s*\*\//.test(regel)) {
        for (const k of code.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) if (+k[1] < 17) klein.push(`${waar} ${k[1]}px`);
      }
      if (f === '00-afspraak.css' || /\/\*\s*kunst\s*\*\//.test(regel)) return;
      let m; re.lastIndex = 0;
      while ((m = re.exec(code))) {
        let r, g, b;
        if (m[1]) { let h = m[1]; if (h.length === 3) h = [...h].map(c => c + c).join(''); [r, g, b] = [0, 2, 4].map(k => parseInt(h.slice(k, k + 2), 16)); }
        else [r, g, b] = [+m[2], +m[3], +m[4]];
        if (paars(r, g, b)) kleur.push(`${waar} ${m[0]}`);
      }
    });
  }
  check(bestanden > 5, 'Q · de stijlbladen in src/css gevonden', String(bestanden));
  check(!kleur.length, 'Q · geen paarse waarde buiten 00-afspraak.css (gebruik een token, of /* kunst */ op een tekening)', kleur.slice(0, 8).join(' | '));
  check(!zwaar.length, 'Q · geen font-weight 800 of 900 (Fredoka houdt op bij 700)', zwaar.join(' | '));
  check(!klein.length, 'Q · kleine tekst staat op de letterladder (--tx-*), of de regel is een teken (/* teken */)', klein.join(' | '));
});

/* Z · DE SCHUIFWACHT. Hoe het einde van een lijst aanvoelt, stond op drie
   plekken (de lijsten, de kaart, de reis) en op een vierde nergens (een blad):
   op Android rekte het ene uit, het andere niet, en een blad schoof aan zijn
   einde het scherm erachter mee. Nu is het één regel (= Schuiven in
   10-basis.css), en deze zaak houdt dat zo: overscroll-behavior staat nergens
   anders, en wie een vak laat schuiven (overflow auto of scroll), zet zijn
   selector in het rijtje van die regel. Zelfde afspraak op de over-pagina,
   die haar eigen stijlblad heeft. In de browser meet schuiven.test.js zaak S
   het na. */
zaak('Z', () => {
  const map = path.join(WORTEL, 'src', 'css');
  const zonderC = t => t.replace(/\/\*[\s\S]*?\*\//g, '');
  const regels = [];
  for (const f of fs.readdirSync(map).filter(f => f.endsWith('.css')).sort()) {
    const css = zonderC(fs.readFileSync(path.join(map, f), 'utf8'));
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
      regels.push({ f, kiezers: m[1].split(',').map(k => k.trim().replace(/\s+/g, ' ')).filter(Boolean), decl: m[2] });
  }
  const gedeeld = regels.filter(r => /overscroll-behavior:\s*none/.test(r.decl) && r.kiezers.includes('.screen.lijst'));
  check(gedeeld.length === 1, 'Z · er is precies één schuifregel (= Schuiven)', `${gedeeld.length} gevonden`);
  const rijtje = new Set(gedeeld.length ? gedeeld[0].kiezers : []);
  const elders = regels.filter(r => /overscroll-behavior/.test(r.decl) && !gedeeld.includes(r)
    && !(r.kiezers.length === 1 && r.kiezers[0] === 'html' && /overscroll-behavior:\s*none/.test(r.decl)));
  check(!elders.length, 'Z · overscroll-behavior staat alleen in de schuifregel',
    elders.map(r => `${r.f}: ${r.kiezers.join(', ')}`).join(' | '));
  const los = [];
  for (const r of regels) {
    if (!/overflow(-[xy])?:\s*(auto|scroll)/.test(r.decl)) continue;
    for (const k of r.kiezers) if (!rijtje.has(k)) los.push(`${r.f}: ${k}`);
  }
  check(!los.length, 'Z · elk schuifvak staat in het rijtje van de schuifregel', los.join(' | '));
  const over = zonderC(fs.readFileSync(path.join(WORTEL, 'over', 'index.html'), 'utf8'));
  check(/html\s*\{[^}]*overscroll-behavior:\s*none/.test(over) && !/overscroll-behavior[-a-z]*:\s*(contain|auto)/.test(over),
    'Z · de over-pagina stopt ook vast (overscroll-behavior: none op html)', '');
});

/* R · DE GEBARENWACHT. Net als de kleuren hadden de bewegingen per scherm hun
   eigen dialect gekregen: negen maten van indrukken, vier keer "ja", drie
   schudjes, twee keer "nog niet", vier ringen. Die staan nu als zes woorden in
   de afspraak ("Gebaren" in 00-afspraak.css), en deze zaak houdt ze daar:
   - een :active die knijpt, knijpt naar --druk-plat. Een indruk die met reden
     afwijkt zet het commentaar uitzondering op dezelfde regel;
   - de gebaren ja, fout, nogNiet en ring staan alleen in de afspraak;
   - de oude dialecten komen niet terug onder hun eigen naam. */
zaak('R', () => {
  const map = path.join(WORTEL, 'src', 'css');
  const OUD = ['goodPop', 'memSnap', 'boughtPop', 'somKlikt', 'shake', 'memShake', 'oz-schud',
    'slot-nee', 'kastNee', 'goodRing', 'aankomstRing', 'kastRing', 'ringOut', 'tapRipple'];
  const GEBAREN = ['ja', 'fout', 'nogNiet', 'ring'];
  const knijp = [], dubbel = [], oud = [];
  const gevonden = new Set();
  for (const f of fs.readdirSync(map).filter(f => f.endsWith('.css')).sort()) {
    const tekst = fs.readFileSync(path.join(map, f), 'utf8');
    const zonder = tekst.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
    zonder.split('\n').forEach((code, i) => {
      const regel = tekst.split('\n')[i];
      const waar = `${f}:${i + 1}`;
      if (/:active\b[^{]*\{[^}]*scale\(\s*(calc\()?[^)]*\d/.test(code) && !/var\(--druk-plat\)/.test(code)
          && !/\/\*\s*uitzondering/.test(regel)) knijp.push(waar);
      for (const k of code.matchAll(/@keyframes\s+([\w-]+)/g)) {
        if (GEBAREN.includes(k[1])) { if (f === '00-afspraak.css') gevonden.add(k[1]); else dubbel.push(`${waar} ${k[1]}`); }
        if (OUD.includes(k[1])) oud.push(`${waar} ${k[1]}`);
      }
    });
  }
  check(GEBAREN.every(g => gevonden.has(g)), 'R · de gebaren ja, fout, nogNiet en ring staan in de afspraak', [...gevonden].join(','));
  check(!knijp.length, 'R · knijpen gaat naar --druk-plat (of de regel zegt /* uitzondering: waarom */)', knijp.join(' | '));
  check(!dubbel.length, 'R · een gebaar staat alleen in 00-afspraak.css, schermen gebruiken het', dubbel.join(' | '));
  check(!oud.length, 'R · geen oud dialect terug (gebruik ja, fout, nogNiet of ring)', oud.join(' | '));
});

/* zaak S — elke functienaam op het hoogste niveau staat maar één keer in src/.
   De bronbestanden worden achter elkaar geplakt, en van twee gelijke
   declaraties wint stil de laatste: de eerste is dan dode code, en wie hem
   aanroept krijgt de andere. Zo liep telFase ooit uit 25-kern.js (de fase van
   het leerpad) over in die uit 55-vragen.js (een loting), en hing een trofee
   van het toeval af. */
zaak('S', () => {
  const map = path.join(WORTEL, 'src');
  const waar = new Map(), dubbel = [];
  for (const f of fs.readdirSync(map).filter(f => f.endsWith('.js') && f !== '90-wereldstudio.js').sort()) {
    const tekst = fs.readFileSync(path.join(map, f), 'utf8');
    tekst.split('\n').forEach((regel, i) => {
      const m = /^(?:async\s+)?function\s*\*?\s*([\w$]+)\s*\(/.exec(regel);
      if (!m) return;
      if (waar.has(m[1])) dubbel.push(`${m[1]} (${waar.get(m[1])} en ${f}:${i + 1})`);
      else waar.set(m[1], `${f}:${i + 1}`);
    });
  }
  check(waar.size > 100, 'S · de functies op het hoogste niveau zijn gevonden', waar.size);
  check(!dubbel.length, 'S · geen functienaam twee keer op het hoogste niveau (de laatste wint stil)', dubbel.join(' | '));
});

/* T · ZWEVEN ALLEEN MET EEN MUIS. Op een telefoon of tablet blijft :hover
   hangen op de plek waar je het laatst tikte, tot je ergens anders tikt. En
   omdat een tik vaak het scherm opnieuw opbouwt, springt die zweeftint dan op
   wat er nú onder je vinger ligt: in de open ladder van het ouderdeel leek een
   aangetikte stap zo een tweede "hier is ze". Elke :hover staat daarom in een
   @media (hover: hover). Uitgezonderd: een lijst die een selector mét en
   zonder :hover allebei op hetzelfde zet (".oe-seg .chip, .oe-seg .chip:hover"):
   die zet een tint juist uit, en dat mag overal. */
function zweefZonderMuis(css) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  const fout = [], stapel = [];
  let begin = 0;
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === '{') {
      const kop = code.slice(begin, i).trim().replace(/\s+/g, ' ');
      const regel = code.slice(0, i).split('\n').length;
      if (kop.startsWith('@')) stapel.push(/^@media[^{]*\(\s*hover\s*:\s*hover\s*\)/.test(kop) ? 'muis' : 'at');
      else {
        stapel.push('regel');
        if (kop.includes(':hover') && !stapel.includes('muis')) {
          const lijst = kop.split(',').map(x => x.trim());
          const los = lijst.filter(x => x.includes(':hover') && !lijst.includes(x.replace(/:hover/g, '')));
          if (los.length) fout.push(`${regel} ${los[0]}`);
        }
      }
      begin = i + 1;
    } else if (c === '}') { stapel.pop(); begin = i + 1; }
    else if (c === ';' && stapel[stapel.length - 1] !== 'regel') begin = i + 1;
  }
  return fout;
}
zaak('T', () => {
  check(zweefZonderMuis('.a:hover { x: 1 }').length === 1
     && zweefZonderMuis('@media (hover: hover) { .a:hover { x: 1 } }').length === 0
     && zweefZonderMuis('.b .a, .b .a:hover { x: 1 }').length === 0
     && zweefZonderMuis('@media (max-width: 9px) { .a:hover { x: 1 } }').length === 1,
     'T · de zweefwacht herkent een losse :hover, een muisblok en een uitzetter', '');
  const map = path.join(WORTEL, 'src', 'css');
  const fout = [];
  for (const f of fs.readdirSync(map).filter(f => f.endsWith('.css')).sort())
    for (const w of zweefZonderMuis(fs.readFileSync(path.join(map, f), 'utf8'))) fout.push(`${f}:${w}`);
  check(!fout.length, 'T · elke :hover staat in @media (hover: hover), anders blijft hij hangen na een tik', fout.join(' | '));
});

/* zaak U — een antwoordvlak hoort zijn tikken via knopTik (= Antwoordtik in
   10-feestjes.js), nooit via onclick. Een click gooit de browser weg als de
   vinger bij het loslaten rolt, en als er een tweede vinger landt voordat de
   eerste loslaat -- dan zelfs voor allebei. robuust zaak F tikt het na met echte
   vingers; deze zaak houdt een nieuw antwoordvlak bij de les. */
const ANTWOORDVLAKKEN = ['choice-btn', 'num-btn', 'count-tile', 'mem-card', 'tap-obj', 'gl-raak'];
zaak('U', () => {
  const map = path.join(WORTEL, 'src');
  const code = fs.readdirSync(map).filter(f => f.endsWith('.js') && f !== '90-wereldstudio.js').sort()
    .map(f => fs.readFileSync(path.join(map, f), 'utf8')).join('');
  const vlak = ANTWOORDVLAKKEN.join('|');
  const klik = new RegExp(`querySelector(?:All)?\\(\\s*['"\`][^'"\`]*\\.(?:${vlak})\\b[^'"\`]*['"\`]\\s*\\)[^;\\n]*\\.onclick|\\.(?:${vlak})\\b[^\\n]*addEventListener\\(\\s*'click'`, 'g');
  const fout = code.match(klik) || [];
  check(!fout.length, 'U · geen antwoordvlak hoort zijn tik via onclick of click (gebruik knopTik)', fout.slice(0, 3).join(' | '));
  const mist = ANTWOORDVLAKKEN.filter(k => !new RegExp(`knopTik\\([^,]+,\\s*'\\.${k}'`).test(code));
  check(!mist.length, 'U · elk antwoordvlak gaat via knopTik', mist.join(', '));
});

/* ---- V · emoji die elk toestel kan tekenen ----
   Twee soorten tekens tekent niet elk toestel zoals wij ze bedoelen (zie
   12-emoji.js en test/emoji-tabel.js):
     - een emoji van Emoji 12 of later bestaat niet op Windows 10 of een oudere
       Android-tablet. 12-emoji.js wisselt hem daar voor zijn reserve, dus elke
       nieuwe emoji die de app toont moet in EMOJI_RESERVE staan -- met een
       reserve die zelf wél oud is;
     - een teken dat standaard tekst is (♥ ▶ ✔ ...) wordt op een iPhone vaak een
       emoji en op Windows een zwart teken. Er hoort altijd een kiezer achter:
       U+FE0F voor de emoji, U+FE0E voor het teken.
   Gekeken wordt naar wat er écht uitgeleverd wordt: index.html (zonder de
   opmerkingen in de markup) en de over-pagina. De wereldstudio niet; die ziet
   alleen wie hem bouwt. */
zaak('V', () => {
  const { isNieuw, isTekst } = require('./emoji-tabel');
  const zonderOpm = t => t.replace(/<!--[\s\S]*?-->/g, '');
  const bronnen = [['index.html', zonderOpm(fs.readFileSync(path.join(WORTEL, 'index.html'), 'utf8'))],
                   ...['over/index.html', 'over/privacy.html'].map(f => [f, zonderOpm(fs.readFileSync(path.join(WORTEL, f), 'utf8'))])];
  const reserve = app.EMOJI_RESERVE;
  check(reserve && Object.keys(reserve).length > 0, 'V · EMOJI_RESERVE komt mee uit de app', '');
  const oudGenoeg = Object.entries(reserve).filter(([, r]) => [...r].some(c => isNieuw(c.codePointAt(0))));
  check(!oudGenoeg.length, 'V · elke reserve-emoji is zelf oud genoeg', oudGenoeg.map(([k, r]) => k + '→' + r).join(' '));
  const nieuw = new Set(), kaal = new Set();
  for (const [naam, tekst] of bronnen) {
    const tekens = [...tekst];
    tekens.forEach((c, i) => {
      const cp = c.codePointAt(0);
      if (isNieuw(cp) && !(c in reserve)) nieuw.add(`${c} (${naam})`);
      if (isTekst(cp) && !/[︎️]/.test(tekens[i + 1] || '')) {
        const regel = tekst.slice(0, tekst.indexOf(c)).split('\n').length;
        kaal.add(`${c} U+${cp.toString(16).toUpperCase()} (${naam}:${regel})`);
      }
    });
  }
  check(!nieuw.size, 'V · elke emoji van Emoji 12 of later heeft een reserve in EMOJI_RESERVE', [...nieuw].join(' '));
  check(!kaal.size, 'V · een tekst-of-emoji-teken heeft altijd U+FE0F of U+FE0E erachter', [...kaal].join(' '));
});

/* ---- W · geen :has() op body, html of :root ----
   Een :has() waarvan het onderwerp body (of html) is, kijkt de browser na bij
   élke wijziging ergens in de pagina die erin kan passen. Op body:has(#screen-
   dress.active ...) was dat bij elke schermwissel een derde van al het
   selectorwerk (prestatie-audit nov 2026). Zet in de JavaScript een klasse op
   body op het moment dat het verandert (zoals body.op-kamer in show()). Een
   regel die het met reden toch doet, zegt het in het commentaar ervoor:
   "uitzondering op inhoud zaak W". */
zaak('W', () => {
  const map = path.join(WORTEL, 'src', 'css');
  const fout = [];
  for (const f of fs.readdirSync(map).filter(f => f.endsWith('.css')).sort()) {
    const tekst = fs.readFileSync(path.join(map, f), 'utf8');
    const re = /(^|[\s,{}])((?:html|body|:root)(?:[.#\[:][\w\-\]=" ]*?)?:has\()/g;
    for (const m of tekst.matchAll(re)) {
      const voor = tekst.slice(0, m.index);
      const opm = voor.lastIndexOf('/*'), dicht = voor.lastIndexOf('*/');
      if (opm > dicht) continue;   // staat zelf in commentaar
      // de uitzondering: het commentaar vlak erboven (hooguit drie regels ertussen) noemt hem
      const vlakErboven = dicht >= 0 && voor.slice(dicht + 2).split('\n').length <= 4;
      if (vlakErboven && /uitzondering op inhoud zaak W/.test(voor.slice(opm, dicht))) continue;
      fout.push(`${f}:${voor.split('\n').length} ${m[2]}`);
    }
  }
  check(!fout.length, 'W · geen :has() op body, html of :root (zet een klasse op body vanuit de JavaScript)', fout.join(' | '));
});

/* X · WAT GITHUB DRAAIT. Een suite die alleen op de eigen machine draait, bewaakt
   niets: een PR gaat naar main zodra npm run check en de CI groen zijn, en tot
   november 2026 draaiden tien van de zestien browsersuites nergens op GitHub
   (flits, kop, ouder, reis, rondgang ... ). Dus: elk test/*.test.js staat in
   .github/workflows/keuring.yml, als stap of in de matrix van "browser".
   En de testbrowser staat op een vaste versie. Met "^1.55.0" haalde elke CI-ronde
   de nieuwste Playwright, en dus een andere Chromium dan op de eigen machine: de
   suites meten op enkele beeldjes en pixels, en een nieuwe browser kan dan een PR
   rood maken waar niemand iets aan veranderde. Een nieuwe versie is een eigen PR,
   waar de beelden-job laat zien wat er verschoof. */
zaak('X', () => {
  const yml = fs.readFileSync(path.join(WORTEL, '.github', 'workflows', 'keuring.yml'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(WORTEL, 'package.json'), 'utf8'));
  const { KEURING, suites } = require('./suites');
  const inCi = new Set();
  if (/npm run check\b/.test(yml)) KEURING.forEach(n => inCi.add(n));
  for (const m of yml.matchAll(/bestand:\s*([\w-]+)/g)) inCi.add(m[1]);
  for (const m of yml.matchAll(/node test\/([\w-]+)\.test\.js/g)) inCi.add(m[1]);
  for (const m of yml.matchAll(/npm run (test:[\w-]+)/g)) {
    const b = /test\/([\w-]+)\.test\.js/.exec(pkg.scripts[m[1]] || '');
    if (b) inCi.add(b[1]);
  }
  const mist = suites(WORTEL).filter(n => !inCi.has(n));
  check(!mist.length, 'X · elke suite draait ook op GitHub (zet hem in de matrix van keuring.yml)', mist.join(', '));
  const pw = (pkg.devDependencies || {}).playwright || '';
  check(/^\d+\.\d+\.\d+$/.test(pw), 'X · Playwright staat op een vaste versie, zonder ^ of ~', pw);
  // De machine staat net zo vast: elke job op hetzelfde genoemde systeem, en de
  // voorraad van Chromium noemt dat systeem (een nieuwe machine = een verse browser).
  const machines = [...yml.matchAll(/runs-on:\s*(\S+)/g)].map(m => m[1]);
  const machine = machines[0] || '';
  check(machines.length && machines.every(m => m === machine) && /^ubuntu-\d+\.\d+$/.test(machine),
    'X · elke job draait op één vaste machine (ubuntu-<versie>, niet ubuntu-latest)', machines.join(', '));
  const sleutels = [...yml.matchAll(/key:\s*playwright-(\S+?)-\$\{\{/g)].map(m => m[1]);
  check(sleutels.length && sleutels.every(k => k === machine), 'X · de voorraadsleutel van Chromium noemt de machine', sleutels.join(', '));
  // En elke job heeft een tijdslimiet: zonder laat GitHub een job die hangt zes uur
  // staan, en dan blijft een PR "bezig" zonder dat iemand iets hoort.
  const zonder = yml.slice(yml.indexOf('\njobs:')).split(/\n(?=  [\w-]+:\n)/).slice(1)
    .filter(j => !/\n    timeout-minutes: \d+\n/.test(j)).map(j => j.trim().split(':')[0]);
  check(!zonder.length, 'X · elke job in keuring.yml heeft een tijdslimiet (timeout-minutes)', zonder.join(', '));
  // Een suite die in stukken draait (zaken: in de matrix): samen draaien de
  // stukken elke zaak die de suite heeft (de koppen "/* ---- A ·").
  const perBestand = {};
  for (const m of yml.matchAll(/bestand:\s*([\w-]+)\s*,\s*zaken:\s*([A-Z]+)/g)) (perBestand[m[1]] = perBestand[m[1]] || []).push(m[2]);
  for (const [bestand, stukken] of Object.entries(perBestand)) {
    const bron = fs.readFileSync(path.join(WORTEL, 'test', bestand + '.test.js'), 'utf8');
    const alle = [...bron.matchAll(/\/\* ---- ([A-Z]) ·/g)].map(m => m[1]);
    const gedekt = new Set(stukken.join(''));
    const mis = alle.filter(z => !gedekt.has(z));
    check(alle.length && !mis.length, `X · ${bestand} in stukken: samen draaien ze elke zaak`, 'niet in de matrix: ' + mis.join(''));
    check(stukken.join('').length === gedekt.size, `X · ${bestand} in stukken: geen zaak twee keer`, stukken.join(' + '));
  }
});

/* Y · WACHTEN OP RUST, NIET OP DE KLOK. Na een goto of reload komt het scherm
   binnen met een overgang, en hoe lang die duurt hangt af van de machine. Een
   vaste waitForTimeout daarna is op een snelle machine ruim en op een drukke
   GitHub-machine soms net te kort: dan meet de test een scherm dat nog schuift.
   Zo werd main in november 2026 drie keer rood op de wereldpil (43px in plaats
   van 47, de kop stond nog boven de rand), en viel "het formulier verspringt" om
   zodra alle suites tegelijk draaiden. rust(page) uit test/browser.js wacht tot
   er geen animatie meer loopt.
   Wie met opzet midden in een opkomst meet, mag een vaste tel houden, met
   "// vast:" en de reden op dezelfde regel. Wat er nog zonder reden staat, is
   van vóór deze regel: dat mag minder worden, niet meer. Lager getal na een
   opruiming? Zet het hieronder mee omlaag. */
const VASTE_WACHT_NOG = {
  beloning: 5, counting: 2, flits: 2, kop: 5, maths: 2, onderrand: 8, ouder: 7,
  profiles: 28, reis: 1, robuust: 7, rondgang: 3, studio: 4, toestel: 1, vlucht: 1, voortgang: 2,
};
zaak('Y', () => {
  const { suites } = require('./suites');
  const te = [];
  for (const naam of suites(WORTEL)) {
    const r = fs.readFileSync(path.join(WORTEL, 'test', naam + '.test.js'), 'utf8').split('\n');
    let n = 0;
    for (let i = 0; i < r.length; i++) {
      if (!/\.(goto|reload)\(/.test(r[i])) continue;
      let j = i + 1;
      while (j < r.length && !r[j].trim()) j++;
      if (j < r.length && /waitForTimeout\(/.test(r[j]) && !/\/\/\s*vast:/.test(r[j])) n++;
    }
    if (n > (VASTE_WACHT_NOG[naam] || 0)) te.push(`${naam}: ${n} (mag ${VASTE_WACHT_NOG[naam] || 0})`);
  }
  check(!te.length, 'Y · na het laden wacht een test op rust(page), niet op een vaste tel', te.join(' | '));
  // test/suites.js geeft een fout in de pagina geen tweede kans, en herkent hem aan PAGEERROR
  const stil = suites(WORTEL).flatMap(naam => fs.readFileSync(path.join(WORTEL, 'test', naam + '.test.js'), 'utf8').split('\n')
    .filter(r => /\.on\('pageerror'/.test(r) && !/PAGEERROR/.test(r)).map(r => naam + ': ' + r.trim()));
  check(!stil.length, "Y · een fout in de pagina heet in elke suite 'PAGEERROR ...'", stil.join(' | '));
});

/* ================= AA · Privacy ================= */
/* De privacypagina is een belofte aan ouders, en een belofte veroudert stil: wie
   een nieuwe dienst aansluit, denkt aan de code en niet aan die pagina. Daarom
   hoort elk vreemd adres in wat we uitleveren bij een zin die daar echt staat.
   Valt dit om: schrijf éérst op over/privacy.html wat er weggaat en hoe lang het
   blijft, zet de datum onderaan bij, en zet het adres dan hier in de lijst. */
const PRIVACY_ADRES = [
  [/^static\.cloudflareinsights\.com$/, 'Dat telt Cloudflare voor ons'],
  [/^rekensterren-fouten\./, 'Foutjes in het spel'],
  [/^rekensterren-overzetten\./, 'Naar een ander toestel'],
];
zaak('AA', () => {
  const lees = f => fs.readFileSync(path.join(WORTEL, f), 'utf8');
  const kaal = t => t.replace(/<!--[\s\S]*?-->/g, '');
  const tekst = kaal(lees('over/privacy.html'));
  const eigen = /^(www\.)?rekensterren\.be$|^www\.w3\.org$/;   // w3.org is de naam van SVG, geen verzoek
  const bronnen = ['index.html', 'over/index.html', 'over/privacy.html', 'sw.js'];
  const adressen = new Set(bronnen.flatMap(f => [...kaal(lees(f)).matchAll(/(?:https?|wss?):\/\/([a-z0-9.-]+)/gi)].map(m => m[1].toLowerCase())));
  const vreemd = [...adressen].filter(a => !eigen.test(a));
  check(vreemd.length >= PRIVACY_ADRES.length, 'AA · de vreemde adressen worden gevonden', vreemd.join(', '));
  const onbekend = vreemd.filter(a => !PRIVACY_ADRES.some(([re]) => re.test(a)));
  check(!onbekend.length, 'AA · elk vreemd adres staat op de privacypagina', onbekend.join(', '));
  PRIVACY_ADRES.forEach(([re, zin]) => check(tekst.includes(zin), `AA · de privacypagina zegt "${zin}"`, String(re)));
  check(!/document\.cookie/.test(lees('index.html')), 'AA · "Geen cookies": het spel zet er geen', '');
  check(/const OVERZET_MS = 15 \* 60 \* 1000;/.test(lees('worker/overzetten.js')) && /na een kwartier/.test(tekst),
    'AA · "na een kwartier" is ook wat de Worker doet (OVERZET_MS)', '');
  const mail = (lees('src/70-ouderdeel.js').match(/const MAIL_ADRES = '([^']+)'/) || [])[1];
  check(mail && tekst.includes('mailto:' + mail), 'AA · hetzelfde mailadres als in Voor ouders', mail);
  // de weg erheen, en in hetzelfde venster (zie zaak M)
  const rij = (lees('index.html').match(/<a [^>]*id="set-privacy"[^>]*>/) || [''])[0];
  check(/href="over\/privacy\.html\?van=ouders"/.test(rij) && !/target=/.test(rij), 'AA · Voor ouders linkt ernaar', rij);
  check(/href="privacy\.html\?van=over"/.test(lees('over/index.html')), 'AA · en de over-pagina ook', '');
  const refs = [...tekst.matchAll(/(?:src|href)="([^"]+)"|url\('([^']+)'\)/g)].map(m => m[1] || m[2]).filter(r => !/^(https?:|mailto:|#|data:)/.test(r));
  const weg = refs.filter(r => !fs.existsSync(path.join(WORTEL, 'over', r.split(/[?#]/)[0])));
  check(refs.length >= 3 && !weg.length, 'AA · en alles wat hij zelf aanwijst bestaat', weg.join(', '));
});

klaar();
