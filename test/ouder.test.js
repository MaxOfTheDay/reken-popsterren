/*
 * Het ouderdeel: instellingen, de kindkiezer, de drie onderdelen en alles wat
 * onomkeerbaar is.
 *
 * Waarom een eigen suite. `profiles.test.js` gaat over sterren máken en
 * verwijderen; de rest van het ouderdeel -- welke instelling bij wélk kind hoort,
 * of de kiezer de context wisselt zonder iets te laten lekken, of wissen echt
 * eerst vraagt, en of een back-up er hetzelfde uit komt als hij erin ging -- was
 * nergens vastgelegd. Precies daar zit het risico: één instelling die per
 * ongeluk globaal wordt, of een reset die de oefeninstellingen meesleept, merkt
 * een ouder pas als haar kind vastloopt.
 *
 * De zaken:
 *   A  geluid (trillen volgt het toestel): omzetten, opslaan, en morgen nog zo
 *   B  oefeninstellingen zijn per kind, en lekken niet naar de buur
 *   C  de kiezer wisselt de context; het onderdeel blijft staan
 *   D  de faseladder en de startfase houden elkaar in het gareel (en tonen het bereik)
 *   E  voortgang wissen: eerst vragen, dan wissen -- de instellingen blijven, en Terug draait het terug
 *   F  een ster verwijderen noemt haar bij naam, vraagt eerst, en Terug brengt haar terug
 *   G  back-up eruit en er weer in: byte voor byte dezelfde voortgang
 *   H  een kapotte back-up verandert niets
 *   I  de plakkende kop krimpt bij scrollen, maar wie en wat blijven in beeld --
 *      en de inhoud eronder schuift niet mee
 *   J  vanuit het overzicht een ster maken komt terug in het ouderdeel, bij de nieuwe ster
 *   K  enkelvoud/meervoud: "1 show", "2 shows", "0 shows"
 *   L  de trofeeteller heeft één bron, en de kast noemt hetzelfde getal
 *   M  de inschatting toont geen percentage, en p.perf draait er ongewijzigd door
 *   N  de drie weergavekeuzes staan op één regel, en wikkelen alleen als het moet
 *   O  op het beginscherm: de uitlegkaart na de back-up, per browser, en weg in de app
 *   P  de pagina van een ster: geen label op de kaart, één stap "nu", "Tot 100 ↓" met ↶ Terug, de oogst dicht
 *   Q  opstarten en instellingen: wie net speelde, geluid aan, meisje/jongen, het maakformulier
 *   T  de back-up is één rij met een blad erachter; overzetten met een code, langs
 *      een nagebootste ontvanger: neerleggen, ophalen, één keer, vervangen, annuleren
 *
 * Draaien:
 *   npm run test:ouder          (of: npm test voor alle suites)
 */
const { launch, cacheFonts, APP_URL } = require('./browser');

const fails = [];
const counts = {};
function check(ok, label, detail) {
  counts[label] = counts[label] || { pass: 0, fail: 0 };
  if (ok) counts[label].pass++;
  else { counts[label].fail++; if (fails.length < 40) fails.push(`${label}: ${detail}`); }
}

