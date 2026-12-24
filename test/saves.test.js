/*
 * Bestaande saves: openen, bijwerken, bewaren, en twee kinderen op één toestel.
 *
 * Een kind dat in maart begon heeft een bestand op haar telefoon staan dat de app
 * van vandaag nooit geschreven zou hebben. Wat hier vastligt is dat zo'n bestand
 * gewoon opengaat: geen verloren voortgang, geen wereld die ineens uitgespeeld
 * lijkt, geen dubbele beloningen, en geen enkel veld van het ene kind dat bij het
 * andere terechtkomt.
 *
 * De bestanden zelf staan in saves.js -- met de hand geschreven, in de vorm van
 * toen. Zie de kop daar voor waarom ze bewust onvolledig zijn.
 *
 * De zaken:
 *   A  nog nooit gespeeld            -> leeg, en er wordt nog niets bewaard
 *   B  net begonnen / halverwege     -> alles blijft precies staan
 *   C  het oude einde van de content -> de staart wordt één keer opgeruimd
 *   D  ...en dan een wereld erbij    -> die is leeg, ook voor dit bestand
 *   E  van vóór de beloningen        -> stil bijgeschreven, precies één keer
 *   F  had de beloningen al          -> er komt niets dubbel bij
 *   G  twee sterren op één toestel   -> gescheiden, en dat blijft zo
 *   H  van vóór het schemaV-stempel  -> de eenmalige inhaalslag, één keer
 *   I  onleesbaar bestand            -> apart bewaard, niets stilletjes weg
 *   J  velden weg uit een profiel    -> valt niet om / gaat niet verloren
 *   K  rondreis                      -> bewaren en heropenen verandert niets meer
 *   L  alles uit, en een wereld erbij -> de Wereldtournee die nog dicht lag, ligt
 *                                        niet langer klaar; een geopende blijft
 *   M  de datum van de laatste back-up -> reist mee, en de regel in de kaart klopt
 *   N  twee keer open op één toestel  -> het oude exemplaar schrijft niet over het
 *                                        nieuwere heen, maar laadt opnieuw
 *   O  één kapotte ster               -> alleen die gaat opzij, de rest speelt door
 *
 * Draaien:
 *   npm run test:saves      (of: npm test voor alle suites)
 */
/* Het spel zoals een kind het heeft: alleen de uitgebrachte werelden. Een wereld
   die al in WORLDS staat maar nog dicht is (released:false) hoort hier niet bij --
   zie alleenUitgebracht in test/app.js. */
const harnas = require('./app');
const laadApp = o => harnas.laadApp(Object.assign({ alleenUitgebracht: true }, o));
const { heropen } = harnas;
const F = require('./saves');
const { check, zaak, klaar } = require('./meld')('saves');

const kopie = x => JSON.parse(JSON.stringify(x));
const accs = q => (q.owned || []).filter(id => id.indexOf('acc_wereld_') === 0).sort();
const perfects = q => (q.trophies || []).filter(id => id.indexOf('perfect-') === 0).sort();

/* ================= A · Nog nooit gespeeld ================= */
zaak('A', () => {
  const app = laadApp({ opslag: F.geenSave() });
  check(Object.keys(app.db.profiles).length === 0, 'A · een leeg toestel begint zonder sterren',
    JSON.stringify(Object.keys(app.db.profiles)));
  check(app.db.schemaV === app.SCHEMA_V && app.db.sound === true, 'A · met de standaardinstellingen',
    JSON.stringify(app.db));
  check(app.bestand() === null, 'A · en er wordt nog niets weggeschreven', JSON.stringify(app.opslag()));
});

/* ================= B · Net begonnen en halverwege =================
   Het gewone geval, en het geval dat op de meeste toestellen staat. Er mag niets
   aan veranderen behalve de velden die er nog niet waren. */
