/*
 * De vragen en de show, nagerekend door iemand anders.
 *
 *   A  elke soort rekenvraag, op elke rij: klopt het antwoord met wat er staat?
 *      staat het precies één keer op een knop, zegt elke knop wat hij waard is,
 *      wijst de hint de goede kant op, en blijft alles onder de grens?
 *   B  hetzelfde voor Tellen: elke fase, met en zonder stem
 *   C  een hele show, van de eerste knop tot in de opslag: sterren, 💎, gemist,
 *      nog eens, "Bijna!", en een tweede keer die minder goed gaat
 *   D  wat ze lastig vond komt terug, en wat ze kent later ook
 *   E  de richting: wie moeite heeft krijgt het makkelijker, nooit moeilijker
 *   F  wat ze ermee wint: de trofeeën van het spelen, en kopen met 💎
 *
 * Twee dingen zijn hier anders dan in de andere suites, en dat is het punt:
 *   - het goede antwoord komt uit test/orakel.js, dat leest wat er in beeld staat.
 *     Vergelijk hier dus nooit met q.ans zonder dat het orakel meekijkt;
 *   - een show wordt gespeeld met de echte startLevel, submitAnswer en nextStep
 *     (zie zonderScherm in test/app.js). Zet geen sterren of tellers zelf: dan
 *     meet je de test en niet het spel.
 *
 * De dobbelsteen staat vast (zie dobbel in app.js), dus elke keuring stelt
 * dezelfde vragen en valt nooit "soms" om.
 *
 *   npm run test:vragen      (of: npm test voor alle suites)
 */
const { laadApp, zonderScherm } = require('./app');
const { waar, knopWaarde, telWaar, dingen, tekst } = require('./orakel');
const { check, zaak, klaar } = require('./meld')('vragen');

// Fouten tellen we per soort, met een paar voorbeelden: één kapotte rij geeft er anders honderden.
function oogst(kop, soorten) {
  const fout = Object.fromEntries(soorten.map(s => [s, []]));
  return {
    mis: (soort, wat) => fout[soort].push(wat),
    af: () => soorten.forEach(s => check(!fout[s].length, `${kop} · ${s}`, `${fout[s].length} keer: ${fout[s].slice(0, 3).join(' | ')}`)),
  };
}
const nieuw = (app, opts, na) => {
  app.db.profiles = { p1: app.defaultProfile('Noor', 'dress_roze', opts || {}) };
  app.zetSpeler('p1');
  const p = app.db.profiles.p1;
  p.order = 0;
  if (na) na(p);
  return p;
};