(async () => {
  const browser = await launch();
  const pageErrors = [];

  // Elke zaak begint met een schone opslag, en met twee sterren erin: het
  // ouderdeel gaat over "wiens gegevens", en dat is pas een vraag vanaf twee.
  // `toestel` (optioneel, zaak O): een ander venster of een andere user agent,
  // plus een scriptje dat vóór de app draait -- om een iPhone of een
  // geïnstalleerde app na te doen.
  async function fresh(sterren, toestel) {
    toestel = toestel || {};
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 } }, toestel.ctx));
    await cacheFonts(ctx);
    if (toestel.init) await ctx.addInitScript(toestel.init, toestel.arg);
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push('PAGEERROR ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/ERR_CONNECTION_RESET/.test(m.text())) pageErrors.push('CONSOLE ' + m.text()); });
    await page.goto(APP_URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(250);
    // Niet via het formulier: dat is het terrein van profiles.test.js. Hier gaat
    // het om wat er ná het maken met die profielen gebeurt, dus zetten we ze
    // rechtstreeks neer -- langs defaultProfile, zodat het echte profielen zijn.
    await page.evaluate(namen => {
      namen.forEach((naam, i) => {
        const key = 'p' + (i + 1);
        db.profiles[key] = defaultProfile(naam, 'dress_roze', { base: 'meisje' });
        db.profiles[key].order = i;
      });
      save();
      goProfiles();
    }, sterren || ['Anna', 'Bas']);
    await page.waitForTimeout(150);
    return { ctx, page };
  }

  // Het ouderdeel openen op een bepaald kind. Tabbladen zijn er niet meer: alles
  // staat op één pagina, en 'oefenen' zet elke themakaart open om aan te passen
  // (setOpen = true), helemaal uitgeklapt -- zo staat de bediening er die de
  // zaken hieronder aantikken. 'beheer' is haar blad, achter haar naam in de
  // kop (openWieBlad).
  const open = (page, key, tab) => page.evaluate(([k, t]) => {
    openSettings();
    if (k) setKey = k;
    if (t === 'oefenen') setOpen = true;
    renderSettings();
    if (t === 'beheer') openWieBlad();
  }, [key, tab]);

  /* ================= A · Het tandwiel en het geluid ================= */
  /* Het tandwiel opent meteen Voor ouders (geen menu ertussen). Het geluid is
     app-breed (het staat náást de profielen in db), staat in het ouderdeel als
     eerste rij in de kaart onder de sterren (op het overzicht), en moet een herstart overleven. */
  {
    const { ctx, page } = await fresh();
    await page.click('#btn-gear');
    await page.waitForTimeout(300);
    let r = await page.evaluate(() => ({
      scherm: document.querySelector('.screen.active').id,
      menu: !!document.getElementById('gear-menu'),
      weg: ['gear-sound', 'gear-haptics', 'gear-app', 'gear-over'].filter(id => document.getElementById(id)),
    }));
    check(r.scherm === 'screen-settings' && !r.menu && !r.weg.length, 'het tandwiel opent meteen Voor ouders, zonder menu', JSON.stringify(r));
    r = await page.evaluate(() => {
      const sterren = document.getElementById('set-sterren');
      const kaart = sterren && sterren.nextElementSibling;
      return {
        eerst: !!kaart && kaart.querySelector('.gear-item') === document.getElementById('set-sound'),
        geluid: db.sound, tekst: document.getElementById('set-sound-state').textContent,
        uit: document.getElementById('set-sound-state').classList.contains('off'),
        aria: document.getElementById('set-sound').getAttribute('aria-checked'),
      };
    });
    check(r.eerst, 'Geluid is de eerste rij in de kaart onder de sterren', JSON.stringify(r));
    check(r.geluid === true && r.tekst === 'Aan' && !r.uit && r.aria === 'true',
      'geluid staat standaard aan en zegt dat ook', JSON.stringify(r));
    await page.click('#set-sound');
    await page.waitForTimeout(120);
    r = await page.evaluate(() => ({
      geluid: db.sound, tekst: document.getElementById('set-sound-state').textContent,
      uit: document.getElementById('set-sound-state').classList.contains('off'),
      aria: document.getElementById('set-sound').getAttribute('aria-checked'),
      ico: document.querySelector('#set-sound .gi-ico').textContent,
    }));
    check(r.geluid === false && r.tekst === 'Uit' && r.uit && r.aria === 'false',
      'uitzetten verandert de stand én wat er staat', JSON.stringify(r));
    check(r.ico === '🔇', 'en het icoontje gaat mee', r.ico);
    // en morgen weer openen
    await page.reload();
    await page.waitForTimeout(300);
    r = await page.evaluate(() => ({ g: db.sound }));
    check(r.g === false, 'de geluidskeuze staat er morgen nog', JSON.stringify(r));
    // Midden in een show: het ouderdeel is ver weg, dus zit dezelfde schakelaar in
    // het stopvenster -- en omzetten daar stopt de show niet.
    await page.evaluate(() => { selectProfile('p1'); startLevel(1); G.idx = 1; askQuit(); });
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({
      open: document.getElementById('quit-modal').classList.contains('open'),
      tekst: document.getElementById('quit-sound-state').textContent,
      aria: document.getElementById('quit-sound').getAttribute('aria-checked'),
    }));
    check(r.open && r.tekst === 'Uit' && r.aria === 'false',
      'het stopvenster van een show toont de geluidsstand van nu', JSON.stringify(r));
    await page.click('#quit-sound');
    await page.waitForTimeout(120);
    r = await page.evaluate(() => ({
      g: db.sound, tekst: document.getElementById('quit-sound-state').textContent,
      open: document.getElementById('quit-modal').classList.contains('open'),
      show: document.getElementById('screen-game').classList.contains('active'),
    }));
    check(r.g === true && r.tekst === 'Aan',
      'daar omzetten zet het geluid om', JSON.stringify(r));
    check(r.open && r.show, 'en de show loopt gewoon door', JSON.stringify(r));
    // en "Voor ouders" in hetzelfde venster: de show uit, meteen op háár pagina
    r = await page.evaluate(() => document.getElementById('quit-ouders-wie').textContent);
    check(r === 'Wat ' + (await page.evaluate(() => P().name)) + ' oefent', 'het stopvenster zegt wiens pagina "Voor ouders" opent', r);
    await page.click('#quit-ouders');
    await page.waitForTimeout(1500);
    r = await page.evaluate(() => ({ scherm: document.querySelector('.screen.active').id, setKey, cur, G: !!G,
      venster: document.getElementById('quit-modal').classList.contains('open') }));
    check(r.scherm === 'screen-settings' && r.setKey === r.cur && !r.G && !r.venster,
      '"Voor ouders" stopt de show en opent haar pagina', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= B · Oefeninstellingen zijn per kind ================= */
  /* De valkuil die dit vangt: één van deze chips die per ongeluk op db i.p.v. op
     het profiel schrijft. Dan verandert het instellen van Anna stilletjes ook
     wat Bas krijgt, en dat is precies het soort fout dat niemand meteen ziet. */
  {
    const { ctx, page } = await fresh();
    await open(page, 'p1', 'oefenen');
    await page.waitForTimeout(150);
    // Anna: getallen tot 100 (een grijze rij onder "tot" op het leerpad), zelf typen, 10 vragen
    await page.click('#set-startstap .chip.uit');
    await page.waitForTimeout(100);
    await page.click('#set-mode .chip[data-v="typ"]');
    await page.waitForTimeout(100);
    await page.click('#set-perlevel .chip[data-v="10"]');
    await page.waitForTimeout(100);
    let r = await page.evaluate(() => ({
      anna: { max: db.profiles.p1.settings.max, mode: db.profiles.p1.settings.mode, per: db.profiles.p1.settings.perLevel },
      bas:  { max: db.profiles.p2.settings.max, mode: db.profiles.p2.settings.mode, per: db.profiles.p2.settings.perLevel },
    }));
    check(r.anna.max === 100 && r.anna.mode === 'typ' && r.anna.per === 10,
      'wat je instelt komt bij dit kind terecht', JSON.stringify(r.anna));
    check(r.bas.max === 20 && r.bas.mode === 'kies' && r.bas.per === 8,
      'en de andere ster blijft op haar eigen waarden staan', JSON.stringify(r.bas));
    // nu naar Bas, en die moet zijn eigen waarden tonen
    await page.evaluate(() => { setKey = 'p2'; renderSettings(); });
    await page.waitForTimeout(150);
    r = await page.evaluate(() => ({
      gekozenMax: document.querySelector('#set-startstap .fl-lijn.onder').closest('.fl-rij').querySelector('.fl-naam').textContent,
      gekozenMode: document.querySelector('#set-mode .chip.on').dataset.v,
      kop: document.querySelector('#settings-wie .wie-naam').textContent,
    }));
    check(r.gekozenMax === 'Drie getallen' && r.gekozenMode === 'kies',
      'de velden tonen de waarden van het gekozen kind', JSON.stringify(r));
    check(/Bas/.test(r.kop), 'en de kop zegt over wie het gaat', r.kop);
    // Bas naar de telmodus: dat mag Anna niet raken. De modus staat niet op
    // Oefeningen maar in zijn blad (een tik op zijn naam, zie wieBladHtml)
    check(await page.evaluate(() => !document.querySelector('#settings-body #set-track, .settings-panel #set-track')),
      'tellen of rekenen staat niet meer op Oefeningen', 'er staat nog een modusknop');
    await page.evaluate(() => openWieBlad());
    await page.click('#confirm-body #set-track .chip[data-v="count"]');
    await page.waitForTimeout(150);
    check(await page.evaluate(() => $('confirm-modal').classList.contains('open')
      && document.querySelector('#confirm-body #set-track .chip.on').dataset.v === 'count'),
      'het blad blijft open en toont de nieuwe modus', 'blad dicht of oude modus');
    await page.evaluate(() => closeConfirmModal());
    r = await page.evaluate(() => ({
      anna: db.profiles.p1.settings.track, bas: db.profiles.p2.settings.track,
      basFase: !!document.getElementById('set-fase'),
    }));
    check(r.bas === 'count' && r.anna === 'math',
      'van modus wisselen raakt alleen dit kind', JSON.stringify(r));
    check(r.basFase, 'en het paneel schakelt om naar de telvelden', 'geen fasekiezer');
    // heropenen: alles staat er nog, per kind
    await page.reload();
    await page.waitForTimeout(300);
    r = await page.evaluate(() => ({
      anna: { max: db.profiles.p1.settings.max, track: db.profiles.p1.settings.track },
      bas:  { max: db.profiles.p2.settings.max, track: db.profiles.p2.settings.track },
    }));
    check(r.anna.max === 100 && r.anna.track === 'math' && r.bas.max === 20 && r.bas.track === 'count',
      'na heropenen heeft elk kind nog zijn eigen instellingen', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= C · Het overzicht en één ster ================= */
  /* ⚙️ opent het overzicht: elke ster één rij, "Nieuwe ster" als laatste, en
     daaronder wat voor alle sterren geldt. Een tik op een rij opent haar pagina;
     ← gaat terug naar het overzicht, en pas van daar het ouderdeel uit. */
  {
    const { ctx, page } = await fresh(['Anna', 'Bas', 'Cato']);
    await page.click('#btn-gear');
    await page.waitForTimeout(300);
    let r = await page.evaluate(() => ({
      setKey: setKey,
      rijen: [...document.querySelectorAll('#set-sterren .ster-rij[data-key]')].map(b => b.querySelector('b').textContent),
      laatste: [...document.querySelectorAll('#set-sterren .ster-rij')].pop().id,
      titel: getComputedStyle(document.querySelector('#screen-settings .header-title')).display !== 'none',
      speel: document.getElementById('speel-als').hidden,
      alle: !!document.getElementById('set-sound') && !!document.getElementById('set-backup'),
      naam: !!document.getElementById('set-name'),
      // onder haar naam de icoontjes van wat ze oefent; een label alleen als er iets te doen is
      themas: [...document.querySelectorAll('#set-sterren .ster-rij[data-key]')].map(b => b.querySelectorAll('.sr-themas .thema-ico').length),
      labels: document.querySelectorAll('#set-sterren .sr-stip').length,
    }));
    check(r.setKey === null && r.rijen.join(',') === 'Anna,Bas,Cato', 'het tandwiel opent het overzicht, met elk kind als rij', JSON.stringify(r));
    check(r.themas.every(n => n === 1) && r.labels === 0, 'naast elke naam wat ze oefent (rekenen), en geen stip zonder iets te doen', JSON.stringify(r));
    check(r.laatste === 'set-newstar', 'en als laatste rij "Nieuwe ster"', r.laatste);
    check(r.titel && r.speel, 'het overzicht heeft een titel en geen ▶', JSON.stringify(r));
    check(r.alle && !r.naam, 'en daaronder wat voor alle sterren geldt -- niets van één kind', JSON.stringify(r));
    // een rij opent de pagina van dat kind, met haar themakaarten dicht
    await page.click('#set-sterren .ster-rij[data-key="p3"]');
    await page.waitForTimeout(250);
    r = await page.evaluate(() => ({
      setKey: setKey, open: setOpen,
      kop: document.querySelector('#settings-wie .wie-naam').textContent,
      kaarten: [...document.querySelectorAll('#settings-body .thema-kaart')].map(k => k.dataset.kaart + (k.classList.contains('open') ? '+' : '')).join(),
      speel: document.getElementById('speel-als').getAttribute('aria-label'),
      alle: !!document.getElementById('set-backup'),
    }));
    check(r.setKey === 'p3' && r.open === null && r.kaarten === 'rekenen' && r.kop === 'Cato',
      'een tik op een rij opent dat kind, met haar themakaart dicht', JSON.stringify(r));
    check(r.speel === 'Speel als Cato' && !r.alle, 'met ▶ voor haar, en zonder de app-brede kaarten', JSON.stringify(r));
    // van onderdeel wisselen houdt het kind vast
    await page.click('#settings-wie');
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({
      setKey: setKey,
      naam: document.getElementById('set-name').value,
      blad: document.getElementById('confirm-modal').classList.contains('open'),
      tabs: !!document.getElementById('settings-subtabs'),
      label: document.getElementById('settings-wie').getAttribute('aria-label'),
      pen: document.querySelector('#settings-wie .wie-pen').textContent,
    }));
    check(r.setKey === 'p3' && r.blad && r.naam === 'Cato',
      'een tik op haar naam in de kop opent haar blad, bij hetzelfde kind', JSON.stringify(r));
    check(!r.tabs && r.pen === '✏️' && r.label === 'Cato aanpassen',
      'er zijn geen tabbladen, en de naam zegt met ✏️ dat je hem kunt aanpassen', JSON.stringify(r));
    // terug sluit eerst het blad, en dan pas naar het overzicht
    r = await page.evaluate(() => backTarget() === closeConfirmModal);
    check(r, 'de terugknop van Android sluit eerst het blad', String(r));
    await page.click('#wie-klaar');
    await page.waitForTimeout(200);
    // ← terug: eerst naar het overzicht, dan het ouderdeel uit
    await page.click('#screen-settings .header-left');
    await page.waitForTimeout(250);
    r = await page.evaluate(() => ({ setKey: setKey, scherm: document.querySelector('.screen.active').id,
      rijen: document.querySelectorAll('#set-sterren .ster-rij[data-key]').length }));
    check(r.setKey === null && r.scherm === 'screen-settings' && r.rijen === 3, '← brengt je van een kind terug naar het overzicht', JSON.stringify(r));
    await page.click('#screen-settings .header-left');
    await page.waitForTimeout(400);
    r = await page.evaluate(() => document.querySelector('.screen.active').id);
    check(r === 'screen-profile', 'en van het overzicht het ouderdeel uit', r);
    // de terugknop van Android doet hetzelfde als ←
    await page.click('#btn-gear');
    await page.waitForTimeout(300);
    await page.click('#set-sterren .ster-rij[data-key="p2"]');
    await page.waitForTimeout(250);
    r = await page.evaluate(() => backTarget() === ouderTerug);
    check(r, 'en de terugknop van Android ook', String(r));
    await ctx.close();
  }

  /* ================= D · Startfase en hoogste fase ================= */
  /* Eén ladder met twee lijnen, "vanaf" en "tot". Een tik op een fase verhuist
     de dichtstbijzijnde lijn: erboven trekt "vanaf" mee, eronder "tot", en
     binnen de band de lijn die het dichtst bij is (even ver: "tot"). De lijnen
     kruisen elkaar dus nooit. En wat de ladder laat zien -- de band, de lijnen,
     waar het kind is -- moet kloppen met de instellingen. */
  {
    const { ctx, page } = await fresh();
    await page.evaluate(() => {
      db.profiles.p1.settings.track = 'count';
      db.profiles.p1.settings.stage = 1;
      db.profiles.p1.settings.stageMax = 4;
      save();
    });
    await open(page, 'p1', 'oefenen');
    await page.waitForTimeout(200);
    const band = () => page.evaluate(() => {
      const lijn = woord => [...document.querySelectorAll('#set-fase .fl-lijn')].find(l => l.textContent === woord);
      const v = el => el ? +el.dataset.v : null;
      const hier = document.querySelector('#set-fase .chip.hier');
      return {
        stage: db.profiles.p1.settings.stage, max: db.profiles.p1.settings.stageMax,
        binnen: [...document.querySelectorAll('#set-fase .chip')].filter(c => !c.classList.contains('uit') && !c.classList.contains('voor')).map(c => +c.dataset.v),
        vanaf: lijn('vanaf') ? v(lijn('vanaf').closest('.fl-rij')) : null,
        tot: lijn('tot') ? v(lijn('tot').closest('.fl-rij')) : null,
        // waar elke stap staat: een lijn neemt geen plaats in, dus dit verandert nooit
        plek: [...document.querySelectorAll('#set-fase .chip')].map(c => c.offsetTop).join(','),
        hier: v(hier), pop: !!(hier && hier.querySelector('.fl-n svg')),
        oud: !!document.getElementById('fase-start'),
      };
    });
    let r = await band();
    check(r.binnen.join(',') === '1,2,3,4' && r.vanaf === 1 && r.tot === 4,
      'de ladder toont de band tussen de twee lijnen, ook als "vanaf" niets afsnijdt', JSON.stringify(r));
    const plek = r.plek;
    check(r.hier === 1 && r.pop, 'en haar pop staat in het bolletje van haar fase', JSON.stringify(r));
    check(!r.oud, 'de openklapper "Begint je kind hoger?" is weg', JSON.stringify(r));
    const tik = async v => { await page.click(`#set-fase .chip[data-v="${v}"]`); await page.waitForTimeout(200); return band(); };
    r = await tik(7);
    check(r.stage === 1 && r.max === 7 && r.tot === 7, 'een fase onder "tot" zet "tot" daar', JSON.stringify(r));
    r = await tik(2);
    check(r.stage === 2 && r.max === 7 && r.vanaf === 2, 'binnen de band: de dichtste lijn ("vanaf") komt', JSON.stringify(r));
    check(r.hier === 2, 'een hogere start tilt het kind mee', JSON.stringify(r));
    r = await tik(6);
    check(r.stage === 2 && r.max === 6 && r.tot === 6, 'binnen de band: de dichtste lijn ("tot") komt', JSON.stringify(r));
    r = await tik(4);
    check(r.stage === 2 && r.max === 4, 'even ver van allebei: "tot" komt', JSON.stringify(r));
    r = await tik(1);
    check(r.stage === 1 && r.max === 4 && r.vanaf === 1 && r.hier === 2,
      'een fase boven "vanaf" zet "vanaf" daar, en het kind zakt niet mee', JSON.stringify(r));
    check(r.plek === plek, 'na vijf tikken staat elke fase nog precies waar hij stond', `${plek} -> ${r.plek}`);
    check(!(await page.$('#set-numerals')), 'er is geen losse schakelaar "Cijfers" meer: "tot" doet het', '');
    r = await tik(1);
    check(r.stage === 1 && r.max === 1 && r.vanaf === 1 && r.tot === 1,
      'een tik op de fase van "vanaf" haalt "tot" erheen: één fase (zoals op het leerpad van rekenen)', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= D2 · Het leerpad van rekenen ================= */
  /* Eén ladder met twee lijnen, zoals bij tellen: "vanaf" en "tot". Allebei
     staan ze bij een rij; "tot" is ook de grens van plus en min (het blok van
     zijn rij). Daaronder staat grijs wat erbij komt als hij zakt. Een tik
     verhuist de dichtste lijn (zie bindOefenChips). */
  {
    const { ctx, page } = await fresh();
    await open(page, 'p1', 'oefenen');
    await page.waitForTimeout(200);
    const pad = () => page.evaluate(() => {
      const rij = kant => { const l = document.querySelector(`#set-startstap .fl-lijn.${kant}`); return l ? +l.closest('.fl-rij').dataset.v : null; };
      const hier = document.querySelector('#set-startstap .chip.hier');
      const s = db.profiles.p1.settings;
      return {
        vanafId: s.padVanaf, totId: s.padTot, max: s.max,
        rijen: [...document.querySelectorAll('#set-startstap .chip')].map(c => +c.dataset.v),
        namen: [...document.querySelectorAll('#set-startstap .chip .fl-naam')].map(n => n.textContent).join(','),
        voor: [...document.querySelectorAll('#set-startstap .chip.voor')].map(c => +c.dataset.v),
        grijs: [...document.querySelectorAll('#set-startstap .chip.uit')].map(c => +c.dataset.v),
        vanaf: rij('boven'), tot: rij('onder'),
        plek: [...document.querySelectorAll('#set-startstap .chip')].slice(0, 5).map(c => c.offsetTop).join(','),
        hier: hier ? +hier.dataset.v : null, pop: !!(hier && hier.querySelector('.fl-n svg')),
        nu: padNu(db.profiles.p1),
        balk: !!document.getElementById('set-max'),
      };
    });
    let r = await pad();
    check(r.namen === 'Tot 10,Tot 20,Over het tiental,Zoek het getal,Drie getallen,Getallen bouwen tot 100,Tientallen,Tot 100,Over het tiental tot 100'
      && r.vanaf === 1 && r.tot === 5 && r.grijs.join() === '6,7,8,9' && r.hier === 1 && r.pop && !r.balk,
      'tot 20: vijf rijen tussen "vanaf" en "tot", het blok tot 100 grijs eronder, haar pop op de eerste, geen balk "Getallen tot"', JSON.stringify(r));
    const plek = r.plek;
    await page.click('#set-startstap .chip[data-v="2"]');
    await page.waitForTimeout(200);
    r = await pad();
    check(r.vanafId === 'tot20' && r.vanaf === 2 && r.voor.join() === '1' && r.tot === 5,
      'een tik dicht bij "vanaf" zet "vanaf" daar en dempt wat ervoor ligt', JSON.stringify(r));
    check(r.plek === plek && r.hier === 2 && r.nu === 'tot20', 'de rijen blijven staan, en ze speelt nu vanaf daar', JSON.stringify(r));
    await page.click('#set-startstap .chip[data-v="7"]');
    await page.waitForTimeout(200);
    r = await pad();
    check(r.max === 100 && r.tot === 7 && r.totId === 'tientallen' && r.grijs.join() === '8,9,10,11,12,13' && r.plek === plek,
      'een tik op een grijze rij laat "tot" precies daar zakken: tot Tientallen, en dus tot 100', JSON.stringify(r));
    check(await page.evaluate(() => db.profiles.p1.settings.wennen > 0), 'en ze went aan de grotere getallen (wennen)', '');
    await page.click('#set-startstap .chip[data-v="1"]');
    await page.waitForTimeout(200);
    r = await pad();
    check(r.vanafId === null && r.vanaf === 1 && r.nu === 'tot10', 'terug naar de eerste rij zet "vanaf" weer bovenaan', JSON.stringify(r));
    await page.click('#set-startstap .chip[data-v="1"]');
    await page.waitForTimeout(200);
    r = await pad();
    check(r.max === 10 && r.vanaf === 1 && r.tot === 1 && r.grijs.join() === '2,3,4,5',
      'een tik op de rij van "vanaf" haalt "tot" erheen: terug naar tot 10 kan', JSON.stringify(r));
    await page.click('#set-startstap .chip[data-v="3"]');
    await page.waitForTimeout(200);
    r = await pad();
    check(r.max === 10 && r.tot === 3 && r.totId === null && r.namen.startsWith('Tot 10,Zoek het getal,Drie getallen,Tot 20'),
      'tot 10 staan zoek en drie getallen vlak onder Tot 10', JSON.stringify(r));
    await page.click('#set-startstap .chip[data-v="5"]');
    await page.waitForTimeout(200);
    r = await pad();
    check(r.max === 20 && r.tot === 5 && r.totId === null && r.grijs.join() === '6,7,8,9',
      'zakt hij weer tot 20, dan is het hele blok terug, met zoek en drie getallen', JSON.stringify(r));
    /* Geen vinkjes meer op het leerpad: begin en eind zijn de keuzes. Wie
       precies wil kiezen, tikt bovenaan op Zelf kiezen (zie modusKaartHtml). */
    check(!(await page.$('#set-startstap .fl-vink')) && !(await page.$('.fl-blok')),
      'het leerpad heeft geen vinkjes en geen blokkoppen meer', '');
    const kies = () => page.evaluate(() => ({
      modus: db.profiles.p1.settings.modus || 'pad', kies: (db.profiles.p1.settings.kies || []).join(),
      aan: [...document.querySelectorAll('#set-kies .chip.aan')].map(c => c.dataset.v).join(),
      rijen: document.querySelectorAll('#set-kies .chip').length, ladder: !!document.getElementById('set-startstap'),
      sommen: !!document.getElementById('set-ops'), toast: document.getElementById('toast').textContent,
    }));
    await page.click('#set-modus .chip[data-v="vrij"]');
    await page.waitForTimeout(200);
    let k = await kies();
    check(k.modus === 'vrij' && k.kies === k.aan && k.aan.split(',').length === 1 && !k.ladder && k.sommen && k.rijen === 13,
      'Zelf kiezen: de ladder wordt een lijst met vinkjes, Sommen blijft staan, en één rij staat al aan', JSON.stringify(k));
    check(/Alleen wat je aanvinkt/.test(k.toast) && /daar was/.test(k.toast), 'een toast zegt wat Zelf kiezen doet, en welke rij al aan staat', JSON.stringify(k));
    const eerste = k.aan;
    await page.click(`#set-kies .chip[data-v="${eerste}"]`);
    await page.waitForTimeout(200);
    k = await kies();
    check(k.aan === eerste, 'de laatste die aan staat mag niet uit', JSON.stringify(k));
    await page.click('#set-kies .chip[data-v="zoek"]');
    await page.waitForTimeout(200);
    k = await kies();
    check(k.aan.split(',').sort().join() === [eerste, 'zoek'].sort().join() && k.kies.split(',').length === 2, 'een tik vinkt een rij erbij', JSON.stringify(k));
    await page.click('#set-modus .chip[data-v="pad"]');
    await page.waitForTimeout(200);
    k = await kies();
    check(k.modus === 'pad' && k.ladder && k.kies.split(',').length === 2, 'terug naar het leerpad: de ladder is terug, en de keuze blijft bewaard', JSON.stringify(k));
    await ctx.close();
  }

  /* ================= E · Voortgang wissen ================= */
  {
    const { ctx, page } = await fresh();
    await page.evaluate(() => {
      const p = db.profiles.p1;
      p.stars[1] = 3; p.stars[2] = 2; p.level = 3; p.diamonds = 99;
      p.owned.push('dress_disco');
      p.settings.max = 100; p.settings.mode = 'typ';
      Object.assign(p.settings, { modus: 'vrij', kies: ['zoek'], kiesFasen: [2, 5], padVanaf: 'zoek', padTot: 'brug20',
        kiesGeld: [], memory: false, laterErbij: { a: 1 }, wennen: 3, grensTipBasis: 9 });
      p.stats.correct = 40; p.stats.wrong = 5;
      save();
    });
    await open(page, 'p1', 'beheer');
    await page.waitForTimeout(150);
    // twee tikken: de rij, en dan pas ja
    let r;
    await page.click('#set-reset');
    await page.waitForTimeout(150);
    r = await page.evaluate(() => ({
      gevraagd: document.getElementById('confirm-modal').classList.contains('open'),
      tekst: document.getElementById('confirm-body').textContent,
      nogSterren: Object.keys(db.profiles.p1.stars).length,
    }));
    check(r.gevraagd, 'wissen vraagt eerst om bevestiging', 'geen venster');
    check(r.nogSterren === 2, 'en wist nog niets zolang er niet bevestigd is', 'sterren=' + r.nogSterren);
    check(/Anna/.test(r.tekst), 'de vraag noemt het kind bij naam', r.tekst);
    check(/Weg:/.test(r.tekst) && /Blijft:/.test(r.tekst), 'en zegt wat er weggaat én wat er blíjft', r.tekst);
    check(/Geen back-up/.test(r.tekst), 'zonder back-up staat dat er ook bij', r.tekst);
    // eerst nee
    await page.click('#confirm-no');
    await page.waitForTimeout(150);
    r = await page.evaluate(() => ({ sterren: Object.keys(db.profiles.p1.stars).length, dia: db.profiles.p1.diamonds }));
    check(r.sterren === 2 && r.dia === 99, '"nee, terug" laat alles staan', JSON.stringify(r));
    r = await page.evaluate(() => !!document.querySelector('#confirm-body .wie-blad'));
    check(r, 'en brengt je terug in haar blad', String(r));
    // en nu ja
    await page.click('#set-reset');
    await page.waitForTimeout(120);
    await page.click('#confirm-yes');
    await page.waitForTimeout(250);
    r = await page.evaluate(() => {
      const p = db.profiles.p1;
      return {
        sterren: Object.keys(p.stars).length, dia: p.diamonds, level: p.level,
        goed: p.stats.correct, disco: p.owned.indexOf('dress_disco'),
        naam: p.name, order: p.order, max: p.settings.max, mode: p.settings.mode,
        buur: { sterren: Object.keys(db.profiles.p2.stars).length, naam: db.profiles.p2.name },
      };
    });
    check(r.sterren === 0 && r.level === 1 && r.goed === 0 && r.disco < 0,
      'na "ja" is de voortgang weg', JSON.stringify(r));
    check(r.naam === 'Anna' && r.order === 0, 'maar het kind zelf blijft, op haar eigen plek', JSON.stringify(r));
    check(r.max === 100 && r.mode === 'typ',
      'en haar oefeninstellingen blijven staan -- precies wat de vraag belooft', JSON.stringify(r));
    // élke instelling, ook een die defaultProfile niet kent; alleen wat voortgang is begint opnieuw
    r = await page.evaluate(() => {
      const s = db.profiles.p1.settings;
      return { ...s };
    });
    check(r.modus === 'vrij' && String(r.kies) === 'zoek' && String(r.kiesFasen) === '2,5' && r.padVanaf === 'zoek' && r.padTot === 'brug20'
      && Array.isArray(r.kiesGeld) && r.memory === false && r.laterErbij && r.laterErbij.a === 1,
      'elke instelling blijft: Zelf kiezen, de lijnen vanaf en tot, en wat er later bij komt', JSON.stringify(r));
    check(!('wennen' in r) && !('grensTipBasis' in r), 'wennen en de vorige tip zijn voortgang en beginnen opnieuw', JSON.stringify(r));
    r = await page.evaluate(() => ({
      buur: { sterren: Object.keys(db.profiles.p2.stars).length, naam: db.profiles.p2.name },
    }));
    check(r.buur.sterren === 0 && r.buur.naam === 'Bas', 'de andere ster is niet aangeraakt', JSON.stringify(r.buur));
    // en een vergissing is nog even terug te draaien, vanuit de melding onderaan
    r = await page.evaluate(() => {
      const t = document.getElementById('toast'), k = t.querySelector('.toast-terug');
      return { knop: !!k, onder: t.getBoundingClientRect().top > innerHeight / 2, tik: getComputedStyle(t).pointerEvents };
    });
    check(r.knop && r.onder && r.tik === 'auto', 'de melding staat onderaan, met een knop Terug', JSON.stringify(r));
    await page.click('#toast .toast-terug');
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({
      sterren: Object.keys(db.profiles.p1.stars).length, dia: db.profiles.p1.diamonds,
      opgeslagen: Object.keys(JSON.parse(localStorage.getItem(LS_KEY)).profiles.p1.stars).length,
    }));
    check(r.sterren === 2 && r.dia === 99 && r.opgeslagen === 2, 'Terug zet de voortgang precies terug, ook in de opslag', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= F · Verwijderen noemt haar bij naam ================= */
  {
    const { ctx, page } = await fresh();
    await open(page, 'p2', 'beheer');
    await page.waitForTimeout(150);
    // de rij zelf noemt haar, en loopt mee als de naam verandert
    let r = await page.evaluate(() => document.querySelector('#set-delete .gi-label').textContent);
    check(/^Bas verwijderen/.test(r.trim()), 'de rij noemt de ster bij naam', r);
    await page.fill('#set-name', 'Bastiaan');
    r = await page.evaluate(() => document.querySelector('#set-delete .gi-label').textContent);
    check(/^Bastiaan verwijderen/.test(r.trim()), 'en past zich aan als de naam verandert', r);
    await page.fill('#set-name', 'Bas');
    await page.click('#set-delete');
    await page.waitForTimeout(150);
    r = await page.evaluate(() => ({
      gevraagd: document.getElementById('confirm-modal').classList.contains('open'),
      tekst: document.getElementById('confirm-body').textContent,
      n: Object.keys(db.profiles).length,
    }));
    check(r.gevraagd && /Bas/.test(r.tekst) && r.n === 2,
      'verwijderen vraagt eerst, met de naam erin', JSON.stringify(r));
    check(/Blijft: Anna/.test(r.tekst), 'en zegt wie er blijft', r.tekst);
    await page.click('#confirm-yes');
    await page.waitForTimeout(250);
    r = await page.evaluate(() => ({ n: Object.keys(db.profiles).length, setKey }));
    check(r.n === 1 && r.setKey === null, 'ja: Bas is weg en je staat op het overzicht', JSON.stringify(r));
    await page.click('#toast .toast-terug');
    await page.waitForTimeout(250);
    r = await page.evaluate(() => ({ naam: db.profiles.p2 && db.profiles.p2.name, setKey,
      kop: document.querySelector('#settings-wie .wie-naam').textContent }));
    check(r.naam === 'Bas' && r.setKey === 'p2' && r.kop === 'Bas', 'Terug brengt Bas terug, op zijn eigen pagina', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= G · Back-up eruit en er weer in ================= */
  /* Met de knoppen die een ouder gebruikt: "Back-up maken" levert een bestand in
     de downloadmap, en dát bestand gaat er via "Terugzetten" weer in. */
  {
    const { ctx, page } = await fresh();
    await page.evaluate(() => {
      const a = db.profiles.p1, b = db.profiles.p2;
      a.stars[1] = 3; a.stars[2] = 1; a.diamonds = 42; a.settings.max = 100;
      b.stars[1] = 2; b.diamonds = 7; b.settings.track = 'count'; b.settings.stage = 3;
      db.sound = false;
      save();
    });
    const blad = async () => {
      await open(page, null, null);
      await page.click('#set-backup');
      await page.waitForSelector('#bb-terug');
    };
    const kies = async inhoud => {
      await blad();
      const [kiezer] = await Promise.all([page.waitForEvent('filechooser'), page.click('#bb-terug')]);
      await kiezer.setFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(inhoud) });
      await page.waitForSelector('#confirm-yes');
    };
    await blad();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bb-maak')]);
    const bestand = require('fs').readFileSync(await dl.path(), 'utf8');
    const opgeslagen = await page.evaluate(() => JSON.parse(localStorage.getItem(LS_KEY)));
    check(/^rekensterren-backup-.*\.json$/.test(dl.suggestedFilename()), '"Back-up maken" levert een bestand', dl.suggestedFilename());
    check(JSON.stringify(JSON.parse(bestand)) === JSON.stringify(opgeslagen),
      'en daar staat precies in wat het toestel bewaart', bestand.slice(0, 80));
    check(await page.evaluate(() => !document.getElementById('bb-vorige')), 'zonder vervanging geen rij "Vorige stand terug"', 'staat er');
    await page.click('#bb-dicht');
    // alles slopen, en dan terugzetten
    await page.evaluate(() => {
      db.profiles.p1.stars = {}; db.profiles.p1.diamonds = 0;
      delete db.profiles.p2;
      db.sound = true;
      save();
    });
    const gesloopt = await page.evaluate(() => JSON.stringify(db.profiles));
    await kies(bestand);
    let r = await page.evaluate(() => ({
      gevraagd: document.getElementById('confirm-modal').classList.contains('open'),
      tekst: document.getElementById('confirm-body').textContent,
      nu: Object.keys(db.profiles).length,
    }));
    check(r.gevraagd, 'terugzetten vraagt eerst om bevestiging', 'geen venster');
    check(/Weg:.*Anna ⭐ 0/.test(r.tekst) && /Komt:.*Anna ⭐ 4 en Bas ⭐ 2, van vandaag/.test(r.tekst),
      'en zegt wat er verdwijnt en wat ervoor komt, met de sterren', r.tekst);
    check(r.nu === 1, 'en verandert nog niets zolang er niet bevestigd is', 'n=' + r.nu);
    await page.click('#confirm-yes');
    await page.waitForTimeout(400);
    // de mededeling "gelukt" wegklikken
    await page.evaluate(() => { const b = document.getElementById('confirm-ok'); if (b) b.click(); });
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({
      n: Object.keys(db.profiles).length,
      anna: { sterren: db.profiles.p1.stars, dia: db.profiles.p1.diamonds, max: db.profiles.p1.settings.max },
      bas: { sterren: db.profiles.p2.stars, dia: db.profiles.p2.diamonds, track: db.profiles.p2.settings.track, stage: db.profiles.p2.settings.stage },
      geluid: db.sound, cur: cur,
    }));
    check(r.n === 2, 'terugzetten brengt de verdwenen ster terug', 'n=' + r.n);
    check(r.anna.sterren[1] === 3 && r.anna.sterren[2] === 1 && r.anna.dia === 42 && r.anna.max === 100,
      'met precies de sterren, diamanten en instellingen uit het bestand', JSON.stringify(r.anna));
    check(r.bas.track === 'count' && r.bas.stage === 3 && r.bas.dia === 7,
      'en dat geldt voor élke ster in het bestand', JSON.stringify(r.bas));
    check(r.geluid === false, 'ook de app-brede schakelaars komen mee', JSON.stringify(r.geluid));
    check(r.cur === null, 'en er blijft geen ster uit het oude bestand geselecteerd', String(r.cur));
    const heel = await page.evaluate(() => JSON.stringify(db.profiles));
    check(heel === JSON.stringify(JSON.parse(bestand).profiles), 'elk veld van elke ster is hetzelfde als in het bestand', heel.slice(0, 80));
    // de vorige stand: ook morgen nog terug te halen, en dat zelf ook weer
    await page.reload();
    await page.waitForFunction(() => typeof db === 'object' && Object.keys(db.profiles).length === 2);
    await blad();
    r = await page.evaluate(() => document.getElementById('bb-vorige').textContent);
    check(/Vorige stand terug.*Anna ⭐ 0/.test(r), 'na het vervangen staat er een rij "Vorige stand terug", ook na herladen', r);
    await page.click('#bb-vorige');
    await page.click('#confirm-yes');
    await page.waitForSelector('#toast .toast-terug');
    r = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem(LS_KEY)).profiles));
    check(r === gesloopt, 'die zet terug wat er vóór het vervangen stond', r.slice(0, 80));
    await page.click('#toast .toast-terug');
    r = await page.evaluate(() => ({ nu: JSON.stringify(JSON.parse(localStorage.getItem(LS_KEY)).profiles), vorige: JSON.stringify(vorigeStand().save.profiles) }));
    check(r.nu === heel && r.vorige === gesloopt, '↶ Terug draait ook dat terug, en laat de vorige stand staan', r.nu.slice(0, 80));
    // een volle opslag: de nieuwe sterren staan er, de vorige stand niet -- en niets gaat stuk
    r = await page.evaluate(() => {
      const echt = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (/vorige$/.test(k)) throw new DOMException('vol', 'QuotaExceededError'); return echt.call(this, k, v); };
      const gelukt = backupToepassen(JSON.parse(JSON.stringify(db)));
      Storage.prototype.setItem = echt;
      return { gelukt, vorige: vorigeStand(), n: Object.keys(JSON.parse(localStorage.getItem(LS_KEY)).profiles).length };
    });
    check(r.gelukt && r.vorige === null && r.n === 2, 'opslag vol: vervangen lukt, en er staat geen oudere "vorige" te liegen', JSON.stringify(r));
    // en de rondgang komt tot rust: nog een keer hetzelfde bestand erin geeft
    // hetzelfde resultaat (geen dubbele beloningen, geen oplopende tellers)
    const na1 = await page.evaluate(() => JSON.stringify(db.profiles));
    await kies(bestand);
    await page.click('#confirm-yes');
    await page.waitForSelector('#toast .toast-terug');
    const na2 = await page.evaluate(() => JSON.stringify(db.profiles));
    check(na1 === na2, 'tweemaal dezelfde back-up terugzetten geeft tweemaal hetzelfde', 'verschil');
    // een bestand waar iemand code in stopte: het gaat erin, maar er draait niets
    // en haar sterren staan er (elk veld apart: kern.test.js zaak PO)
    const kwaad = JSON.parse(bestand), prik = '<img src=x onerror="window.geraakt=1">';
    kwaad.profiles.p1.name = prik;
    kwaad.profiles.p1.weak = { ['1 + 1 ' + prik + ' = @']: { ans: 2, op: '+', w: 6 }, '2 + 2 = @': { ans: prik, op: '+', w: 5 }, '3 + 4 = @': { ans: 7, op: '+', w: 4 } };
    kwaad.profiles.p1.trophies = prik;
    kwaad.profiles['p9" onclick="geraakt=1'] = kwaad.profiles.p2;
    delete kwaad.profiles.p2;
    await kies(JSON.stringify(kwaad));
    await page.click('#confirm-yes');
    await page.waitForSelector('#toast .toast-terug');
    for (const k of ['p1', 'p2']) {
      await page.evaluate(k => { openSettings(); openSter(k); openCijfers(); closeConfirmModal(); openWieBlad(); closeConfirmModal(); }, k);
      await page.waitForTimeout(200);
    }
    r = await page.evaluate(() => { openSter('p1'); return { geraakt: window.geraakt, img: document.querySelectorAll('img[src="x"]').length, sleutels: Object.keys(db.profiles).join(),
      sterren: Object.keys(db.profiles.p1.stars).length, lastig: [...document.querySelectorAll('.vg-lastig .practice-chip')].map(x => x.textContent).join() }; });
    check(!r.geraakt && !r.img && r.sleutels === 'p1,p2' && r.sterren === 2 && r.lastig === '3 + 4', 'een bestand met code erin: er draait niets, en haar sterren staan er', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= H · Een kapotte back-up verandert niets ================= */
  {
    const { ctx, page } = await fresh();
    await page.evaluate(() => { db.profiles.p1.stars[1] = 3; save(); });
    const voor = await page.evaluate(() => JSON.stringify(db));
    await open(page, 'p1', 'beheer');
    await page.waitForTimeout(150);
    for (const tekst of ['dit is geen json', '{"profiles":{"p1":{"name":"X"}}}', '{}']) {
      await page.evaluate(t => { const f = new File([t], 'x.json', { type: 'application/json' }); importData(f); }, tekst);
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => ({
        melding: document.getElementById('confirm-modal').classList.contains('open'),
        titel: document.getElementById('confirm-title').textContent,
        knop: !!document.getElementById('confirm-ok'),
        db: JSON.stringify(db),
      }));
      check(r.melding && r.knop, 'een onbruikbaar bestand geeft een melding en geen vraag', r.titel);
      check(r.db === voor, 'en verandert niets aan wat er staat', 'db veranderde');
      await page.evaluate(() => { const b = document.getElementById('confirm-ok'); if (b) b.click(); });
      await page.waitForTimeout(150);
    }
    await ctx.close();
  }

  /* ================= I · De kop blijft staan, en laat niets vallen ================= */
  /* De kop van het ouderdeel heeft één maat: bij scrollen wordt alleen de plaat
     dekkend (.gescrold). Wie en wát blijven in beeld -- dat zijn de twee dingen
     die een ouder onderweg nodig heeft -- en niets schuift. */
  {
    const { ctx, page } = await fresh();
    // in de telmodus: de faseladder maakt Oefenen langer dan een telefoon
    await page.evaluate(() => { db.profiles.p1.settings.track = 'count'; save(); });
    await open(page, 'p1', 'oefenen');
    await page.waitForTimeout(300);
    const meet = () => page.evaluate(() => {
      const kop = document.querySelector('#screen-settings .hub-sticky');
      const wie = document.getElementById('settings-wie');
      const wat = document.querySelector('#settings-body .thema-kaart.open .kaart-pen');
      const zichtbaar = el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom <= kop.getBoundingClientRect().bottom + 1; };
      // de ✓ van de open kaart: onder de kop, niet erachter
      const eronder = el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top >= kop.getBoundingClientRect().bottom - 1 && r.bottom <= innerHeight; };
      return {
        h: kop.offsetHeight, wieH: wie.offsetHeight,
        gescrold: document.getElementById('screen-settings').classList.contains('gescrold'),
        plaat: getComputedStyle(kop).backgroundColor,
        wieInBeeld: zichtbaar(wie), watInBeeld: eronder(wat),
        wieNaam: wie.textContent.trim(), watLabel: wat.textContent.trim(),
        terug: !!document.querySelector('#screen-settings .hub-sticky .icon-btn').offsetParent,
        inhoud: document.querySelector('#screen-settings .settings-sheet').offsetTop,
      };
    });
    const boven = await meet();
    await page.evaluate(() => { const sc = document.getElementById('screen-settings'); sc.scrollTop = 400; sc.dispatchEvent(new Event('scroll')); });
    await page.waitForTimeout(500);
    const onder = await meet();
    check(!boven.gescrold && onder.gescrold && boven.plaat !== onder.plaat, 'scrollen maakt de plaat dekkend', JSON.stringify([boven.plaat, onder.plaat]));
    check(onder.h === boven.h && onder.wieH === boven.wieH, 'maar de kop blijft even groot', `${boven.h} -> ${onder.h}`);
    check(onder.wieInBeeld && /Anna/.test(onder.wieNaam), 'welk kind gekozen is blijft in beeld', JSON.stringify(onder));
    check(onder.watInBeeld && onder.watLabel === '✓', 'en de ✓ van de open kaart blijft onder de kop in beeld', JSON.stringify(onder));
    check(onder.terug, 'en de weg terug blijft er', 'terugknop weg');
    check(onder.inhoud === boven.inhoud, 'en de inhoud eronder blijft staan waar hij stond', `${boven.inhoud} -> ${onder.inhoud}`);
    /* Net voorbij de drempel stilgezet: één wissel, en de schuifstand blijft van
       de vinger. */
    const stil = await page.evaluate(async () => {
      const sc = document.getElementById('screen-settings');
      sc.scrollTop = 0; sc.dispatchEvent(new Event('scroll'));
      await new Promise(r => setTimeout(r, 200));
      let wissels = 0;
      const ob = new MutationObserver(() => wissels++);
      ob.observe(sc, { attributes: true, attributeFilter: ['class'] });
      sc.scrollTop = 16;
      await new Promise(r => setTimeout(r, 600));
      ob.disconnect();
      return { wissels, stand: sc.scrollTop, gescrold: sc.classList.contains('gescrold') };
    });
    check(stil.gescrold && stil.wissels === 1 && stil.stand === 16,
      'net voorbij de drempel stilgezet blijven de kop en de schuifstand staan', JSON.stringify(stil));
    await ctx.close();
  }

  /* ================= J · Vanuit het overzicht een ster maken ================= */
  /* Uit het ouderdeel is een ster maken iets wat een ouder doet terwijl er
     misschien een ánder kind aan het spelen is: dan hoort ze terug te komen waar
     ze was, en niet in de wereld van de nieuwe ster te belanden. */
  {
    const { ctx, page } = await fresh();
    await open(page, null, null);
    await page.waitForTimeout(150);
    await page.click('#set-newstar');
    await page.waitForTimeout(250);
    let r = await page.evaluate(() => document.querySelector('.screen.active').id);
    check(r === 'screen-newstar', 'het overzicht heeft een weg naar het maakformulier', r);
    await page.click('#newstar-base .chip[data-v="jongen"]');
    await page.click('#newstar-track .chip[data-v="math"]');
    await page.fill('#newstar-name', 'Daan');
    await page.click('#newstar-go');
    await page.waitForTimeout(400);
    r = await page.evaluate(() => ({
      scherm: document.querySelector('.screen.active').id,
      open: setOpen, setKey: setKey, cur: cur,
      n: Object.keys(db.profiles).length,
      naam: db.profiles[setKey] ? db.profiles[setKey].name : null,
    }));
    check(r.scherm === 'screen-settings' && r.open === null,
      'na het maken sta je terug in het ouderdeel', JSON.stringify(r));
    check(r.n === 3 && r.naam === 'Daan', 'bij de nieuwe ster', JSON.stringify(r));
    check(r.cur !== 'p3', 'en er wordt niet stilletjes met de nieuwe ster verder gespeeld', String(r.cur));
    // en teruggaan uit het formulier komt in het overzicht uit
    await page.evaluate(() => ouderTerug());
    await page.waitForTimeout(200);
    await page.click('#set-newstar');
    await page.waitForTimeout(250);
    await page.click('#screen-newstar .icon-btn');
    await page.waitForTimeout(300);
    r = await page.evaluate(() => ({ scherm: document.querySelector('.screen.active').id, n: Object.keys(db.profiles).length,
      overzicht: !!document.getElementById('set-sterren') }));
    check(r.scherm === 'screen-settings' && r.n === 3 && r.overzicht,
      'en afbreken brengt je terug zonder een ster te maken', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= K · Eén of meer, en haar cijfers ================= */
  /* FASE 5D.1. Alle tellers stonden in het meervoud, dus las een kind dat net
     één show had gespeeld "1 shows gespeeld". Wat hier vastligt is niet de
     tekst maar de regel: enkelvoud alléén bij precies 1 -- óók bij 0
     ("0 shows"), want dat is Nederlands. De tellers staan in het blad achter
     de staafjesknop in de kop (cijfersBladHtml): rijen met een label en een getal. */
  {
    const { ctx, page } = await fresh();
    const regel = async () => {
      await page.click('#cijfers-knop');
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => [...document.querySelectorAll('#confirm-body .cijfer-rij, #confirm-body .cijfer-leeg')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));
      await page.click('#cijfers-klaar');
      return r;
    };
    // niets gespeeld: één regel in plaats van een blad vol nullen
    await open(page, 'p1', 'voortgang');
    await page.waitForTimeout(200);
    let r = await regel();
    check(r.join() === '🎬 Nog geen shows gespeeld.', 'nog niets gespeeld: één regel, geen nullen', JSON.stringify(r));
    // precies één, en de laatste shows staan er niet (zie cijfersBladHtml)
    await page.evaluate(() => {
      const p = db.profiles.p1;
      p.stars[1] = 1; p.recent = [1];
      p.stats.correct = 1; p.stats.wrong = 0;
      save();
    });
    await open(page, 'p1', 'voortgang');
    await page.waitForTimeout(200);
    r = await regel();
    check(r.join('|') === 'Vragen1·100% goed', 'één vraag, en zonder geleerde sommen geen "0 geleerd"', JSON.stringify(r));
    // twee: weer meervoud, en de geleerde sommen klappen open
    await page.evaluate(() => {
      const p = db.profiles.p1; p.stars[1] = 3; p.stars[2] = 3; p.stats.correct = 2;
      p.learned = { '7 × 8 = @': { ans: 56, op: 'x', iv: 18, due: 20 } }; save();
    });
    await open(page, 'p1', 'voortgang');
    await page.waitForTimeout(200);
    r = await regel();
    check(r[0] === 'Vragen2·100% goed' && r[1] === 'Geleerd1 som›', 'één geleerde som is enkelvoud', JSON.stringify(r));
    const open1 = await page.evaluate(async () => {
      openCijfers();
      const knop = document.getElementById('cijfer-geleerd-knop'), lijst = document.getElementById('cijfer-geleerd');
      const dicht = lijst.hidden;
      knop.click();
      const r = { dicht, open: !lijst.hidden, aria: knop.getAttribute('aria-expanded'), sommen: lijst.textContent };
      closeConfirmModal();
      return r;
    });
    check(open1.dicht && open1.open && open1.aria === 'true' && open1.sommen === '7 × 8 = 56', 'cijfers: tik op Geleerd en de sommen staan er, met hun antwoord', JSON.stringify(open1));
    // per thema (stats.thema, zie telThema): pas vanaf twee thema's; het aantal vragen en het % goed
    const perThema = async th => page.evaluate(th => {
      db.profiles.p1.stats.thema = th; save(); openCijfers();
      const r = [...document.querySelectorAll('#confirm-body .cijfer-thema')].map(e => e.querySelector(':scope > span').textContent + ' ' + e.querySelector('b').textContent);
      closeConfirmModal();
      return r;
    }, th);
    let t = await perThema({ rekenen: [9, 1] });
    check(!t.length, 'cijfers: met één thema geen "Per thema" (dat zegt het totaal al)', JSON.stringify(t));
    t = await perThema({ geld: [9, 3], rekenen: [9, 1], klok: [2, 1], tafels: [0, 0] });
    check(JSON.stringify(t) === '["Rekenen 10 · 90%","Geld 12 · 75%","Klok nog weinig"]', 'cijfers: per thema in de volgorde van de tegels, zonder wat ze niet speelde, en "nog weinig" met te weinig vragen', JSON.stringify(t));
    await ctx.close();
  }

  /* ================= L · De trofeeteller heeft één bron ================= */
  /* Het verdiende aantal in de kop van de kast ("3 verzameld") hoort uit
     earnedActiveCount() en activeTrophies() te komen -- niet uit een tweede
     lijstje. (Haar cijfers noemden het ook; daar staat het niet meer.) Zet iemand er een
     trofee bij (of komt er een wereld bij, wat rebuildWorldBadges doet), dan
     lopen ze zonder deze controle stil uit elkaar. */
  {
    const { ctx, page } = await fresh();
    const r = await page.evaluate(() => {
      const p = db.profiles.p1;
      p.trophies.push('first', 'sums25');
      p.stars[1] = 3;
      save();
      cur = 'p1';        // de kast leest P(), en die heeft een gekozen ster nodig
      openTrophies();
      return {
        bron: earnedActiveCount(p),
        kast: document.getElementById('trophy-count').getAttribute('aria-label'),
        actief: activeTrophies().length,
        tabel: TROPHIES.length,
        // de kast: de vaste trofeeën plus één perfecte per uitgebrachte wereld
        verwacht: TROPHIES.filter(t => !t.perfect && !isRetiredTrophy(t.id)).length + WORLD_AVAIL,
      };
    });
    check(r.bron === 2 && r.actief === r.verwacht,
      'earnedActiveCount() telt het verdiende aantal', r.bron + ' (verwacht 2, actief ' + r.verwacht + ')');
    /* De kast zelf noemt alleen wat er verzameld is, zonder totaal (zie
       .kast-chip; de woorden staan in de aria-label): dat totaal groeit met elke wereld, en voor een kind leest
       dat als een kast die leegloopt. */
    check(/^\s*2\s+verzameld\s*$/.test(r.kast),
      'de kast noemt hetzelfde verdiende aantal, zonder totaal', r.kast);
    check(r.actief === r.tabel, 'er staat geen tweede trofeelijst naast de tabel',
      `actief=${r.actief} tabel=${r.tabel}`);
    await ctx.close();
  }

  /* ================= M · Geen percentage bij de inschatting ================= */
  /* FASE 5D.1. Hier stond p.perf als "50%" met een half gevulde balk eronder, en
     dat las als een rapportcijfer -- geen uitleg eronder kon daar tegenop. Het
     getal is uit het scherm; p.perf zelf stuurt de moeilijkheid ongewijzigd.
     Deze zaak bewaakt beide kanten: geen percentage in het blok, en p.perf nog
     wél in de opslag en nog wél in beweging. (Haar rij die volloopt, --vul,
     is iets anders: hoe ver ze op weg is naar de volgende stap.) */
  {
    const { ctx, page } = await fresh();
    await page.evaluate(() => { db.profiles.p1.perf = 0.5; save(); });
    await open(page, 'p1', 'voortgang');
    await page.waitForTimeout(200);
    let r = await page.evaluate(() => {
      const blok = document.querySelector('.niveau-blok');
      return {
        tekst: blok.textContent,
        balken: blok.querySelectorAll('.stat-bar').length,
        bezig: blok.querySelector('.niveau-bezig').textContent.trim(),
        stap: blok.querySelector('.niveau-bezig').getAttribute('aria-current'),
        pop: !!blok.querySelector('.niveau-bezig .fl-n svg'),
        perf: db.profiles.p1.perf,
      };
    });
    check(!/%/.test(r.tekst), 'het niveau-blok noemt geen percentage', r.tekst.slice(0, 80));
    check(r.balken === 0, 'en heeft geen voortgangsbalk', 'balken=' + r.balken);
    check(r.tekst.split(/\s+/).filter(Boolean).length < 40, 'en het leerpad blijft kort (geen vaste voetnoot)', r.tekst.slice(0, 120));
    check(/Rekenen/.test(r.tekst) && /Tot 10/.test(r.bezig) && r.stap === 'step' && r.pop,
      'en zet op het leerpad waar het kind nu aan werkt, met haar pop', JSON.stringify(r));
    check(r.perf === 0.5, 'p.perf staat nog gewoon in de opslag', String(r.perf));
    // telmodus: dan is de fase de bezig-regel
    await page.evaluate(() => {
      db.profiles.p1.settings.track = 'count';
      db.profiles.p1.settings.stage = 3; db.profiles.p1.settings.stageMax = 11;
      db.profiles.p1.countTrack = { stage: 4, rung: 0, streak: 0, seen: 0, acc: 0.5 };
      save();
    });
    await open(page, 'p1', 'voortgang');
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({
      bezig: document.querySelector('.niveau-bezig').textContent.trim(),
      tekst: document.querySelector('.niveau-blok').textContent,
    }));
    check(/^Evenveel/.test(r.bezig),
      'in de telmodus staat de fase waar het kind nú speelt er', r.bezig);
    check(!/%/.test(r.tekst), 'ook in de telmodus geen percentage', r.tekst.slice(0, 80));
    // en de moeilijkheid draait nog: perf beweegt mee met goede antwoorden
    const na = await page.evaluate(() => {
      const p = db.profiles.p1;
      const voor = p.perf;
      for (let i = 0; i < 12; i++) updatePerf(p, true, true);
      const omhoog = p.perf;
      for (let i = 0; i < 12; i++) updatePerf(p, false, false);
      return { voor, omhoog, omlaag: p.perf };
    });
    check(na.omhoog > na.voor && na.omlaag < na.omhoog,
      'en p.perf loopt nog gewoon mee met wat goed en fout gaat', JSON.stringify(na));
    await ctx.close();
  }

  /* ================= N · Drie weergavekeuzes op één regel ================= */
  /* "Voorwerpen / Stippen / Mix" beantwoorden samen één vraag: één uit drie.
     Dat is een balk, net als "Antwoord" en "Vragen per show" (zie oefenGroups),
     met drie gelijke vakken op één regel. Wat hier vastligt: op de
     telefoonmaten past elk woord in zijn vak, zonder af te breken of uit te
     steken. */
  {
    const { ctx, page } = await fresh();
    await page.evaluate(() => { db.profiles.p1.settings.track = 'count'; save(); });
    const meet = () => page.evaluate(() => {
      const chips = [...document.querySelectorAll('#set-repr .chip')];
      return {
        n: chips.length, balk: !!document.querySelector('.oe-seg#set-repr'),
        regels: new Set(chips.map(c => Math.round(c.getBoundingClientRect().top))).size,
        breedtes: chips.map(c => Math.round(c.getBoundingClientRect().width)),
        // het woord zelf meten: in een gecentreerd vak steekt een te lang woord
        // aan twee kanten uit, en dan ziet scrollWidth dat niet
        past: chips.every(c => { const r = document.createRange(); r.selectNodeContents(c);
          const t = r.getBoundingClientRect(), b = c.getBoundingClientRect();
          return t.left >= b.left + 4 && t.right <= b.right - 4; }),
        gekozen: document.querySelectorAll('#set-repr .chip.on').length,
      };
    });
    for (const w of [390, 360, 320]) {
      await page.setViewportSize({ width: w, height: 844 });
      await open(page, 'p1', 'oefenen');
      await page.waitForTimeout(350);
      const r = await meet();
      check(r.n === 3 && r.balk && r.regels === 1, `op ${w}px staan de drie keuzes als balk op één regel`, JSON.stringify(r));
      check(new Set(r.breedtes).size === 1, `en ze zijn even breed op ${w}px`, JSON.stringify(r.breedtes));
      check(r.past, `en elk woord past in zijn vak op ${w}px`, JSON.stringify(r));
      check(r.gekozen === 1, `met één gekozen op ${w}px`, JSON.stringify(r));
    }
    await ctx.close();
  }

  /* ================= O · Op het beginscherm ================= */
  /* Met sterren: de rij "Als app ›" op het overzicht, die het blad opent. Zonder
     sterren: de uitlegkaart op de lege pagina. In een echte browser en op de maat
     van een Pixel (412×920). Het toestel wordt nagedaan met een user agent en een scriptje
     dat vóór de app draait: matchMedia voor de display-mode, navigator.standalone
     en maxTouchPoints voor iOS. Zie "= Op het beginscherm". */
  {
    const UA = {
      android: 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
      iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
      ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
      desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
      firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:143.0) Gecko/20100101 Firefox/143.0',
      samsung: 'Mozilla/5.0 (Linux; Android 16; SM-S931B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36',
    };
    // Vóór de app: een display-mode die "aan" staat, en de iOS-velden.
    const doeNa = o => {
      if (o.stand) {
        const echt = window.matchMedia.bind(window);
        window.matchMedia = q => q === '(display-mode: ' + o.stand + ')'
          ? { matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {},
              addListener() {}, removeListener() {} }
          : echt(q);
      }
      if (o.standalone != null) Object.defineProperty(Navigator.prototype, 'standalone', { get: () => o.standalone, configurable: true });
      if (o.aanraak != null) Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => o.aanraak, configurable: true });
    };
    const toestel = (ua, o) => ({ ctx: { viewport: { width: 412, height: 920 }, userAgent: ua }, init: doeNa, arg: o || {} });
    const kaart = page => page.evaluate(() => {
      const k = document.getElementById('set-beginscherm');
      const kaarten = [...document.querySelectorAll('#settings-body .set-card')];
      const i = kaarten.indexOf(k);
      return {
        er: !!k,
        vorige: i > 0 ? kaarten[i - 1].querySelector('h2').textContent : null,
        secundair: !!k && k.classList.contains('secundair'),
        kop: k ? k.querySelector('h2').textContent : '',
        tekst: k ? k.textContent.replace(/\s+/g, ' ') : '',
        knoppen: k ? k.querySelectorAll('button, a, input').length : -1,
      };
    });
    const rij = page => page.evaluate(() => {
      const r = document.getElementById('set-alsapp');
      // Geluid, Back-up, en "Als app" als laatste (zie appWideCardsHtml)
      return { er: !!r, naGeluid: !!r && r.previousElementSibling === document.getElementById('set-backup'),
        backup: !!document.getElementById('set-backup') };
    });
    const leeg = page => page.evaluate(() => { db.profiles = {}; save(); openSettings(); });

    // Android (Pixel): de rij onder Geluid opent het blad; zonder sterren de kaart.
    {
      const { ctx, page } = await fresh(null, toestel(UA.android));
      await open(page, null, null);
      await page.waitForTimeout(200);
      let r = await rij(page);
      check(r.er && r.naGeluid, 'O · op het overzicht staat "Als app" als laatste, onder de back-up', JSON.stringify(r));
      check(!(await kaart(page)).er, 'O · en geen uitlegkaart meer -- die staat in het blad', '');
      await page.click('#set-alsapp');
      await page.waitForTimeout(200);
      const blad = await page.evaluate(() => ({ open: document.getElementById('confirm-modal').classList.contains('open'),
        blad: !!document.getElementById('app-blad') }));
      check(blad.open && blad.blad, 'O · een tik opent het blad "Rekensterren als app"', JSON.stringify(blad));
      await page.evaluate(() => closeConfirmModal());
      // appinstalled: meteen weg, en niets bewaard.
      const voor = await page.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
      await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
      await page.waitForTimeout(100);
      check(!(await rij(page)).er, 'O · appinstalled haalt de rij meteen weg', '');
      await page.evaluate(() => renderSettings());
      check(!(await rij(page)).er, 'O · en ze blijft weg in deze sessie', '');
      const na = await page.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
      check(voor === na, 'O · appinstalled schrijft niets weg', na.slice(0, 120));
      await page.reload();
      await page.waitForTimeout(250);
      await open(page, null, null);
      check((await rij(page)).er, 'O · een nieuwe start vraagt het weer aan de browser', '');
      // Nul sterren: hetzelfde overzicht, en dus dezelfde rij -- geen eigen kaart meer.
      await leeg(page);
      await page.waitForTimeout(200);
      check((await rij(page)).er && !(await kaart(page)).er, 'O · zonder sterren: dezelfde rij, geen eigen uitlegkaart', '');
      await ctx.close();
    }

    // iPhone en iPad: het blad zegt Safari → Deel, en met sterren: eerst een back-up.
    for (const [naam, ua, o] of [['iPhone', UA.iphone, {}], ['iPad', UA.ipad, { aanraak: 5 }]]) {
      const { ctx, page } = await fresh(null, toestel(ua, o));
      await open(page, null, null);
      await page.waitForTimeout(200);
      await page.click('#set-alsapp');
      await page.waitForTimeout(200);
      const tekst = await page.evaluate(() => document.getElementById('app-blad').textContent.replace(/\s+/g, ' '));
      check(/Zet op beginscherm/.test(tekst), `O · ${naam}: Deel → Zet op beginscherm`, tekst);
      check(/De app begint leeg\. Maak eerst een back-up via ⚙️ Ouders › Back.up,/.test(tekst), `O · ${naam}: zonder overzetten (file://) de back-upwaarschuwing`, tekst);
      await ctx.close();
    }

    // Computer en de rest: ook zonder sterren de rij, en het blad met de juiste uitleg.
    for (const [naam, ua, zin] of [['computer', UA.desktop, /installeer-icoon in de adresbalk/],
      ['Firefox op Windows', UA.firefox, /knopje voor webapps/],
      ['Samsung Internet', UA.samsung, /Open de pagina dan in Chrome/]]) {
      const { ctx, page } = await fresh(null, toestel(ua));
      await leeg(page);
      await page.waitForTimeout(200);
      await page.click('#set-alsapp');
      await page.waitForTimeout(200);
      const tekst = await page.evaluate(() => document.getElementById('app-blad').textContent.replace(/\s+/g, ' '));
      check(zin.test(tekst), `O · ${naam}: de juiste uitleg`, tekst);
      await ctx.close();
    }

    // Als app: weg, in alle vier de standen.
    for (const [naam, ua, o] of [['fullscreen', UA.android, { stand: 'fullscreen' }],
      ['standalone', UA.android, { stand: 'standalone' }], ['minimal-ui', UA.desktop, { stand: 'minimal-ui' }],
      ['navigator.standalone', UA.iphone, { standalone: true }]]) {
      const { ctx, page } = await fresh(null, toestel(ua, o));
      await open(page, null, null);
      await page.waitForTimeout(200);
      const r = await rij(page);
      check(!r.er && r.backup, `O · als app (${naam}) is de rij weg, en de back-up staat er nog`, JSON.stringify(r));
      await ctx.close();
    }
  }

  /* ================= P · De pagina van een ster: waar staat ze, moet ik iets doen? ================= */
  /* Eén kaart per thema: haar stap met een balkje, en geen label (zie
     sterPaginaHtml). Alleen als er iets voor de ouder te doen is, staat er een
     knop in haar rij ("↑ Meer"), en die doet de stap meteen -- met ↶ Terug in
     de melding. De tellers sinds het begin staan in één regel onder haar naam,
     en de lastige sommen onderaan het thema waar ze bij horen. */
  {
    const { ctx, page } = await fresh();
    const lees = async () => page.evaluate(() => ({
      // de naam van de kaart, zonder de tekens in het icoontje ervoor
      kaarten: [...document.querySelectorAll('#settings-body .vg-kaart > .kaart-kop h2')]
        .map(e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim()),
      labels: [...document.querySelectorAll('#settings-body .vg-tag')].map(e => e.dataset.stand),
      onder: document.querySelectorAll('#settings-body .vg-onder').length,
      balk: [...document.querySelectorAll('#settings-body .vg-ladder .hier')].filter(e => e.style.getPropertyValue('--vul')).length
        - document.querySelectorAll('#settings-body .vg-balk').length,
      knop: (document.querySelector('#settings-body .kaart-tip') || {}).id || '',
      tipTekst: (document.querySelector('#settings-body .kaart-tip') || {}).textContent || '',
      // haar cijfers staan niet op de pagina maar achter 📊 in de kop
      cijfers: !document.querySelector('#settings-body .ster-cijfers') && !document.getElementById('cijfers-knop').hidden,
      meerKaart: document.querySelectorAll('#settings-body .vg-meer').length,
      lastig: [...document.querySelectorAll('#settings-body .thema-kaart .vg-lastig .practice-chip')].map(e => e.textContent + (e.classList.contains('verborgen') ? '~' : '')),
      nu: document.querySelectorAll('.vg-ladder .hier').length,
      oud: document.querySelectorAll('.vg-status, .vg-reeks').length,
    }));
    const met = async (recent, extra) => {
      await page.evaluate(([rc, ex]) => {
        const p = db.profiles.p1;
        p.recent = rc;
        p.stap = rc.length ? { id: stapSleutel(p), n: rc.length } : undefined;
        if (!rc.length) delete p.stap;
        if (ex) Object.assign(p.settings, ex);
        save();
      }, [recent, extra || null]);
      await open(page, 'p1', 'voortgang');
      await page.waitForTimeout(150);
      return lees();
    };
    let r = await met([]), t0;
    check(r.kaarten.join() === 'Rekenen',
      'P · rekenen, zonder lastige sommen: alleen de kaart Rekenen', JSON.stringify(r.kaarten));
    check(r.oud === 0 && !r.labels.length && !r.onder, 'P · geen statuskaart, geen label en geen regel onder haar stap', JSON.stringify(r));
    check(r.balk === 1, 'P · haar rij loopt vol, zonder apart balkje', String(r.balk));
    check(r.cijfers && !r.meerKaart && !r.lastig.length, 'P · haar cijfers achter 📊, geen kaart "Meer cijfers", geen regel Lastig', JSON.stringify(r));
    // een tik op haar stap: één regel uitleg eronder, nog een tik en hij is weg
    await page.click('#settings-body [data-uitleg="rekenen"]');
    await page.waitForTimeout(150);
    t0 = await page.evaluate(() => ({ uitleg: (document.querySelector('.vg-uitleg') || {}).textContent || '', open: document.querySelector('[data-uitleg="rekenen"]').getAttribute('aria-expanded') }));
    check(t0.uitleg === 'Door na 2 shows foutloos op rij · uiterlijk na 8' && t0.open === 'true', 'P · tik op haar stap: hoeveel shows foutloos, of uiterlijk', JSON.stringify(t0));
    await page.click('#settings-body [data-uitleg="rekenen"]');
    await page.waitForTimeout(150);
    check(!(await page.$('.vg-uitleg')), 'P · nog een tik: de uitleg is weg', '');
    check(r.nu === 1, 'P · er is precies één stap "nu" op het pad', String(r.nu));
    for (const [recent, wat] of [[[3, 2, 3, 2, 3, 3, 2, 3], 'past goed'], [[3, 3, 3, 3, 3], 'gaat vlot'], [[3, 3, 3, 3, 3, 3, 3, 0, 0, 0], 'even pittig']]) {
      r = await met(recent);
      check(!r.labels.length && !r.onder && !r.knop, `P · ${wat}: niets voor de ouder, dus de kaart blijft stil`, JSON.stringify(r));
    }
    // alleen op Tot 10 en alleen als het niet lukt: één regel, naar Tellen | Rekenen in haar blad
    const lastig = async f => { await page.evaluate(f); await met([0, 0]); return page.evaluate(() => !!document.getElementById('tot10-lastig')); };
    check(!(await lastig(() => { db.profiles.p1.pad = { klaar: ['tot10'] }; })), 'P · lastig op Tot 20: geen regel, het spel maakt het lichter', '');
    check(!(await lastig(() => { const p = db.profiles.p1; p.pad = { klaar: [] }; p.settings.themas = ['geld']; })), 'P · oefent ze ook geld: geen regel', '');
    check(await lastig(() => { delete db.profiles.p1.settings.themas; }), 'P · Tot 10 is nog lastig: één regel voor de ouder', '');
    await page.click('#tot10-lastig');
    await page.waitForTimeout(200);
    check(await page.evaluate(() => $('confirm-modal').classList.contains('open') && !!document.querySelector('#set-track [data-v="count"]')), 'P · en die opent haar blad, bij Tellen en Rekenen', '');
    await page.evaluate(() => { closeConfirmModal(); db.profiles.p1.pad = null; save(); });
    // klaar voor meer: voorbij de laatste rij, met genoeg drie-sterrenshows
    await page.evaluate(() => { const p = db.profiles.p1; p.pad = { klaar: LEERPAD.map(x => x.id), rij: 'alles' }; p.grensDrie = 99; p.settings.mode = 'typ'; save(); });
    r = await met([]);
    check(r.knop === 'grens-tip-ja' && r.tipTekst === 'Tot 100 ↓' && !r.labels.length, 'P · klaar voor meer: "Tot 100 ↓" in haar rij -- wat een tik doet', JSON.stringify(r));
    await page.click('#grens-tip-ja');
    await page.waitForTimeout(200);
    let t = await page.evaluate(() => ({ max: db.profiles.p1.settings.max, toast: document.getElementById('toast').textContent,
      knop: !!document.getElementById('grens-tip-ja') }));
    check(t.max === 100 && /Nu tot 100/.test(t.toast) && /Terug/.test(t.toast) && !t.knop,
      'P · "Tot 100 ↓" doet de stap meteen, en zegt welke, met ↶ Terug', JSON.stringify(t));
    await page.click('#toast .toast-terug');
    await page.waitForTimeout(200);
    t = await page.evaluate(() => ({ max: db.profiles.p1.settings.max, knop: !!document.getElementById('grens-tip-ja') }));
    check(t.max === 20 && t.knop, 'P · ↶ Terug zet het terug', JSON.stringify(t));
    await page.evaluate(() => { const p = db.profiles.p1; p.pad = null; delete p.grensDrie; p.settings.mode = 'kies'; save(); });
    // lastige sommen: onderaan Rekenen, hoogstens twee en dan "+N"
    await page.evaluate(() => { db.profiles.p1.weak = { '8 + @ = 13': { w: 3, ans: 5 }, '7 + 8 = @': { w: 2, ans: 15, op: '+' },
      '13 - 6 = @': { w: 1, ans: 7, op: '-' }, '9 + 4 = @': { w: 1, ans: 13, op: '+' }, '7 × 8 = @': { w: 5, ans: 56, op: 'x' } }; save(); });
    r = await met([3, 2, 3]);
    check(r.kaarten.join() === 'Rekenen' && JSON.stringify(r.lastig) === '["8 + 5 = 13","7 + 8","13 − 6~","9 + 4~","+2"]',
      'P · lastige sommen onderaan Rekenen: twee, dan "+2" (een tafelsom hoort daar niet bij)', JSON.stringify(r));
    await page.click('#settings-body .lastig-meer');
    await page.waitForTimeout(100);
    r = await lees();
    check(r.lastig.length === 4 && !r.lastig.some(t => /~/.test(t)), 'P · een tik op "+2" zet ze er allemaal', JSON.stringify(r.lastig));
    // de telmodus heeft geen sommenkaart
    r = await met([3, 3, 3, 3], { track: 'count', stage: 1, stageMax: 12, numerals: true });
    check(r.kaarten.length === 1 && !/extra/.test(r.kaarten.join(' ')),
      'P · in de telmodus geen sommenkaart', JSON.stringify(r.kaarten));
    check(r.nu === 1 && !r.labels.length && r.balk === 1, 'P · ook daar één stap "nu" die volloopt, en geen label', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= Q · Opstarten en instellingen ================= */
  /* De ronde "opstarten en instellingen" (oktober 2026). Vijf kleine dingen die
     elk één tik of één misverstand schelen:
       - Voor ouders opent op het overzicht (sinds de ronde "overzicht eerst"; eerder
         op de ster die net speelde)
       - "het geluid staat uit" in Voortgang heeft zelf de knop om het aan te zetten
       - meisje of jongen is in haar blad nog te veranderen (de voortgang blijft)
       - gekozen = paarse vulling, zonder vinkje erachter
       - het maakformulier: een vraagteken tot "wie ben je?" beantwoord is,
         kleuren als bolletjes, en een lijntje waar het ouderdeel begint */
  {
    const { ctx, page } = await fresh();
    // Bas speelt, gaat terug, en een ouder opent het tandwiel
    await page.evaluate(() => { selectProfile('p2'); });
    await page.waitForTimeout(600);
    await page.evaluate(() => goProfiles());
    await page.waitForTimeout(400);
    await page.click('#btn-gear');
    await page.waitForTimeout(300);
    let r = await page.evaluate(() => ({ key: setKey, rijen: document.querySelectorAll('#set-sterren .ster-rij[data-key]').length }));
    check(r.key === null && r.rijen === 2, 'Q · Voor ouders opent op het overzicht', JSON.stringify(r));
    await page.click('#set-sterren .ster-rij[data-key="p2"]');
    await page.waitForTimeout(200);

    // Geluid uit, Bas telt (dan leest de stem voor): de notitie heeft een knop
    await page.evaluate(() => {
      db.sound = false; db.profiles.p2.settings.track = 'count'; save(); renderSettings();
    });
    await page.waitForTimeout(150);
    r = await page.evaluate(() => ({
      knop: !!document.getElementById('stem-aan'),
      tekst: (document.querySelector('.stem-notitie') || {}).textContent || '',
    }));
    check(r.knop && /Bas/.test(r.tekst) && !/tandwiel/.test(r.tekst),
      'Q · geluid uit: de notitie noemt het kind en heeft zelf de knop', JSON.stringify(r));
    await page.click('#stem-aan');
    await page.waitForTimeout(150);
    r = await page.evaluate(() => ({ g: db.sound, knop: !!document.getElementById('stem-aan') }));
    check(r.g === true && !r.knop, 'Q · één tik en het geluid staat aan', JSON.stringify(r));

    // haar blad: meisje -> jongen, de voortgang blijft
    await page.evaluate(() => { db.profiles.p2.stars = { 1: 3 }; db.profiles.p2.diamonds = 12; save(); });
    await page.click('#settings-wie');
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({
      chips: [...document.querySelectorAll('#set-base .chip')].map(c => c.dataset.v + (c.classList.contains('on') ? '*' : '')),
    }));
    check(JSON.stringify(r.chips) === '["meisje*","jongen"]', 'Q · haar blad toont meisje of jongen, met de huidige gekozen', JSON.stringify(r));
    await page.click('#set-base .chip[data-v="jongen"]');
    await page.waitForTimeout(200);
    r = await page.evaluate(() => {
      const opslag = JSON.parse(localStorage.getItem('rekenPopsterren_v1'));
      const vink = getComputedStyle(document.querySelector('#set-base .chip.on .mc-label'), '::after').content;
      return { base: opslag.profiles.p2.base, sterren: opslag.profiles.p2.stars, dia: opslag.profiles.p2.diamonds,
        anna: opslag.profiles.p1.base, vink };
    });
    check(r.base === 'jongen' && r.sterren[1] === 3 && r.dia === 12 && r.anna === 'meisje',
      'Q · omzetten bewaart, voor dit kind alleen, en de voortgang blijft', JSON.stringify(r));
    check(r.vink === 'none' || r.vink === 'normal' || r.vink === '""', 'Q · gekozen is paars, zonder vinkje', r.vink);

    await page.click('#wie-klaar');
    await page.waitForTimeout(200);
    // Het maakformulier (vanaf het overzicht)
    await page.click('#screen-settings .header-left');
    await page.waitForTimeout(200);
    await page.click('#set-newstar');
    await page.waitForTimeout(300);
    r = await page.evaluate(() => ({
      wacht: document.querySelector('.newstar-preview').classList.contains('wacht'),
      vraag: [...document.querySelectorAll('#newstar-stage [data-base]')].map(e => e.dataset.base).join() === 'meisje,jongen',
      kop: document.querySelector('#screen-newstar .header-title').textContent,
      bolletjes: [...document.querySelectorAll('#newstar-hair .chip')].every(c => !c.textContent.trim() && c.getAttribute('aria-label')),
      ouder: (document.getElementById('newstar-kop') || {}).textContent || '',
    }));
    check(r.wacht && r.vraag, 'Q · nieuwe ster: het meisje en de jongen zolang niemand koos', JSON.stringify(r));
    check(r.kop === 'Nieuwe ster', 'Q · vanuit Voor ouders heet het formulier zoals de rij: "Nieuwe ster"', r.kop);
    check(r.bolletjes, 'Q · haar als bolletjes, de naam alleen als label', JSON.stringify(r));
    check(/Hoe speelt/.test(r.ouder), 'Q · één kop waar het ouderdeel van het formulier begint', JSON.stringify(r));
    await page.click('#newstar-base .chip[data-v="meisje"]');
    await page.waitForTimeout(150);
    r = await page.evaluate(() => ({
      wacht: document.querySelector('.newstar-preview').classList.contains('wacht'),
      vraag: document.querySelectorAll('#newstar-stage .avatar-holder').length,
    }));
    check(!r.wacht && r.vraag === 1, 'Q · en na "meisje" staat zij er alleen', JSON.stringify(r));
    await ctx.close();
  }

  /* R -- ▶ rechtsboven: meteen spelen als het kind dat je bekeek, in plaats van
     terug naar het keuzescherm en het daar opnieuw zoeken. Wat hij voorleest
     loopt mee met het gekozen kind en met het naamveld; op het overzicht en
     zonder ster is er geen ▶ (en dan staat de titel er wél). ← · zij · ▶ staan
     op één regel. En het
     groene "Opgeslagen" dat er eerst stond is weg. */
  {
    const { ctx, page } = await fresh();
    await page.click('#btn-gear');
    await page.waitForTimeout(300);
    await page.click('#set-sterren .ster-rij[data-key="p2"]');
    await page.waitForTimeout(150);
    let r = await page.evaluate(() => {
      const b = document.getElementById('speel-als');
      const kop = document.querySelector('#screen-settings .screen-header');
      return { zicht: !!b && !b.hidden && b.offsetWidth > 0, label: b && b.getAttribute('aria-label'),
        oud: !!document.getElementById('settings-saved'),
        eenRegel: kop.contains(document.getElementById('settings-wie')) && kop.contains(b),
        naam: document.querySelector('#settings-wie .wie-naam').textContent,
        titel: getComputedStyle(kop.querySelector('.header-title')).display };
    });
    check(r.zicht && r.label === 'Speel als Bas', 'R · ▶ zegt wie er gekozen is', JSON.stringify(r));
    check(r.eenRegel && r.titel === 'none' && r.naam === 'Bas', 'R · ← · zij · ▶ op één regel, zonder titel', JSON.stringify(r));
    check(!r.oud, 'R · het opslagpilletje is weg', JSON.stringify(r));
    await page.click('#settings-wie');
    await page.fill('#set-name', 'Basje');
    await page.click('#wie-klaar');
    await page.waitForTimeout(200);
    r = await page.evaluate(() => [document.getElementById('speel-als').getAttribute('aria-label'),
      document.querySelector('#settings-wie .wie-naam').textContent]);
    check(r[0] === 'Speel als Basje' && r[1] === 'Basje', 'R · een nieuwe naam staat meteen in ▶ en in de kop', JSON.stringify(r));
    await page.click('#speel-als');
    await page.waitForTimeout(900);
    r = await page.evaluate(() => ({ cur, kaart: document.getElementById('screen-map').classList.contains('active'),
      ouder: document.getElementById('screen-settings').classList.contains('active'),
      naam: db.profiles.p2.name }));
    check(r.cur === 'p2' && r.kaart && !r.ouder && r.naam === 'Basje', 'R · ▶ bewaart en speelt meteen als dat kind', JSON.stringify(r));
    // zonder ster geen ▶
    await page.evaluate(() => { db.profiles = {}; save(); goProfiles(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => openSettings());
    await page.waitForTimeout(300);
    r = await page.evaluate(() => ({ verborgen: document.getElementById('speel-als').hidden,
      titel: getComputedStyle(document.querySelector('#screen-settings .header-title')).display }));
    check(r.verborgen === true, 'R · zonder ster is er niemand om als te spelen', JSON.stringify(r));
    check(r.titel !== 'none', 'R · en dan staat er gewoon "Voor ouders"', JSON.stringify(r));
    await ctx.close();
  }

  /* ================= S · Lezen en aanpassen op één kaart ================= */
  /* Lezen en aanpassen gebeuren op dezelfde kaart (zie themaKaart): ✏️ zet hem
     open, met dezelfde rijen en haar op dezelfde stap -- ook voorbij de laatste
     stap, waar de ladder om aan te passen eerst haar pop op "Drie getallen"
     zette. De ✏️ wordt een ✓ die hem weer dichtdoet, en de terugknop van
     Android doet eerst dat. Wie ze is staat achter haar naam in de kop; of de
     back-up te oud is, zegt de amber regel op het overzicht. */
  {
    const { ctx, page } = await fresh();
    await page.evaluate(() => {
      const p = db.profiles.p1;
      for (let l = 1; l < WORLD_START[5] + 2; l++) p.stars[l] = 3;
      p.level = WORLD_START[5] + 2;
      p.pad = { rij: 'alles', shows: 0, goed: 0, klaar: LEERPAD.map(r => r.id) };   // voorbij de laatste rij
      delete db.backupAt; save();
    });
    await open(page, 'p1', 'voortgang');
    await page.waitForTimeout(200);
    const waar = () => page.evaluate(() => {
      const h = document.querySelector('#settings-body .fl-rij.hier');
      return h ? h.querySelector('.fl-naam').firstChild.textContent.trim() : null;
    });
    const vg = await waar();
    let r = await page.evaluate(() => ({
      oudPad: document.querySelectorAll('.vg-pad').length,
      ladder: !!document.querySelector('.niveau-blok .fase-ladder'),
      tabs: !!document.getElementById('settings-subtabs'),
      pen: document.querySelector('.thema-kaart[data-kaart="rekenen"] .kaart-pen').textContent,
    }));
    check(r.oudPad === 0 && r.ladder && r.pen === '✏️', 'S · de kaart tekent het leerpad als de ladder, met ✏️ rechtsboven', JSON.stringify(r));
    check(vg === 'Alles door elkaar', 'S · voorbij de laatste stap staat ze op "Alles door elkaar"', vg);
    check(!r.tabs, 'S · er zijn geen tabbladen meer', JSON.stringify(r));
    await page.click('.thema-kaart[data-kaart="rekenen"] .kaart-pen');
    await page.waitForTimeout(300);
    const oe = await waar();
    r = await page.evaluate(() => ({ open: setOpen,
      pen: document.querySelector('.thema-kaart[data-kaart="rekenen"] .kaart-pen').textContent,
      eind: !!document.querySelector('#set-startstap .fl-rij.eind.hier'),
      uitklap: !!document.querySelector('#set-startstap .fl-uitklap'),
      terug: backTarget() === ouderTerug }));
    check(r.open === 'rekenen' && r.pen === '✓' && oe === vg && r.eind && !r.uitklap,
      'S · ✏️ zet dezelfde kaart open, met haar op dezelfde stap, de hele ladder, en wordt een ✓', JSON.stringify({ ...r, oe }));
    await page.evaluate(() => ouderTerug());
    await page.waitForTimeout(200);
    r = await page.evaluate(() => ({ open: setOpen, key: setKey }));
    check(r.open === null && r.key === 'p1', 'S · de terugknop doet eerst de open kaart dicht, en blijft bij haar', JSON.stringify(r));
    /* Élke themakaart heeft een ✏️ die hem open zet en een ✓ die hem dicht doet:
       met alle thema's aan, één voor één. De lijst wordt uit de pagina gelezen,
       dus een nieuw thema telt vanzelf mee. Er staat er nooit meer dan één open. */
    /* De pen hertekent een beeldje na de tik (naTik, zie robuust zaak A), dus
       hier na elke tik dat beeldje afwachten. */
    const dood = await page.evaluate(async () => {
      const beeldje = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const s = db.profiles[setKey].settings; s.ops = ['+', '-', 'x', ':']; s.themas = THEMAS.filter(t => !t.ops).map(t => t.id); s.modus = 'pad';
      setOpen = null; renderSettings();
      const kaarten = [...document.querySelectorAll('#settings-body .thema-kaart')].map(k => k.dataset.kaart);
      const pen = k => document.querySelector(`#settings-body .thema-kaart[data-kaart="${k}"] .kaart-pen`);
      const dood = [];
      for (const k of kaarten) {
        pen(k).click(); await beeldje();
        const open = [...document.querySelectorAll('#settings-body .thema-kaart.open')].map(e => e.dataset.kaart);
        const bediening = !!document.querySelector(`#settings-body .thema-kaart.open [data-instelling]`);
        pen(k).click(); await beeldje();
        if (open.join() !== k || !bediening || document.querySelector('#settings-body .thema-kaart.open')) dood.push(k);
      }
      return { kaarten, verwacht: THEMAS.length, dood };
    });
    check(dood.kaarten.length === dood.verwacht && !dood.dood.length, 'S · elke themakaart gaat open met ✏️ en dicht met ✓', JSON.stringify(dood));
    // de back-up: amber op het overzicht zolang er geen is, groen na een verse
    await open(page, null, null);
    await page.waitForTimeout(100);
    r = await page.evaluate(() => document.getElementById('set-backup-stand').classList.contains('oud'));
    check(r, 'S · zonder back-up een amber regel op het overzicht', String(r));
    await page.evaluate(() => { db.backupAt = new Date().toISOString(); save(); renderSettings(); });
    await page.waitForTimeout(100);
    r = await page.evaluate(() => document.getElementById('set-backup-stand').classList.contains('oud'));
    check(!r, 'S · met een verse back-up niet meer', String(r));
    await ctx.close();
  }


  /* ================= U · Eén kaartkop, en het pad ================= */
  /* Elke kaart op de pagina van een ster begint met dezelfde kop (kaartKop):
     zelfde grootte, zelfde kleur, met de kaarten dicht en open, en in beide modi.
     Hier stonden drie soorten kop naast elkaar; wie een kaart bijzet zonder
     kaartKop, of een eigen kopstijl meegeeft, valt hier om. Alleen de notitie
     over de stem heeft geen kop -- dat is een melding, geen onderwerp -- en
     de kaart Wat oefent bij tellen (alleen de wissel Leerpad | Zelf kiezen).
     Daarnaast: het leerpad om te lezen is een weg (een dunne lijn, paars tot
     haar, licht erna), en de open kaart niet. */
  {
    const { ctx, page } = await fresh();
    await page.evaluate(() => { db.profiles.p1.weak = { '8 + @ = 13': { w: 3, ans: 5 } };
      db.profiles.p1.pad = { klaar: ['tot10'], rij: 'tot20', shows: 1, goed: 0 }; save(); });
    const koppen = () => page.evaluate(() => {
      const kaarten = [...document.querySelectorAll('#settings-body .settings-panel > .set-card')];
      const zonder = kaarten.filter(k => {
        if (k.querySelector('.stem-notitie')) return false;
        // de wissel Leerpad | Zelf kiezen is bewust koploos: één schakelaar en één regel
        if (k.classList.contains('modus-kaart')) return false;
        const eerste = k.tagName === 'DETAILS' ? k.querySelector('summary').firstElementChild : k.firstElementChild;
        return !(eerste && eerste.classList.contains('kaart-kop'));
      }).map(k => k.className);
      // de kleine grijze koppen (Wat en Hoe, .klein) zijn bewust anders: een vraag boven een bediening
      const stijl = [...document.querySelectorAll('#settings-body .kaart-kop:not(.klein) h2')].map(h => {
        const c = getComputedStyle(h); return c.fontSize + ' ' + c.fontWeight + ' ' + c.color;
      });
      return { n: kaarten.length, zonder, stijl, oud: document.querySelectorAll('#settings-body .vg-kop, #settings-body .vg-kop-rij').length };
    });
    const stijlen = new Set();
    for (const [track, tab] of [['math', 'voortgang'], ['math', 'oefenen'], ['count', 'voortgang'], ['count', 'oefenen']]) {
      await page.evaluate(t => { db.profiles.p1.settings.track = t; save(); }, track);
      await open(page, 'p1', tab);
      await page.waitForTimeout(150);
      const r = await koppen();
      check(r.n >= 2 && !r.zonder.length && !r.oud, `U · ${track} · ${tab === 'oefenen' ? 'open' : 'dicht'}: elke kaart begint met de kaartkop`, JSON.stringify(r));
      r.stijl.forEach(x => stijlen.add(x));
    }
    check(stijlen.size === 1, 'U · en die kop ziet er overal hetzelfde uit', JSON.stringify([...stijlen]));
    // tellen open: "tot 6 8 10" staat in de kop, niet als balk boven de ladder, en een tik zet het
    await page.evaluate(() => { db.profiles.p1.settings.track = 'count'; db.profiles.p1.settings.qmax = 10; save(); });
    await open(page, 'p1', 'oefenen');
    await page.waitForTimeout(150);
    await page.click('.thema-kaart.open .kaart-kop #set-qmax .chip[data-v="8"]');
    await page.waitForTimeout(150);
    let tk = await page.evaluate(() => ({ qmax: db.profiles.p1.settings.qmax, inKop: !!document.querySelector('.thema-kaart.open .kaart-kop #set-qmax'),
      lbl: [...document.querySelectorAll('.thema-kaart.open .oe-lbl')].map(e => e.textContent) }));
    check(tk.qmax === 8 && tk.inKop && !tk.lbl.includes('Hoeveelheden tot'), 'U · tellen: "tot 6 8 10" in de kop van de open kaart, en een tik zet het', JSON.stringify(tk));
    // dicht staat een beperking naast de ✏️ ("tot 8", "alleen +"), en alles aan zegt niets
    const grenzen = async () => { await open(page, 'p1', 'voortgang'); await page.waitForTimeout(150);
      return page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.thema-kaart:not(.open)')].map(k => {
        const g = k.querySelector('.kaart-kop .kop-grens');
        return [k.dataset.kaart, (g ? g.textContent : '') + (k.querySelector('.vg-lastig') ? ' | ' + k.querySelector('.vg-lastig').textContent : '')];
      }))); };
    let gr = await grenzen();
    check(gr.tellen === 'tot 8', 'U · tellen dicht: "tot 8" in de kop', JSON.stringify(gr));
    await page.evaluate(() => { const s = db.profiles.p1.settings; s.track = 'math'; s.qmax = 10; s.ops = ['+', '-', 'x', ':'];
      db.profiles.p1.weak = { '13 - 6 = @': { ans: 7, op: '-', w: 3 }, '7 × 8 = @': { ans: 56, op: 'x', w: 2 } }; save(); });
    gr = await grenzen();
    check(gr.rekenen === ' | Lastig13 − 6' && gr.tafels === ' | Lastig7 × 8', 'U · alles aan: niets in de kop dicht', JSON.stringify(gr));
    await page.evaluate(() => { db.profiles.p1.settings.ops = ['+', 'x']; save(); });
    gr = await grenzen();
    check(gr.rekenen === 'alleen +' && gr.tafels === 'alleen × | Lastig7 × 8', 'U · alleen + en ×: dat staat dicht in de kop, en de lastige − valt weg', JSON.stringify(gr));
    await page.evaluate(() => { const p = db.profiles.p1; p.settings.ops = ['+', '-']; p.weak = {}; save(); });
    // het pad: om te lezen wel, in de open kaart niet
    await page.evaluate(() => { db.profiles.p1.settings.track = 'math'; save(); });
    await open(page, 'p1', 'voortgang');
    await page.waitForTimeout(150);
    let r = await page.evaluate(() => {
      const ps = (sel, pseudo) => { const e = document.querySelector('#settings-body ' + sel); return e && getComputedStyle(e, pseudo); };
      return {
        klaarOnder: ps('.vg-ladder .fl-rij.klaar', '::after').backgroundColor,
        hierBoven: ps('.vg-ladder .fl-rij.hier', '::before').backgroundColor,
        laterOnder: ps('.vg-ladder .fl-rij.later', '::after').backgroundColor,
        laterBeeld: ps('.vg-ladder .fl-rij.later', '::after').backgroundImage,
        eersteBoven: ps('.vg-ladder > .fl-rij:first-child', '::before').display,
        paars: getComputedStyle(document.documentElement).getPropertyValue('--purple-mid').trim(),
      };
    });
    check(r.klaarOnder === r.hierBoven && r.klaarOnder !== 'rgba(0, 0, 0, 0)' && r.laterOnder !== r.klaarOnder
      && r.laterOnder !== 'rgba(0, 0, 0, 0)' && r.laterBeeld === 'none' && r.eersteBoven === 'none',
      'U · om te lezen: één dunne lijn, paars tot haar en licht erna, vanaf het eerste bolletje', JSON.stringify(r));
    await open(page, 'p1', 'oefenen');
    await page.waitForTimeout(150);
    r = await page.evaluate(() => [...document.querySelectorAll('#set-startstap .fl-rij')]
      .filter(e => getComputedStyle(e, '::before').content !== 'none').length);
    check(r === 0, 'U · open: geen weg door de ladder (daar lopen vanaf en tot al)', String(r));
    await ctx.close();
  }

  /* ================= T · Het back-upblad en overzetten ================= */
  /* De ontvanger (worker/overzetten.js) wordt hier nagebootst met page.route --
     zijn eigen logica heeft een eigen suite (test/overzetten.test.js). Hier gaat
     het om de app: wat er weggaat, dat er niets verandert tot "Zet op dit
     toestel", en dat een code maar één keer werkt. ?debug&overzet zet overzetten
     aan vanaf file://. */
  {
    const ADRES = 'https://rekensterren-overzetten.maxheyrman.workers.dev/';
    const foutenVoor = pageErrors.length;
    const codes = new Map();
    let neergelegd = null, nr = 100000;
    const ontvanger = async route => {
      const req = route.request();
      const pad = new URL(req.url()).pathname;
      const body = req.postData() || '';
      const stuur = (status, data) => route.fulfill({ status, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' }, body: data == null ? '' : JSON.stringify(data) });
      if (pad === '/zet') {
        neergelegd = body;
        const code = String(++nr);
        codes.set(code, { save: body, opgehaald: false });
        return stuur(201, { code, tot: Date.now() + 15 * 60000, sleutel: 'k' + code });
      }
      const v = JSON.parse(body);
      const c = codes.get(v.code);
      if (pad === '/haal') {
        if (!c || c.opgehaald) return stuur(404, { fout: 'onbekend' });
        c.opgehaald = true;
        return route.fulfill({ status: 200, contentType: 'application/json',
          headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"save":' + c.save + '}' });
      }
      if (pad === '/stand') return stuur(200, { opgehaald: !!(c && c.opgehaald), verlopen: !c });
      return stuur(404);
    };
    const metOverzet = async (page, ctx) => {
      await ctx.route(ADRES + '**', ontvanger);
      await page.goto(APP_URL + '&overzet');
      await page.waitForTimeout(250);
    };
    const tik = async (page, sel) => { await page.click(sel); await page.waitForTimeout(200); };
    // naar het overzetblad: de rij "Ander toestel en back-up", dan de paarse knop
    const naarAnder = async page => { await tik(page, '#set-backup'); await tik(page, '#bb-naar'); };

    // A: de afzender, met Anna en Bas
    const a = await fresh();
    // zonder ?overzet (zoals vanaf file://): alleen het bestand
    await open(a.page, null, null);
    await tik(a.page, '#set-backup');
    let r = await a.page.evaluate(() => ({ rijen: [...document.querySelectorAll('#confirm-body .gear-item')].map(b => b.id), knop: !!document.getElementById('bb-naar'), titel: document.getElementById('confirm-title').textContent }));
    check(r.rijen.join() === 'bb-maak,bb-terug' && !r.knop && /Back.up$/.test(r.titel), 'T · zonder overzetten: "Back-up", met alleen Back-up maken en Terugzetten', JSON.stringify(r));
    await metOverzet(a.page, a.ctx);
    await a.page.evaluate(() => { db.profiles.p1.stars = { 1: 3, 2: 2 }; db.profiles.p2.stars = { 1: 1 }; save(); });
    await open(a.page, null, null);
    r = await a.page.evaluate(() => {
      const kaart = document.querySelector('.geluid-kaart');
      return { rijen: [...kaart.querySelectorAll('.gear-item')].map(b => b.id), knoppen: !!document.getElementById('set-export') };
    });
    check(r.rijen.slice(0, 2).join() === 'set-sound,set-backup' && !r.knoppen,
      'T · onder Geluid één rij voor ander toestel en back-up, zonder knoppen op het overzicht', JSON.stringify(r));
    // erachter één paarse knop, en de rest als rijen
    await tik(a.page, '#set-backup');
    r = await a.page.evaluate(() => ({ rijen: [...document.querySelectorAll('#confirm-body .gear-item')].map(b => b.id), knoppen: [...document.querySelectorAll('#confirm-body .btn')].map(b => b.id), titel: document.getElementById('confirm-title').textContent }));
    check(r.knoppen.join() === 'bb-naar' && r.rijen.join() === 'bb-van,bb-maak,bb-terug' && /Ander toestel en back.up/.test(r.titel),
      'T · "Ander toestel en back-up": één knop Naar ander toestel, dan Van ander toestel, Back-up maken, Terugzetten', JSON.stringify(r));
    await tik(a.page, '#bb-naar');
    await a.page.waitForTimeout(300);
    r = await a.page.evaluate(() => ({
      code: (document.querySelector('#oz-blad .oz-klein-code') || { dataset: {} }).dataset.code,
      deel: !!document.getElementById('oz-deel'),
      gezichten: document.querySelectorAll('#oz-blad .oz-mini').length,
      db: JSON.stringify(db),
    }));
    const code = r.code;
    check(/^\d{6}$/.test(code) && r.deel, 'T · Overzetten: een grote "Deel link", en de code van zes cijfers eronder', JSON.stringify(r).slice(0, 80));
    check(r.gezichten === 2, 'T · met de gezichten van wie er meegaat', String(r.gezichten));
    check(neergelegd === r.db, 'T · wat weggaat is precies de save', (neergelegd || '').slice(0, 60));

    // B: een leeg toestel, vanaf het beginscherm
    const b = await fresh([]);
    await metOverzet(b.page, b.ctx);
    await b.page.evaluate(() => { db.profiles = {}; save(); goProfiles(); });
    await b.page.waitForTimeout(200);
    // de weg zonder link: Ouders › 💾, waar ophalen dan de paarse knop is
    await open(b.page, null, null);
    await tik(b.page, '#set-backup');
    r = await b.page.evaluate(() => ({ paars: !!document.querySelector('#bb-van.oz-groot'), naar: !!document.getElementById('bb-naar'), maak: !!document.getElementById('bb-maak') }));
    check(r.paars && !r.naar && !r.maak, 'T · zonder sterren: "Van ander toestel" is de paarse knop, niets om te versturen of te bewaren', JSON.stringify(r));
    await tik(b.page, '#bb-van');
    r = await b.page.evaluate(() => ({ titel: document.getElementById('confirm-title').textContent, plak: !!document.getElementById('oz-plak') }));
    check(/Van ander toestel/.test(r.titel) && r.plak, 'T · "Van ander toestel" opent een blad met dezelfde naam, met Plakken', JSON.stringify(r));
    await b.page.focus('#oz-veld');
    await b.page.keyboard.type('999999');
    await b.page.waitForTimeout(400);
    r = await b.page.evaluate(() => ({
      fout: !!document.querySelector('#oz-blad .oz-code.fout'),
      tekst: (document.querySelector('#oz-blad .oz-fout') || {}).textContent,
      n: Object.keys(db.profiles).length,
    }));
    check(r.fout && /Klopt niet/.test(r.tekst) && r.n === 0, 'T · een verkeerde code: rood, en er verandert niets', JSON.stringify(r));
    await b.page.keyboard.type(code);
    await b.page.waitForTimeout(400);
    r = await b.page.evaluate(() => ({
      titel: document.getElementById('confirm-title').textContent,
      namen: [...document.querySelectorAll('#oz-blad .oz-ster b')].map(x => x.textContent),
      sterren: [...document.querySelectorAll('#oz-blad .oz-ster small')].map(x => x.textContent.trim()),
      knop: document.getElementById('oz-ja').textContent,
      vervang: !!document.querySelector('.oz-vervang'),
      n: Object.keys(db.profiles).length,
    }));
    check(/Sterren gevonden/.test(r.titel) && r.namen.join() === 'Anna,Bas', 'T · "Sterren gevonden" noemt wie erin zit', JSON.stringify(r));
    check(r.sterren.join('|') === '⭐ 5|⭐ 1', 'T · met hun sterren', r.sterren.join('|'));
    check(r.knop === 'Zet op dit toestel' && !r.vervang, 'T · op een leeg toestel: "Zet op dit toestel"', JSON.stringify(r));
    check(r.n === 0, 'T · en nog niets veranderd vóór de knop', 'n=' + r.n);
    await tik(b.page, '#oz-ja');
    r = await b.page.evaluate(() => ({
      namen: profileKeys().map(k => db.profiles[k].name),
      opgeslagen: Object.keys(JSON.parse(localStorage.getItem(LS_KEY)).profiles).length,
      tegels: document.querySelectorAll('#star-grid .ster-tegel, .star-grid .ster-tegel').length,
    }));
    check(r.namen.join() === 'Anna,Bas' && r.opgeslagen === 2, 'T · daarna staan Anna en Bas op dit toestel, opgeslagen', JSON.stringify(r));

    // A hoort het: de stand komt binnen drie tellen
    await a.page.waitForTimeout(3600);
    r = await a.page.evaluate(() => ({
      titel: document.getElementById('confirm-title').textContent,
      vinkjes: document.querySelectorAll('#oz-blad .oz-vink').length,
    }));
    check(/Overgezet/.test(r.titel) && r.vinkjes === 2, 'T · het toestel met de code zegt "Overgezet"', JSON.stringify(r));

    // dezelfde code nog eens: werkt niet meer
    const c2 = await fresh(['Cato']);
    await metOverzet(c2.page, c2.ctx);
    await open(c2.page, null, null);
    // de weg andersom is een rij in het blad
    await tik(c2.page, '#set-backup');
    await tik(c2.page, '#bb-van');
    await c2.page.focus('#oz-veld');
    await c2.page.keyboard.type(code);
    await c2.page.waitForTimeout(400);
    r = await c2.page.evaluate(() => !!document.querySelector('#oz-blad .oz-code.fout'));
    check(r, 'T · een code werkt maar één keer', String(r));
    // een nieuwe code van A, op een toestel mét een ster: vervangen, of annuleren
    await a.page.evaluate(() => closeConfirmModal());
    await naarAnder(a.page);
    await a.page.waitForTimeout(300);
    const code2 = await a.page.evaluate(() => document.querySelector('#oz-blad .oz-klein-code').dataset.code);
    await c2.page.keyboard.type(code2);
    await c2.page.waitForTimeout(400);
    r = await c2.page.evaluate(() => ({
      knop: document.getElementById('oz-ja').textContent,
      weg: [...document.querySelectorAll('.oz-vervang .oz-ster b')].map(x => x.textContent),
    }));
    check(r.knop === 'Vervangen' && r.weg.join() === 'Cato', 'T · met sterren op dit toestel: wie verdwijnt, en "Vervangen"', JSON.stringify(r));
    await tik(c2.page, '#oz-dicht');
    r = await c2.page.evaluate(() => profileKeys().map(k => db.profiles[k].name).join());
    check(r === 'Cato', 'T · Annuleer laat alles staan', r);

    // geen net: een zin, en niets kapot
    const d = await fresh();
    await d.ctx.route(ADRES + '**', route => route.abort());
    await d.page.goto(APP_URL + '&overzet');
    await d.page.waitForTimeout(250);
    await open(d.page, null, null);
    await naarAnder(d.page);
    await d.page.waitForTimeout(300);
    r = await d.page.evaluate(() => ({ fout: (document.querySelector('#oz-blad .oz-fout') || {}).textContent, weer: !!document.getElementById('oz-weer') }));
    check(!!r.fout && r.weer, 'T · zonder ontvanger: een zin en "Opnieuw"', JSON.stringify(r));
    // het blad "als app" op een iPhone met sterren: meenemen met een code
    r = await d.page.evaluate(() => {
      const m = appBladInhoud('ios', false, true, false, true), z = appBladInhoud('ios', false, false, false, true);
      return { mee: m.meenemen, noot: /Neem je sterren mee/.test(m.html) && /Van ander toestel.*Plakken/.test(m.html) && !/Al gespeeld/.test(m.html), leeg: z.meenemen };
    });
    check(r.mee && r.noot && !r.leeg, 'T · iPhone met sterren: stap 1 "Neem je sterren mee", en in de app Plakken', JSON.stringify(r));
    // De link: een nieuwe code van A, geopend op een leeg toestel E -- het spel
    // opent met de code ingevuld, en pas een tik haalt ze op (de code werkt maar
    // één keer). Het hekje is uit de adresbalk.
    await c2.page.evaluate(() => closeConfirmModal());
    await a.page.evaluate(() => closeConfirmModal());
    await naarAnder(a.page);
    await a.page.waitForTimeout(300);
    const code3 = await a.page.evaluate(() => document.querySelector('#oz-blad .oz-klein-code').dataset.code);
    const e = await fresh([]);
    await e.ctx.route(ADRES + '**', ontvanger);
    await e.page.goto(APP_URL + '&overzet#ophalen=' + code3);
    await e.page.waitForTimeout(1800);
    r = await e.page.evaluate(() => ({
      titel: document.getElementById('confirm-title').textContent,
      code: [...document.querySelectorAll('#oz-blad .oz-c')].map(x => x.textContent).join(''),
      knop: !!document.getElementById('oz-haal'), uitleg: /beginscherm/.test(document.getElementById('oz-blad').textContent),
      hekje: location.hash,
    }));
    check(/Van ander toestel/.test(r.titel) && r.code === code3 && r.knop && !r.uitleg && r.hekje === '',
      'T · een ophaallink opent met de code ingevuld, en het hekje gaat weg', JSON.stringify(r));
    check(!codes.get(code3).opgehaald, 'T · en de code is nog niet verbruikt zolang er niet op getikt is', code3);
    await tik(e.page, '#oz-haal');
    await e.page.waitForSelector('#oz-ja');
    r = await e.page.evaluate(() => ({ titel: document.getElementById('confirm-title').textContent, knop: document.getElementById('oz-ja').textContent }));
    check(/Sterren gevonden/.test(r.titel) && r.knop === 'Zet op dit toestel' && codes.get(code3).opgehaald, 'T · de tik haalt ze op', JSON.stringify(r));
    // op een iPhone opent zo'n link altijd de browser: dan staat erbij waar de code ook kan
    const ip = await fresh([], { ctx: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' } });
    await ip.page.goto(APP_URL + '&overzet#ophalen=482913');
    await ip.page.waitForSelector('#oz-haal', { timeout: 6000 });
    r = await ip.page.evaluate(() => document.getElementById('oz-onder').textContent);
    check(/icoon op je beginscherm/.test(r), 'T · op een iPhone in Safari staat erbij dat de code ook in de app kan', r);
    await ip.ctx.close();
    // Plakken: haalt de code uit wat er op het klembord staat (hier nagebootst)
    await e.page.evaluate(() => closeConfirmModal());
    await tik(a.page, '#oz-dicht');
    await naarAnder(a.page);
    await a.page.waitForTimeout(300);
    const code4 = await a.page.evaluate(() => document.querySelector('#oz-blad .oz-klein-code').dataset.code);
    await e.page.evaluate(t => { navigator.clipboard.readText = () => Promise.resolve(t); }, 'Rekensterren: ' + code4.slice(0, 3) + ' ' + code4.slice(3));
    await e.page.evaluate(() => openCodeBlad(true));
    await tik(e.page, '#oz-plak');
    await e.page.waitForTimeout(400);
    r = await e.page.evaluate(() => document.getElementById('confirm-title').textContent);
    check(/Sterren gevonden/.test(r), 'T · Plakken vindt de code in de gedeelde tekst', r);
    // Een link die binnenkomt terwijl er iemand speelt: na het vervangen is er geen
    // ster gekozen, en dan hoort de sterrenkeuze er te staan -- niet een show waarin
    // geen tik meer iets doet. En "↶ Terug" terwijl er alweer iemand speelt ook.
    const actief = page => page.evaluate(() => ({ scherm: document.querySelector('.screen.active').id, cur, show: !!G, stop: document.getElementById('quit-modal').classList.contains('open'), namen: profileKeys().map(k => db.profiles[k].name).join() }));
    for (const [waar, id, ga] of [['de kaart', 'map', () => {}], ['een show', 'game', () => { startLevel(1); submitAnswer(G.qs[0].ans, null); }],
      ['Show stoppen?', 'game', () => { startLevel(1); submitAnswer(G.qs[0].ans, null); G.idx = 1; askQuit(); }], ['memory', 'memory', () => startMemory()], ['de kleedkamer', 'dress', () => openKleedkamer()]]) {
      const f = await fresh(['Dora']);
      const fouten = pageErrors.length, code = String(++nr);
      codes.set(code, { save: neergelegd });
      await f.ctx.route(ADRES + '**', ontvanger);
      await f.page.goto(APP_URL + '&overzet');
      await f.page.waitForFunction(() => typeof db === 'object' && !!db.profiles.p1);
      await f.page.evaluate(() => selectProfile('p1'));
      await f.page.waitForTimeout(900);
      await f.page.evaluate(ga);
      // rechtstreeks: een nieuw hekje telt in de browser ook als een stap terug, en dan staat er alweer een ander scherm
      await f.page.evaluate(c => openCodeBlad(true, c), code);
      await f.page.waitForSelector('#oz-haal', { timeout: 6000 });
      await f.page.evaluate(() => document.getElementById('oz-haal').click());
      await f.page.waitForSelector('#oz-ja');
      const voor = await actief(f.page);
      await f.page.evaluate(() => document.getElementById('oz-ja').click());
      await f.page.waitForTimeout(1600);   // vast: de volgende vraag van de oude show had nu moeten komen
      let s = await actief(f.page);
      check(voor.scherm === 'screen-' + id && voor.cur === 'p1' && s.scherm === 'screen-profile' && s.cur === null && !s.show && !s.stop && s.namen === 'Anna,Bas' && pageErrors.length === fouten,
        `T · overgezet tijdens ${waar}: je staat op de sterrenkeuze`, JSON.stringify([voor, s]) + pageErrors.slice(fouten).join());
      if (waar === 'een show') {
        await f.page.evaluate(() => { selectProfile('p1'); document.querySelector('#toast .toast-terug').click(); });
        await f.page.waitForTimeout(400);
        s = await actief(f.page);
        check(s.scherm === 'screen-profile' && s.namen === 'Dora' && pageErrors.length === fouten, 'T · ↶ Terug terwijl er al iemand speelt: ook de sterrenkeuze', JSON.stringify(s));
      }
      await f.ctx.close();
    }
    // Eén stap tegelijk: geen balk en geen "Gekopieerd". Kan het toestel delen,
    // dan opent het deelvenster meteen, en na het delen staat er stap 2.
    await a.page.evaluate(() => closeConfirmModal());
    await a.page.evaluate(() => { window.gedeeld = []; navigator.share = x => { gedeeld.push(x.url); return Promise.resolve(); }; });
    await naarAnder(a.page);
    await a.page.waitForTimeout(300);
    r = await a.page.evaluate(() => ({
      gedeeld, stap: (document.querySelector('#oz-blad .oz-stap-zin') || {}).textContent,
      opnieuw: (document.getElementById('oz-opnieuw') || {}).textContent, paars: !!document.getElementById('oz-deel'),
      code: (document.querySelector('#oz-blad .oz-klein-code') || { dataset: {} }).dataset.code,
      balk: !!document.querySelector('.oz-tijd'), groen: /Gekopieerd/.test(document.getElementById('oz-blad').textContent),
    }));
    check(r.gedeeld.length === 1 && /#ophalen=\d{6}$/.test(r.gedeeld[0]), 'T · Naar ander toestel opent meteen het deelvenster, met de link', JSON.stringify(r));
    check(/Open de link op het andere toestel/.test(r.stap) && /Opnieuw delen/.test(r.opnieuw) && !r.paars && /^\d{6}$/.test(r.code),
      'T · na het delen: "Open de link op het andere toestel", klein Opnieuw delen, de code eronder', JSON.stringify(r));
    check(!r.balk && !r.groen, 'T · geen tijdbalk en geen "Gekopieerd"', JSON.stringify(r));
    // weigert het toestel (de tik is voorbij) of tikt iemand het weg: stap 1 blijft
    await a.page.evaluate(() => closeConfirmModal());
    await a.page.evaluate(() => { navigator.share = () => Promise.reject(new DOMException('nee', 'NotAllowedError')); });
    await naarAnder(a.page);
    await a.page.waitForTimeout(300);
    r = await a.page.evaluate(() => ({ knop: (document.getElementById('oz-deel') || {}).textContent, stap: !!document.querySelector('.oz-stap-zin') }));
    check(/Deel link/.test(r.knop) && !r.stap, 'T · delen geweigerd: de paarse "Deel link" blijft staan', JSON.stringify(r));
    await a.page.evaluate(() => { navigator.share = () => Promise.resolve(); });
    await tik(a.page, '#oz-deel');
    r = await a.page.evaluate(() => !!document.querySelector('.oz-stap-zin'));
    check(r, 'T · en een tik op "Deel link" brengt je naar stap 2', String(r));
    for (const x of [a, b, c2, d, e]) await x.ctx.close();
    // Een verkeerde code is een 404 en "geen net" een afgebroken aanvraag: de
    // browser zet die zelf in de console, en dat hoort zo. Alleen díe twee gaan eruit.
    const verwacht = /Failed to load resource: (the server responded with a status of 404|net::ERR_FAILED)/;
    const eigen = pageErrors.splice(foutenVoor).filter(e => !verwacht.test(e));
    pageErrors.push(...eigen);
  }

  await browser.close();

  /* ================= Uitslag ================= */
  const labels = Object.keys(counts);
  const totaal = labels.reduce((a, l) => a + counts[l].pass + counts[l].fail, 0);
  const goed = labels.reduce((a, l) => a + counts[l].pass, 0);
  console.log('');
  for (const l of labels) {
    const c = counts[l];
    console.log(` ${c.fail ? 'FOUT ' : 'ok   '} ${l}${c.fail ? ` (${c.fail} van ${c.pass + c.fail} fout)` : ''}`);
  }
  console.log(`\nouderdeel: ${goed}/${totaal} controles geslaagd.`);
  if (pageErrors.length) {
    console.log(`\nFouten in de pagina (${pageErrors.length}):`);
    [...new Set(pageErrors)].slice(0, 10).forEach(e => console.log('  ' + e));
  }
  if (fails.length) {
    console.log('\nWat er omviel:');
    fails.forEach(f => console.log('  ' + f));
  }
  if (fails.length || pageErrors.length) process.exitCode = 1;
})();
