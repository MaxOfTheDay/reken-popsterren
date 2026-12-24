/*
 * Het tweede paar ogen: rekent elke vraag zelf uit, van wat er in beeld staat.
 *
 * De vraagmakers in src/55-vragen.js geven bij elke vraag ook het antwoord
 * (q.ans), en daar rekent de hele app mee: de groene knop, de hint, de sterren.
 * Een test die datzelfde q.ans naast de knoppen legt, merkt dus niets als het
 * fout is -- "3 weken = 15 dagen" kwam er zo door. Dit bestand kent q.ans niet:
 * het leest de som, de munten, de wijzers of het kalenderblad zoals een kind ze
 * ziet, en zegt wat het hoort te zijn.
 *
 * Daarom staat hier met opzet niets uit src/: geen DAGEN, geen seizoenVan, geen
 * klokWoorden. Wie een nieuwe soort vraag maakt, schrijft hier hoe je die
 * NALEEST; tot dan valt vragen.test.js om met "onbekende soort".
 */
const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const SEIZOENEN = ['winter', 'lente', 'zomer', 'herfst'];
const SEIZOEN_VAN_MAAND = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0];   // januari ... december
const DINGEN = ['⛄🧤🛷🎄', '🐣🐝🌱🐑', '🏖🍦🩴🍉', '🍄🌰☔🎃'];   // wat bij welk seizoen hoort
const TELWOORDEN = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien',
  'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien', 'twintig'];