zaak('B', () => {
  const begin = laadApp({ opslag: F.beginner() });
  const b = begin.db.profiles.p1;
  check(b.name === 'Noor' && b.diamonds === 55 && b.level === 4, 'B · naam, diamanten en positie blijven staan',
    JSON.stringify([b.name, b.diamonds, b.level]));
  check(JSON.stringify(b.stars) === JSON.stringify({ 1: 2, 2: 2, 3: 2 }), 'B · en de sterren precies zoals ze waren',
    JSON.stringify(b.stars));
  check(begin.frontierWorld(b) === 0 && !begin.worldDone(b, 0), 'B · drie shows is geen uitgespeelde wereld',
    [begin.frontierWorld(b), begin.worldDone(b, 0)].join('/'));
  check(accs(b).length === 0, 'B · en er valt nog niets te verdienen', JSON.stringify(accs(b)));

  const half = laadApp({ opslag: F.halverwege() });
  const h = half.db.profiles.p1;
  check(half.totalStarCount(h) === 8 * 3 + 8 * 2 + 3 * 2, 'B · halverwege: het sterrentotaal klopt',
    half.totalStarCount(h));
  check(half.frontierWorld(h) === 2 && half.continueWorld(h) === 2, 'B · de derde wereld is de grens',
    half.frontierWorld(h));
  check(half.worldDone(h, 0) && half.worldDone(h, 1) && !half.worldDone(h, 2),
    'B · twee werelden uit, de derde niet', JSON.stringify(half.WORLDS.map((w, i) => half.worldDone(h, i))));
  check(['first', 'rookie3', 'city5'].every(t => h.trophies.includes(t)), 'B · behaalde trofeeën blijven behaald',
    JSON.stringify(h.trophies));
  check(accs(h).join() === 'acc_wereld_muziek,acc_wereld_snoep', 'B · en de twee verdiende spulletjes staan er',
    JSON.stringify(accs(h)));
});

/* ================= C · Het oude einde van de content =================
   Elf shows in de oude oneindige staart, op levelnummers die straks van wereld 7
   zijn. Ze gaan één keer opzij (tourStars), blijven meetellen, en geven hun
   nummers terug. */
zaak('C', () => {
  const app = laadApp({ opslag: F.oudEindeVanDeContent() });
  const q = app.db.profiles.p1;
  check(Object.keys(q.stars).length === 48, 'C · er blijven 48 echte levels over', Object.keys(q.stars).length);
  check(Object.keys(q.tourStars).length === 11, 'C · en elf staartshows gaan apart', Object.keys(q.tourStars).length);
  check(app.totalStarCount(q) === 48 * 2 + 11 * 3, 'C · zonder dat er één ster verdwijnt', app.totalStarCount(q));
  check(app.playedCount(q) === 59, 'C · en zonder dat er één show verdwijnt', app.playedCount(q));
  check(q.level === app.LEGACY_TOUR_END + 1, 'C · de positie wordt teruggezet naar het einde van de tournee', q.level);
  /* Het bestand heeft sterren op level 1 t/m 48. Uit is dus precies elke wereld
     die volledig binnen dat oude einde valt -- en niets daarbuiten. Zo geschreven
     en niet als "alle zes": komt er ooit een wereld 7 in index.html, dan hoort
     deze save daar juist níét in uitgespeeld te lijken, en dat is dezelfde regel. */
  const binnenOudEinde = i => app.WORLD_START[i] + app.WORLDS[i].levels - 1 <= app.LEGACY_TOUR_END;
  const uit = app.WORLDS.map((w, i) => app.worldAvailable(i) && app.worldDone(q, i));
  check(app.WORLDS.every((w, i) => !app.worldAvailable(i) || uit[i] === binnenOudEinde(i)),
    'C · precies de werelden van vóór het oude einde zijn uit', JSON.stringify(uit));
  const grens = app.frontierWorld(q);
  check(grens === -1 || !binnenOudEinde(grens), 'C · de grens ligt nooit in oud gebied', grens);
  check(app.continueWorld(q) === (grens >= 0 ? grens : Math.max(0, app.WORLD_AVAIL - 1)),
    'C · "verder" is de grens, of anders de toegift op de laatste wereld', app.continueWorld(q));
  // en een tweede keer openen doet er niets meer aan
  app.save();
  const weer = heropen(app);
  const w = weer.db.profiles.p1;
  check(Object.keys(w.stars).length === 48 && Object.keys(w.tourStars).length === 11,
    'C · een tweede keer openen ruimt niet nóg een keer op',
    [Object.keys(w.stars).length, Object.keys(w.tourStars).length].join('/'));
  check(weer.totalStarCount(w) === app.totalStarCount(q), 'C · met hetzelfde sterrentotaal', weer.totalStarCount(w));
});

/* ================= D · ...en dan komt er een wereld bij =================
   Hetzelfde bestand, maar nu opent het kind een versie van de app waar wereld 7
   al ín zit. Dit is het geval waar de hele opruiming voor bestaat: de app moet de
   staart opruimen vóórdat die wereld zijn levelnummers opeist. De wereld wordt
   daarom hier al toegevoegd en het bestand pas daarna ingelezen -- precies de
   volgorde van een echte ochtend na een update. */
