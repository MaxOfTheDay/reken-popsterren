/*
 * Test-suite voor de telmodus (lees-vrije modus).
 *
 * Controleert per fase (1-12) en per rung dat GELUID, OPGAVE en VISUALISATIE
 * hetzelfde getal vertellen. Elke vraag wordt echt gerenderd in een browser;
 * daarna tellen we de stippen/voorwerpen in de DOM en vergelijken die met de
 * bedoelde getallen uit de vraag. Zo vangen we fouten als "5 - 3 toont maar
 * 2 stippen" automatisch af.
 *
 * Draaien:
 *   npm install
 *   npm run test:tellen        (of: npm test voor alle suites)
 *
 * Optioneel: SAMPLES=100 voor een grotere steekproef, CHROME=/pad/naar/chrome
 * om een eigen browser te gebruiken.
 */
const { launch, cacheFonts, APP_URL } = require('./browser');

const SAMPLES = Number(process.env.SAMPLES || 40);   // vragen per fase/rung-combinatie

const NUM_NL = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'];
const numWordNode = n => NUM_NL[n];
// grof: zonder emoji en dubbele spaties, genoeg om een gezegde zin terug te kennen
const spreekbaarNode = t => String(t).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
const fails = [];
const counts = {};
function check(ok, label, detail) {
  counts[label] = counts[label] || { pass: 0, fail: 0 };
  if (ok) counts[label].pass++;
  else { counts[label].fail++; if (fails.length < 40) fails.push(`${label}: ${detail}`); }
}