const tekst = html => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]*>/g, ' ')
  .replace(/&#8203;/g, '').replace(/\s+/g, ' ').trim();
const mod = (a, n) => ((a % n) + n) % n;
const aantal = (html, re) => (html.match(re) || []).length;
const plek = (lijst, woord) => {
  const i = lijst.indexOf(woord);
  if (i < 0) throw new Error('onbekend woord: ' + woord);
  return i;
};

/* ---- de klok: alles in minuten na 12 uur (0 tot 719), of na middernacht ---- */
// de wijzers uit de tekening: de eerste lijn vanuit het midden is het uur, de tweede de minuten
function wijzers(svg) {
  const hoek = [...svg.matchAll(/<line x1="50" y1="50" x2="([\d.]+)" y2="([\d.]+)"/g)]
    .map(m => mod(Math.atan2(+m[1] - 50, 50 - m[2]) * 180 / Math.PI, 360));
  if (hoek.length < 2) throw new Error('geen twee wijzers');
  const min = Math.round(hoek[1] / 6) % 60;
  const uur = mod((hoek[0] - min / 2) / 30, 12), heel = Math.round(uur) % 12;
  // de kleine wijzer schuift mee: om half vier staat hij tussen 3 en 4
  if (Math.abs(mod(uur - heel + 6, 12) - 6) > 0.15) throw new Error('de kleine wijzer staat niet waar hij om .' + min + ' hoort');
  return heel * 60 + min;
}
function kloktijd(woorden) {
  const uur = x => (Number(x) % 12) * 60;
  let m;
  if ((m = /^(\d+) uur$/.exec(woorden))) return uur(m[1]);
  if ((m = /^half (\d+)$/.exec(woorden))) return mod(uur(m[1]) - 30, 720);
  if ((m = /^(kwart|\d+) (over|voor) (\d+)$/.exec(woorden))) {
    const min = m[1] === 'kwart' ? 15 : Number(m[1]);
    return mod(uur(m[3]) + (m[2] === 'over' ? min : -min), 720);
  }
  throw new Error('onbekende kloktekst: ' + woorden);
}
function digitaal(t) {
  const m = /^(\d+):(\d\d)$/.exec(t);
  if (!m) throw new Error('onbekende digitale tijd: ' + t);
  return m[1] * 60 + Number(m[2]);
}

/* ---- per soort vraag: van beeld naar antwoord ---- */
function som(q) {
  const [links, rechts] = q.tmpl.replace(/−/g, '-').replace(/×/g, '*').replace(/:/g, '/').split('=').map(s => s.trim());
  const reken = s => {
    if (!/^[\d\s+*/-]+$/.test(s)) throw new Error('geen som: ' + s);
    return Function('return ' + s)();
  };
  if (rechts === '@') return reken(links);
  // een gat in de som: het enige getal dat er past
  const doel = reken(rechts), past = [];
  for (let v = 0; v <= 1000; v++) if (reken(links.replace('@', v)) === doel) past.push(v);
  if (past.length !== 1) throw new Error(past.length + ' getallen passen in ' + q.tmpl);
  return past[0];
}
function bouwen(q) {
  if (q.soort === 'blokken') {
    return 100 * aantal(q.html, /class="pl-plaat"/g) + 10 * aantal(q.html, /class="pl-staaf"/g) + aantal(q.html, /class="pl-blok"/g);
  }
  // 368 = 3H + @T + 8E, of 368 = 300 + @ + 8
  const [heel, delen] = q.html.replace(/<[^>]*>/g, '').replace(/ /g, '').split('=');
  let rest = Number(heel), maat = 1;
  for (const d of delen.split('+')) {
    const k = { H: 100, T: 10, E: 1 }[d.slice(-1)];
    const v = k ? d.slice(0, -1) : d;
    if (v === '@') maat = k || 1; else rest -= v * (k || 1);
  }
  return rest / maat;
}
function geld(q) {
  if (q.rij === 'terug') {
    return /briefje b\d+">€(\d+)/.exec(q.html)[1] - /geld-prijs">€(\d+)/.exec(q.html)[1];
  }
  let cent = 0;
  for (const m of q.html.matchAll(/geld-stuk [^"]*">(€?)(\d+)(c?)</g)) cent += m[1] ? m[2] * 100 : Number(m[2]);
  return q.centen ? cent : cent / 100;
}
function klok(q) {
  if (q.vorm === 'zoek') return q.uur24 ? digitaal(tekst(q.html)) - 720 : kloktijd(tekst(q.html));
  const t = wijzers(q.html);
  if (!q.uur24) return t;
  if (q.html.includes('🌙') !== (t + 720 >= 18 * 60)) throw new Error('verkeerd dagdeel');
  return t + 720;
}
function lijn(q) {
  if (q.tik) return Number(tekst(q.html));   // het getal staat er; waar het op de lijn ligt, zie lijnRaak in de test
  const merken = [...q.html.matchAll(/gl-merk ([^"]+)" style="left:([\d.]+)%">([\s\S]*?)<\/span>/g)]
    .map(m => ({ soort: m[1].split(' ')[0], x: +m[2] * 3.2, t: tekst(m[3]) }));
  const vraag = merken.find(m => m.soort === 'vraag'), nu = merken.filter(m => m.soort === 'nu').map(m => Number(m.t));
  const labels = [...q.html.matchAll(/<text x="([\d.]+)" y="76">(\d+)</g)].map(m => [+m[1], +m[2]]);
  if (q.rij === 'sprong') {
    if (!vraag) return nu[1] - nu[0];                       // hoe groot is de sprong?
    // waar kom je uit? Het begin plus wat er bij elke boog staat (+4 en dan +3)
    return [...q.html.matchAll(/class="sprong"[^>]*>\+(\d+)</g)].reduce((s, m) => s + Number(m[1]), nu[0]);
  }
  if (labels.length < 2) throw new Error('de lijn heeft geen getallen');
  if (q.rij === 'afronden') {
    const stap = labels[1][1] - labels[0][1];
    return Math.floor(nu[0] / stap + 0.5) * stap;
  }
  const v = labels[0][1] + (vraag.x - labels[0][0]) / (labels[1][0] - labels[0][0]) * (labels[1][1] - labels[0][1]);
  const stap = { schat: 10, lijn1000: 10 }[q.rij] || 1, heel = Math.round(v / stap) * stap;
  if (q.rij !== 'schat' && Math.abs(heel - v) > stap / 10) throw new Error('het vakje hangt niet boven een streepje: ' + v);
  return heel;
}
function kalender(q) {
  const jaar = new Date().getFullYear();
  const weekdag = (m, d) => mod(new Date(jaar, m, d).getDay() - 1, 7);
  const brug = /kal-brug"><b>([^<]*)</.exec(q.html)[1];
  const kaart = [...q.html.matchAll(/kal-kaart ([^"]*)">([\s\S]*?)(?=<span class="kal-brug|<\/span>(?:<\/span>|<span|$))/g)]
    .find(m => m[1] !== 'vraag')[2].replace(/<i class="kal-teken[\s\S]*?<\/i>/g, '');
  const w = tekst(kaart);
  const stap = { gisteren: -1, morgen: 1, overmorgen: 2, eergisteren: -2, erna: 1, ervoor: -1 }[brug];
  if (q.rij === 'morgen') return mod(plek(DAGEN, w) + stap, 7);
  if (q.rij === 'verder') {
    const m = /([−+]) (\d+) dagen/.exec(brug);
    return mod(plek(DAGEN, w) + (m[1] === '+' ? 1 : -1) * m[2], 7);
  }
  if (q.rij === 'seizoen') {
    if (brug !== 'seizoen') return mod(plek(SEIZOENEN, w) + stap, 4);
    const van = [...w.replace(/\uFE0F/g, '')].map(d => DINGEN.findIndex(s => s.includes(d)));
    if (van[0] < 0 || van.some(z => z !== van[0])) throw new Error('geen twee dingen uit één seizoen: ' + w);
    return van[0];
  }
  if (q.rij === 'maanden') return brug === 'seizoen' ? SEIZOEN_VAN_MAAND[plek(MAANDEN, w)] : mod(plek(MAANDEN, w) + stap, 12);
  if (q.rij === 'weken') {
    const n = parseInt(w, 10), vakjes = aantal(/kal-raster">([\s\S]*?)<\/span>/.exec(q.html)[1], /<i/g);
    if (vakjes !== (brug === 'dagen' ? 7 * n : n)) throw new Error(`het blad telt ${vakjes} dagen bij ${w}`);
    return brug === 'dagen' ? 7 * n : n / 7;
  }
  // de rest staat op een blad: klopt dat blad met het echte jaar?
  const [, kleur, maand] = /kal-blad (\w+)[^>]*><b>\S+ (\S+)<\/b>/.exec(q.html), m = plek(MAANDEN, maand);
  if (kleur !== SEIZOENEN[SEIZOEN_VAN_MAAND[m]]) throw new Error(`${maand} heeft de kleur van ${kleur}`);
  if (aantal(q.html, /<i><\/i>/g) !== weekdag(m, 1)) throw new Error('1 ' + MAANDEN[m] + ' staat in de verkeerde kolom');
  const rond = [...q.html.matchAll(/class="rond[^"]*">(\d+)</g)].map(x => Number(x[1]));
  if (brug === '+ 1 week') return rond[0] + 7;
  if (brug === 'dag') return weekdag(m, rond[0]);
  if (brug === 'dagen') return rond[1] - rond[0];
  if (brug === 'datum') return rond[0] * 100 + m + 1;   // 28/10 is in de app 2810
  throw new Error('onbekende kalendervraag: ' + brug);
}
const SOORTEN = { classic: som, missing: som, chain: som, bouw: bouwen, geld, klok, lijn, kalender };
// Wat het antwoord op deze vraag hoort te zijn. Gooit als het beeld zelf niet klopt.
function waar(q) {
  if (!SOORTEN[q.kind]) throw new Error('onbekende soort vraag: ' + q.kind);
  return SOORTEN[q.kind](q);
}

/* Wat er op een knop staat, terug naar de waarde die hij doorgeeft. Een knop die
   "half 4" zegt en 3 uur doorgeeft, is even fout als een fout antwoord. */
function knopWaarde(q, html) {
  const t = tekst(html);
  if (q.kind === 'klok') return html.includes('<svg') ? wijzers(html) : q.uur24 ? digitaal(t) : kloktijd(t);
  if (q.kind === 'geld') return Math.round(parseFloat(t.replace('€', '').replace(',', '.')) * (q.centen ? 100 : 1));
  if (q.kind === 'kalender') {
    if (q.soort === 'dag') return plek(DAGEN, t);
    if (q.soort === 'maand') return plek(MAANDEN, t);
    if (q.soort === 'seizoen') return plek(SEIZOENEN, t.split(' ').pop());
    if (q.soort === 'notatie') { const [d, m] = t.split('/').map(Number); return d * 100 + m; }
  }
  return Number(t);
}

/* ---- Tellen: van de kaart (en de zin die de stem zegt) naar het antwoord ---- */
const dingen = html => aantal(html, /class="cg-obj/g) + aantal(html, /class="cg-dot/g) + aantal(html, /class="df-dot/g);
const woord = n => TELWOORDEN[n];
function telWaar(q, kaart) {
  const n = dingen(kaart), weg = aantal(kaart, / xed/g);
  const zin = q.prompt.split('.')[0].toLowerCase();
  const zegt = (a, op, b) => { if (zin !== `${woord(a)} ${op} ${woord(b)}`) throw new Error(`de stem zegt "${q.prompt}"`); };
  switch (q.ctype) {
    case 'count': case 'along': case 'tap': case 'match': case 'numeral': case 'tiental': case 'combine': return n;
    case 'numquant': return Number(/bignum">(\d+)/.exec(kaart)[1]);
    case 'listen': return plek(TELWOORDEN, /op (\S+)\./.exec(q.prompt)[1]);
    case 'onemore': if (!kaart.includes('＋1') || !/bij/.test(q.prompt)) throw new Error('kaart en zin zeggen niet allebei erbij'); return n + 1;
    case 'oneless': if (!kaart.includes('－1') || !/weg/.test(q.prompt)) throw new Error('kaart en zin zeggen niet allebei weg'); return n - 1;
    case 'split': return aantal(kaart, /tf-cell hidden/g);
    case 'vriend': {
      const doel = aantal(kaart, /df-cell/g);
      if (!q.prompt.includes(woord(doel))) throw new Error(`de stem noemt ${woord(doel)} niet: ${q.prompt}`);
      return doel - n;
    }
    case 'compare': {
      const meeste = /meeste/.test(q.prompt), v = q.choices.map(c => c.v);
      if (kaart.includes('de meeste') !== meeste) throw new Error('kaart en stem vragen iets anders');
      return meeste ? Math.max(...v) : Math.min(...v);
    }
    case 'sumsym': {
      const min = q.card.op === '-';
      zegt(q.card.a, min ? 'min' : 'plus', q.card.b);
      if (min ? weg !== q.card.b || n !== q.card.a : n !== q.card.a + q.card.b) throw new Error('de plaatjes kloppen niet met de som');
      return n - weg;
    }
    case 'sumdots': case 'sumwritten': case 'tienplus': {
      const [a, b] = [...kaart.matchAll(/sum-num">(\d+)/g)].map(m => Number(m[1])), min = /−/.test(kaart);
      zegt(a, min ? 'min' : 'plus', b);
      if (n && n !== a + b) throw new Error('de stippen kloppen niet met de som');
      return min ? a - b : a + b;
    }
  }
  throw new Error('onbekende telvraag: ' + q.ctype);
}

module.exports = { waar, knopWaarde, telWaar, dingen, tekst };