zaak('D', () => {
  const app = laadApp();   // nog niets in de opslag
  app.WORLDS.push({ id: 'test7', name: 'Testwereld', icon: '🧪', levels: 8, beloning: 'acc_wereld_muziek' });
  app.rebuildWorldStarts();
  app.rebuildWorldBadges();
  /* De wereld die de levelnummers van de oude staart erft: de eerste die hélemaal
     voorbij LEGACY_TOUR_END begint. Vandaag is dat de testwereld hierboven; staat
     er ooit een echte wereld 7 in index.html, dan is dat díe -- en dan gaat deze
     zaak over hem, want het is dezelfde vraag. Alles ervóór is "oud gebied". */
  const erft = app.WORLDS.findIndex((w, i) => app.WORLD_START[i] > app.LEGACY_TOUR_END);
  const oud = app.WORLDS.map((w, i) => i).filter(i => i < erft);
  check(erft >= 0 && app.WORLD_START[erft] === app.LEGACY_TOUR_END + 1,
    'D · de eerste nieuwe wereld begint op 49 -- waar de staart stond',
    [erft, app.WORLD_START[erft]].join('/'));
  // ...en dan pas gaat het oude bestand open
  const ruw = F.oudEindeVanDeContent()[F.LS_KEY];
  app.run('localStorage.setItem(LS_KEY, ' + JSON.stringify(ruw) + '); load();');
  const q = app.db.profiles.p1;
  check(!app.worldDone(q, erft), 'D · de nieuwe wereld is niet uitgespeeld', app.worldDone(q, erft));
  check(app.worldProgress(q, app.worldForIndex(erft)).gespeeld === 0, 'D · er staat geen enkele show in',
    JSON.stringify(app.worldProgress(q, app.worldForIndex(erft))));
  check(app.frontierWorld(q) === erft && app.continueWorld(q) === erft, 'D · hij is de nieuwe grens',
    [app.frontierWorld(q), app.continueWorld(q)].join('/'));
  check(oud.every(i => app.worldDone(q, i)), 'D · de werelden van vóór het oude einde blijven uitgespeeld',
    JSON.stringify(oud.map(i => app.worldDone(q, i))));
  check(Object.keys(q.tourStars).length === 11 && Object.keys(q.stars).length === 48,
    'D · de staartsterren gaan opzij en bezetten geen levels van de nieuwe wereld',
    [Object.keys(q.tourStars).length, Object.keys(q.stars).length].join('/'));
  check(app.totalStarCount(q) === 48 * 2 + 11 * 3, 'D · en er gaat geen ster verloren', app.totalStarCount(q));
  check(q.level === app.LEGACY_TOUR_END + 1, 'D · de positie blijft aan het oude einde staan', q.level);
  check(accs(q).length === oud.length,
    'D · er komt geen spulletje bij van een lege wereld', JSON.stringify(accs(q)));
  // en de wereld blijft leeg tot ze hem écht speelt
  const v = app.worldForIndex(erft);
  for (let l = v.first; l < v.first + v.levels; l++) q.stars[l] = 2;
  check(app.worldDone(q, erft), 'D · pas als ze hem speelt is hij uit', app.worldDone(q, erft));
  // ...en dan is de tournee weer uit, tenzij er nóg een wereld achter stond
  check(app.allWorldsDone(q) === (erft === app.WORLD_AVAIL - 1),
    'D · en daarmee is de tournee weer uit, als hij de laatste was',
    [app.allWorldsDone(q), erft, app.WORLD_AVAIL - 1].join('/'));
});

/* ================= L · Wereldreiziger met pensioen =================
   November 2026 ging de Wereldreiziger (worlds3, worlds6, worlds9, worldtour) met
   pensioen: de plank Werelden telt de uitgespeelde werelden al, als diploma's.
   Wat er dan hoort, voor een save die hem nog draagt:
     - geopend (p.trophies): het id blijft staan -- niets wordt ingetrokken of
       weggeschreven -- maar hij telt niet mee in de kastteller;
     - nog dicht (readyTrophies): eruit, anders lag er een cadeautje klaar dat
       nergens in de kast hangt. De andere die klaarlagen blijven liggen;
     - en hij komt niet terug: checkTrophies legt hem nooit meer klaar.
   Zelfde volgorde als zaak D: eerst de nieuwe versie van de app, dan het bestand. */