(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await cacheFonts(page);
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_CONNECTION_RESET/.test(m.text())) pageErrors.push('CONSOLE ' + m.text()); });

  await page.goto(APP_URL);
  await page.waitForTimeout(400);

  // Spraak opvangen i.p.v. uitspreken, zodat we kunnen controleren wát er klinkt.
  await page.evaluate(() => {
    window.__spoken = [];
    window.speechSynthesis.speak = u => { window.__spoken.push(u.text); };
    window.hasSpeech = () => true;
    db.sound = true;
  });

  // Zelf een telprofiel maken en kiezen (zodat G bestaat). Een verse installatie
  // heeft geen sterren meer, dus de test zet er zelf een neer -- en kiest hem via
  // selectProfile i.p.v. via de zoveelste kaart, zodat de test niet meer afhangt
  // van de volgorde waarin de kaarten staan.
  await page.evaluate(() => {
    db.profiles.t1 = defaultProfile('Telster', 'dress_roze', { ...COUNT_OPTS, hair: 'hair_blond' });
    db.profiles.t1.order = 0;
    const p = db.profiles.t1;
    p.settings.track = 'count';
    p.settings.numerals = true;
    p.settings.stage = 1; p.settings.stageMax = COUNT_STAGE_MAX; p.settings.qmax = 10;
    save();
    renderProfiles();
    selectProfile('t1');
  });
  await page.waitForTimeout(200);
  await page.click('.tour-stop.next');
  await page.waitForTimeout(400);

  for (const repr of ['objects', 'dots']) {
    for (let stage = 1; stage <= 12; stage++) {
      const rungs = await page.evaluate(s => countStageInfo(s).rungs, stage);
      for (let rung = 0; rung < rungs; rung++) {
        const results = await page.evaluate(({ stage, rung, repr, samples }) => {
          const p = P();
          p.settings.repr = repr;
          p.settings.stage = 1; p.settings.stageMax = COUNT_STAGE_MAX;
          p.countTrack = { stage, rung, streak: 0, seen: 0, acc: 0.6 };

          // Tel de zichtbare "dingen" binnen een element, per soort.
          const tally = root => ({
            marks: root.querySelectorAll('.cg-obj, .cg-dot, .df-dot').length,
            xed: root.querySelectorAll('.cg-obj.xed, .df-dot.xed').length,
            hidden: root.querySelectorAll('.tf-cell.hidden').length,
            numeral: (root.querySelector('.ct-num') || {}).textContent,
            bignum: (root.querySelector('.cq-bignum') || {}).textContent,
            label: !!root.querySelector('.cq-label'),
            ear: !!root.querySelector('.cq-listen'),
          });

          const out = [];
          for (let i = 0; i < samples; i++) {
            window.__spoken = [];
            const q = genCount(p);
            G.qs[G.idx] = q;
            G.mode = 'count';
            drawCountQuestion(q);
            renderCountAnswers(q, document.getElementById('answer-area'));
            const card = document.getElementById('question-text');
            const tiles = [...document.querySelectorAll('.count-tile')].map(t => ({
              v: Number(t.dataset.v), ...tally(t),
            }));
            // Passen de antwoordknoppen (en hun raampjes) binnen de rij? Een raam
            // dat van zichzelf breder is dan zijn kolom duwde de rij vroeger het
            // scherm uit: de derde knop stond dan half buiten beeld.
            const wrap = document.querySelector('.count-tiles');
            const spill = [...document.querySelectorAll('.count-tile')].some(t =>
              [...t.querySelectorAll('.cgroup, .cframe, .dframe, .ct-num')].some(
                el => el.getBoundingClientRect().width > t.clientWidth + 1));
            out.push({
              ctype: q.ctype, ans: q.ans, prompt: q.prompt, repr: q.repr, cap: q.cap,
              support: q.support, along: !!q.along, compare: q.compare || null,
              card: JSON.parse(JSON.stringify(q.card)),
              choices: q.choices.map(c => ({ v: c.v, kind: c.kind, n: c.n })),
              seen: tally(card),
              tiles,
              spoken: window.__spoken.slice(),
              overflow: card.scrollWidth > card.clientWidth + 1,
              tileOverflow: wrap.scrollWidth > wrap.clientWidth + 1,
              tileSpill: spill,
            });
          }
          return out;
        }, { stage, rung, repr, samples: SAMPLES });

        for (const r of results) {
          const where = `fase ${stage} rung ${rung} ${repr} ${r.ctype}`;

          /* ---- algemeen: opgave klopt met de antwoordknoppen ---- */
          check(typeof r.ans === 'number' && r.ans >= 0, 'antwoord is een getal', `${where} ans=${r.ans}`);
          const vals = r.choices.map(c => c.v);
          check(vals.filter(v => v === r.ans).length === 1, 'juist antwoord staat precies één keer bij de keuzes', `${where} ans=${r.ans} keuzes=${vals}`);
          check(new Set(vals).size === vals.length, 'geen dubbele antwoordknoppen', `${where} keuzes=${vals}`);

          /* ---- geluid: er wordt iets zinnigs voorgelezen ---- */
          check(typeof r.prompt === 'string' && r.prompt.length > 0, 'vraag heeft een gesproken tekst', where);
          // Bij één-meer/minder mét volle steun klinkt de vraag pas ná het animatiestapje;
          // dat is bewust (eerst zien wat er verandert, dan de vraag horen).
          const deferred = r.card.kind === 'delta' && r.support === 'full';
          if (!deferred) check(r.spoken.length > 0, 'er wordt daadwerkelijk iets uitgesproken', `${where} prompt=${r.prompt}`);

          /* ---- visualisatie: het beeld toont dezelfde getallen als de opgave ---- */
          const c = r.card;
          if (c.kind === 'group') {
            check(r.seen.marks === c.n, 'kaart toont evenveel dingen als gevraagd', `${where} verwacht ${c.n}, zag ${r.seen.marks}`);
          } else if (c.kind === 'delta') {
            check(r.seen.marks === c.base, 'één-meer/minder start met de basisgroep', `${where} verwacht ${c.base}, zag ${r.seen.marks}`);
            check(r.ans === c.base + c.dir, 'antwoord = basis ± 1', `${where} base=${c.base} dir=${c.dir} ans=${r.ans}`);
          } else if (c.kind === 'combine') {
            check(r.seen.marks === c.a + c.b, 'samenvoegen toont beide groepjes', `${where} verwacht ${c.a}+${c.b}, zag ${r.seen.marks}`);
            check(r.ans === c.a + c.b, 'antwoord = a + b', `${where} ans=${r.ans}`);
          } else if (c.kind === 'split') {
            check(r.seen.marks === c.shown, 'splitsen toont het zichtbare deel', `${where} verwacht ${c.shown}, zag ${r.seen.marks}`);
            check(r.seen.hidden === c.total - c.shown, 'splitsen verbergt de rest achter het gordijn', `${where} verwacht ${c.total - c.shown}, zag ${r.seen.hidden}`);
            check(r.ans === c.total - c.shown, 'antwoord = verstopte hoeveelheid', `${where} ans=${r.ans}`);
          } else if (c.kind === 'bignum') {
            check(Number(r.seen.bignum) === c.n, 'cijferkaart toont het juiste cijfer', `${where} zag ${r.seen.bignum}`);
          } else if (c.kind === 'tiental') {
            check(r.seen.marks === c.n && c.n >= 11 && c.n <= 20, 'tot 20: het raam toont tien en nog wat', `${where} verwacht ${c.n}, zag ${r.seen.marks}`);
          } else if (c.kind === 'vriend') {
            check(r.seen.marks === c.n, 'vriendjes: het raam toont de gevulde vakjes', `${where} verwacht ${c.n}, zag ${r.seen.marks}`);
            check(r.ans === c.doel - c.n && (c.doel === 5 || c.doel === 10), 'vriendjes: antwoord = de lege vakjes tot vijf of tien', `${where} n=${c.n} doel=${c.doel} ans=${r.ans}`);
          } else if (c.kind === 'tap') {
            check(r.seen.marks === c.n, 'tik en tel toont evenveel voorwerpen als gevraagd', `${where} verwacht ${c.n}, zag ${r.seen.marks}`);
            check(Array.isArray(c.pos) && c.pos.length === c.n, 'tik en tel heeft een plek per voorwerp', `${where} pos=${JSON.stringify(c.pos)}`);
          } else if (c.kind === 'listen') {
            check(r.seen.ear && r.seen.marks === 0, 'luistervraag toont geen hoeveelheid', where);
            check(r.spoken.join(' ').length > 0, 'luistervraag spreekt het getal uit', where);
          } else if (c.kind === 'label') {
            check(r.seen.label, 'vergelijkvraag toont een opdrachtlabel', where);
          } else if (c.kind === 'sum') {
            if (c.style === 'sym') {
              if (c.op === '-') {
                // wegstrepen: de héle startgroep staat er, met b doorgestreept
                check(r.seen.marks === c.a, 'aftrekken toont de hele startgroep', `${where} ${c.a}-${c.b}: verwacht ${c.a}, zag ${r.seen.marks}`);
                check(r.seen.xed === c.b, 'aftrekken streept het weggenomen deel door', `${where} ${c.a}-${c.b}: verwacht ${c.b} doorgestreept, zag ${r.seen.xed}`);
              } else {
                check(r.seen.marks === c.a + c.b, 'optellen toont beide groepjes', `${where} ${c.a}+${c.b}: zag ${r.seen.marks}`);
              }
            } else if (r.support !== 'none' && c.support !== 'none') {
              check(r.seen.marks === c.a + c.b, 'stippen onder de cijfers kloppen met de som', `${where} ${c.a}${c.op}${c.b}: verwacht ${c.a + c.b} stippen, zag ${r.seen.marks}`);
            }
            const expect = c.op === '-' ? c.a - c.b : c.a + c.b;
            check(r.ans === expect, 'antwoord klopt met de som', `${where} ${c.a}${c.op}${c.b} ans=${r.ans}`);
            // gesproken som noemt beide getallen
            const spoken = r.prompt || '';
            check(/\d|één|twee|drie|vier|vijf|zes|zeven|acht|negen|tien/i.test(spoken), 'som wordt met getallen voorgelezen', `${where} prompt=${spoken}`);
          }

          /* ---- antwoordknoppen tonen hun eigen hoeveelheid ---- */
          for (const t of r.tiles) {
            const ch = r.choices.find(x => x.v === t.v);
            if (!ch) continue;
            if (ch.kind === 'group') {
              check(t.marks === ch.n, 'antwoordknop toont zijn eigen hoeveelheid', `${where} knop ${t.v}: zag ${t.marks}`);
            } else if (ch.kind === 'numeral') {
              check(Number(t.numeral) === t.v, 'cijferknop toont het juiste cijfer', `${where} knop ${t.v}: zag ${t.numeral}`);
              if (r.support === 'full' || r.support === 'faint') {
                check(t.marks === t.v, 'stippen onder de cijferknop kloppen', `${where} knop ${t.v}: zag ${t.marks} stippen`);
              }
            }
          }

          check(!r.overflow, 'vraagkaart loopt niet over de rand', where);
          check(!r.tileOverflow, 'antwoordknoppen blijven binnen het scherm', where);
          check(!r.tileSpill, 'de tekening past binnen zijn antwoordknop', where);
        }
      }
    }
  }

  /* ---- geluid: telwoorden klinken als telwoord, niet als lidwoord ---- */
  const words = await page.evaluate(() => [0, 1, 2, 5, 10].map(numWord));
  check(words[1] === 'één', 'de 1 wordt als telwoord "één" uitgesproken', `numWord(1) = ${words[1]}`);
  check(words[0] === 'nul' && words[2] === 'twee' && words[4] === 'tien', 'overige telwoorden kloppen', words.join(','));

  /* ---- geluid: geen na-ijlende telstem van een vórige vraag ---- */
  const bleed = await page.evaluate(async () => {
    const p = P();
    p.settings.repr = 'objects';
    p.countTrack = { stage: 2, rung: 2, streak: 0, seen: 0, acc: 0.6 };
    // forceer een meetel-vraag met veel objecten
    let q = null;
    for (let i = 0; i < 60 && !q; i++) { const c = genCount(p); if (c.along && c.card.n >= 4) q = c; }
    if (!q) return { skipped: true };
    G.qs[G.idx] = q; G.mode = 'count';
    window.__spoken = [];
    drawCountQuestion(q);
    await new Promise(r => setTimeout(r, 700));           // meetellen is bezig
    // kind antwoordt snel: volgende vraag verschijnt
    const q2 = { kind: 'count', count: true, ctype: 'count', stage: 2, emoji: '⭐', repr: 'objects',
                 cap: 5, support: 'full', ans: 2, card: { kind: 'group', n: 2, emoji: '⭐', repr: 'objects', cap: 5 },
                 choices: [{ v: 2, kind: 'group', n: 2, emoji: '⭐', repr: 'objects', cap: 5 }] };
    G.qs[G.idx] = q2;
    drawCountQuestion(q2);
    window.__spoken = [];
    await new Promise(r => setTimeout(r, 2200));          // ruim langer dan één telstap
    return { after: window.__spoken.slice(), n: q.card.n };
  });
  if (!bleed.skipped) {
    check(bleed.after.length === 0, 'telstem van de vorige vraag stopt bij een nieuwe vraag',
      `hoorde nog: ${JSON.stringify(bleed.after)}`);
  }

  /* ---- tik en tel: het kind telt zelf, en de knoppen wachten erop ---- */
  const tap = await page.evaluate(async () => {
    const p = P();
    p.settings.repr = 'objects'; p.settings.numerals = true;
    p.countTrack = { stage: 2, rung: 2, streak: 0, seen: 0, acc: 0.6 };
    let q = null;
    for (let i = 0; i < 400 && !q; i++) { const c = genCount(p); if (c.ctype === 'tap' && c.ans >= 3) q = c; }
    if (!q) return { skipped: true };
    G.qs[G.idx] = q; G.mode = 'count'; G.lock = false;
    drawCountQuestion(q); renderCountAnswers(q, document.getElementById('answer-area'));
    const rij = () => document.querySelector('#answer-area .count-tiles');
    const voor = rij().classList.contains('wacht');
    // zonder stem zegt niets dat je moet tellen: na een tijdje wijst er een 👆
    const hand = () => document.querySelectorAll('#question-text .tap-obj:not(.geteld) .wijs-hand').length;
    const wijs = { meteen: hand() };
    await new Promise(r => setTimeout(r, TIKTEL_STIL + 150));
    wijs.straks = hand();
    rij().firstElementChild.click();                  // het toetsenbord op een gedempt antwoord
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    wijs.wip = document.querySelectorAll('#question-text .tap-obj.kijk-hier').length;
    wijs.telt = G.retried || G.lock; wijs.nog = hand();
    window.__spoken = [];
    const objs = [...document.querySelectorAll('#question-text .tap-obj')];
    objs[0].click(); objs[0].click();                 // twee keer op dezelfde: telt één keer
    const naDubbel = window.__spoken.length;
    wijs.na = document.querySelectorAll('#question-text .wijs-hand').length;
    objs.slice(1).forEach(o => o.click());
    return { skipped: false, n: q.ans, voor, wijs, naDubbel, na: rij().classList.contains('wacht'),
      spoken: window.__spoken.slice(), nrs: objs.map(o => o.dataset.nr), getikt: !!q.getikt };
  });
  if (!tap.skipped) {
    check(tap.voor === true, 'tik en tel: de antwoordknoppen wachten tot alles geteld is', JSON.stringify(tap));
    check(tap.wijs.meteen === 0 && tap.wijs.straks === 1 && tap.wijs.na === 0,
      'tik en tel: na een stilte wijst een 👆 naar een voorwerp, tot de eerste tik', JSON.stringify(tap.wijs));
    check(tap.wijs.wip === tap.n && !tap.wijs.telt && tap.wijs.nog === 1,
      'tik en tel: een gedempt antwoord laat de voorwerpen wippen, en telt niet als antwoord', JSON.stringify(tap.wijs));
    check(tap.naDubbel === 1, 'tik en tel: een tweede tik op hetzelfde voorwerp telt niet', JSON.stringify(tap.spoken));
    check(tap.na === false && tap.getikt, 'tik en tel: na het laatste voorwerp zijn de knoppen tikbaar', JSON.stringify(tap));
    const verwacht = Array.from({ length: tap.n - 1 }, (_, i) => numWordNode(i + 1));
    check(JSON.stringify(tap.spoken.slice(0, tap.n - 1)) === JSON.stringify(verwacht)
      && tap.spoken[tap.n - 1].startsWith(numWordNode(tap.n) + '!'),
      'tik en tel: de stem telt mee, en zegt het laatste telwoord als het antwoord', JSON.stringify(tap.spoken));
    check(JSON.stringify(tap.nrs) === JSON.stringify(Array.from({ length: tap.n }, (_, i) => String(i + 1))),
      'tik en tel: elk voorwerp krijgt zijn eigen nummer', JSON.stringify(tap.nrs));
  }

  /* ---- nul, en groot tegen klein ---- */
  const randen = await page.evaluate(() => {
    const p = P(); p.settings.repr = 'objects';
    p.countTrack = { stage: 7, rung: countTopRung(7), streak: 0, seen: 0, acc: 0.6 };
    let nul = null;
    for (let i = 0; i < 2000 && !nul; i++) { const q = genCount(p); if (q.ans === 0) nul = q; }
    let nulTegel = null;
    if (nul) {
      G.qs[G.idx] = nul; drawCountQuestion(nul); renderCountAnswers(nul, document.getElementById('answer-area'));
      const t = document.querySelector('.count-tile[data-v="0"]');
      nulTegel = t && { leeg: t.querySelectorAll('.df-dot').length, raam: !!t.querySelector('.dframe') };
    }
    p.countTrack = { stage: 3, rung: countTopRung(3), streak: 0, seen: 0, acc: 0.6 };
    let gk = null;
    for (let i = 0; i < 400 && !gk; i++) { const q = genCount(p); if (q.choices.some(c => c.cls === 'groot')) gk = q; }
    let klopt = false;
    if (gk) {
      const lo = Math.min(...gk.choices.map(c => c.v)), hi = Math.max(...gk.choices.map(c => c.v));
      klopt = gk.choices.find(c => c.v === lo).cls === 'groot' && gk.choices.filter(c => c.v !== lo).every(c => c.cls === 'klein') && hi > lo;
      G.qs[G.idx] = gk; drawCountQuestion(gk); renderCountAnswers(gk, document.getElementById('answer-area'));
    }
    return { nul: !!nul, nulTegel, gk: !!gk, klopt, grootInBeeld: !!document.querySelector('.count-tile .cgroup.groot') };
  });
  check(randen.nul && randen.nulTegel && randen.nulTegel.raam && randen.nulTegel.leeg === 0,
    'één eraf van één: nul komt voor, als leeg raampje', JSON.stringify(randen));
  check(randen.gk && randen.klopt && randen.grootInBeeld,
    'meer/minder bovenaan: de kleinste groep groot, de rest klein', JSON.stringify(randen));

  /* ---- afleiders blijven binnen het bereik van de vraag ----
     De rendering-controle hierboven trekt per fase/rung één willekeurige vraag,
     dus een afleider die net buiten bereik valt kwam maar in ongeveer één op de
     zes runs bovendrijven (fase 8 "split" gaf soms 11 terwijl het raam op 10
     staat -- de knop tekende er dan 10). Dit is dezelfde eis, maar uitputtend:
     duizenden vragen per fase, puur op de getallen, zonder te renderen. Zo faalt
     hij altijd als hij faalt, en niet af en toe. */
  const range = await page.evaluate(() => {
    const bad = [];
    const p = P();
    p.settings.repr = 'objects';
    for (let stage = 1; stage <= 12; stage++) {
      const top = countTopRung(stage);
      for (let rung = 0; rung <= top; rung++) {
        p.countTrack = { stage, rung, streak: 0, seen: 0, acc: 0.6 };
        const max = countDifficulty(p, stage).effMax;
        for (let i = 0; i < 300; i++) {
          const q = genCount(p);
          for (const c of q.choices) {
            const v = c.v;
            if (v < 0 || v > max) bad.push(`fase ${stage} rung ${rung} (${q.ctype}): knop ${v} valt buiten 0..${max}`);
          }
          if (q.ans > max) bad.push(`fase ${stage} rung ${rung} (${q.ctype}): antwoord ${q.ans} > max ${max}`);
        }
      }
    }
    return bad;
  });
  check(range.length === 0, 'elke antwoordknop blijft binnen het bereik van zijn fase',
    range.slice(0, 3).join(' | ') + (range.length > 3 ? ` (+${range.length - 3} meer)` : ''));

  /* ---- Geen klok in de telmodus ----
     De vraag wordt hier voorgelezen, en de spotlight-balk liep leeg terwijl het
     spel nog praatte. Nu is er geen balk en geen teller; elk antwoord dat in één
     keer goed is krijgt de +1 💎 die vroeger aan snel-genoeg hing. */
  const klok = await page.evaluate(async () => {
    startLevel(P().level);
    await new Promise(r => setTimeout(r, 1500));
    const rail = document.querySelector('#question-card .spot-rail');
    const voor = P().diamonds;
    const q = G.qs[G.idx];
    const uit = { timer: G.timer, spot: G.spot, railZicht: getComputedStyle(rail).display };
    const knop = [...document.querySelectorAll('#answer-area button')].find(b => String(b.dataset.v) === String(q.ans));
    knop.click();
    uit.gekregen = P().diamonds - voor;
    uit.gouden = !!q.gold;
    return uit;
  });
  check(!klok.timer && klok.spot === 100 && klok.railZicht === 'none',
    'telmodus: geen spotlight-balk en geen klok', JSON.stringify(klok));
  check(klok.gouden || klok.gekregen >= 3,
    'telmodus: in één keer goed levert de volle 3 💎 op, ook na een lange voorleesvraag', JSON.stringify(klok));

  /* ---- Eén stem: wat klinkt, wordt uitgesproken ----
     Elke speak() breekt af wat er nog klonk. Kwam de volgende zin op een vaste
     tel, dan knipte hij de vorige midden in het woord af: de stem stotterde.
     Hier een nagebootste stem die echt even praat (PRAAT ms per zin), met een
     logboek van wat er gezegd en wat er afgebroken werd. */
  await page.evaluate(() => {
    window.__echteStem = { speak: speechSynthesis.speak, cancel: speechSynthesis.cancel };
    window.__stem = (PRAAT) => {
      const t0 = performance.now();
      const log = [];
      let bezig = null;
      const nu = () => performance.now() - t0;
      Object.defineProperty(speechSynthesis, 'speaking', { get: () => !!bezig, configurable: true });
      Object.defineProperty(speechSynthesis, 'pending', { get: () => false, configurable: true });
      speechSynthesis.cancel = () => {
        if (bezig) { log.push({ t: nu(), afgebroken: bezig.text }); const u = bezig; bezig = null; if (u.onerror) u.onerror({ error: 'interrupted' }); }
      };
      speechSynthesis.speak = u => {
        log.push({ t: nu(), zegt: u.text, wacht: !!bezig });
        bezig = u;
        if (u.onstart) u.onstart();
        setTimeout(() => { if (bezig === u) { bezig = null; if (u.onend) u.onend(); } }, PRAAT);
      };
      log.t0 = t0;
      return log;
    };
    window.__stemTerug = () => {
      Object.assign(speechSynthesis, window.__echteStem);
      delete speechSynthesis.speaking; delete speechSynthesis.pending;
    };
    window.__knop = v => [...document.querySelectorAll('#answer-area button')].find(b => String(b.dataset.v) === String(v));
  });

  // 1 · de lof na een goed antwoord
  const lof = await page.evaluate(async () => {
    const log = __stem(1800);
    startLevel(P().level);
    await new Promise(r => setTimeout(r, 400));
    const idx = G.idx, q = G.qs[idx];
    log.length = 0;
    __knop(q.ans).click();
    await new Promise(r => setTimeout(r, 3600));
    const uit = { log: log.slice(), door: G.idx > idx };
    // en zonder stem (die nooit begint): gewoon op de vaste tel door
    speechSynthesis.speak = () => {};
    const idx2 = G.idx, knop2 = __knop(G.qs[idx2].ans);
    if (knop2) { knop2.click(); await new Promise(r => setTimeout(r, 1600)); uit.stilDoor = G.idx > idx2; }
    __stemTerug();
    return uit;
  });
  const lofZin = lof.log.find(e => e.zegt && /^Ja, /.test(e.zegt));
  check(!!lofZin, 'stem: een goed antwoord zegt "Ja, ..."', JSON.stringify(lof.log));
  check(!lof.log.some(e => e.afgebroken && /^Ja, /.test(e.afgebroken)),
    'stem: de lof wordt niet afgebroken door de volgende vraag', JSON.stringify(lof.log));
  const volgende = lof.log.find(e => e.zegt && lofZin && e.t > lofZin.t && !/^Ja, /.test(e.zegt));
  check(lof.door && !!volgende && volgende.t >= lofZin.t + 1800,
    'stem: de volgende vraag klinkt pas als de lof uit is', JSON.stringify(lof));
  check(lof.stilDoor === true, 'stem: zonder stem gaat de show gewoon op de vaste tel door', JSON.stringify(lof));

  // 2 · "Tel mee!" en een gouden vraag: de opdracht vóór het eerste telwoord
  const mee = await page.evaluate(async () => {
    const p = P();
    p.settings.repr = 'objects';
    p.countTrack = { stage: 2, rung: 2, streak: 0, seen: 0, acc: 0.6 };
    let q = null;
    for (let i = 0; i < 80 && !q; i++) { const c = genCount(p); if (c.along) q = c; }
    if (!q) return { skipped: true };
    q.prompt = 'Gouden vraag! Die geeft drie keer zoveel diamanten. ' + q.prompt;
    const log = __stem(1500);
    G.qs[G.idx] = q; G.mode = 'count';
    drawCountQuestion(q);
    await new Promise(r => setTimeout(r, 2600));
    __stemTerug();
    return { log };
  });
  if (!mee.skipped) {
    check(!mee.log.some(e => e.afgebroken && /Gouden vraag/.test(e.afgebroken)),
      'stem: "Tel mee!" en "Gouden vraag!" worden uitgesproken vóór het tellen', JSON.stringify(mee.log));
    check(mee.log.some(e => e.zegt === 'één'), 'stem: daarna wordt er meegeteld', JSON.stringify(mee.log));
  }

  // 3 · een tweede misser: eerst uittellen, dan pas de 👆 op de goede tegel
  const mis = await page.evaluate(async () => {
    const log = __stem(500);
    startLevel(P().level);
    await new Promise(r => setTimeout(r, 400));
    const q = G.qs[G.idx];
    // is het een tik en tel, dan gaan de antwoorden pas open als alles geteld is
    document.querySelectorAll('#question-text .tap-obj').forEach(o => o.click());
    const fout = [...document.querySelectorAll('#answer-area button')].filter(b => String(b.dataset.v) !== String(q.ans));
    fout[0].click();
    await new Promise(r => setTimeout(r, 200));
    if (fout[1]) fout[1].click(); else fout[0].click();
    const t = log.t0;
    let teken = null;
    for (let i = 0; i < 80 && teken == null; i++) {
      await new Promise(r => setTimeout(r, 50));
      if (document.querySelector('#answer-area .count-tile.good .wijs-hand')) teken = performance.now() - t;
    }
    __stemTerug();
    const gezegd = log.filter(e => e.zegt);
    return { log, teken, ans: q.ans, laatste: gezegd.length ? gezegd[gezegd.length - 1].t : null };
  });
  check(mis.teken != null && mis.laatste != null && mis.teken >= mis.laatste + 500,
    'stem: na een tweede misser wordt het antwoord uitgeteld vóór de 👆', JSON.stringify(mis));

  // 4 · het eindscherm praat niet door over de kaart
  const weg = await page.evaluate(async () => {
    const log = __stem(3000);
    speak('Goed gedaan, drie sterren!');
    goMapNaShow();
    await new Promise(r => setTimeout(r, 100));
    __stemTerug();
    return { log };
  });
  check(weg.log.some(e => e.afgebroken === 'Goed gedaan, drie sterren!'),
    'stem: van het eindscherm naar de kaart stopt de zin', JSON.stringify(weg.log));

  // 5 · memory: "Goed zo!" sluit aan achter het getal van de tweede kaart
  const rij = await page.evaluate(async () => {
    const log = __stem(600);
    speak('zeven');
    speak('Goed zo!', { wacht: true });   // zo zegt onMemMatch het
    await new Promise(r => setTimeout(r, 50));
    __stemTerug();
    return { log };
  });
  check(!rij.log.some(e => e.afgebroken === 'zeven') && rij.log.some(e => e.wacht),
    'stem: een zin met wacht sluit achteraan aan (memory: "Goed zo!" na het getal)', JSON.stringify(rij.log));

  /* ---- de app valt weg: stem stil, en bij terugkomst de vraag opnieuw ----
     Een vergrendeld scherm of een ander scherm: de stem zwijgt meteen, er wordt
     niets meer gezegd zolang de app weg is, en wie terugkomt bij een open vraag
     hoort hem nog eens. Een vraag die al beantwoord was (G.lock) leest niet. */
  const weg2 = await page.evaluate(async () => {
    const echt = { speak: speechSynthesis.speak, cancel: speechSynthesis.cancel };
    const log = [];
    speechSynthesis.speak = u => log.push(u.text);
    speechSynthesis.cancel = () => log.push('CANCEL');
    const zet = verborgen => {
      Object.defineProperty(document, 'hidden', { get: () => verborgen, configurable: true });
      Object.defineProperty(document, 'visibilityState', { get: () => verborgen ? 'hidden' : 'visible', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    const r = {};
    show('screen-game');
    G.lock = false;
    const q = G.qs[G.idx];
    r.lead = q.prompt || somZin(q);
    zet(true);
    r.cancel = log.includes('CANCEL');
    speak('dit hoort niemand');
    r.stilWeg = !log.includes('dit hoort niemand');
    zet(false);
    await new Promise(t => setTimeout(t, 50));
    r.terug = log.slice();
    // een beantwoorde vraag: bij terugkomst niets opnieuw
    log.length = 0;
    zet(true); G.lock = true; zet(false);
    await new Promise(t => setTimeout(t, 50));
    r.dicht = log.filter(x => x !== 'CANCEL');
    G.lock = false;
    delete document.hidden; delete document.visibilityState;
    Object.assign(speechSynthesis, echt);
    return r;
  });
  check(weg2.cancel && weg2.stilWeg, 'stem: weg uit de app = de stem zwijgt en zegt niets meer', JSON.stringify(weg2));
  check(weg2.terug.includes(weg2.lead), 'stem: terug bij een open vraag leest hem opnieuw voor', JSON.stringify(weg2));
  check(weg2.dicht.length === 0, 'stem: terug bij een beantwoorde vraag leest niets', JSON.stringify(weg2));

  /* ---- zonder Nederlandse stem geen luistervraag ----
     Een toestel met alleen een Engelse stem leest "zes" onherkenbaar voor; een
     luistervraag wordt dan een gok. Een lege stemmenlijst is "weet niet" en telt
     als aanwezig. */
  const stemmen = await page.evaluate(() => {
    const echt = speechSynthesis.getVoices;
    const met = lijst => { speechSynthesis.getVoices = () => lijst; _voices = []; return countStageTypes(5).includes('listen'); };
    const r = { engels: met([{ lang: 'en-US' }]), leeg: met([]), vlaams: met([{ lang: 'en-US' }, { lang: 'nl-BE' }]) };
    speechSynthesis.getVoices = echt; _voices = []; refreshVoices();
    return r;
  });
  check(!stemmen.engels && stemmen.leeg && stemmen.vlaams,
    'stem: luistervraag alleen met een Nederlandse stem (of een lijst die nog leeg is)', JSON.stringify(stemmen));

  /* ---- de stem ontgrendelen (iPhone, iPad) ----
     Eén lege zin zonder volume op de eerste tik met het geluid aan; met het
     geluid uit blijft hij wachten. */
  const open = await page.evaluate(() => {
    const echt = speechSynthesis.speak;
    const log = [];
    speechSynthesis.speak = u => log.push({ t: u.text, v: u.volume });
    db.sound = false; stemOpen = false; stemOntgrendel();
    const uit = { open: stemOpen, n: log.length };
    db.sound = true; stemOntgrendel(); stemOntgrendel();
    speechSynthesis.speak = echt;
    return { uit, log, open: stemOpen };
  });
  check(!open.uit.open && open.uit.n === 0 && open.open && open.log.length === 1 && open.log[0].t === '' && open.log[0].v === 0,
    'stem: de eerste tik met geluid aan ontgrendelt de stem met één stille zin', JSON.stringify(open));

  /* ---- een gekozen stem die niet komt (Android) ----
     De Vlaamse stem staat in de lijst maar spreekt niet: hij meldt een fout. Dan dezelfde zin meteen nog eens zonder gekozen stem, en de rest van
     het bezoek niet meer zelf kiezen. Een weigering (nog geen tik) is iets
     anders: dan blijft de keuze staan. */
  const kaal = await page.evaluate(async () => {
    const echt = { speak: speechSynthesis.speak, getVoices: speechSynthesis.getVoices, U: window.SpeechSynthesisUtterance };
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    speechSynthesis.getVoices = () => [{ lang: 'nl-BE', name: 'Vlaams' }];
    const r = {};
    // de show van daarnet even loslaten: haar tellen ("één", "twee") loopt op een
    // eigen klok door, en viel op een drukke machine midden in deze meting
    const show = G;
    G = null;
    const ronde = async (gedrag, wacht) => {
      const log = [];
      speechSynthesis.speak = u => {
        log.push({ t: u.text, stem: u.voice ? u.voice.lang : null });
        const g = gedrag(u);
        if (g === 'fout') setTimeout(() => u.onerror({ error: 'synthesis-failed' }), 20);
        else if (g === 'weiger') setTimeout(() => u.onerror({ error: 'not-allowed' }), 20);
        else if (g === 'goed') setTimeout(() => { u.onstart(); u.onend(); }, 20);
      };
      stemOpnieuwKiezen(); _voices = [];
      let klaar = 0;
      speak('Hoeveel zie je?', { onEnd: () => klaar++ });
      /* Wachten op het einde van de zin, niet op een vaste tel: elke afloop hier
         (goed, opnieuw met een andere stem, geweigerd) eindigt met één onEnd.
         Met een vaste 200 ms viel dit op een drukke GitHub-machine soms net te
         vroeg (november 2026, twee keer pas bij de tweede kans). Daarna nog
         `wacht` ms, zodat een zin te veel wél in het log komt. */
      const tot = Date.now() + 3000;
      while (!klaar && Date.now() < tot) await new Promise(t => setTimeout(t, 10));
      await new Promise(t => setTimeout(t, wacht));
      return { log, klaar, kaal: stemKaal };
    };
    r.fout = await ronde(u => u.voice ? 'fout' : 'goed', 60);
    // het toestel weigert ook zonder keuze: de 🔊 wordt een 🔇, en terug zodra er weer iets klinkt
    const knop = document.getElementById('btn-replay');
    r.alles = await ronde(() => 'fout', 60);
    r.alles.knop = knop.textContent; r.alles.stuk = knop.classList.contains('stuk');
    const r2 = await ronde(() => 'goed', 60);
    r.terug = { knop: knop.textContent, stuk: knop.classList.contains('stuk'), log: r2.log };
    r.weiger = await ronde(() => 'weiger', 60);
    r.goed = await ronde(() => 'goed', 60);
    // twee Nederlandse stemmen: weigert de Vlaamse, dan de stem voor Nederland -- niet meteen kaal
    speechSynthesis.getVoices = () => [{ lang: 'nl_BE', name: 'Vlaams' }, { lang: 'nl_NL', name: 'Nederlands' }];
    r.ander = await ronde(u => u.voice && u.voice.lang === 'nl_BE' ? 'fout' : 'goed', 60);
    Object.assign(speechSynthesis, { speak: echt.speak, getVoices: echt.getVoices });
    window.SpeechSynthesisUtterance = echt.U;
    stemOpnieuwKiezen(); _voices = []; refreshVoices();
    G = show;
    return r;
  });
  const tweeKeer = x => x.log.length === 2 && x.log[0].stem === 'nl-BE' && x.log[1].stem === null
    && x.log[1].t === x.log[0].t && x.klaar === 1 && x.kaal;
  check(kaal.ander.log.length === 2 && kaal.ander.log[0].stem === 'nl_BE' && kaal.ander.log[1].stem === 'nl_NL'
    && kaal.ander.klaar === 1 && !kaal.ander.kaal,
    'stem: weigert de Vlaamse stem, dan eerst de stem voor Nederland (Android met kapotte nl-BE-stemdata)', JSON.stringify(kaal.ander));
  check(tweeKeer(kaal.fout), 'stem: een fout van de gekozen stem = dezelfde zin nog eens zonder keuze', JSON.stringify(kaal.fout));
  check(kaal.alles.log.length === 2 && kaal.alles.knop === '🔇' && kaal.alles.stuk
    && kaal.terug.knop === '🔊' && !kaal.terug.stuk,
    'stem: weigert het toestel helemaal, dan wordt de 🔊 een 🔇 (en terug zodra hij weer praat)', JSON.stringify([kaal.alles, kaal.terug]));
  check(kaal.weiger.log.length === 1 && !kaal.weiger.kaal && kaal.weiger.klaar === 1,
    'stem: een weigering (nog geen tik) laat de stemkeuze staan', JSON.stringify(kaal.weiger));
  check(kaal.goed.log.length === 1 && !kaal.goed.kaal && kaal.goed.klaar === 1,
    'stem: een stem die gewoon spreekt, spreekt één keer', JSON.stringify(kaal.goed));

  /* ---- toestel en instellingen die het spel stil laten breken ----
     Een donkere modus die de pagina omkleurt (witte vraagkaart wordt zwart), een
     vertaling die knoppen herschrijft terwijl de stem Nederlands blijft, een
     geluidscontext die na een telefoontje niet meer wakker wordt, en een stem die
     weigert zonder dat de ouder het ergens terugvindt. */
  const toestel = await page.evaluate(async () => {
    const r = {};
    const m = document.querySelector('meta[name="color-scheme"]');
    r.licht = m ? m.content : null;
    r.vertaal = document.documentElement.getAttribute('translate');
    const was = stemStuk; stemStuk = true;
    const n = stemNotitie('Lena'); r.tip = n && n.titel;
    // de 🔇 aantikken: één regel en één knop; pas die knop probeert opnieuw
    const gezegd = [];
    const echtSpreek = speechSynthesis.speak;
    speechSynthesis.speak = u => gezegd.push(u.text);
    replayPrompt();
    r.dialoog = { titel: $('confirm-title').textContent, knop: $('confirm-ok').textContent, voorKnop: gezegd.length };
    $('confirm-ok').click();
    r.dialoog.naKnop = gezegd.length;
    r.dialoog.dicht = !$('confirm-modal').classList.contains('open');
    speechSynthesis.speak = echtSpreek;
    stemStuk = was;
    // een context die liep en nu vastzit: na terugkomst een nieuwe
    const echt = { actx, bus };
    const vast = { state: 'interrupted', _liep: true, resume() {}, close() { this.dicht = true; } };
    actx = vast; bus = {};
    audioHerstel();
    await new Promise(t => setTimeout(t, 650));
    r.nieuw = actx !== vast && !!actx; r.dicht = !!vast.dicht;
    // een context die nog nooit liep (geen tik gehad) blijft staan
    const wacht = { state: 'suspended', resume() {}, close() { this.dicht = true; } };
    actx = wacht; bus = {};
    audioHerstel();
    await new Promise(t => setTimeout(t, 650));
    r.wachtBlijft = actx === wacht && !wacht.dicht;
    try { if (actx && actx !== echt.actx && actx.close) actx.close(); } catch (e) {}
    actx = echt.actx; bus = echt.bus;
    return r;
  });
  check(toestel.licht === 'only light', 'toestel: de pagina zegt "alleen licht" (geen omgekleurde donkere modus)', JSON.stringify(toestel));
  check(toestel.vertaal === 'no', 'toestel: het spel wordt niet automatisch vertaald', JSON.stringify(toestel));
  check(toestel.tip === 'Geen stem', 'toestel: een stem die weigert staat ook bij Voor ouders', JSON.stringify(toestel));
  check(toestel.dialoog.titel === '🔇 Geen stem' && toestel.dialoog.knop === '🔊 Probeer opnieuw'
    && toestel.dialoog.voorKnop === 0 && toestel.dialoog.naKnop > 0 && toestel.dialoog.dicht,
    'toestel: de 🔇 aantikken geeft één regel, en pas "Probeer opnieuw" leest de vraag opnieuw', JSON.stringify(toestel.dialoog));
  check(toestel.nieuw && toestel.dicht && toestel.wachtBlijft,
    'toestel: een geluidscontext die na een onderbreking vastzit, wordt vervangen (een die wacht op een tik niet)', JSON.stringify(toestel));

  /* ---- de stem gaat open op een tik zoals een iPhone die telt ----
     Safari laat de eerste zin alleen toe als hij begint terwijl een tik
     LOSGELATEN wordt (touchend, click) of een toets ingedrukt; een zin die
     bij pointerdown begint, wordt stil geweigerd. Die regel bootsen we hier na
     met echte aanrakingen, op een verse pagina: één tik op de halte, en de
     eerste telvraag (die van een timer komt) moet hoorbaar zijn. Stond het
     ontgrendelen op pointerdown, dan bleef de hele telmodus op een iPhone stil
     terwijl de klankjes wél klonken -- en elke andere keuring slaagde. */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true });
    const ip = await ctx.newPage();
    await cacheFonts(ip);
    const ipFout = [];
    ip.on('pageerror', e => ipFout.push('PAGEERROR ' + e.message));
    await ip.addInitScript(() => {
      let open = false;
      window.__ios = [];
      const TIK = ['touchend', 'click', 'keydown'];
      const nep = function (u) {
        const ev = window.event && window.event.type;
        if (!open && TIK.includes(ev)) open = true;
        window.__ios.push({ t: u.text, ev: ev || null, klinkt: open });
      };
      const zet = () => { if (window.speechSynthesis) speechSynthesis.speak = nep; };
      zet();
      document.addEventListener('DOMContentLoaded', zet);
    });
    await ip.goto(APP_URL);
    await ip.waitForTimeout(400);
    await ip.evaluate(() => {
      window.hasSpeech = () => true;
      db.sound = true;
      db.profiles.t2 = defaultProfile('Iphone', 'dress_roze', { ...COUNT_OPTS, hair: 'hair_blond' });
      db.profiles.t2.order = 0;
      const p = db.profiles.t2;
      p.settings.track = 'count';
      p.settings.stage = 1; p.settings.stageMax = COUNT_STAGE_MAX; p.settings.qmax = 10;
      save();
      renderProfiles();
      selectProfile('t2');
    });
    await ip.waitForTimeout(300);
    const halte = await ip.locator('.tour-stop.next').boundingBox();
    await ip.touchscreen.tap(halte.x + halte.width / 2, halte.y + halte.height / 2);
    await ip.waitForFunction(() => typeof G !== 'undefined' && G && G.count && G.qs[G.idx], null, { timeout: 5000 });
    await ip.waitForTimeout(1500);
    const r = await ip.evaluate(() => ({ log: window.__ios, prompt: (G.qs[G.idx] || {}).prompt || '' }));
    const gehoord = r.log.filter(e => e.klinkt && e.t);
    check(gehoord.length > 0 && gehoord.some(e => r.prompt && spreekbaarNode(r.prompt).startsWith(e.t.slice(0, 8))),
      'stem: de stem gaat open op een tik zoals een iPhone die telt (de eerste telvraag klinkt)', JSON.stringify(r));
    check(ipFout.length === 0, 'geen javascript-fouten', ipFout.join(' | '));
    await ctx.close();
  }

  check(pageErrors.length === 0, 'geen javascript-fouten', pageErrors.join(' | '));

  await browser.close();

  /* ---- rapport ---- */
  const names = Object.keys(counts).sort();
  let failed = 0;
  for (const n of names) {
    const c = counts[n];
    if (c.fail) failed++;
    console.log(`${c.fail ? 'FAIL' : ' ok '}  ${n}  (${c.pass} ok${c.fail ? ', ' + c.fail + ' fout' : ''})`);
  }
  if (fails.length) {
    console.log('\nVoorbeelden van fouten:');
    for (const f of fails) console.log('  - ' + f);
  }
  console.log(`\n${names.length - failed}/${names.length} controles geslaagd.`);
  process.exit(failed ? 1 : 0);
})();