/* ================= A · Rekenen en de thema's ================= */
zaak('A', () => {
  const app = laadApp({ alleenUitgebracht: true });
  // n vragen zoals de show ze bouwt, met de knoppen, hun opschrift en de hints erbij
  const haal = app.run(`(n, perf) => {
    const p = P(), uit = [];
    p.perf = perf;
    while (uit.length < n) {
      p.weak = {}; p.learned = {};
      const o = showOpzet(p, 17, -1);
      const g = { idx: 0, qs: [], herhaald: new Set(), themaPlan: o.vragenPlan, insts: o.insts, inst: o.inst, plan: o.plan };
      for (; g.idx < p.settings.perLevel; g.idx++) {
        const pl = g.plan[g.idx];
        const q = pl && pl.type === 'miss' ? genMissing(g.inst, 1, perf, pl.op)
          : pl && pl.type === 'chain' ? genChain(g.inst, 1, perf) : buildQuestion(p, 1, g);
        g.qs.push(q);
        const v = q.tik ? [] : makeChoices(q, keuzeGrens(q, g.inst, 1));
        uit.push({ q, knoppen: v.map(c => ({ v: c, html: toonKeuze(q, c), hint: hintVoor(q, c) })),
          raak: q.tik ? lijnRaak(q, 16 + (q.ans - q.bereik[0]) / (q.bereik[1] - q.bereik[0]) * 288, 320) : null });
      }
    }
    return uit;
  }`);
  const S = oogst('A', ['het antwoord klopt met wat er staat', 'het goede antwoord staat precies één keer op een knop',
    'vier knoppen die allemaal iets anders zeggen', 'een knop zegt wat hij waard is', 'de hint wijst de goede kant op',
    'geen som of knop boven de grens', 'geen knop onder nul', 'een tik op de lijn komt op het goede streepje']);
  const gezien = {}, tafels = new Set();
  let n = 0;
  const HINT_ROND = { dag: 7, maand: 12, seizoen: 4 };
  const pijlHoort = (q, w, v) => {
    const rond = q.kind === 'klok' ? (q.uur24 && q.vorm === 'lees' ? 0 : 720) : q.kind === 'kalender' ? HINT_ROND[q.soort] : null;
    if (q.kind === 'kalender' && q.soort === 'notatie') return null;     // 28/10: daar helpt geen pijl
    if (rond == null) return [w > v ? 'op' : 'neer'];
    if (!rond) return [w > v ? 'later' : 'vroeger'];
    const d = (((w - v) % rond) + rond) % rond;
    return d * 2 === rond ? ['later', 'vroeger'] : [d * 2 < rond ? 'later' : 'vroeger'];   // recht ertegenover: allebei goed
  };
  const keur = (waarvan, grens, hoeveel, perf) => {
    for (const { q, knoppen, raak } of haal(hoeveel, perf)) {
      n++; gezien[q.kind + ' ' + (q.rij || q.op || '')] = 1;
      const id = `${waarvan}: ${q.tmpl}`;
      let w;
      try { w = waar(q); } catch (e) { S.mis('het antwoord klopt met wat er staat', `${id} (${e.message})`); continue; }
      if (w !== q.ans) S.mis('het antwoord klopt met wat er staat', `${id} hoort ${w}, de app zegt ${q.ans}`);
      if (q.op === 'x' && q.kind === 'classic') tafels.add(q.tmpl.split(' ')[0]);
      const som = ['classic', 'missing', 'chain'].includes(q.kind), plusMin = som && /[+−]/.test(q.tmpl);
      if (plusMin && Math.max(w, ...q.tmpl.match(/\d+/g).map(Number)) > grens) S.mis('geen som of knop boven de grens', id);
      if (q.tik) {
        if (raak !== w) S.mis('een tik op de lijn komt op het goede streepje', `${id} -> ${raak}`);
        continue;
      }
      const v = knoppen.map(k => k.v), op = `${id} [${v.join(', ')}]`;
      if (v.filter(x => x === w).length !== 1) S.mis('het goede antwoord staat precies één keer op een knop', op);
      if (v.length !== (q.knop === 'twee' ? 2 : 4) || new Set(knoppen.map(k => k.html.includes('<svg') ? k.html : tekst(k.html))).size !== v.length) S.mis('vier knoppen die allemaal iets anders zeggen', op);
      if (v.some(x => x < 0 || !Number.isInteger(x))) S.mis('geen knop onder nul', op);
      if (plusMin && Math.max(...v) > Math.max(grens, 10)) S.mis('geen som of knop boven de grens', op);
      for (const k of knoppen) {
        let zegt;
        try { zegt = knopWaarde(q, k.html); } catch (e) { zegt = e.message; }
        if (zegt !== k.v) S.mis('een knop zegt wat hij waard is', `${id}: "${tekst(k.html)}" geeft ${k.v} door`);
        if (k.v === w) { if (k.hint) S.mis('de hint wijst de goede kant op', `${id}: een hint bij het goede antwoord`); continue; }
        const hoort = pijlHoort(q, w, k.v);
        if (hoort && !(k.hint && hoort.includes(k.hint.pijl))) S.mis('de hint wijst de goede kant op', `${id}: bij ${k.v} wijst hij ${k.hint && k.hint.pijl}`);
      }
    }
  };
  const PAD = app.LEERPAD.map(r => r.id), OPS = [['+'], ['-'], ['+', '-']];
  for (const perf of [0, 0.5, 1]) {
    // het leerpad, op elke plek erop en met elke grens van de ouder
    for (const max of [10, 20, 100, 1000]) for (const ops of OPS) for (let i = 0; i <= PAD.length; i++) {
      nieuw(app, { ops, max }, p => { p.pad = { klaar: PAD.slice(0, i) }; });
      keur(`tot ${max}, na ${i} rijen`, max, 16, perf);
    }
    // Zelf kiezen: elke rij apart
    for (const ops of OPS) for (const id of PAD) {
      nieuw(app, { ops }, p => Object.assign(p.settings, { modus: 'vrij', kies: [id] }));
      keur('alleen ' + id, 1000, 40, perf);
    }
    for (const ops of [['x'], [':']]) for (let t = 1; t <= 10; t++) {
      nieuw(app, { ops }, p => Object.assign(p.settings, { modus: 'vrij', tables: [t] }));
      keur('tafel van ' + t, 100, 40, perf);
    }
  }
  for (const [k, L] of Object.entries(app.LADDERS)) if (k !== 'tafels') for (const r of L.pad) {
    nieuw(app, {}, p => Object.assign(p.settings, { ops: [], themas: [k], modus: 'vrij', [L.kies]: [r.id] }));
    keur(`${k} ${r.id}`, Infinity, 240, 0.5);
  }
  // zoek het getal en drie getallen komen in een gewone show alleen langs als ze eraan toe is; hier tot elke grens
  const los = app.run(`(soort, max, op, perf) => { const s = { ...P().settings, ops: [op], max };
    const q = soort === 'miss' ? genMissing(s, 1, perf, op) : genChain(s, 1, perf); return q; }`);
  for (const max of [10, 20, 100, 1000]) for (const [soort, op] of [['miss', '+'], ['miss', '-'], ['miss', 'x'], ['chain', '+']]) for (let i = 0; i < 60; i++) {
    const q = los(soort, max, op, (i % 3) / 2);
    const w = waar(q);
    if (w !== q.ans) S.mis('het antwoord klopt met wat er staat', `tot ${max}: ${q.tmpl} hoort ${w}, de app zegt ${q.ans}`);
    if (op !== 'x' && Math.max(w, ...q.tmpl.match(/\d+/g).map(Number)) > max) S.mis('geen som of knop boven de grens', `tot ${max}: ${q.tmpl}`);
  }
  S.af();
  const rijen = Object.entries(app.LADDERS).filter(([k]) => k !== 'tafels').flatMap(([k, L]) => L.pad.map(r => `${k} ${r.id}`));
  const mist = [...rijen, 'classic x', 'classic :', 'missing +', 'missing -', 'chain +'].filter(s => !gezien[s]);
  check(!mist.length && n > 15000, 'A · elke soort vraag kwam langs', `${n} vragen, zonder: ${mist.join(', ')}`);
  check(tafels.size === 10, 'A · een tafel gaat van 1 tot en met 10', [...tafels].join(', '));
  // het laatste redmiddel van drie getallen: geen toeval dat past, dan toch een kloppende som
  const krap = laadApp({ alleenUitgebracht: true });
  nieuw(krap);
  const uit = krap.run('(() => { const echt = Math.random; Math.random = () => 0.999; const q = genChain({ max: 10 }, 1, 1); Math.random = echt; return q; })()');
  check(waar(uit) === uit.ans, 'A · drie getallen kloppen ook als er acht keer niets past', `${uit.tmpl} ${uit.ans}`);
});