zaak('L', () => {
  const eerst = laadApp();
  const p = eerst.defaultProfile('Reiziger', 'dress_roze');
  for (let l = 1; l <= eerst.WORLD_LAST; l++) p.stars[l] = 2;
  p.level = eerst.WORLD_LAST + 1;
  p.stats.correct = 30;
  p.trophies = ['first', 'worlds3', 'worlds6'];
  p.readyTrophies = ['worlds9', 'worldtour', 'sums25'];
  const ruw = JSON.stringify({ sound: true, haptics: true, schemaV: 2, profiles: { p1: p } });
  const app = laadApp();
  app.run('localStorage.setItem(LS_KEY, ' + JSON.stringify(ruw) + '); load();');
  const q = app.db.profiles.p1;
  check(q.trophies.includes('worlds3') && q.trophies.includes('worlds6'),
    'L · wat ze opende blijft in haar save staan', JSON.stringify(q.trophies));
  check(app.earnedActiveCount(q) === 1, 'L · maar telt niet mee in de kast', app.earnedActiveCount(q));
  check(!q.readyTrophies.includes('worlds9') && !q.readyTrophies.includes('worldtour') && q.readyTrophies.includes('sums25'),
    'L · wat nog dicht lag gaat eruit, de rest blijft liggen', JSON.stringify(q.readyTrophies));
  app.checkTrophies(q);
  check(!q.readyTrophies.some(id => /^world/.test(id)), 'L · en hij komt niet terug', JSON.stringify(q.readyTrophies));
});

/* ================= E · Van vóór de beloningen =================
   Zes werelden uit, waarvan twee perfect, en geen enkele beloning in het bestand.
   Die horen er stil bij te komen -- en precies één keer. */
zaak('E', () => {
  const app = laadApp({ opslag: F.allesUitZonderBeloningen() });
  const q = app.db.profiles.p1;
  check(accs(q).length === 6 && new Set(accs(q)).size === 6, 'E · alle zes de spulletjes staan in de kleedkamer',
    JSON.stringify(accs(q)));
  check(perfects(q).join() === 'perfect-muziek,perfect-snoep',
    'E · en precies de twee perfecte werelden geven een trofee', JSON.stringify(perfects(q)));
  check(q.trophies.includes('worldtour') && q.trophies.includes('sums250'),
    'E · de oude trofeeën blijven staan', JSON.stringify(q.trophies));
  check(app.boughtCount(q) === 0, 'E · en niets ervan telt als gekocht', app.boughtCount(q));
  // nog eens openen: niets dubbel
  app.save();
  const weer = heropen(app);
  const w = weer.db.profiles.p1;
  check(accs(w).length === 6 && perfects(w).length === 2, 'E · een tweede keer openen deelt niets dubbel uit',
    JSON.stringify([accs(w).length, perfects(w).length]));
  check(w.owned.length === q.owned.length && w.trophies.length === q.trophies.length,
    'E · ook niet in de rest van de kast', JSON.stringify([w.owned.length, q.owned.length]));
});

/* ================= F · Had de beloningen al ================= */
zaak('F', () => {
  const app = laadApp({ opslag: F.metBeloningen() });
  const q = app.db.profiles.p1;
  check(q.owned.filter(id => id === 'acc_wereld_muziek').length === 1, 'F · het spulletje staat er precies één keer',
    JSON.stringify(q.owned));
  check(q.trophies.filter(id => id === 'perfect-muziek').length === 1, 'F · en de trofee ook',
    JSON.stringify(q.trophies));
  check(q.equipped.acc === 'acc_wereld_muziek', 'F · en ze heeft hem nog op', q.equipped.acc);
  check(accs(q).length === 1 && app.frontierWorld(q) === 1, 'F · met de voortgang ongemoeid',
    [accs(q).length, app.frontierWorld(q)].join('/'));
});

/* ================= G · Twee sterren op één toestel =================
   Het hele punt van meerdere profielen: wat de een doet komt niet bij de ander
   terecht -- niet bij het openen, niet bij het spelen, en niet bij het bewaren. */
zaak('G', () => {
  const app = laadApp({ opslag: F.tweeSterren() });
  const a = app.db.profiles.p1, b = app.db.profiles.p2;
  check(a.name === 'Aya' && b.name === 'Bram', 'G · allebei de sterren staan er', [a.name, b.name].join('/'));
  check(app.worldDone(a, 0) && !app.worldDone(b, 0), 'G · alleen de een heeft de Muziekwereld uit',
    [app.worldDone(a, 0), app.worldDone(b, 0)].join('/'));
  check(accs(a).length === 1 && accs(b).length === 0, 'G · en alleen zij heeft het kroontje',
    JSON.stringify([accs(a), accs(b)]));
  check(perfects(a).length === 1 && perfects(b).length === 0, 'G · de trofee erft niet over',
    JSON.stringify([perfects(a), perfects(b)]));
  check(app.frontierWorld(a) === 1 && app.frontierWorld(b) === 0, 'G · ieder staat op haar eigen grens',
    [app.frontierWorld(a), app.frontierWorld(b)].join('/'));
  check(a.diamonds !== b.diamonds && a.diamonds === 150 && b.diamonds === 35, 'G · en op haar eigen diamanten',
    [a.diamonds, b.diamonds].join('/'));
  // Het bijwerken bij het openen gaat over álle profielen, niet alleen over het
  // profiel dat het laatst gespeeld heeft.
  ['tourStars', 'worldsSeen', 'readyTrophies', 'stats', 'countTrack', 'settings'].forEach(veld => {
    check(a[veld] != null && b[veld] != null, `G · allebei de profielen worden bijgewerkt (${veld})`,
      JSON.stringify([a[veld], b[veld]]));
  });
  // En "wie speelt er nu" wijst naar het juiste kind.
  app.zetSpeler('p2');
  check(app.P() === b && app.P() !== a, 'G · de gekozen ster is de ster die speelt', app.P() && app.P().name);
  app.zetSpeler('p1');
  check(app.P() === a, 'G · en andersom net zo', app.P() && app.P().name);

  // de ander gaat spelen: het bestand van de eerste mag daar niet van bewegen
  const aVoor = kopie(a);
  app.zetSpeler('p2');
  for (let l = 1; l <= 8; l++) b.stars[l] = 3;
  app.grantWorldRewards(b, 0);
  app.markWorldSeen(b, 1);
  app.save();
  check(JSON.stringify(app.db.profiles.p1) === JSON.stringify(aVoor), 'G · spelen met de een laat de ander onaangeroerd',
    'p1 is veranderd');
  check(accs(b).length === 1 && perfects(b).length === 1, 'G · en de ander verdient nu haar eigen beloningen',
    JSON.stringify([accs(b), perfects(b)]));
  check(a.owned !== b.owned && a.stars !== b.stars, 'G · ze delen geen enkele lijst',
    'zelfde object in twee profielen');

  // en na afsluiten en opnieuw openen staat het er nog steeds zo bij
  const na = heropen(app);
  const a2 = na.db.profiles.p1, b2 = na.db.profiles.p2;
  check(JSON.stringify(a2) === JSON.stringify(aVoor), 'G · ook na heropenen is de eerste onveranderd',
    'p1 is veranderd na heropenen');
  check(na.worldDone(b2, 0) && b2.owned.filter(id => id === 'acc_wereld_muziek').length === 1,
    'G · en de tweede houdt precies één keer wat ze verdiend heeft', JSON.stringify(b2.owned));
  check(na.profileKeys().join() === 'p1,p2', 'G · in dezelfde volgorde als ervoor', na.profileKeys().join());

  // een derde ster erbij raakt de twee die er al staan niet
  na.db.profiles[na.nextProfileKey()] = na.defaultProfile('Cato', 'dress_geel');
  na.save();
  const drie = heropen(na);
  check(JSON.stringify(drie.db.profiles.p1) === JSON.stringify(aVoor), 'G · een nieuwe ster raakt de bestaande niet',
    'p1 is veranderd door een nieuwe ster');
  check(drie.frontierWorld(drie.db.profiles.p3) === 0 && accs(drie.db.profiles.p3).length === 0,
    'G · en begint zelf gewoon bij nul', JSON.stringify(accs(drie.db.profiles.p3)));
});

/* ================= H · Van vóór het schemaV-stempel =================
   De eenmalige inhaalslag voor bestanden die Clara misten. Precies één keer: wie
   haar daarna verwijdert, houdt haar verwijderd. */
zaak('H', () => {
  const app = laadApp({ opslag: F.zonderSchemaV() });
  const namen = Object.values(app.db.profiles).map(p => p.name).sort();
  check(namen.join() === 'Clara,Els', 'H · Clara komt er één keer bij', namen.join());
  check(app.db.schemaV === app.SCHEMA_V, 'H · en het stempel wordt gezet', app.db.schemaV);
  check(Object.keys(app.db.profiles.p1.stars).length === 4, 'H · zonder aan het bestaande profiel te komen',
    JSON.stringify(app.db.profiles.p1.stars));
  app.save();
  // de ouder verwijdert Clara weer
  const na = heropen(app);
  delete na.db.profiles.p3;
  na.save();
  const weer = heropen(na);
  check(!weer.db.profiles.p3, 'H · en na het verwijderen komt ze niet terug',
    JSON.stringify(Object.keys(weer.db.profiles)));
});

/* ================= I · Onleesbaar bestand =================
   Wat er ook misgaat: het oude bestand blijft staan. Een verse start die stilletjes
   over een kapotte back-up heen schrijft is het enige echt onherstelbare dat deze
   app kan doen. */