/* ================= B · Tellen ================= */
zaak('B', () => {
  const app = laadApp({ alleenUitgebracht: true });
  const haal = app.run(`(n, stem) => {
    const p = P(), uit = []; canSpeak = () => stem;
    for (let i = 0; i < n; i++) { const q = genCount(p); uit.push({ q, kaart: telKaartHTML(q), tegels: q.choices.map(c => telTegelsHTML({ ...q, choices: [c] })) }); }
    return uit;
  }`);
  const S = oogst('B', ['het antwoord klopt met de kaart en de stem', 'het goede antwoord staat precies één keer op een tegel',
    'een tegel toont wat hij waard is', 'niets boven "tot hoeveel"', 'zonder stem geen luistervraag']);
  const soorten = new Set();
  for (let fase = 1; fase <= app.COUNT_STAGE_MAX; fase++) for (let trap = 0; trap < 3; trap++) for (const repr of ['objects', 'dots', 'mix']) for (const qmax of [6, 10]) for (const stem of [true, false]) {
    nieuw(app, { track: 'count' }, p => {
      Object.assign(p.settings, { stage: fase, stageMax: app.COUNT_STAGE_MAX, repr, qmax, modus: 'vrij', kiesFasen: [fase] });
      p.countTrack.rung = trap;
    });
    for (const { q, kaart, tegels } of haal(14, stem)) {
      soorten.add(q.ctype);
      const v = q.choices.map(c => c.v), id = `fase ${fase} trap ${trap} ${q.ctype} [${v.join(', ')}]`;
      let w;
      try { w = telWaar(q, kaart); } catch (e) { S.mis('het antwoord klopt met de kaart en de stem', `${id} (${e.message})`); continue; }
      if (w !== q.ans) S.mis('het antwoord klopt met de kaart en de stem', `${id} hoort ${w}, de app zegt ${q.ans}`);
      if (new Set(v).size !== v.length || v.filter(x => x === w).length !== 1) S.mis('het goede antwoord staat precies één keer op een tegel', id);
      if (Math.max(w, ...v) > (fase === app.COUNT_STAGE_MAX ? 20 : Math.max(qmax, 5))) S.mis('niets boven "tot hoeveel"', id);
      if (!stem && q.ctype === 'listen') S.mis('zonder stem geen luistervraag', id);
      q.choices.forEach((c, i) => {
        const cijfer = (/ct-num">(\d+)/.exec(tegels[i]) || [])[1], stuks = dingen(tegels[i]);
        if (cijfer != null ? Number(cijfer) !== c.v || (stuks && stuks !== c.v) : stuks !== c.v) S.mis('een tegel toont wat hij waard is', `${id}: ${c.v}`);
      });
    }
  }
  S.af();
  check(['compare', 'combine', 'split', 'vriend', 'onemore', 'oneless', 'listen', 'sumdots'].every(s => soorten.has(s)), 'B · elke soort telvraag kwam langs', [...soorten].join(', '));
});

/* ---- Een kind dat speelt ----
   Het ziet alleen de knoppen, en rekent zelf (orakel). `doet(i, q)` zegt hoe
   vaak het mis tikt voor het de goede vindt: 0, 1 of 2. Geeft per vraag wat er
   gebeurde; de show loopt door tot in endLevel, precies zoals in het spel. */
function speler(app) {
  const zicht = zonderScherm(app);
  app.run('zegEnDan = () => {}');   // de volgende vraag vraagt deze speler zelf
  const nu = app.run(`() => ({ g: G, q: G && G.qs[G.idx], idx: G && G.idx, lock: G && G.lock, mode: G && G.mode, kaart: G && G.count ? telKaartHTML(G.qs[G.idx]) : '' })`);
  const tik = app.run('v => submitAnswer(v, null)'), verder = app.run('() => nextStep()');
  const begin = app.run('l => startLevel(l)');
  return function speel(lvl, doet, opties) {
    begin(lvl);
    const { g } = nu(), log = [], p = app.P();
    for (let i = 0; i < g.total; i++) {
      const { q, idx, kaart, mode } = nu();
      const goed = q.count ? telWaar(q, kaart) : waar(q);
      const knoppen = q.tik ? [q.bereik[0], q.bereik[0] + q.bereik[2], q.bereik[1]] : mode === 'typ' ? [goed + 1, goed + 2] : zicht.knoppen.slice();
      const fout = knoppen.filter(v => v !== goed);
      const stap = { q, idx, goed, voor: p.diamonds, encores: p.encores, mis: doet(i, q) };
      for (let m = 0; m < stap.mis; m++) tik(opties && opties.hoogste ? Math.max(...fout.splice(fout.indexOf(Math.max(...fout)), 1)) : fout.shift());
      if (stap.mis < 2) tik(goed);
      if (opties && opties.nogEens) { tik(goed); tik(goed); }
      stap.erna = p.diamonds; stap.encore = p.encores - stap.encores; stap.uitslag = g.uitslag[i];
      stap.dicht = nu().lock;
      log.push(stap);
      if (i === g.total - 1) log.bewaard = app.bestand();   // vóór het eindscherm: dan hoort alles er al te staan
      verder();
    }
    log.g = g;
    return log;
  };
}
const nooit = () => 0;
const eerste = (n, hoe) => i => (i < n ? hoe : 0);

/* ================= C · Een hele show ================= */
zaak('C', () => {
  const app = laadApp({ alleenUitgebracht: true });
  const speel = speler(app);
  const kinderen = {
    'kiezen': [{ ops: ['+', '-'] }, {}],
    'typen': [{ ops: ['+', '-', 'x', ':'] }, { mode: 'typ' }],
    'alle thema\'s': [{ ops: ['+', '-', 'x'], max: 100, themas: ['geld', 'klok', 'kalender', 'lijn'] }, {}],
    'tellen': [{ track: 'count', perLevel: 5 }, {}],
  };
  for (const [naam, [opts, inst]] of Object.entries(kinderen)) {
    const telt = opts.track === 'count', klaar = p => { p.settings.mode = 'kies'; Object.assign(p.settings, inst); };
    const C = s => `C · ${naam}: ${s}`;

    // foutloos: drie sterren, en elke 💎 is na te rekenen
    let p = nieuw(app, opts, klaar);
    const mis = [];
    for (let lvl = 1; lvl <= 8; lvl++) {
      const log = speel(lvl, nooit), g = log.g;
      if (log.some(s => s.uitslag !== 'goed' || !s.dicht)) mis.push(`show ${lvl}: een goed antwoord werd ${log.map(s => s.uitslag)}`);
      const st = log.bewaard.profiles.p1;
      if (st.stars[lvl] !== 3 || st.level !== lvl + 1) mis.push(`show ${lvl}: bewaard ${st.stars[lvl]} sterren, plek ${st.level}`);
      if (st.diamonds !== p.diamonds) mis.push(`show ${lvl}: ${st.diamonds} 💎 bewaard, ${p.diamonds} in beeld`);
      log.forEach((s, i) => {
        // 2, 1 erbij voor snel, elke derde op rij 2 extra, goud keer drie, applaus 5
        const hoort = (2 + 1 + ((i + 1) % 3 === 0 ? 2 : 0)) * (s.q.gold ? 3 : 1) + 5 * s.encore;
        const einde = i === g.total - 1 ? 3 * 5 + Math.floor(g.fan / 25) : 0;   // vijf per ster, en wat er van het publiek overbleef
        if (s.erna - s.voor !== hoort + einde) mis.push(`show ${lvl} vraag ${i + 1}: ${s.erna - s.voor} 💎 en geen ${hoort + einde}`);
      });
      // de finale (de achtste show van wereld 1) eindigt op goud
      if (lvl === app.WORLDS[0].levels && !log[g.total - 1].q.gold) mis.push('de finale eindigt niet op de gouden vraag');
    }
    check(!mis.length, C('foutloos geeft drie sterren, bewaard bij het laatste antwoord, en 💎 volgens de regels'), mis.slice(0, 4).join(' | '));
    check(p.stats.correct === 8 * p.settings.perLevel && p.stats.wrong === 0, C('goed en fout geteld'), JSON.stringify(p.stats));
    check(p.goldHits >= 1, C('de gouden vraag telt voor haar trofee'), String(p.goldHits));

    // nog eens, minder goed: haar sterren en haar plek blijven
    speel(3, eerste(2, 1));
    check(p.stars[3] === 3 && p.level === 9, C('een oude show minder goed overdoen kost niets'), `${p.stars[3]} sterren, plek ${p.level}`);

    // de eerste show van de volgende wereld telt niet mee voor deze
    speel(9, nooit);
    const w = app.worldProgress(p, app.worldForIndex(0)), w2 = app.worldProgress(p, app.worldForIndex(1));
    check(w.gespeeld === 8 && w2.gespeeld === 1, C('elke wereld telt zijn eigen shows'), JSON.stringify([w, w2]));

    // één herkansing is geen drie sterren meer
    p = nieuw(app, opts, klaar);
    let log = speel(1, eerste(1, 1));
    check(p.stars[1] === 2 && log[0].uitslag === 'hint', C('één keer mis en dan goed: twee sterren'), `${p.stars[1]}, ${log[0].uitslag}`);
    check(p.stats.wrong === 1, C('een misser telt als fout'), String(p.stats.wrong));
    if (!telt) check(log[0].q.kind !== 'classic' || !!p.weak[log[0].q.tmpl], C('goed bij de tweede poging: de som blijft lastig'), JSON.stringify(p.weak));

    // twee vragen gemist is nog een show, drie is "Bijna!"
    p = nieuw(app, opts, klaar);
    log = speel(1, eerste(2, 2), { hoogste: true });
    check(p.stars[1] >= 1 && p.stars[1] < 3 && log[0].uitslag === 'mis', C('twee vragen gemist: gehaald, zonder drie sterren'), `${p.stars[1]}, ${log[0].uitslag}`);
    p = nieuw(app, opts, klaar);
    log = speel(1, eerste(telt ? 3 : 8, 2));
    check(p.stars[1] == null && p.level === 1 && log.bewaard.profiles.p1.stats.wrong > 0, C('te veel gemist: "Bijna!", geen ster, en haar plek blijft'), JSON.stringify([p.stars, p.level]));

    // dubbel tikken telt één keer
    p = nieuw(app, opts, klaar);
    log = speel(1, nooit, { nogEens: true });
    check(p.stats.correct === p.settings.perLevel && log.length === p.settings.perLevel, C('drie keer tikken telt één keer'), String(p.stats.correct));
  }

  /* Precies de grens: een show met een gemiste som die later terugkomt. Die
     extra kans kost niets, ook niet als hij wéér misgaat. */
  const uit = [];
  let terug = 0;
  for (let keer = 0; keer < 12; keer++) {
    const p = nieuw(app, { ops: ['+'] });
    p.settings.mode = 'kies';
    let gemist = 0;
    const log = speel(1, (i, q) => (q.terug ? 2 : gemist < 2 && ++gemist ? 2 : 0));
    const t = log.find(s => s.q.terug);
    if (!t) continue;
    terug++;
    if (t.idx < 2 || t.q.tmpl !== log[0].q.tmpl) uit.push(`${t.q.tmpl} terug op ${t.idx + 1}, gemist: ${log[0].q.tmpl}`);
    if (log.g.errors !== 2 || log.g.misses !== 2 || p.stars[1] == null) uit.push(`twee gemist plus de extra kans: ${log.g.errors} gemist, ${log.g.misses} missers, ${p.stars[1]} sterren`);
  }
  check(terug >= 8 && !uit.length, 'C · een gemiste som komt nog één keer terug, niet meteen erna, en dat kost niets', `${terug} keer; ${uit.slice(0, 3).join(' | ')}`);

  // drie gemist is de grens, ook bij acht vragen
  const p3 = nieuw(app, { ops: ['+'] });
  let drie = 0;
  speel(1, (i, q) => (!q.terug && drie++ < 3 ? 2 : 0));
  check(p3.stars[1] == null, 'C · drie vragen gemist is "Bijna!"', String(p3.stars[1]));

  // het cijferblok: 1000 heeft vier cijfers
  nieuw(app, { ops: ['+'], max: 1000 }, p => { p.settings.mode = 'typ'; p.pad = { klaar: app.LEERPAD.map(r => r.id).slice(0, -2) }; });
  const typ = app.run('(() => { startLevel(1); for (const c of "1000") numpadPress(c); return G.input; })()');
  check(typ === '1000', 'C · 1000 past op het cijferblok', typ);
});

/* ================= D · Herhalen ================= */
zaak('D', () => {
  const app = laadApp({ alleenUitgebracht: true });
  const speel = speler(app);
  /* Een kind dat één som niet kent: die hoort terug te komen, vaker dan toeval,
     nooit twee keer in dezelfde show (behalve de extra kans), en als ze hem
     dan wél kent verdwijnt hij, om later nog eens langs te komen. */
  const p = nieuw(app, { ops: ['+', '-'], max: 100 }, p => { p.settings.mode = 'kies'; p.pad = { klaar: ['tot10', 'tot20', 'brug20', 'bouwen100', 'tientallen'] }; p.settings.missNum = p.settings.chain3 = false; });
  let som = null;
  while (!som) speel(1, (i, q) => { if (!som && q.kind === 'classic') { som = q.tmpl; return 2; } return 0; });   // de eerste gewone som
  check(p.weak[som] && p.weak[som].w >= 3, 'D · twee keer mis op een som: hij weegt zwaar', JSON.stringify(p.weak[som]));
  let keren = 0, dubbel = 0, kwijt = 0;
  for (let k = 0; k < 24; k++) {
    const zijn = speel(1, (i, q) => (q.tmpl === som ? 2 : 0)).filter(s => !s.q.terug).map(s => s.q.tmpl);
    keren += zijn.includes(som);
    dubbel += zijn.filter(s => s === som).length > 1;
    if (p.weak[som] == null) kwijt++;
  }
  check(keren >= 12, 'D · wat ze lastig vindt komt terug in de volgende shows', `${keren} van de 24`);
  check(!dubbel && !kwijt, 'D · hoogstens één keer per show, en hij blijft zolang ze hem mist', `${dubbel} dubbel, ${kwijt} kwijt`);
  // nu kent ze hem
  let tot = 0;
  while (p.weak[som] && tot++ < 60) speel(1, nooit);
  check(!p.weak[som] && p.learned[som], 'D · na een paar keer goed is hij niet lastig meer maar geleerd', JSON.stringify([p.weak[som], p.learned[som]]));
  if (p.learned[som]) {
    const beurt = app.run('som => { const p = P(), s = { ...vraagInst(p), ops: ["+", "-"], max: 100, ...padStand(p.settings, "alles") }; const q = pickRefresh(p, s, k => k === som); return !!q; }');
    const af = p.learned[som].due, meteen = beurt(som);
    p.learned[som].due = 0;
    const straks = beurt(som);
    p.learned[som].due = af;
    check(!meteen && straks, 'D · net geleerd is nog niet aan de beurt, later wel', JSON.stringify([meteen, straks, p.learned[som]]));
    const klok = () => p.stats.correct + p.stats.wrong;
    const sinds = klok(), eersteWacht = p.learned[som].iv;
    let gezien = null;
    for (let k = 0; k < 120 && gezien == null; k++) if (speel(1, nooit).some(s => s.q.tmpl === som)) gezien = klok() - sinds;
    check(gezien != null && gezien >= eersteWacht / 2, 'D · geleerd komt later nog eens langs, niet meteen', `na ${gezien} vragen, wachttijd ${eersteWacht}`);
    check(p.learned[som] && p.learned[som].iv > eersteWacht, 'D · en daarna duurt het langer', JSON.stringify(p.learned[som]));
    // en mist ze hem dan toch, dan is hij weer lastig
    for (let k = 0; k < 200 && !p.weak[som]; k++) speel(1, (i, q) => (q.tmpl === som ? 2 : 0));
    check(p.weak[som] && !p.learned[som], 'D · toch weer mis: van geleerd terug naar lastig', JSON.stringify([p.weak[som], p.learned[som]]));
  }
  // de zwaarste som het vaakst
  const vaak = app.run(`(() => { const p = P(); p.weak = { '3 + 4 = @': { ans: 7, op: '+', kind: 'classic', w: 6 }, '2 + 6 = @': { ans: 8, op: '+', kind: 'classic', w: 1 } };
    const s = { ...p.settings, ops: ['+'], max: 100, ...padStand(p.settings, 'alles') }, tel = {}; for (let i = 0; i < 700; i++) { const q = pickWeak(p, s); if (q) tel[q.tmpl] = (tel[q.tmpl] || 0) + 1; } return tel; })()`);
  check(vaak['3 + 4 = @'] > 3 * vaak['2 + 6 = @'], 'D · wat ze het vaakst mist komt het vaakst terug', JSON.stringify(vaak));
});

/* ================= E · De richting ================= */
zaak('E', () => {
  const app = laadApp({ alleenUitgebracht: true });
  const speel = speler(app);
  const gemiddeld = l => l.reduce((a, b) => a + b, 0) / l.length;
  // twee kinderen op dezelfde plek (alles tot 20 mag): het ene mist veel, het andere niets
  const kind = (mis, opts, na) => {
    const p = nieuw(app, Object.assign({ ops: ['+'], max: 100 }, opts), p => { p.settings.modus = 'vrij'; p.settings.kies = ['tot100', 'brug100']; p.settings.mode = 'kies'; if (na) na(p); });
    const logs = Array.from({ length: 16 }, () => speel(1, mis));
    return { p, logs, som: gemiddeld(logs.slice(6).flat().filter(s => s.q.kind === 'classic' && !s.q.terug).map(s => s.goed)) };
  };
  const vlot = kind(nooit), moeite = kind(() => 2);
  check(moeite.p.perf < 0.3 && vlot.p.perf > 0.7, 'E · haar niveau volgt haar antwoorden', `${moeite.p.perf.toFixed(2)} en ${vlot.p.perf.toFixed(2)}`);
  check(moeite.som < vlot.som * 0.85, 'E · wie veel mist krijgt kleinere sommen dan wie alles kent', `gemiddeld ${moeite.som.toFixed(1)} tegen ${vlot.som.toFixed(1)}`);

  // de ladders: alleen wie het haalt gaat verder
  for (const [wat, opts, plek] of [
    ['het leerpad', { ops: ['+', '-'], max: 20 }, p => (p.pad ? p.pad.klaar.length : 0)],
    ['de tafels', { ops: ['x'] }, p => ['tafels2510', 'tafels34', 'tafels69', 'alles'].indexOf(app.ladderNu(p, 'tafels'))]]) {
    let p = nieuw(app, opts);
    const van = plek(p);
    for (let i = 0; i < 14; i++) speel(1, (n, q) => (q.terug ? 0 : 2));
    const zonder = plek(p) - van;
    p = nieuw(app, opts);
    for (let i = 0; i < 14; i++) speel(1, nooit);
    const na = plek(p);
    check(zonder === 0 && na !== van, `E · ${wat}: wie alles mist blijft staan, wie alles kent gaat verder`, `${zonder} en ${van} -> ${na}`);
  }

  // met één ster haalt ze de show, maar kent ze de rij nog niet
  const net = nieuw(app, { ops: ['+', '-'], max: 20 });
  const sterren = Array.from({ length: 14 }, () => { let n = 0; speel(1, (i, q) => (!q.terug && n++ < 5 ? 1 : 0)); return net.stars[1]; });
  check(sterren.every(s => s === 1) && !(net.pad && net.pad.klaar.length), 'E · het leerpad: shows met één ster schuiven niet door', JSON.stringify([sterren, net.pad]));

  // Tellen: omhoog als het lukt, terug als het te moeilijk werd, en nooit over de grens van de ouder
  const tel = nieuw(app, { track: 'count', perLevel: 5 }, p => { p.settings.stage = 1; p.settings.stageMax = 4; });
  const fasen = Array.from({ length: 40 }, () => { speel(1, nooit); return app.countLiveStage(tel); });
  check(Math.max(...fasen) === 4 && fasen[fasen.length - 1] === 4, 'E · Tellen klimt tot de grens van de ouder en niet verder', fasen.join(''));
  check(tel.countTrack.stage <= 4, 'E · Tellen onthoudt geen fase boven die grens', String(tel.countTrack.stage));
  for (let i = 0; i < 8; i++) speel(1, () => 2);
  check(app.countLiveStage(tel) < 4, 'E · Tellen gaat terug als het niet lukt', String(app.countLiveStage(tel)));
  // de trap binnen een fase: drie goed op rij omhoog, een gemiste vraag omlaag
  const trap = nieuw(app, { track: 'count', perLevel: 5 }, p => { p.settings.stage = 3; });
  const trappen = [];
  speel(1, i => { trappen.push(trap.countTrack.rung || 0); return i === 4 ? 2 : 0; });
  check(trappen.join() === '0,0,0,1,1' && (trap.countTrack.rung || 0) === 0, 'E · Tellen: drie goed op rij een trapje op, gemist een trapje af', trappen.join() + ' en dan ' + trap.countTrack.rung);

  /* Zoek het getal en drie getallen: pas als plus en min goed zitten, rustig
     opgebouwd, en een pauze als het niet gaat. */
  const speciaal = logs => logs.map(l => l.filter(s => s.q.kind === 'missing' && !s.q.terug).length);
  const metMin = { missNum: true, chain3: false };
  const p = nieuw(app, { ops: ['+'], max: 20 }, p => { Object.assign(p.settings, metMin); p.pad = { klaar: app.LEERPAD.map(r => r.id) }; });
  const eersteShow = speel(1, nooit);
  check(!eersteShow.some(s => s.q.kind === 'missing'), 'E · een verse ster krijgt niet meteen zoek het getal', '');
  const goed = speciaal(Array.from({ length: 20 }, () => speel(1, nooit)));
  check(goed.some(Boolean), 'E · wie vlot is krijgt zoek het getal', goed.join(''));
  const begin = goed.findIndex(Boolean);
  check(goed.slice(begin, begin + 3).every(n => n <= 1), 'E · en dan eerst hoogstens één per show', goed.join(''));
  const zoekMis = speciaal(Array.from({ length: 30 }, () => speel(1, (i, q) => (q.kind === 'missing' ? 2 : 0))));
  check(goed.slice(-12).filter(n => n === 2).length > 6 && zoekMis.slice(2).every(n => n <= 1), 'E · mist ze die, dan komen er minder', `${goed.join('')} dan ${zoekMis.join('')}`);
  const plusMis = speciaal(Array.from({ length: 16 }, () => speel(1, (i, q) => (q.kind === 'classic' ? 2 : 0))));
  check(plusMis.slice(-8).every(n => !n), 'E · en gaat plus zelf niet meer, dan geen enkele', plusMis.join(''));
  nieuw(app, { ops: ['+'], max: 20 }, p => { Object.assign(p.settings, metMin); p.pad = { klaar: app.LEERPAD.map(r => r.id) }; });
  // elke som pas bij de tweede keer goed. Om en om missen zat precies op de grens van opMastered: dan hing het van het toeval af
  const half = speciaal(Array.from({ length: 20 }, () => speel(1, (i, q) => (q.terug ? 0 : 1))));
  check(half.every(n => !n), 'E · wie plus nog niet echt kent, krijgt ze niet', half.join(''));

  // drie getallen: mist ze die telkens, dan blijven ze een tijd weg
  nieuw(app, { ops: ['+'], max: 20 }, p => { Object.assign(p.settings, { missNum: false, chain3: true }); p.pad = { klaar: app.LEERPAD.map(r => r.id) }; });
  const drieMis = Array.from({ length: 40 }, () => speel(1, (i, q) => (q.kind === 'chain' ? 2 : 0)).filter(s => s.q.kind === 'chain' && !s.q.terug).length);
  const van = drieMis.findIndex(Boolean);
  check(van >= 0 && /0{2}/.test(drieMis.slice(van).join('')), 'E · drie getallen die niet lukken nemen pauze', drieMis.join(''));

  // wat ze goed had telt voor haar trofeeën: over het tiental, zoek het getal, drie getallen
  const leer = nieuw(app, { ops: ['+'], max: 20 }, p => { p.pad = { klaar: app.LEERPAD.map(r => r.id) }; });
  const zag = Array.from({ length: 16 }, () => speel(1, nooit)).flat().map(s => s.q.kind);
  const had = k => zag.filter(x => x === k).length;
  check(had('missing') > 1 && leer.leer.zoek === had('missing') && leer.leer.drie === had('chain'), 'E · Nieuw geleerd telt elke goede', JSON.stringify([leer.leer, had('missing'), had('chain')]));

  // wennen: een nieuwe grens begint laag en is na een paar shows open
  const w = nieuw(app, { ops: ['+'], max: 100 }, p => { p.settings.wennen = app.WEN_SHOWS; });
  const dicht = app.wenPlafond(w.settings, 100);
  for (let i = 0; i < app.WEN_SHOWS; i++) speel(1, nooit);
  check(w.settings.wennen === 0 && app.wenPlafond(w.settings, 100) > dicht, 'E · wennen aan een nieuwe grens gaat na elke show verder open', `${w.settings.wennen}, ${dicht} -> ${app.wenPlafond(w.settings, 100)}`);
});

/* ================= F · Wat ze ermee wint ================= */
zaak('F', () => {
  const app = laadApp({ alleenUitgebracht: true });
  const speel = speler(app);
  const p = nieuw(app, { ops: ['+', '-', 'x'], max: 20, themas: ['geld', 'klok', 'kalender', 'lijn'] }, p => { p.settings.mode = 'kies'; });
  // spelen tot ze in elk thema tien vragen goed had
  const soorten = ['tafels', 'geld', 'klok', 'kalender', 'lijn'];
  const goed = k => ((p.stats.thema || {})[k] || [0])[0];
  const los = [];   // thema's waar tien goed was, zonder dat de trofee klaarlag
  for (let i = 0; i < 80 && soorten.some(k => goed(k) < 10); i++) {
    speel(Math.min(i + 1, 8), nooit);
    for (const k of soorten) if (goed(k) >= 10 && !p.readyTrophies.includes(app.THEMA_TROFEE + k)) los.push(k);
  }
  check(soorten.every(k => goed(k) >= 10), 'F · elk gekozen thema komt in de shows', JSON.stringify(p.stats.thema));
  check(!los.length, 'F · tien goed in een thema: zijn trofee ligt klaar', [...new Set(los)].join(', ') + ' / ' + p.readyTrophies.join());
  const oud = p.readyTrophies.filter(app.isRetiredTrophy);
  check(!oud.length, 'F · geen trofee die met pensioen is', oud.join());
  const id = p.readyTrophies[0];
  app.awardTrophy(p, id);
  check(p.trophies.includes(id) && !p.readyTrophies.includes(id), 'F · een geopende trofee ligt niet nog eens klaar', JSON.stringify([p.trophies, p.readyTrophies]));

  // kopen: nooit onder nul, precies de prijs eraf, en bewaard
  const koop = app.run('id => confirmShopBuy(id)');
  const duur = app.ITEMS.find(it => it.price > 20 && !p.owned.includes(it.id) && !app.isBeloning(it.id));
  p.diamonds = duur.price - 1;
  koop(duur.id);
  check(p.diamonds === duur.price - 1 && !p.owned.includes(duur.id), 'F · te weinig 💎: niets gekocht, niets weg', `${duur.id} ${p.diamonds}`);
  p.diamonds = duur.price + 7;
  koop(duur.id);
  const st = app.bestand().profiles.p1;
  check(st.diamonds === 7 && st.owned.includes(duur.id), 'F · genoeg 💎: van haar, de prijs eraf, en bewaard', `${duur.id} ${st.diamonds}`);
  const schat = app.ITEMS.find(it => app.isBeloning(it.id) && !p.owned.includes(it.id));
  p.diamonds = 999;
  koop(schat.id);
  check(p.diamonds === 999 && !p.owned.includes(schat.id), 'F · de schat van een wereld is niet te koop', schat.id);
});

klaar();