zaak('I', () => {
  const app = laadApp({ opslag: F.kapot() });
  check(Object.keys(app.db.profiles).length === 0, 'I · een onleesbaar bestand geeft een verse start',
    JSON.stringify(Object.keys(app.db.profiles)));
  const bewaard = app.opslag()[F.LS_KEY + '.broken'];
  check(typeof bewaard === 'string' && bewaard.length > 0, 'I · en het oude bestand wordt apart bewaard', bewaard);
  check(bewaard === F.kapot()[F.LS_KEY], 'I · precies zoals het was', bewaard);
  check(app.opslag()[F.LS_KEY] === F.kapot()[F.LS_KEY], 'I · er wordt ook niet overheen geschreven',
    app.opslag()[F.LS_KEY]);
});

/* ================= J · Velden weg uit een profiel ================= */
zaak('J', () => {
  // wat migrate zelf aanvult: gewoon doorspelen
  const app = laadApp({ opslag: F.halfKapot() });
  const q = app.db.profiles.p1;
  check(!!q && Object.keys(q.stars).length === 4, 'J · een profiel zonder lijstjes houdt zijn sterren',
    JSON.stringify(q && q.stars));
  check(Array.isArray(q.owned) && Array.isArray(q.trophies) && !!q.settings,
    'J · en krijgt de ontbrekende velden erbij', JSON.stringify([q.owned, q.trophies]));
  check(app.frontierWorld(q) === 0 && q.diamonds === 70, 'J · met voortgang en diamanten intact',
    [app.frontierWorld(q), q.diamonds].join('/'));

  /* En een profiel waar meer uit weg is dan de app ooit zo schreef (hier: geen
     equipped, geen owned). Ze houdt haar sterren en krijgt de startspullen; het
     bestand zoals het was blijft ernaast staan. Zie vormHerstel in 25-kern. */
  const stuk = laadApp({ opslag: F.zonderKernvelden() });
  const tess = stuk.db.profiles.p1;
  check(!!tess && Object.keys(tess.stars).length === 2 && tess.level === 3 && !!tess.equipped.dress && tess.owned.length > 0,
    'J · een profiel zonder kernvelden houdt haar sterren en krijgt startspullen', JSON.stringify(tess));
  check(stuk.opslag()[F.LS_KEY + '.broken'] === F.zonderKernvelden()[F.LS_KEY],
    'J · maar het bestand zelf blijft ongeschonden bewaard', JSON.stringify(stuk.opslag()));
});

/* ================= K · De rondreis =================
   stand -> bewaren -> opnieuw openen -> afgeleide voortgang. Na de eerste keer
   openen (waar de bijwerkingen gebeuren) mag er nooit meer iets veranderen: twee
   keer openen geeft exact hetzelfde bestand. */
zaak('K', () => {
  for (const naam of ['beginner', 'halverwege', 'oudEindeVanDeContent', 'allesUitZonderBeloningen',
                      'metBeloningen', 'tweeSterren']) {
    const eerste = laadApp({ opslag: F[naam]() });
    eerste.save();
    const tweede = heropen(eerste);
    tweede.save();
    const derde = heropen(tweede);
    check(JSON.stringify(tweede.db) === JSON.stringify(derde.db),
      'K · ' + naam + ': openen en bewaren komt tot rust', 'tweede en derde keer verschillen');
    // en de afgeleide voortgang komt er hetzelfde uit
    for (const key of Object.keys(tweede.db.profiles)) {
      const x = tweede.db.profiles[key], y = derde.db.profiles[key];
      const af = (app, p) => [app.frontierWorld(p), app.continueWorld(p), app.allWorldsDone(p),
                              app.totalStarCount(p), app.doneWorldCount(p), app.perfectCount(p),
                              app.playedCount(p), app.boughtCount(p),
                              app.WORLDS.map((w, i) => app.worldDone(p, i)).join('')].join('|');
      check(af(tweede, x) === af(derde, y), 'K · ' + naam + ': de voortgang van ' + x.name + ' blijft gelijk',
        af(tweede, x) + ' <> ' + af(derde, y));
      check(JSON.stringify(x.stars) === JSON.stringify(y.stars) &&
            JSON.stringify(x.owned) === JSON.stringify(y.owned) &&
            JSON.stringify(x.trophies) === JSON.stringify(y.trophies),
        'K · ' + naam + ': sterren, spullen en trofeeën van ' + x.name + ' blijven gelijk', x.name);
    }
  }
  // en de gewone instellingen reizen mee
  const app = laadApp({ opslag: F.tweeSterren() });
  app.db.sound = false; app.db.haptics = false;
  app.save();
  const na = heropen(app);
  check(na.db.sound === false && na.db.haptics === false, 'K · geluid en trillen blijven staan',
    JSON.stringify([na.db.sound, na.db.haptics]));
  check(na.db.schemaV === app.SCHEMA_V, 'K · en het schema-stempel blijft staan', na.db.schemaV);
});

/* ================= M · De laatste back-up =================
   db.backupAt is het enige veld buiten de profielen dat de ouder iets vertelt
   over de veiligheid van de sterren. Het moet een heropening overleven, en de
   blad moet zeggen wat er is (nooit, recent of te lang geleden), en de rij op
   het overzicht krijgt een stipje als het tijd wordt. */
zaak('M', () => {
  const app = laadApp({ opslag: F.tweeSterren() });
  const dag = 86400000, nu = Date.parse('2026-10-19T12:00:00Z');
  // de tekst staat in het blad (backupWanneer), op het overzicht alleen het stipje (backupStandHtml)
  const stip = () => / oud"/.test(app.backupStandHtml(nu)) && /gi-dot/.test(app.backupStandHtml(nu));
  check(/Nog nooit/.test(app.backupWanneer(nu)) && stip(),
    'M · zonder back-up: "nog nooit", en een stipje', app.backupWanneer(nu) + ' ' + app.backupStandHtml(nu));
  app.db.backupAt = new Date(nu - 2 * 3600000).toISOString();
  check(/Vandaag/.test(app.backupWanneer(nu)) && !stip(),
    'M · van vandaag: geen stipje', app.backupWanneer(nu) + ' ' + app.backupStandHtml(nu));
  app.db.backupAt = new Date(nu - 10 * dag).toISOString();
  check(/10 dagen geleden/.test(app.backupWanneer(nu)), 'M · tien dagen: in dagen', app.backupWanneer(nu));
  app.db.backupAt = new Date(nu - 35 * dag).toISOString();
  check(/5 weken geleden/.test(app.backupWanneer(nu)) && stip(),
    'M · vijf weken: in weken, en weer een stipje', app.backupWanneer(nu) + ' ' + app.backupStandHtml(nu));
  app.db.backupAt = 'onzin';
  check(/Nog nooit/.test(app.backupWanneer(nu)) && stip(), 'M · een onleesbare datum telt als nooit', app.backupWanneer(nu));
  app.db.backupAt = new Date(nu).toISOString();
  app.save();
  const na = heropen(app);
  check(na.db.backupAt === app.db.backupAt, 'M · de datum blijft staan na heropenen', na.db.backupAt);
  check((() => { try { na.opslagVasthouden(false); return true; } catch (e) { return false; } })(),
    'M · de opslag vragen vast te houden gooit nooit, ook zonder navigator.storage', '');
});

/* ================= N · Twee keer open =================
   Op Android delen de app en een Chrome-tabblad dezelfde opslag; een iPad haalt
   een tabblad van vorige week terug. Het exemplaar dat het oudst gelezen heeft
   mag dan nooit zijn stand over de nieuwere heen schrijven. */
zaak('N', () => {
  const A = laadApp({ opslag: F.tweeSterren() });
  const B = laadApp({ opslag: A.opslagZelf });
  const key = Object.keys(B.db.profiles)[0];
  const voor = Object.keys(A.db.profiles[key].stars).length;
  // B speelt een wereld uit
  B.db.profiles[key].stars = kopie(B.db.profiles[key].stars);
  for (let l = 1; l <= 12; l++) B.db.profiles[key].stars[l] = 3;
  B.save();
  const nieuw = JSON.stringify(B.bestand().profiles[key].stars);
  check(B.herladen() === 0, 'N · wie zelf het laatst schreef, schrijft gewoon door', B.herladen());
  // A heeft nog de oude stand en geeft een antwoord
  A.db.profiles[key].diamonds += 1;
  A.save();
  check(JSON.stringify(A.bestand().profiles[key].stars) === nieuw,
    'N · het oude exemplaar schrijft niet over de nieuwere sterren heen',
    voor + ' -> ' + JSON.stringify(A.bestand().profiles[key].stars));
  check(A.herladen() === 1, 'N · maar laadt opnieuw, met de nieuwere stand', A.herladen());
  A.save();
  check(A.herladen() === 1, 'N · en vraagt dat maar één keer', A.herladen());

  // Bij terugkomen kijkt het al vóór er getikt wordt
  const C = laadApp({ opslag: F.tweeSterren() });
  const D = laadApp({ opslag: C.opslagZelf });
  D.db.sound = !D.db.sound; D.save();
  C.run('opslagNagaan()');
  check(C.herladen() === 1, 'N · terug in beeld: het oude exemplaar laadt meteen opnieuw', C.herladen());
  D.run('opslagNagaan()');
  check(D.herladen() === 0, 'N · het exemplaar dat zelf schreef niet', D.herladen());

  // Een gewiste opslag is geen ander exemplaar: wat in het geheugen staat is
  // dan de enige kopie, en die gaat terug.
  const E = laadApp({ opslag: F.tweeSterren() });
  E.opslagZelf.clear();
  E.save();
  check(E.herladen() === 0 && E.bestand() && Object.keys(E.bestand().profiles).length === 2,
    'N · gewiste opslag: de stand uit het geheugen wordt teruggezet', JSON.stringify(E.opslag()));

  // Twee verse exemplaren: het tweede mag de eerste ster niet wegvegen
  const G1 = laadApp({ opslag: F.geenSave() });
  const G2 = laadApp({ opslag: G1.opslagZelf });
  G1.db.profiles.p1 = G1.defaultProfile('Mila', 'dress_roze'); G1.save();
  G2.db.sound = false; G2.save();
  check(G2.herladen() === 1 && G2.bestand().profiles.p1 && G2.bestand().profiles.p1.name === 'Mila',
    'N · ook twee verse exemplaren: de eerste ster blijft staan', JSON.stringify(G2.bestand()));
});

/* ================= O · Eén kapotte ster =================
   Vroeger gooide één ster waar migrate op stukliep de hele db weg: een leeg
   beginscherm. Nu gaat alleen die ster opzij. */
zaak('O', () => {
  const app = laadApp({ opslag: F.eenKapotteSter() });
  const namen = Object.values(app.db.profiles).map(p => p.name);
  check(namen.join() === 'Lina', 'O · de gezonde ster blijft staan', namen.join());
  check(Object.keys(app.db.profiles.p1.stars).length === 8, 'O · met al haar sterren',
    JSON.stringify(app.db.profiles.p1.stars));
  check(app.opslag()[F.LS_KEY + '.broken'] === F.eenKapotteSter()[F.LS_KEY],
    'O · het hele bestand gaat ongeschonden naar .broken', JSON.stringify(app.opslag()));
  check(app.opslag()[F.LS_KEY] === F.eenKapotteSter()[F.LS_KEY],
    'O · en onder de gewone sleutel wordt er bij het openen niets overschreven', app.opslag()[F.LS_KEY]);
  app.save();
  const na = heropen(app);
  check(Object.values(na.db.profiles).map(p => p.name).join() === 'Lina' && na.herladen() === 0,
    'O · na het eerste bewaren speelt Lina gewoon door', JSON.stringify(Object.keys(na.db.profiles)));
});

/* ================= P · Wat er wel en niet weggeschreven wordt =================
   De drie plekken waar een fout stil is: je merkt hem pas als een ouder zijn
   sterren kwijt is. */
zaak('P', () => {
  // een oefenstand (?demo, het kijkvak van de studio) raakt de sterren van het gezin niet
  const app = laadApp({ opslag: F.geenSave() });
  app.db.profiles.p1 = app.defaultProfile('Mila', 'dress_roze');
  app.save();
  const echt = app.opslag()[F.LS_KEY];
  app.run("demoStand = true; db.profiles = {}; save()");
  check(app.opslag()[F.LS_KEY] === echt, 'P · een demo schrijft nooit over de sterren van het gezin', app.opslag()[F.LS_KEY]);

  // de wereld die ze net zag openen, is na heropenen niet weer nieuw
  const w = laadApp({ opslag: F.geenSave() });
  w.db.profiles.p1 = w.defaultProfile('Mila', 'dress_roze');
  w.zetSpeler('p1');
  w.markWorldSeen(w.db.profiles.p1, 1);
  check(heropen(w).db.profiles.p1.worldsSeen.includes(w.WORLDS[1].id), 'P · een geziene wereld is meteen bewaard', JSON.stringify(w.bestand()));

  // een back-up waar iets groots aan ontbreekt, is geen back-up
  const vorm = app.run('backupVormOk'), goed = () => ({ sound: true, profiles: { p1: app.defaultProfile('Mila', 'dress_roze') } });
  check(vorm(goed()), 'P · een gewone back-up mag');
  const door = ['name', 'owned', 'stars', 'equipped'].filter(k => { const b = goed(); delete b.profiles.p1[k]; return vorm(b); });
  check(!door.length && !vorm({ sound: true }) && !vorm(null), 'P · zonder naam, spullen, sterren of kleren niet', door.join());
});

klaar();
