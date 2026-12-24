/* ================= Nieuwe ster ================= */
/* Eén formulier, niet een reeks stappen: het zijn vier keuzes en een ouder mag ze
   allemaal tegelijk zien. De naam en het uiterlijk zijn wat een kind leuk vindt;
   de manier van spelen is de enige die een kind niet zelf kan beantwoorden en
   tegelijk de belangrijkste -- een kleuter in de rekenmodus loopt meteen vast. */
let newStar = null;
let newStarReturn = 'profile';   // waar ← en Android-terug naartoe gaan
/* base: van een tik op het meisje of de jongen (zie duoHtml) -- dan is "Wie ben
   je?" al beantwoord, door wie er net op tikte. Zonder blijft het open. */
function openNewStar(from, base) {
  if (Object.keys(db.profiles).length >= MAX_PROFILES) return;
  sndClick();
  newStarReturn = from || 'profile';
  /* Klaar brengt haar meteen naar de kaart van haar eerste wereld, en die tekening
     is het zwaarste plaatje van de app. Een nieuwe ster tikt nooit een sterretegel
     aan (dáár gaat hij anders vooruit, zie preloadArt), dus zonder dit begon hij
     pas ná Klaar binnen te komen: op een eerste bezoek stond de kaart dan een tel
     of twee leeg. Het formulier invullen duurt altijd langer dan dat bestand.
     Liggend ook het kleine kaartje: dat is de onscherpe rand naast de kaart. */
  naDeRust(() => {
    const w = worldForIndex(0), art = w && w.world && w.world.art;
    if (!art) return;
    preloadArt(art);
    if (innerWidth > innerHeight) preloadArt(wereldKleinPad(art));
  });
  /* De kop zegt wat je aantikte. Op het lege beginscherm is dat de gouden
     "Maak je ster"; overal anders (de pil onder de tegels, de rij in Voor ouders)
     staat er "Nieuwe ster". */
  const kop = document.querySelector('#screen-newstar .header-title');
  if (kop) kop.textContent = newStarReturn === 'profile' && !profileKeys().length ? 'Maak je ster' : 'Nieuwe ster';
  // De oefeninstellingen komen uit defaultProfile zelf, zodat het concept en de
  // echte standaarden niet uit elkaar kunnen lopen: wie de openklapper dicht
  // laat, krijgt exact wat de app anders stilletjes had gekozen.
  newStar = {
    // base bewust leeg: wie je bent is de eerste vraag van het formulier en de
    // enige zonder voorkeuze. Zou hier 'meisje' staan, dan zou een ouder die
    // doorklikt nooit merken dat er iets te kiezen valt -- precies de aanname
    // waar deze versie vanaf wil.
    /* hair en dress zijn wat er straks bewaard wordt; gekozen zegt welke van de
       twee er al aangetikt is. Tot dan draagt elk zijn eigen beginkleuren (zie
       POP_START en nsLook), en volgt de ster wie je kiest. */
    name: '', base: null, hair: POP_START.meisje.hair, dress: POP_START.meisje.dress, gekozen: {},
    /* De modus ook bewust leeg, om dezelfde reden als base. Hier stond Rekenen
       al aan, en "Hoe speel je?" staat op een telefoon en een liggende tablet
       onder de Klaar-balk: een ouder kon klaar zijn zonder de vraag gezien te
       hebben, en een kleuter belandde zo in de sommen. Nu wijst Klaar hem aan
       (wijsOntbrekende), net als "wie ben je?". */
    settings: Object.assign(defaultProfile('', 'dress_roze').settings, { track: null }),
    open: false          // de openklapper begint dicht, elke keer opnieuw
  };
  if (BASES[base]) nsZetBase(base);
  renderNewStar();
  nsPasVolgen();
  toonHub('screen-newstar');
  const el = $('screen-newstar');
  if (el) el.scrollTop = 0;
}
/* Haar en kleren van het meisje of de jongen in het formulier: wat er gekozen
   is, en anders de eigen beginkleuren. Zo staan ze er samen in hun eigen kleren
   zolang er niets aangetikt is, en volgen ze allebei wat je wél aantikt. */
function nsLook(b) {
  const n = newStar, st = POP_START[b] || POP_START.meisje;
  return { hair: n.gekozen.hair ? n.hair : st.hair, dress: n.gekozen.dress ? n.dress : st.dress };
}
/* Wie je bent kiezen neemt diens kleren mee, zolang je die nog niet zelf koos. */
function nsZetBase(b) {
  newStar.base = b;
  Object.assign(newStar, nsLook(b));
}
/* Past het formulier op één scherm? Dan krijgt het scherm .past en verliest de
   plakkende voet zijn naad (zie .newstar-voet). Een ResizeObserver zegt het,
   zodat er nooit midden in een tik gemeten wordt: hij vuurt na het opmaken, bij
   een hertekening, een openklapper, een draai of een toetsenbord. */
let nsPasWacht = null;
function nsPasVolgen() {
  if (nsPasWacht || typeof ResizeObserver === 'undefined') return;
  const scr = $('screen-newstar'), body = $('newstar-body');
  if (!scr || !body) return;
  nsPasWacht = new ResizeObserver(() => scr.classList.toggle('past', scr.scrollHeight <= scr.clientHeight + 1));
  nsPasWacht.observe(scr);
  nsPasWacht.observe(body);
}
function closeNewStar() {
  newStar = null;
  if (newStarReturn === 'settings') { renderSettings(); toonHub('screen-settings'); settingsToTop(); }
  else goProfiles();
}
/* Haar en kleren als kleur alleen: een rondje per kleur, de naam alleen voor de
   schermlezer (aria-label) en als tooltip. Hier stonden tien pillen met een woord
   ("Blond", "Groen") dat een kind van vijf niet leest -- het kijkt naar het
   bolletje, dus is het bolletje nu de knop. En het formulier is twee rijen korter,
   zodat pop, haar en kleren op een gewone telefoon samen in beeld staan. */
function swatchChips(group, ids, sel) {
  return ids.map(id => {
    const it = item(id);
    return `<button class="chip swatch${id === sel ? ' on' : ''}" data-g="${group}" data-v="${id}"`
      + ` aria-label="${esc(it.name)}" aria-pressed="${id === sel}" title="${esc(it.name)}">`
      + `<span class="sw" style="background:${it.color}"></span></button>`;
  }).join('');
}
/* Haar en kleren: een getekend icoontje voor de rij in plaats van een woord, in
   de lijn van de andere lijniconen (ozIco). Een hoofdje met haar, en een
   T-shirt. Het haar en het shirtje kleuren mee met wat er gekozen is (--vk, zie
   renderNewStar): het icoon zegt zo zonder woord "dit is jouw haar". Een jongen
   krijgt een kort kapsel; staartjes boven een jongen klopten niet met de pop. */
const NS_ICO = (() => {
  const i = d => `<svg class="oz-i" viewBox="0 0 24 24">${d}</svg>`;
  return {
    // de staartjes hoog, zoals bij onze pop: op ooghoogte lazen ze als een bril
    haar: i('<circle class="vul" cx="4.2" cy="9.6" r="2.6"/><circle class="vul" cx="19.8" cy="9.6" r="2.6"/><path class="vul" d="M5.6 12.6C5.2 7.8 8.2 4.6 12 4.6s6.8 3.2 6.4 8c-1.6-1.9-3.8-3.2-6.4-3.4-2.6.2-4.8 1.5-6.4 3.4Z"/><path d="M6 13.2c.6 3.6 3 6.2 6 6.2s5.4-2.6 6-6.2"/>'),
    haarKort: i('<path class="vul" d="M5.4 13C4.6 7.4 7.8 3.8 12 3.8s7.4 3.6 6.6 9.2c-1-2.6-3-3.8-5.2-4-1.4 1.4-3.6 2-6 1.6-.8.6-1.5 1.4-2 2.4Z"/><path d="M6 13.2c.6 3.6 3 6.2 6 6.2s5.4-2.6 6-6.2"/>'),
    kleren: i('<path d="M8.5 3.5 4 6 2 10.5l3.2 1.4V20.5h13.6v-8.6l3.2-1.4L20 6l-4.5-2.5c-.6 1.7-1.9 2.7-3.5 2.7s-2.9-1-3.5-2.7Z"/>'),
  };
})();
/* De kop boven het ouderdeel: "Hoe speelt Noor?", zodra er een naam is. Loopt mee
   met het typen (zie nm.oninput). */
function nsKop() {
  const naam = newStar && newStar.name.trim();
  return naam ? `Hoe speelt ${naam}?` : 'Hoe speelt je ster?';
}
/* Wat de dichte Oefening op het maakformulier zegt: in gewone woorden, zonder
   tekens. Een ouder die hier voor het eerst komt leest "Plus en min tot 20", en
   niet "+ − · tot 20 · kiezen · 8 vragen" -- dat is de taal van Voor ouders,
   waar de velden er meteen naast staan (oefenSamenvatting). Hoe een kind
   antwoordt en hoeveel vragen er in een show zitten staan in de openklapper zelf;
   die zijn voor de eerste show niet de vraag. */
function nsSamenvatting(s) {
  if (s.track === 'count') return `Tellen tot ${s.qmax || 10}`;
  const woord = { '+': 'plus', '-': 'min', 'x': 'keer', ':': 'delen' };
  const ops = ['+', '-', 'x', ':'].filter(o => s.ops.includes(o)).map(o => woord[o]);
  const lijst = ops.length > 1 ? ops.slice(0, -1).join(', ') + ' en ' + ops[ops.length - 1] : (ops[0] || '');
  const totRij = s.padTot && padRijen(s).rijen.slice(-1)[0];
  const tot = (s.ops.includes('+') || s.ops.includes('-')) ? ` tot ${totRij ? totRij.naam.toLowerCase() : s.max}` : '';
  const tafels = themaAan(s, 'tafels') && zelfGekozen(s) ? ` · tafels ${s.tables.slice().sort((a, b) => a - b).join(', ')}` : '';
  const themas = PLAATJE.filter(k => themaAan(s, k)).map(k => ' · ' + THEMA[k].naam).join('');
  const zin = (lijst + tot + tafels + themas).replace(/^ · /, '');
  return zin.charAt(0).toUpperCase() + zin.slice(1);
}
function renderNewStar() {
  const n = newStar;
  const s = n.settings;
  // een echt profiel als voorbeeld: precies wat de ster straks wordt, geen namaak
  /* Zolang "wie ben je?" open staat, staan ze er allebei: het meisje en de
     jongen, in het haar en de kleren die je al koos (duoHtml, dezelfde twee als op
     het lege beginscherm). Een tik op een van de twee is het antwoord. Er stond
     één meisje -- terwijl die vraag met opzet géén voorkeuze heeft (zie
     openNewStar) -- en daarna een grijze schim met een vraagteken; grijs zegt in
     deze app "op slot", en een pop is nooit op slot. */
  const wacht = !n.base;
  const preview = defaultProfile(n.name || '…', n.dress, { hair: n.hair, base: n.base || 'jongen' });
  /* Welk bolletje aanstaat: zolang ze er met z'n tweeën in hun eigen kleuren
     staan, geen -- het meisje is blond en de jongen bruin, dus "blond" aanvinken
     zou over maar één van de twee gaan. */
  const toon = g => (n.base || n.gekozen[g]) ? n[g] : null;
  // het rij-icoon in de gekozen kleur; zolang er niets aanstaat blijft het een lijntje
  const icoKleur = g => toon(g) ? ` style="--vk:${item(toon(g)).color}"` : '';
  const ok = nieuweSterKlaar();
  // Elke chip-tik bouwt dit paneel opnieuw op. Met een opengeklapt paneel eronder
  // is dat merkbaar: zonder de scrolstand vast te houden springt het formulier
  // bij élke tik naar boven (n.open doet hetzelfde voor de openklapper zelf).
  const scr = $('screen-newstar');
  const keep = scr ? scr.scrollTop : 0;
  const pop = $('newstar-body').querySelector('#newstar-stage .avatar-holder');
  /* Een pasje dat nog loopt (de buiging, een dansje bij een kleur) breekt de
     hertekening af. animatieKlok onthoudt het wiegen onder de klassen van de
     houder, en met "dancing move-…" erop vond de nieuwe houder (zonder pasje) zijn
     wiegen niet terug en begon ze opnieuw. Dus de klok zonder die klassen. Niet
     eerst stilStaan: dat herstart het knikken in de tekening, en dan liep haar
     hoofd een tel achter op haar lijf. */
  const klok = pop ? new Map([...animatieKlok(pop)].map(([k, t]) => [k.replace(/ (dancing|move-[a-z]+)/g, ''), t])) : null;
  /* EEN TEGEL, EN DAARONDER HET PAPIER. Wat het kind kiest (wie, haar, kleren)
     en wat het ziet (zij, op haar podium, met haar naam erboven) zijn samen één
     kaart, gebouwd zoals de sterrentegel op het beginscherm: bovenaan het podium,
     daaronder een donkere band. Zo bouw je zichtbaar de tegel waar je straks op
     tikt. Wat de ouder kiest (hoe ze speelt, de oefening, Klaar) staat eronder op
     wit papier, net als in Voor ouders. Donker glas is van het kind, papier van de
     ouder -- dezelfde afspraak als in de rest van de app.

     Geen kopjes boven de keuzes van het kind: het leest nog niet. Wie kies je met
     twee hoofdjes, haar en kleren met een getekend icoontje, de naam met een
     potloodje. De woorden staan er wel voor de schermlezer (aria-label). */
  const wieKnop = b => {
    const k = nsLook(b.id);
    return `<button class="chip ns-wie-knop${b.id === n.base ? ' on' : ''}" data-v="${b.id}">`
      + `<span class="who-portrait" aria-hidden="true">${avatarSVG(defaultProfile('', k.dress, { hair: k.hair, base: b.id }), 54)}</span>`
      + `<span>${b.name}</span></button>`;
  };
  /* "Hoe speelt ze?" als twee knoppen naast elkaar, met icoon, naam en een kleine
     regel die zegt wat het verschil is. Een segmentbalk was compacter, maar de
     helft die niet aanstond leek daar op gewone tekst. */
  const spoorKnop = (v, woord, sub) => `<button class="chip ns-spoor-knop${s.track === v ? ' on' : ''}" data-v="${v}">`
    + `<span class="mc-ico" aria-hidden="true">${spoorIcoon(v, 34)}</span><span class="mc-label">${woord}<small>${sub}</small></span></button>`;
  /* De naam staat in de lichtjes boven haar hoofd, en het veld ís die lichtjes:
     één pil van vaste maat. Leeg staat er "Jouw naam" in gedempt goud; wie typt,
     ziet dezelfde letters in dezelfde maat fel goud worden. Er verschuift niets --
     alleen het licht gaat aan (.ns-naam:not(.leeg), zie het stijlblad). */
  $('newstar-body').innerHTML = `<div class="settings-panel">
    <div class="ns-kaart">
      <div class="newstar-preview${wacht ? ' wacht' : ''}"><div class="stage" id="newstar-stage">
        <label class="ns-naam${n.name.trim() ? '' : ' leeg'}"><span class="ns-naam-pen" aria-hidden="true">✏️</span>`
        + `<input type="text" id="newstar-name" value="${esc(n.name)}" maxlength="12" placeholder="Jouw naam" aria-label="Naam" autocomplete="off" spellcheck="false" enterkeyhint="done">`
        + `<span class="ns-naam-pen" aria-hidden="true"></span></label>
        ${wacht
        ? duoHtml(b => defaultProfile('', nsLook(b).dress, { hair: nsLook(b).hair, base: b }))
        : `<div class="avatar-holder idle levend">${pasLaag(avatarSVG(preview, 132))}</div>`}</div></div>
      <div class="ns-kind">
        <div class="ns-wie" id="newstar-base" role="group" aria-label="Wie ben je?">${BASE_CHOICES.map(wieKnop).join('')}</div>
        <div class="ns-kleur-rij"><span class="ns-ico${toon('hair') ? ' gekleurd' : ''}" aria-hidden="true"${icoKleur('hair')}>${n.base === 'jongen' ? NS_ICO.haarKort : NS_ICO.haar}</span>
          <div class="chip-row" id="newstar-hair" role="group" aria-label="Haar">${swatchChips('hair', START_HAIR, toon('hair'))}</div></div>
        <div class="ns-kleur-rij"><span class="ns-ico${toon('dress') ? ' gekleurd' : ''}" aria-hidden="true"${icoKleur('dress')}>${NS_ICO.kleren}</span>
          <div class="chip-row" id="newstar-dress" role="group" aria-label="Kleren">${swatchChips('dress', START_DRESS, toon('dress'))}</div></div>
      </div>
    </div>
    <div class="set-card newstar-vel">
      <!-- Vanaf hier de ouder. Eén kop, en die noemt haar (dezelfde vraag als in
           haar blad bij Voor ouders); het papier zegt al voor wie dit is. -->
      <div class="ns-kop" id="newstar-kop">👪 ${esc(nsKop())}</div>
      <div class="ns-spoor" id="newstar-track" role="group" aria-label="Tellen of rekenen">
        ${spoorKnop('count', 'Leren tellen', 'met plaatjes')}
        ${spoorKnop('math', 'Rekenen', 'met sommen')}
      </div>
      <!-- De oefening hangt van de modus af, dus pas zichtbaar als die gekozen is.
           Dicht zegt hij in gewone woorden waar ze mee begint (nsSamenvatting). -->
      ${s.track ? `<details class="set-reveal" id="newstar-oefen"${n.open ? ' open' : ''}>
        <summary>
          <span class="sr-ico" aria-hidden="true">⚙️</span>
          <span class="sr-text"><span class="sr-title">Oefening</span>
            <span class="sr-val">${esc(nsSamenvatting(s))}</span></span>
        </summary>
        <div class="set-reveal-body">
          ${s.track === 'math' ? `<div class="reveal-group">${oeLbl('Wat oefent je ster?')}${themaTegels(s, 'ns-')}</div>` : ''}
          ${oefenGroups(s, 'ns-').map(g => `<div class="reveal-group">${oeLbl(g.kop)}${g.html}</div>`).join('')}
          <div class="note" style="margin-top:14px">Later te wijzigen bij ⚙️ Ouders.</div>
        </div>
      </details>` : ''}
      <div class="newstar-voet">
        <button class="btn newstar-go" id="newstar-go" aria-disabled="${ok ? 'false' : 'true'}">🌟 Klaar!</button>
      </div>
    </div>
  </div>`;
  applyStage($('newstar-stage'), preview);
  /* Het paneel hierboven wordt bij elke tik opnieuw opgebouwd, en een nieuwe pop
     begint haar wiegen en knikken van voren af aan: dan schoot ze bij elke keuze
     terug in haar beginhouding. De nieuwe pop neemt dus de klok van de oude over
     (zie popKleren). De oude houder bewaren helpt niet: wie hem even uit de
     pagina haalt, breekt zijn animaties net zo goed af. */
  if (klok) $('newstar-stage').querySelectorAll('.avatar-holder').forEach(el => klokTerug(el, klok));
  $('newstar-stage').querySelectorAll('[data-base]').forEach(el => el.onclick = () => { sndClick(); nsKies(el.dataset.base); });
  // bindChips en niet chip: de sjabloon hierboven gebruikt de globale chip(v, label, on)
  // uit het ouderdeel, en een gelijknamige const hier zou die in dit hele bereik
  // afdekken (ReferenceError, nog vóór de eerste regel van de sjabloon).
  const bindChips = (id, fn) => { const el = $(id); if (el) el.querySelectorAll('.chip').forEach(c => c.onclick = () => { sndClick(); fn(c.dataset.v); renderNewStar(); }); };
  // wie je bent bouwt zelf (nsKies meet eerst waar het duo stond); haar en
  // kleren laten haar na de hertekening een pasje maken (nsDans)
  const wie = $('newstar-base');
  if (wie) wie.querySelectorAll('.chip').forEach(c => c.onclick = () => { sndClick(); nsKies(c.dataset.v); });
  bindChips('newstar-hair',  v => { newStar.hair = v; newStar.gekozen.hair = true; nsDans(); });
  bindChips('newstar-dress', v => { newStar.dress = v; newStar.gekozen.dress = true; nsDans(); });
  bindChips('newstar-track', v => {
    s.track = v;
    // De standaardlengte verschilt per modus (kleuters krijgen een kortere ronde).
    // Alleen bijstellen zolang een ouder er zelf niet aan gezeten heeft -- anders
    // zet even-de-andere-modus-bekijken haar keuze stilletjes terug.
    if (!newStar.perLevelSet) s.perLevel = (v === 'count' ? COUNT_OPTS.perLevel : DEFAULT_PERLEVEL);
  });
  // dezelfde velden als in het ouderdeel; er is alleen nog niets om op te slaan
  bindOefenChips(s, null, 'ns-', id => {
    if (id === 'set-perlevel') newStar.perLevelSet = true;
    sndClick();                 // net als de basis-, haar-, kleren- en modus-chips hierboven
    renderNewStar();
  });
  const dt = $('newstar-oefen');
  if (dt) dt.ontoggle = () => { newStar.open = dt.open; if (dt.open) sndClick(); };
  // alleen de waarde bijhouden, niet hertekenen: hertekenen midden in het typen
  // zou het veld (en de cursor) opnieuw opbouwen
  const nm = $('newstar-name');
  nm.oninput = e => {
    newStar.name = e.target.value;
    // de lichtjes gaan aan (of uit) en de kop van het ouderdeel noemt haar --
    // alleen een klasse en een tekst, geen hertekening (zie hierboven)
    nm.parentElement.classList.toggle('leeg', !newStar.name.trim());
    const kop = $('newstar-kop');
    if (kop) kop.textContent = '👪 ' + nsKop();
    merkKlaarKnop();
  };
  /* Enter is op een telefoon de enige knop die het toetsenbord zelf aanbiedt, en
     hij deed niets: het veld staat niet in een <form>, dus de toets viel in het
     niets terwijl de Klaar-knop onder het opgeklapte toetsenbord verstopt zat.

     Nu betekent Enter wat hij belooft: klaar met dit veld. Het toetsenbord gaat
     weg (blur), en is het formulier af, dan is dat meteen dezelfde tik als op
     Klaar. Is het nog niet af -- de vraag "wie ben je?" heeft geen voorkeuze --
     dan blijft het formulier gewoon staan, nu wel zichtbaar. Er wordt niets
     extra's gevalideerd: createStar houdt precies dezelfde regels aan. */
  nm.onkeydown = e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();                       // nooit een regeleinde of een dwaal-submit
    nm.blur();
    /* Onvoorwaardelijk naar createStar: die weigert zelf als er nog iets ontbreekt
       (dezelfde regel als altijd) en wijst dan aan wát. Hiervoor stopte Enter bij
       een uitgeschakelde knop en gebeurde er niets -- het toetsenbord ging weg en
       daar bleef het bij. */
    createStar();
  };
  $('newstar-go').onclick = createStar;
  if (scr) { scr.scrollTop = keep; requestAnimationFrame(() => { scr.scrollTop = keep; }); }
}
/* WIE JE KIEST, STAPT NAAR VOREN. Zolang niemand gekozen is staan het meisje en
   de jongen er samen; kies je er één, dan stond er eerst in één keer een ander,
   groter kind in het midden. Nu stapt de ander opzij weg, schuift wie je koos van
   haar plek naar het midden en groeit ze naar haar maat, en dan maakt ze een
   buiging.

   Eerst bouwen, dan bewegen (zie = Bewegingstaal): hier wordt alleen gemeten,
   vóór er iets verandert, en daarna gebouwd. De beweging zelf start pas in
   naOpbouw, als het nieuwe paneel geverfd is. Ze begint óp de plek waar ze stond
   (een FLIP: de nieuwe pop krijgt de oude plek als beginstand), dus er is geen
   beeldje waarin ze al in het midden staat.

   Zonder beweging (motionOff) wordt er niet gemeten en staat ze er meteen. */
function nsKies(b) {
  const stage = $('newstar-stage');
  let duo = null;
  if (!newStar.base && stage && !motionOff()) {
    const s0 = stage.getBoundingClientRect();
    duo = [...stage.querySelectorAll('[data-base]')].map(h => {
      const r = h.getBoundingClientRect(), laag = h.querySelector('.pas-laag');
      const svg = laag && laag.querySelector('svg'), t = svg ? svg.getBoundingClientRect() : null;
      return { wie: h.dataset.base, rechts: r.left + r.width / 2 > s0.left + s0.width / 2, svg: laag ? laag.innerHTML : '',
        pop: t, x: t ? t.left - s0.left : 0, y: t ? t.top - s0.top : 0, w: t ? t.width : 0, h: t ? t.height : 0 };
    });
    if (!duo.every(d => d.svg && d.pop)) duo = null;
  }
  nsZetBase(b);
  renderNewStar();
  if (!duo) { naOpbouw(() => nsBuig()); return; }
  /* De eerste beeldjes na de bouw zien er precies zo uit als ervoor: de schijf
     houdt zijn brede maat (.wacht blijft nog even staan), de nieuwe pop is nog
     onzichtbaar, en op de plek van het duo staan twee kopieën van hun tekening.
     Pas in naOpbouw beweegt er iets -- zo is er geen beeldje waarin zij al in het
     midden staat en de ander al weg is.
     De kopieën krijgen de maat van de TEKENING, niet die van haar houder: in het
     duo is de houder breder dan zij, en een kopie op de maat van de houder stond
     het eerste beeldje kleiner en hoger dan het kind dat er net nog stond. */
  const nu = $('newstar-stage'), pop = nu.querySelector('.avatar-holder');
  nu.parentElement.classList.add('wacht');
  pop.style.opacity = '0';
  const kopie = duo.map(d => {
    const g = document.createElement('div');
    g.className = 'ns-weg';
    g.setAttribute('aria-hidden', 'true');
    g.style.cssText = `left:${d.x}px;top:${d.y}px;width:${d.w}px;height:${d.h}px`;
    g.innerHTML = d.svg;
    nu.appendChild(g);
    return g;
  });
  naOpbouw(() => nsGlij(duo.find(d => d.wie === b), kopie[duo.findIndex(d => d.wie === b)],
    duo.find(d => d.wie !== b), kopie[duo.findIndex(d => d.wie !== b)]));
}
function nsGlij(zij, zijKopie, ander, anderKopie) {
  const stage = $('newstar-stage');
  const pop = stage && stage.querySelector('.avatar-holder');
  const schijf = stage && stage.querySelector('.stage-podium');
  const opruimen = () => { zijKopie.remove(); anderKopie.remove(); if (pop) pop.style.opacity = ''; if (stage) stage.parentElement.classList.remove('wacht'); };
  if (!pop || !schijf || !pop.animate) { opruimen(); return; }
  // eerst alles meten (breed, dan smal), daarna pas schrijven
  const breed = schijf.getBoundingClientRect().width;
  stage.parentElement.classList.remove('wacht');
  const smal = schijf.getBoundingClientRect().width;
  const svg = pop.querySelector('.pas-laag svg'), naar = svg && svg.getBoundingClientRect();
  const thuis = pop.getBoundingClientRect();
  zijKopie.remove();
  pop.style.opacity = '';
  const vorm = { duration: NS_GLIJ, easing: 'cubic-bezier(.3,.7,.2,1)' };
  /* De schijf staat in het midden met translateX(-50%) (zie .stage-podium). Een
     animatie op transform vervangt die hele waarde: zonder die -50% erin schoot de
     schijf tijdens het krimpen een halve breedte naar rechts, en aan het eind
     terug. */
  if (smal) schijf.animate([{ transform: `translateX(-50%) scaleX(${breed / smal})` }, { transform: 'translateX(-50%)' }], vorm);
  if (naar && naar.height) {
    /* Schalen rond haar VOETEN (midden onder), niet rond het midden van de houder:
       dan staat ze het eerste beeldje precies waar ze in het duo stond, en blijven
       haar voeten de hele schuif op de schijf. */
    const van = zij.pop, ox = naar.left + naar.width / 2, oy = naar.bottom;
    pop.style.transformOrigin = `${ox - thuis.left}px ${oy - thuis.top}px`;
    const dx = (van.left + van.width / 2) - ox, dy = van.bottom - oy;
    pop.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${van.height / naar.height})` }, { transform: 'none' }], vorm)
      .onfinish = () => { pop.style.transformOrigin = ''; };
  }
  anderKopie.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${ander.rechts ? 40 : -40}%) scale(.92)` }],
    { duration: NS_GLIJ * .75, easing: 'ease-in', fill: 'forwards' }).onfinish = () => anderKopie.remove();
  // de buiging pas als ze staat: een buiging midden in de schuif leest als struikelen
  setTimeout(nsBuig, NS_GLIJ + 60);
}
function nsBuig() {
  const stage = $('newstar-stage');
  const pop = stage && stage.querySelector('.avatar-holder');
  if (pop && !pop.closest('.wacht') && zetPas(pop, BUIGING)) pasUit(pop);
}
const NS_GLIJ = 420;
/* Een kleur kiezen = ze laat het zien: één pasje, na de hertekening. Met z'n
   tweeën doen ze hetzelfde pasje. De hoge noot niet: die stuurt noten omhoog, en
   dat is een feestje voor een goed antwoord, niet voor een kleur. */
function nsDans() {
  const pas = pick(MOVES.filter(m => m.cls !== 'move-noot'));
  naOpbouw(() => {
    const stage = $('newstar-stage');
    if (stage) stage.querySelectorAll('.avatar-holder').forEach(el => { if (zetPas(el, pas)) pasUit(el); });
  });
}
/* Staat de Klaar-knop op "kan"? Eén bron, gelezen door de knop zelf en door het
   naamveld terwijl er getypt wordt. */
function nieuweSterKlaar() { return !!(newStar && newStar.name.trim() && newStar.base && newStar.settings.track); }
function merkKlaarKnop() {
  const go = $('newstar-go');
  if (go) go.setAttribute('aria-disabled', nieuweSterKlaar() ? 'false' : 'true');
}
/* Wat er nog mist, en waar het antwoord hoort te komen. Dit is het enige dat een
   geweigerde Klaar-tik doet: het veld dat aan de beurt is in beeld zetten, er twee
   keer zacht omheen kloppen in het paars van "kies". (Er stond ook nog een regel
   bovenaan -- "Kies eerst wie je bent 👆" -- maar die zei hetzelfde als de ring.)

   Waarom dit er is: "Wie ben je?" heeft met opzet geen voorkeuze (zie openNewStar),
   en dus is een net ingevuld formulier regelmatig nog niet af. De grijze knop zei
   dát wel, maar niet wát -- en tikken erop gaf helemaal niets terug.

   Bewust géén foutstijl: geen rood, geen kruisje, geen melding die blijft staan.
   Er is niets fout gegaan; er is alleen nog niet getikt. En bewust geen focus op
   het naamveld: na Enter is het toetsenbord net weg, en dat meteen weer opengooien
   is precies wat het formulier onhandelbaar maakte. */
function wijsOntbrekende() {
  if (!newStar) return;
  // van boven naar onder: wie ben je, de naam, en dan hoe je speelt
  const chips = id => [...($(id) || { querySelectorAll: () => [] }).querySelectorAll('.chip')];
  const doelen = !newStar.base ? chips('newstar-base')
    : !newStar.name.trim() ? [$('newstar-name') && $('newstar-name').parentElement].filter(Boolean)   // de pil, niet het kale veld erin
    : chips('newstar-track');
  if (!doelen.length) return;
  sndClick();
  const anker = doelen[0];
  if (anker.scrollIntoView) anker.scrollIntoView({ block: 'center', behavior: motionOff() ? 'auto' : 'smooth' });
  doelen.forEach(el => {
    el.classList.remove('vraagt');
    void el.offsetWidth;                 // anders herstart de animatie niet
    el.classList.add('vraagt');
  });
  setTimeout(() => doelen.forEach(el => el.classList.remove('vraagt')), 2400);
  /* Geen melding meer: de paarse ring om wat er nog gekozen moet worden zegt het
     al, op de plek zelf. Paars is "kies", en een zin erbovenop was dubbel. */
}
function createStar() {
  /* Twee keer Klaar is één ster. Enter én de knop komen hier allebei uit, en op
     een telefoon liggen die twee tikken vlak na elkaar: zonder deze regel maakte
     de tweede tik een tweede ster (of, sinds de naam moet kloppen, een melding
     dat je eigen naam al bezet is). newStar wordt onderaan losgelaten, dus dit is
     meteen ook de grendel op alles wat er daarna nog binnenkomt. */
  if (!newStar) return;
  // pas hier valideren, niet tijdens het typen: een veld dat zichzelf corrigeert
  // terwijl je bezig bent is niet te gebruiken (zie de opmerking bij set-name)
  const name = newStar.name.trim().replace(/\s+/g, ' ').slice(0, 12);
  if (!name || !newStar.base || !newStar.settings.track) return wijsOntbrekende();
  const taken = Object.values(db.profiles).some(p => p.name.toLowerCase() === name.toLowerCase());
  if (taken) {
    showToast('⚠️ Die naam bestaat al', null, null, null, 2600);
    return;
  }
  const key = nextProfileKey();
  // vóór het toevoegen uitrekenen: anders telt de nieuwe ster (nog zonder order)
  // zichzelf mee als de 90-bak en begint iedereen op 91
  const order = nextOrder();
  // defaultProfile neemt élke instelling aan (zie de opmerking daar), dus het
  // concept gaat er in één keer in -- aangeraakt of niet.
  db.profiles[key] = defaultProfile(name, newStar.dress, { ...newStar.settings, hair: newStar.hair, base: newStar.base });
  db.profiles[key].order = order;   // expliciet: assignProfileOrder gaat op naam
  save();
  newStar = null;
  /* Een ster maken ís beginnen. Hiervoor kwam een kind dat net haar pop had
     gekozen terug op de sterrenkeuze, waar ze zichzelf tussen haar broers en
     zussen moest opzoeken en nóg een keer moest tikken -- een bevestigingsscherm
     met kaarten erop. Nu stapt ze meteen haar eerste wereld in, langs precies
     dezelfde weg als elke andere tik op een tegel (selectProfile -> goMap, en dus
     de grens uit continueWorld: voor een verse ster is dat wereld 1, halte 1).

     Uit het ouderdeel blijft het wél een terugkeer: daar is een ster maken iets
     wat een ouder doet terwijl er misschien een ánder kind aan het spelen is, en
     dan is meteen wegspringen naar de kaart van de nieuwe ster juist verkeerd.
     De nieuwe ster opent op haar pagina, dus de ouder ziet meteen hoe ze oefent. */
  if (newStarReturn === 'settings') { setKey = key; setOpen = null; renderSettings(); toonHub('screen-settings'); settingsToTop(); }
  else { kiesBezig = false; selectProfile(key); }
  /* Alleen dat ze er staat. Hier stond eronder "Jouw eerste show begint!", maar er
     begint niets tot ze zelf op halte 1 tikt -- en die gouden halte pulst al en de
     pop zwaait al. Die tik is haar eerste eigen stap; de kaart hoeft hem niet voor
     te zeggen. */
  showToast(`👋 Welkom, ${esc(name)}`, null, null, 'blauw');
}

/* ================= Instellingen ================= */
/* Het ouderdeel: wit papier, rustige letters, geen feest. Twee niveaus:

     HET OVERZICHT  -- waar ⚙️ opent. Elke ster als één rij (portret, naam, hoe
                       het gaat), "Nieuwe ster", en daaronder wat voor álle
                       sterren geldt: geluid, als app, de back-up.
     ÉÉN STER       -- tik op een rij. ← gaat terug naar het overzicht, en de
                       pagina gaat alleen over haar: wat ze oefent, per thema
                       één kaart die je leest én met ✏️ aanpast, haar naam.
                       Lezen en aanpassen staan op één kaart, omdat het om
                       dezelfde stappen gaat; twee tabbladen lieten een ouder
                       ze twee keer lezen.

   Hiervoor was er alleen het tweede niveau, met een rij sterren in de kop en
   "⋯" als derde tabblad. Onder ⋯ stonden dan haar naam en het wissen náást het
   geluid en de back-up, en met haar ster gemarkeerd erboven las alles daar als
   "van Lotte" -- ook het amber stipje van de back-up. Nu staat wat over één kind
   gaat bij dat kind, en wat over de app gaat op een pagina zonder kind erboven.

   Deze kop stond eerder boven "Nieuwe ster" hierboven, en dat was geen kleine
   slordigheid: de README zegt dat je op sectienaam zoekt om ergens te komen, dus
   wie "= Instellingen" zocht kwam tweehonderd regels te vroeg uit, midden in een
   formulier dat over iets anders gaat. Een inhoudsopgave die je op de verkeerde
   plek afzet is erger dan geen. */
// null = het overzicht; anders de sleutel van de ster waar je naar kijkt.
let setKey = null;
/* Welke themakaart nu open staat om aan te passen (zie themaKaart): null, of
   de sleutel van die kaart ('rekenen', 'klok', 'tellen', ...). Een ouder zet er
   hoogstens één open. true zet ze allemaal open: dat doen alleen de tests, die
   de bediening van meer thema's achter elkaar aantikken. Wie ze is: zie
   openWieBlad. */
let setOpen = null;
/* Onder welke stap staat de uitleg van hoe ver ze is open (zie vgUitleg)? null, of
   de sleutel van de themakaart. Een tik op haar stap zet hem aan en uit. */
let setUitleg = null;
function openSettings() {
  // Altijd het overzicht: daar staat elk kind met hoe het gaat, dus wie even wil
  // kijken heeft aan één scherm genoeg. Nul sterren mag ook: hetzelfde overzicht,
  // met sterren ophalen achter 💾 -- de reden dat een nieuw toestel hier komt.
  setKey = null;
  setOpen = setUitleg = null;
  renderSettings();
  toonHub('screen-settings');
  // één keer aanhangen (een tweede toewijzing aan onscroll vervángt de vorige,
  // dus er kan er nooit meer dan één staan -- zelfde patroon als de kast)
  $('screen-settings').onscroll = ouderScroll;
  settingsToTop();
}
/* "Voor ouders" in Show stoppen? (zie de markup): de show uit, en meteen op
   haar pagina in plaats van het overzicht -- wie hier tikt, kijkt naar haar.
   Hetzelfde pad als ?debug&screen=ouder (zie 80-start): eerst de kaart, zodat
   ← en ▶ daarna gewoon terugkomen waar ze speelde. */
function stopNaarOuders() {
  const wie = cur;
  modalDicht('quit-modal');
  // een beeldje later, net als Stoppen (zie stopNu): stoppen én openen samen
  naTik(() => {
    stopMeteen();
    openSettings();   // zet setOpen en setUitleg al op null
    setKey = wie;
    renderSettings();
  });
}
// de tweede regel van die rij, met haar naam (askQuit en vraagMemoryStop)
function quitOudersZet() {
  const p = P();
  $('quit-ouders-wie').textContent = p ? `Wat ${p.name} oefent` : '';
}
function closeSettings() {
  save();
  goProfiles();
}
/* ← linksboven, en de terugknop van Android (zie backTarget): eerst een open
   kaart dicht, dan van één ster terug naar het overzicht, en van het overzicht
   het ouderdeel uit. */
function ouderTerug() {
  if (!setKey || !db.profiles[setKey]) return closeSettings();
  if (setOpen) { setOpen = null; renderSettings(); return; }
  setKey = null;
  renderSettings();
  settingsToTop();
}
function openSter(key) {
  sndClick();
  setKey = key;
  setOpen = setUitleg = null;
  renderSettings();
  settingsToTop();
}
/* DE PAGINA VAN ÉÉN STER -- hoe het gaat én hoe ze oefent, op één pagina.

   Een ouder komt hier met drie vragen: waar staat ze, moet ik iets doen, en
   wil ik iets veranderen? Alle drie gaan over dezelfde rijen -- de ladder van
   een thema -- en staan dus in één kaart per thema (themaKaart):

     HAAR CIJFERS  -- niet op de pagina maar achter 📊 in de kop (openCijfers).
     WAT OEFENT ZE -- de thema's als tegels. Dit bepaalt welke kaarten eronder
                      staan, dus staat het bovenaan.
     HOE OEFENT ZE -- Leerpad of Zelf kiezen, antwoord, vragen per show en hoe
                      een show eruitziet; voor alle thema's samen.
     ÉÉN KAART PER THEMA -- om te lezen: wat al kan (één rij ✓), haar stap met
                      haar rij die volloopt, de volgende twee, de rest als "nog N
                      stappen", en onderaan de sommen die nog lastig zijn. ✏️
                      rechtsboven zet dezelfde kaart open om aan te passen, en
                      wordt dan ✓ om hem weer dicht te doen.

   Hier stonden twee tabbladen, Voortgang en Oefeningen, met op allebei
   dezelfde ladders: één keer om te lezen, één keer om te zetten. Bij drie
   thema's stonden er zes ladders, en een ouder las elke stap twee keer.

   GEEN LABEL. Hier stond "Net begonnen", "Past goed", "Even pittig" en zo
   verder (vgStand), op de kaart én in het overzicht. De meeste zeiden wat
   haar volle rij nu laat zien, of wat het spel zelf al doet; alleen "Klaar
   voor meer" vroeg de ouder iets. Op haar pagina is dat een knop ín haar rij
   ("Tot 100 ↓", zie kaartTip), die de stap meteen doet, met ↶ Terug in de
   melding. In het overzicht van alle sterren is het een gouden stip. */
/* De stand van het label. Een tip (grensTip, telTip) gaat voor: dan is er iets
   voor de ouder te doen, en dat is het eerste wat die moet zien. Anders de
   uitdaging op deze stap; is die er nog niet, dan "nieuwe stap" (ze speelde al,
   maar nog te weinig op deze stap) of "net begonnen". */
function vgStand(p) {
  if (p.settings.track === 'count' ? telTip(p) : grensTip(p)) return 'meer';
  const u = uitdagingStand(p);
  /* Zelf kiezen schuift niet zelf door en kent geen tip: gaat het vlot, dan is
     dát het moment voor de ouder om iets bij te vinken (de stip op het
     overzicht, en op de themakaart "Erbij" -- zie zelfErbij). Anders bleef een
     kind dat het allang kon eindeloos hetzelfde spelen. */
  if (zelfGekozen(p.settings)) {
    const s = p.settings;
    // eens vlot blijft vlot, tot er iets bij komt (p.stap.meer, zie rondShowAf; een vinkje erbij maakt een nieuwe stap)
    /* Alleen als er ook iets bij kán (zelfVolgende). Een stip waar op haar
       pagina geen knop bij staat, is een vraag zonder antwoord: zo stond hij er
       bij alleen tafels, want die hadden geen "Erbij". */
    if (((p.stap && p.stap.meer && p.stap.id === stapSleutel(p)) || (u && u.stand === 'vlot')) && zelfVolgende(s)) return 'meer';
    if (u) return u.stand;
  }
  if (u) return u.stand;
  return p.stap ? 'stap' : 'nieuw';
}
/* KLAAR VOOR MEER: de ene vraag die een ouder iets te doen geeft, op één plek
   uitgerekend, voor het overzicht, haar themakaart en het stipje op ⚙️ op het
   beginscherm. Met dezelfde regel in elke modus: is hij er, dan BLIJFT hij tot
   de ouder iets verandert. Rekenen telt daarvoor topshows op (grensDrie, en
   grensTipBasis zet opnieuw), tellen ook (countTrack.plafond, een mindere show
   zet hem niet meer op nul) en Zelf kiezen onthoudt het op de stap (p.stap.meer).
   Een label dat na één mindere show weer verdween, was er voor een ouder die
   maar af en toe kijkt meestal net niet. kern zaak KM loopt de drie na. */
const klaarVoorMeer = p => !!p && vgStand(p) === 'meer';
// Het gouden stipje op ⚙️: zolang er een ster klaar is voor meer (zie renderProfiles)
function ouderStip() {
  const knop = $('btn-gear');
  if (!knop) return;
  const ja = profileKeys().some(k => klaarVoorMeer(db.profiles[k]));
  knop.classList.toggle('has-new', ja);
  knop.setAttribute('aria-label', ja ? 'Voor ouders, er is iets nieuws' : 'Voor ouders');
}
/* EÉN AFSLUITER VOOR ELK BLAD. Een blad met maar één knop eronder sluit met
   deze: breed, stil wit, "Klaar". Paars is voor de ene handeling in een blad
   (Naar ander toestel, Installeren); een blad om te kijken heeft er geen. */
const klaarKnop = id => `<button class="btn small paper klaar-knop" id="${id}" type="button">Klaar</button>`;
/* De stem, alleen als er iets mis is: de eerste rij van het glas bovenaan haar
   pagina, in dezelfde vorm als de rij Geluid op het overzicht (geluidRijHtml).
   Staat het geluid uit, dan ís de rij die schakelaar (#stem-aan); de andere
   twee meldingen zijn een rij om te lezen. Een eigen witte kaart met een paarse
   knop was hier een derde soort kaart, boven het glas. */
function stemRijHtml(p) {
  const n = stemAan(p) ? stemNotitie(p.name) : null;
  if (!n) return '';
  const binnen = `<span class="gi-ico" aria-hidden="true">${n.ico}</span>`
    + `<span class="gi-label">${n.titel}<span class="gi-sub">${n.sub}</span></span>`;
  return db.sound
    ? `<div class="gear-item stem-rij stem-notitie">${binnen}</div>`
    : `<button class="gear-item stem-rij stem-notitie" id="stem-aan" type="button" role="switch" aria-checked="false">${binnen}`
      + '<span class="gi-state off">Uit</span></button>';
}
/* TOT 10 IS NOG LASTIG. Lukt een stap niet, dan maakt het spel de sommen zelf
   lichter en hoeft een ouder niets. Maar onder Tot 10 ligt geen makkelijker rij
   meer: wat eraan voorafgaat is tellen, en dat is een andere modus, die alleen de
   ouder kan kiezen. Dus dan, en alleen dan, één rustige regel, die haar blad
   opent bij Tellen | Rekenen. Alleen als ze niets anders oefent dan plus en min:
   anders is niet te zeggen of het daaraan lag. */
function tot10Lastig(p) {
  const s = p.settings, u = uitdagingStand(p);
  return s.track !== 'count' && !!u && u.stand === 'pittig'
    && themasAan(s).join() === 'rekenen' && vraagInst(p).max <= 10;
}
function tot10RijHtml(p) {
  if (!tot10Lastig(p)) return '';
  return '<button class="gear-item stem-rij" id="tot10-lastig" type="button"><span class="gi-ico" aria-hidden="true">🌱</span>'
    + '<span class="gi-label">Tot 10 is nog lastig<span class="gi-sub">De sommen worden nu kleiner. Eerst tellen kan ook.</span></span>'
    + '<span class="gi-pijl" aria-hidden="true">›</span></button>';
}
/* Het leerpad van rekenen staat in 55-vragen (LEERPAD, padRijen): de themakaart
   tekent die rijen, met naam en voorbeeld, dicht om te lezen en open om aan te
   passen. OVERSLAAN IS GEEN
   WEGHALEN: zoek het getal en drie getallen kan de ouder uitvinken (keuze: de
   naam van de vlag); zo'n rij blijft staan, doorgestreept, en houdt zijn nummer.
   Eerst viel hij weg, en dan schoof alles erachter een nummer op. */
/* EÉN RIJ VAN DE LADDER, voor de dichte én de open themakaart. Bolletje, naam, en rechts
   een voorbeeld in een vaste kolom. Met een v is het een knop (.chip met data-v,
   daar hangt bindOefenChips aan); zonder is het een rij om te lezen.

   Eén rij voor lezen en aanpassen: tekent de open kaart zijn rijen anders dan
   de dichte, dan moet een ouder na ✏️ opnieuw uitzoeken wat wat is. */
function flRij(klas, n, naam, vb, v, lijnen) {
  const binnen = `<span class="fl-n">${n}</span><span class="fl-naam">${naam}</span><span class="fl-vb">${vb || ''}</span>${lijnen || ''}`;
  return v == null
    ? `<div class="fl-rij${klas}"${/\bhier\b/.test(klas) ? ' aria-current="step"' : ''}>${binnen}</div>`
    : `<button class="chip fl-rij${klas}" data-v="${v}">${binnen}</button>`;
}
// de pop van het kind in het bolletje van de stap waar ze nu is
const flAva = p => `<span class="fl-ava">${avatarSVG(p, 26)}</span>`;
// het lege vakje van "zoek het getal", als vakje en niet als teken
const flVb = vb => (vb || '').replace('▢', '<i class="fl-vak"></i>');
/* Het leerpad. De klassen niveau-blok en niveau-bezig zijn gebleven: dat zijn
   "het blok over het niveau" en "de regel waar het kind nú is", en de tests
   lezen ze zo.

   Er staat geen percentage of balk in, en dat blijft zo. FASE 5D.1: hier stond
   "Niveau-inschatting -- 50%" met een half gevulde balk, en dat is een gevecht
   dat geen uitleg eronder kan winnen: een getal van honderd met een balk ís een
   rapportcijfer. Een ouder las "mijn kind zit op de helft", en dat betekent
   p.perf niet -- het is een meelopende maat waarmee het spel de vragen
   makkelijker of moeilijker maakt, en hij zweeft rond het midden omdat hij
   dáárop stuurt. p.perf stuurt nog precies zoals hiervoor; hij wordt alleen
   niet getoond. Wat wél te zien is, is hoe ver ze op die stap is, in de maat
   waarmee het spel zelf doorschuift: bij rekenen en de andere thema's de
   shows en vragen op die rij (rijDeel), bij tellen de stapjes binnen een fase
   (countTrack.rung).

   Dat is iets anders dan dat percentage: het zegt niet hoe goed ze is, maar
   hoe ver ze op weg is naar de volgende stap, en het loopt alleen vol -- nooit
   terug. Het staat er als haar rij die van links volloopt (metVul), niet als
   een eigen balkje: het heeft maar een handvol standen (acht bij rekenen,
   twee of drie bij tellen), en een balkje onder haar stap maakte de rij hoger
   en drukker voor zo weinig.

   Dezelfde rijen als de ladder om aan te passen (flRij), maar om te lezen: wat
   al kan is één rij met een ✓, met de namen van die ladder (de eerste en de
   laatste, "Tot 10 … Drie getallen"); dan de stap van nu met haar pop in het
   bolletje en haar rij die volloopt, dan de volgende twee, en de rest als één rij
   "nog N stappen" (vgKort). */
/* DE KAARTKOP. Elke kaart op de pagina van een ster begint met deze ene kop:
   donkere inkt, even groot, met rechts eventueel iets kleins (de ✏️ van een
   themakaart). Daaronder heten de velden van een kaart met het kleine grijze
   label (oeLbl). Hier stonden drie soorten kop naast elkaar, en dezelfde
   ladder kreeg op de ene plek een titel en op de andere een veldlabel.
   ouder.test.js zaak U houdt het bij één; alleen de vragen boven Wat en Hoe
   (.klein, zie themaKaartHtml) zijn bewust kleiner. */
const kaartKop = (titel, rechts) => `<div class="kaart-kop"><h2>${titel}</h2>${rechts || ''}</div>`;
// het kleine grijze label boven een veld in een kaart (zie kaartKop)
const oeLbl = (tekst, teken) => `<div class="oe-lbl">${teken ? `<span class="oe-teken">${teken}</span>` : ''}${tekst}</div>`;
const klaarNamen = namen => namen.length > 2 ? `${namen[0]} … ${namen[namen.length - 1]}` : namen.join(', ');
/* Waar ze nu staat, en hoe ver ze op die stap is: { naam, vb, deel }. De
   themakaart laat haar rij ermee vollopen. */
function stapNu(p) {
  const s = p.settings;
  if (s.track === 'count') {
    const st = countLiveStage(p), top = countTopRung(st);
    const rung = Math.min(top, Math.max(0, (p.countTrack && p.countTrack.rung) || 0));
    return { naam: COUNT_STAGE_LABELS[st], vb: COUNT_STAGE_VB[st], deel: rung / (top + 1) };
  }
  if (!themaAan(s, 'rekenen')) return ladderStap(p, Object.keys(LADDERS).find(k => themaAan(s, k)));
  const nuId = padNu(p);
  if (nuId === 'alles') return { naam: 'Alles door elkaar', vb: '', deel: 0 };
  const speel = padRijen(s).rijen.filter(r => !r.uit);
  const nu = speel.find(r => r.id === nuId);
  return { naam: nu.naam, vb: nu.vb, deel: rijDeel(p.pad && p.pad.rij === nuId ? p.pad : null) };
}
// Hetzelfde voor de ladder van tafels of geld (zie LADDERS): waar ze staat en hoe ver.
function ladderStap(p, k) {
  const L = LADDERS[k], nuId = ladderNu(p, k);
  if (nuId === 'alles') return { naam: L.eind, vb: '', deel: 0 };
  const nu = ladderRijen(p.settings, k).rijen[L.idx[nuId]];
  return { naam: nu.naam, vb: nu.vb, deel: rijDeel(p[L.stand] && p[L.stand].rij === nuId ? p[L.stand] : null) };
}
/* HOE VER OP DEZE RIJ, van 0 tot 1: hoeveel ze er al op oefende, in goede shows
   (t.shows telt alleen shows met PAD_TELT sterren of meer) en in vragen van de
   rij zelf -- dat tweede telt bij een mix, waar een thema maar een paar vragen
   per show krijgt. Nooit helemaal vol zolang ze er staat: vol leest als "klaar",
   en of ze verder mag hangt af van of het lukt (zie rijVerder), niet van hoe
   lang ze al bezig is.
   Bewust níet de drie-sterrenreeks (t.goed): die gaat na één mindere show terug
   naar nul, en iets wat leegloopt leest een ouder als achteruitgang. */
const RIJ_BIJNA = 0.9;
const rijDeel = t => {
  if (!t) return 0;
  const shows = t.shows || 0, vragen = t.vragen || 0;
  return Math.min(RIJ_BIJNA, shows / PAD_MAX_SHOWS, Math.max(vragen / PAD_REEKS, shows / (2 * PAD_MAX_SHOWS)));
};
/* Haar rij loopt van links vol (zie .fl-rij.hier in het stijlblad): de stand
   gaat mee als --vul. Eén plek die dat doet, voor de dichte en de open kaart. */
const metVul = (rij, deel) => rij.replace(/class="(chip )?fl-rij/, m => `style="--vul:${Math.round(100 * Math.min(1, Math.max(0, deel || 0)))}%" ${m}`);
/* Wat Zelf kiezen aangevinkt heeft, als rijen om te lezen: [{ naam, vb }], per
   thema (zelfRijenVan) of voor alle samen (zelfRijen). Bij rekenen de + −
   rijen, bij tafels × en ÷ met de tafels in de naam, bij tellen de fases. De
   themakaart en het overzicht lezen allebei dit. */
function zelfRijenVan(s, k) {
  if (k === 'tellen') return kiesFasen(s).map(v => ({ naam: COUNT_STAGE_LABELS[v], vb: COUNT_STAGE_VB[v] }));
  if (k === 'rekenen') return kiesGekozen(s).map(r => ({ naam: r.naam, vb: r.vb }));
  if (k === 'tafels') {
    const t = s.tables.slice().sort((a, b) => a - b), b = t[t.length - 1], a = b === 7 ? 8 : 7, rijen = [];
    if (s.ops.includes('x')) rijen.push({ naam: `Tafels van ${t.join(', ')}`, vb: `${a} × ${b}` });
    if (s.ops.includes(':')) rijen.push({ naam: `Delen door ${t.join(', ')}`, vb: `${a * b} : ${b}` });
    return rijen;
  }
  return rijenInst({ settings: s }, k).rijen.map(r => ({ naam: r.naam, vb: LADDERS[k].vb(r) }));
}
function zelfRijen(s) {
  if (s.track === 'count') return zelfRijenVan(s, 'tellen');
  return THEMAS.map(t => t.id).filter(k => themaAan(s, k)).flatMap(k => zelfRijenVan(s, k));
}
/* Geld of de klok bij Zelf kiezen met nog niets aangevinkt: dan staat de rij
   waar ze op de ladder is al aan (of de eerste, zonder ster), zoals kiesStart
   bij rekenen -- de lijst staat nooit leeg terwijl er wél iets gespeeld wordt. */
function rijenKiesStart(s, p) {
  if (!zelfGekozen(s)) return;
  PLAATJE.filter(k => themaAan(s, k) && !(s[LADDERS[k].kies] || []).length).forEach(k => {
    const L = LADDERS[k], nu = p ? ladderNu(p, k) : L.pad[0].id;
    s[L.kies] = [nu === 'alles' ? L.pad[ladderRijen(s, k).hi].id : nu];
  });
}
/* De kaarten op de pagina: welke themakaarten er staan. Bij tellen is dat er
   één; bij rekenen één per thema dat aan staat, in de volgorde van de tegels. */
const themaKaarten = s => s.track === 'count' ? ['tellen'] : THEMAS.map(t => t.id).filter(k => themaAan(s, k));
function sterPaginaHtml(p, s) {
  const groepen = oefenGroups(s, '', p, { deel: k => k === 'tellen' || k === 'rekenen' ? stapNu(p).deel : ladderStap(p, k).deel });
  const show = groepen.find(g => g.kaart === 'show');
  return `<div class="settings-panel">${themaKaartHtml(s, p, show)}${themaKaarten(s).map(k => themaKaart(p, k, groepen)).join('')}</div>`;
}
/* EÉN THEMA, ÉÉN KAART. Dicht staat de ladder om te lezen (leesLadder); ✏️
   rechtsboven zet dezelfde kaart open (setOpen), met wat oefenGroups voor dat
   thema heeft: + − of × ÷, en de ladder met de lijnen vanaf en tot. De ✏️
   wordt dan een ✓, en die doet hem weer dicht. Er is geen Opslaan: elke tik
   wordt meteen bewaard (bindOefenChips), dus de ✓ is "klaar met kijken" en
   wie de pagina verlaat met een kaart open, verliest niets.
   Open ziet de ladder er zo veel mogelijk uit als dicht -- dezelfde rijen,
   dezelfde lichte nummers, haar rij blijft gevuld -- zodat een tik op ✏️ niet
   voelt als naar een ander scherm gaan (zie .thema-kaart.open in het
   stijlblad). Open staat de hele ladder er: wie aanpast, wil kunnen kiezen
   tot waar ze gaat, en dicht blijft de kaart kort. */
function themaKaart(p, k, groepen) {
  const open = setOpen === true || setOpen === k;
  const naam = k === 'tellen' ? 'Tellen' : THEMA[k].naam;
  const ico = k === 'tellen' ? telIcoon(30) : themaIcoon(k, 30);
  const pen = `<button class="kaart-pen${open ? ' aan' : ''}" type="button" data-kaart="${k}" aria-expanded="${open}" aria-label="${open ? 'Klaar' : naam + ' aanpassen'}">${open ? '✓' : '✏️'}</button>`;
  if (!open) {
    const grens = kaartGrens(p, k);
    return `<div class="set-card vg-kaart thema-kaart niveau-blok${zelfGekozen(p.settings) ? ' zelf-blok' : ''}" data-kaart="${k}">${kaartKop(`${ico}${naam}`, (grens ? `<span class="kop-grens">${grens}</span>` : '') + pen)}${leesLadder(p, k)}${hoofdHtml(p, k)}${lastigHtml(p, k)}${thuisHtml(p, k)}</div>`;
  }
  const delen = [groepen.find(g => g.kaart === (k === 'tellen' ? 'pad' : k)).html];
  /* + − of × ÷ gaan open naar de kop, naast de ✓: klein, want aan of uit
     zetten is één tik en geen veld. Als volle balk boven de ladder waren het
     de grootste knoppen van de pagina. De balk zelf blijft dezelfde (id,
     data-instelling, bindOefenChips), alleen de plek verandert; bij een nieuwe
     ster staat hij nog gewoon als balk.
     Bij tellen staat daar "tot 6 8 10" (hoeveelheden tot, de groep wat): ook
     een keuze van één tik, en als balk met een eigen kopje boven de ladder
     duwde hij die een flink stuk naar beneden. */
  let ops = '';
  if (k === 'tellen') {
    const wat = groepen.find(g => g.kaart === 'wat');
    ops = `<span class="kop-tot"><span class="kop-tot-w" aria-hidden="true">tot</span>${wat.html.replace('class="oe-seg"', `class="oe-seg kop-ops" aria-label="${wat.kop}"`)}</span>`;
  }
  delen[0] = delen[0].replace(/<div class="oe-ops"[^>]*>.*?<\/div>/, m => (ops = m.replace('class="oe-ops"', 'class="oe-ops kop-ops"'), ''));
  return `<div class="set-card oefen-kaart primary thema-kaart open" data-kaart="${k}">${kaartKop(`${ico}${naam}`, ops + pen)}${delen.join('')}</div>`;
}
/* Dicht staat naast de ✏️ alleen iets als ze niet alles krijgt: "alleen +",
   "alleen ×", "tot 8". Staat alles aan, dan zegt het icoon het al (+−, ×÷) en
   is tot 10 gewoon; dan zou het een herhaling zijn. Grijze tekst en geen chips:
   dicht is lezen, en chips lijken knoppen die niets doen. Het staat op de plek
   waar open de balk staat. Juist een beperking vergeet een ouder dat hij ze zette,
   en de ladder verraadt ze niet (de voorbeelden zijn toch al +). */
const OP_TEKEN = { '+': '+', '-': '−', x: '×', ':': '÷' };
function kaartGrens(p, k) {
  const s = p.settings;
  if (k === 'tellen') return (s.qmax || 10) < 10 ? `tot ${s.qmax}` : '';
  const ops = LASTIG_OPS[k];
  const aan = ops ? ops.filter(o => s.ops.includes(o)) : [];
  return aan.length && aan.length < ops.length ? `alleen ${aan.map(o => OP_TEKEN[o]).join(' ')}` : '';
}
function leesLadder(p, k) {
  if (zelfGekozen(p.settings)) return zelfLadderHtml(p, k);
  return k === 'tellen' || k === 'rekenen' ? rekenLadderHtml(p) : themaLadderHtml(p, k);
}
/* Wat er na haar stap komt, om te lezen: de volgende twee, en de rest als één
   rij "nog N stappen". Eén rij inklappen heeft geen zin, dus vanaf vier.
   "Alles door elkaar" (∞) staat er dicht niet onder: dat is waar ze komt als
   ze aan de lijn "tot" is, en dat zegt de open kaart op die lijn zelf. Is ze
   er, dan is het haar rij. */
const vgKort = (rijen, een, meer) => rijen.length <= 3 ? rijen
  : rijen.slice(0, 2).concat(flRij(' later vg-gat', '⋮', `nog ${rijen.length - 2} ${mv(rijen.length - 2, een, meer)}`));
/* De knop in haar rij, in plaats van het voorbeeld: er is iets voor de ouder
   te doen (zie bindSettings). Hij zegt wát een tik doet -- "Tot 100 ↓", "Fase 4 ↓",
   "Typen" -- en niet "Meer": meer wat? De ↓ alleen als er stappen onder
   haar bij komen; de ladder loopt naar beneden. Kort genoeg voor 320 punten:
   het langste is "Tot 1000 ↓". */
const kaartTip = (id, data, tekst) => `<button class="kaart-tip" id="${id}" type="button"${data || ''}>${tekst}</button>`;
// de tekst voor grensTip: een hogere grens opent stappen, kiezen → mix → typen niet
const grensTipTekst = g => g.soort === 'grens' ? `Tot ${g.naar} ↓` : g.naar === 'mix' ? 'Mix' : 'Typen';
function rekenLadderHtml(p) {
  const s = p.settings;
  const rijen = [];
  if (s.track === 'count') {
    const st = countLiveStage(p), hi = countMaxStage(s);
    if (st > 1) rijen.push(flRij(' klaar', '✓', klaarNamen(COUNT_STAGE_LABELS.slice(1, st))));
    const nu = stapNu(p), tt = telTip(p);
    // met een tip is ze aan het eind van wat mag: dan is haar rij vol, ook als de trede nog niet bovenaan stond
    rijen.push(metVul(flRij(' hier niveau-bezig', flAva(p), nu.naam, tt ? kaartTip('tel-tip-ja', '', tt.kort) : nu.vb), tt ? 1 : nu.deel));
    // de twee volgende fases, en de laatste die de ouder toelaat; wat ertussen zit is één rij "⋮"
    for (let v = st + 1; v <= Math.min(hi, st + 2); v++) rijen.push(flRij(' later', v, COUNT_STAGE_LABELS[v], COUNT_STAGE_VB[v]));
    const tussen = hi - st - 3;
    if (tussen > 0) rijen.push(flRij(' later vg-gat', '⋮', `nog ${tussen} ${mv(tussen, 'fase', 'fases')}`));
    if (hi > st + 2) rijen.push(flRij(' later', hi, COUNT_STAGE_LABELS[hi], COUNT_STAGE_VB[hi]));
    // dezelfde "tot"-lijn als in de open kaart; zonder grens is rekenen de volgende stap
    rijen.push(hi < COUNT_STAGE_MAX ? '<div class="fl-lijn">tot</div>' : flRij(' later', themaIcoon('rekenen', 22), 'Daarna rekenen'));
  } else {
    const alle = padRijen(s).rijen;
    const nuId = padNu(p);
    const nr = nuId === 'alles' ? alle.length : alle.findIndex(r => r.id === nuId);   // = hoeveel rijen er al achter liggen
    if (nr) rijen.push(flRij(' klaar', '✓', klaarNamen(alle.slice(0, nr).map(r => r.naam))));
    const grens = grensTip(p);
    const tip = grens ? kaartTip('grens-tip-ja', ` data-soort="${grens.soort}" data-v="${grens.naar}"`, grensTipTekst(grens)) : '';
    if (nuId === 'alles') {
      rijen.push(flRij(' hier niveau-bezig', flAva(p), 'Alles door elkaar', tip));
    } else {
      const nu = stapNu(p);
      rijen.push(...hierMetUitleg(metVul(flRij(' hier niveau-bezig', flAva(p), nu.naam, tip || flVb(nu.vb)), tip ? 1 : nu.deel), p, 'rekenen'));
      rijen.push(...vgKort(alle.slice(nr + 1).map((r, i) => flRij(` later${r.uit ? ' overgeslagen' : ''}`, nr + 2 + i, r.naam, flVb(r.vb))), 'stap', 'stappen'));
    }
  }
  return `<div class="fase-ladder vg-ladder">${rijen.join('')}</div>`;
}
/* De ladder van tafels of geld om te lezen: dezelfde vorm als die van rekenen
   -- wat ze haalde in één ✓-rij, haar rij met de pop die volloopt, de rest
   grijs eronder. Een tip is er hier niet: de ladder is kort, en de lijnen
   staan één tik verder, achter de ✏️. */
function themaLadderHtml(p, k) {
  const s = p.settings, L = LADDERS[k];
  const { rijen, lo, hi } = ladderRijen(s, k);
  const speel = rijen.slice(lo, hi + 1);
  const nuId = ladderNu(p, k);
  const nr = nuId === 'alles' ? speel.length : speel.findIndex(r => r.id === nuId);
  const uit = [];
  if (nr) uit.push(flRij(' klaar', '✓', klaarNamen(speel.slice(0, nr).map(r => r.naam))));
  if (nuId === 'alles') uit.push(flRij(' hier niveau-bezig', flAva(p), L.eind, ''));
  else {
    const nu = ladderStap(p, k);
    uit.push(...hierMetUitleg(metVul(flRij(' hier niveau-bezig', flAva(p), nu.naam, flVb(nu.vb)), nu.deel), p, k));
    uit.push(...vgKort(speel.slice(nr + 1).map((r, i) => flRij(' later', nr + 2 + i, r.naam, flVb(r.vb))), 'stap', 'stappen'));
  }
  return `<div class="fase-ladder vg-ladder">${uit.join('')}</div>`;
}
/* WAT HAAR VOLLE RIJ ZEGT. Een tik op haar stap zet er één regel onder: wanneer
   ze verder gaat (zie rijVerder). Bewust één regel en geen aantallen: hoeveel
   shows het nog duurt weet niemand, want dat hangt af van of het lukt.
   STAAT ZE VAST (rijVast), dan staat er een regel zonder dat iemand tikt: "Nog
   even oefenen". Dat is het enige wat een ouder hier uit zichzelf moet lezen --
   zonder die regel stond ze weken op dezelfde rij en zei niets waarom. Geen
   label en geen kleur: er is niets mis, en er is niets te doen.
   k: het thema. Tellen heeft dit niet: daar vult haar rij met de stapjes binnen
   een fase, en die zijn voor een ouder geen eenheid. */
function vgUitleg(p, k) {
  if (!rijVast(rijStand(p, k))) return '<div class="vg-uitleg">Door zodra de nieuwe sommen lukken</div>';
  return `<div class="vg-uitleg">Nog even oefenen${themaInst(p, k).makkelijk ? ' · met meer bekende vragen' : ''}</div>`;
}
// Haar rij als knop die de uitleg aan en uit zet, met de uitleg eronder als die open staat (of als ze vast staat: dan altijd).
function hierMetUitleg(rij, p, k) {
  const vast = rijVast(rijStand(p, k)), open = vast || setUitleg === k;
  const uit = rij.replace('class="fl-rij', `class="fl-rij${open ? ' uitleg-open' : ''}`);
  return (vast ? [uit] : [uit.replace('<div ', `<div role="button" tabindex="0" aria-expanded="${open}" data-uitleg="${k}" `)])
    .concat(open ? vgUitleg(p, k) : []);
}
/* UIT HET HOOFD, en VRAAG THUIS EENS: de twee regels om Lastig heen. De eerste
   telt haar volle lampjes (zie lichtPlank in 50-kast), van de 55 per teken; de
   tweede geeft twee sommen die bijna zover zijn, om aan tafel te vragen. Pas
   als er iets te zeggen is: "0 van 55" in de eerste week leest als een slecht
   rapport, terwijl een lampje gewoon drie dagen nodig heeft. */
const opsAan = (p, k) => p.settings.track === 'count' ? [] : (LASTIG_OPS[k] || []).filter(o => p.settings.ops.includes(o));
const LAMPEN = 55;
function hoofdHtml(p, k) {
  const vol = opsAan(p, k).map(op => [op, lampenVan(p, op).filter(s => lampStand(p, s) === 2).length]).filter(v => v[1]);
  if (!vol.length) return '';
  return `<div class="vg-regel"><span>Uit het hoofd</span>${vol.map(([op, n]) => `<span class="practice-chip stil"><b>${FEIT_TEKEN[op]}</b> ${n} van ${LAMPEN}</span>`).join('')}</div>`;
}
function thuisHtml(p, k) {
  const sommen = vraagThuis(p, opsAan(p, k));
  return sommen.length ? `<div class="vg-regel"><span>Vraag thuis eens</span>${sommen.map(t => `<span class="practice-chip stil">${t}</span>`).join('')}</div>` : '';
}
/* LASTIGE SOMMEN, onderaan het thema waar ze bij horen: + en − bij Rekenen,
   × en ÷ bij Tafels. Het spel oefent er extra op (p.weak). Hoogstens twee, en
   dan "+3": de lijst kan lang worden, en een kaart die daarvan groeit
   verdringt de ladder. Een tik op "+3" zet ze er allemaal (zie bindSettings).
   Geen lastige sommen: dan geen regel. Hier stond een eigen kaart "Oefent
   extra op", los van het thema, met de vlotheid per teken en hoeveel
   geleerde sommen later terugkomen; dat was een kaart extra voor iets wat bij
   de ladder van dat thema hoort. */
const LASTIG_OPS = { rekenen: ['+', '-'], tafels: ['x', ':'] };
function lastigHtml(p, k) {
  // alleen de tekens die aan staan: een − die uit staat, oefent ze nu niet
  const ops = (LASTIG_OPS[k] || []).filter(o => p.settings.ops.includes(o));
  if (!ops.length || p.settings.track === 'count') return '';
  // p.weak wordt op sjabloon gesleuteld ("7 × 8 = @"), met @ als de lege plek;
  // somTekst maakt er de korte som van ("7 × 8", of "7 + 5 = 12" als hij ertussen staat).
  // e.op ontbreekt in sommen van vóór er per teken bijgehouden werd: lees dan het teken
  const op = (tmpl, e) => e.op || (/×/.test(tmpl) ? 'x' : /[÷:]/.test(tmpl) ? ':' : / [-−] /.test(tmpl) ? '-' : '+');
  const sommen = Object.entries(p.weak || {}).filter(([tmpl, e]) => ops.includes(op(tmpl, e))).sort((a, b) => b[1].w - a[1].w).slice(0, 8)
    .map(([tmpl, e]) => somTekst(tmpl, e.ans, true));
  if (!sommen.length) return '';
  const zicht = sommen.length > 3 ? 2 : sommen.length;
  return `<div class="vg-lastig"><span>Lastig</span>${sommen.map((t, i) => `<span class="practice-chip${i >= zicht ? ' verborgen' : ''}">${esc(t)}</span>`).join('')}${
    sommen.length > zicht ? `<button class="practice-chip lastig-meer" type="button" aria-label="Alle lastige sommen">+${sommen.length - zicht}</button>` : ''}</div>`;
}
/* Zelf kiezen, om te lezen: geen pad om op te staan, dus ook geen "hier" en
   geen ✓ voor wat al kan -- alleen wat er aangevinkt staat, in dezelfde rijen
   als de vinklijst (het vinkje in het bolletje). Gaat het vlot (vgStand
   'meer'), dan staat de volgende rij er licht bij met "↑ Erbij": hier schuift
   niets vanzelf door, dus dat is de enige manier om verder te komen. */
function zelfLadderHtml(p, k) {
  const rijen = zelfRijenVan(p.settings, k).map(r => flRij(' kies aan', '✓', r.naam, flVb(r.vb)));
  const erbij = zelfErbij(p);
  if (erbij && erbij.k === k) rijen.push(flRij(' kies erbij', '✓', erbij.naam, kaartTip('erbij-ja', '', 'Erbij')));
  return `<div class="fase-ladder vg-ladder vg-zelf">${rijen.join('')}</div>`;
}
/* De rij die er bij Zelf kiezen bij kan, als het vlot gaat: { k, naam, doe }
   of null. De eerste die nog niet aan staat ná de laatste die wel aan staat,
   in het eerste thema waar er zo een is. */
function zelfErbij(p) {
  return zelfGekozen(p.settings) && klaarVoorMeer(p) ? zelfVolgende(p.settings) : null;
}
/* Wat er bij kan, los van of het vlot gaat. vgStand vraagt het ook: is er niets
   meer bij te zetten, dan is er geen "Klaar voor meer" -- de gouden stip zegt
   "hier kun je iets doen", en dan moet die knop er ook staan (kern zaak KM).
   TAFELS: in de volgorde van het leerpad (TAFELPAD), de tafels van de eerste
   rij waar er nog een van ontbreekt; staan ze er allemaal, dan het andere
   teken (÷ bij ×, of × bij ÷). De tafel van 1 hoort bij geen rij en wordt dus
   niet voorgesteld. */
function zelfVolgende(s) {
  const volgende = (alle, aan) => alle.slice(Math.max(-1, ...aan.map(v => alle.indexOf(v))) + 1).find(v => !aan.includes(v));
  if (s.track === 'count') {
    const v = volgende(Array.from({ length: COUNT_STAGE_MAX }, (_, i) => i + 1), kiesFasen(s));
    return v ? { k: 'tellen', naam: COUNT_STAGE_LABELS[v], doe: () => { s.kiesFasen = kiesFasen(s).concat(v); } } : null;
  }
  for (const k of themaKaarten(s)) {
    if (k === 'rekenen') {
      const rijen = kiesRijen(s), v = volgende(rijen.map(r => r.id), s.kies || []);
      if (v) return { k, naam: rijen.find(r => r.id === v).naam, doe: () => { s.kies = (s.kies || []).concat(v); } };
    } else if (k === 'tafels') {
      const rij = TAFELPAD.find(r => r.tafels.some(t => !s.tables.includes(t)));
      if (rij) {
        const nieuw = rij.tafels.filter(t => !s.tables.includes(t));
        const naam = nieuw.length > 1 ? `Tafels van ${nieuw.slice(0, -1).join(', ')} en ${nieuw[nieuw.length - 1]}` : `Tafel van ${nieuw[0]}`;
        return { k, naam: s.ops.includes('x') ? naam : naam.replace(/^Tafels? van/, 'Delen door'), doe: () => { s.tables = s.tables.concat(nieuw); } };
      }
      const t = s.tables.slice().sort((a, b) => a - b).join(', ');
      if (!s.ops.includes(':')) return { k, naam: `Delen door ${t}`, doe: () => { s.ops = s.ops.concat(':'); } };
      if (!s.ops.includes('x')) return { k, naam: `Tafels van ${t}`, doe: () => { s.ops = s.ops.concat('x'); } };
    } else if (LADDERS[k] && LADDERS[k].kies) {
      const L = LADDERS[k], v = volgende(L.pad.map(r => r.id), s[L.kies] || []);
      if (v) return { k, naam: L.pad.find(r => r.id === v).naam, doe: () => { s[L.kies] = (s[L.kies] || []).concat(v); } };
    }
  }
  return null;
}
/* HAAR CIJFERS, in een eigen blad achter de staafjesknop in de kop (openCijfers). Kijken
   en aanpassen zijn zo twee plekken: de pagina zelf is om te zetten wat ze
   oefent, en wie wil weten hoe het gaat, tikt op de staafjes.
   EÉN VORM voor alles: een rij met links wat het is en rechts het getal, met
   een haarlijn ertussen. Geen vlakken, geen eigen kleur per deel: paars alleen
   voor de balkjes en de ›. Tegels, een groene rij, een kaart en een voetregel
   naast elkaar lazen als losse stukken; zet er niets bij in een nieuwe vorm.
   Van boven naar onder:
     VRAGEN         -- hoeveel ze er beantwoordde, en hoeveel % goed.
     GELEERD        -- de sommen in onderhoud (p.learned): iets om blij om te
                       zijn, waar een percentage alleen een cijfer is. De rij
                       gaat open (CIJFER_GELEERD) en dan staan de sommen er
                       zelf, zodat een ouder haar kan prijzen om "7 × 8" in
                       plaats van om een getal. Nog niets: de rij is er niet.
     PER THEMA      -- stats.thema (zie telThema), met het icoon van de tegel.
                       Het balkje is haar deel van de vragen, en het getal
                       ernaast is dat aantal: balkje en getal zeggen hetzelfde.
                       Het % goed staat er stil achter. Niet het % als balkje:
                       het spel maakt het moeilijker naarmate ze beter wordt,
                       dus elk thema komt ongeveer even hoog uit, en vier even
                       lange balkjes zeiden niets. Met te weinig vragen
                       (CIJFER_MIN) "nog weinig": drie vragen geven een
                       percentage dat niets zegt.
   NIET HIER, met opzet:
     de laatste shows (p.recent) -- het spel doet er zelf al iets mee
                       (uitdagingStand: lichter na mislukte shows, de gouden
                       stip als het vlot gaat), en zonder datum zeggen tien
                       uitkomsten een ouder niet wanneer. Als staafjes en als
                       sterren per show las het als ruis.
     ⭐ en 🏆        -- die ziet ze zelf in het spel; hier waren het sterren
                       met een andere betekenis dan die van de shows.
   Nog niets gespeeld: één regel, in plaats van een blad vol nullen.
   GEEN KALE NUL: een getal dat 0 kan zijn, staat er dan niet (kern zaak PT
   kijkt het na). */
const procent = (goed, fout) => Math.round(100 * goed / (goed + fout));
const CIJFER_MIN = 10;      // vragen per thema voor er een percentage staat
const CIJFER_GELEERD = 30;  // zoveel geleerde sommen tonen, de nieuwste eerst; de rest als "+N"
/* Een som uit p.weak of p.learned ("7 × 8 = @") als tekst. Hele som: met het
   antwoord op de lege plek, voor wat ze geleerd heeft. Kort: zonder uitkomst
   als de lege plek achteraan staat ("7 × 8"), voor Lastig -- die uitkomst weet
   een ouder. */
function somTekst(tmpl, ans, kort) {
  const t = kort && / = @$/.test(tmpl) ? tmpl.replace(/ = @$/, '') : tmpl.replace('@', ans == null ? '?' : ans);
  return t.replace(' - ', ' − ');
}
function cijfersBladHtml(p) {
  const leeg = '<div class="cijfer-leeg">🎬 Nog geen shows gespeeld.</div>';
  if (!playedCount(p)) return leeg;
  const rij = (lbl, waarde) => `<div class="cijfer-rij"><span class="cijfer-lbl">${lbl}</span><span class="cijfer-w">${waarde}</span></div>`;
  const delen = [];
  const answered = p.stats.correct + p.stats.wrong;
  if (answered) delen.push(rij('Vragen', `<b>${answered}</b><span class="cijfer-punt">·</span><b>${procent(p.stats.correct, p.stats.wrong)}%</b> goed`));
  const geleerd = Object.entries(p.learned || {}).reverse();   // de nieuwste eerst
  if (geleerd.length) {
    const rest = geleerd.length - CIJFER_GELEERD;
    delen.push(`<button type="button" class="cijfer-rij" id="cijfer-geleerd-knop" aria-expanded="false" aria-controls="cijfer-geleerd">`
      + `<span class="cijfer-lbl">Geleerd</span><span class="cijfer-w"><b>${geleerd.length}</b> ${mv(geleerd.length, 'som', 'sommen')}</span><span class="cijfer-open" aria-hidden="true">›</span></button>`
      + `<div class="cijfer-geleerd" id="cijfer-geleerd" hidden>${geleerd.slice(0, CIJFER_GELEERD).map(([tmpl, e]) => `<span>${esc(somTekst(tmpl, e.ans))}</span>`).join('')}${rest > 0 ? `<span class="meer">+${rest}</span>` : ''}</div>`);
  }
  /* Per thema in de volgorde van de tegels, en alleen wat ze al speelde --
     ook een thema dat nu uit staat, want wat ze deed blijft waar. Bij minder
     dan twee thema's niet: dan zegt het niets meer dan het totaal. */
  const t = p.stats.thema || {};
  const gespeeld = THEMAS.filter(th => t[th.id] && t[th.id][0] + t[th.id][1] > 0);
  if (gespeeld.length > 1) {
    const totaal = gespeeld.reduce((n, th) => n + t[th.id][0] + t[th.id][1], 0);
    delen.push(`<div class="cijfer-themas"><div class="cijfer-lbl"><span>Per thema</span><span>vragen · goed</span></div>` + gespeeld.map(th => {
      const [goed, fout] = t[th.id], n = goed + fout, weinig = n < CIJFER_MIN;
      return `<div class="cijfer-thema${weinig ? ' weinig' : ''}">${th.icoon ? th.icoon(20) : '<span></span>'}<span>${th.naam}</span><i style="--deel:${Math.round(100 * n / totaal)}%"></i>`
        + `<b>${weinig ? 'nog weinig' : `<em>${n}</em> · ${procent(goed, fout)}%`}</b></div>`;
    }).join('') + '</div>');
  }
  return delen.length ? delen.join('') : leeg;
}
function openCijfers() {
  const p = setKey && db.profiles[setKey];
  if (!p) return;
  // het getekende staafjesicoon van de knop die dit blad opent, geen 📊 in kleur
  $('confirm-title').innerHTML = `<svg class="ico" aria-hidden="true"><use href="#ico-cijfers"/></svg> ${esc(p.name)} in cijfers`;
  $('confirm-body').innerHTML = cijfersBladHtml(p);
  $('confirm-actions').innerHTML = klaarKnop('cijfers-klaar');
  $('cijfers-klaar').onclick = closeConfirmModal;
  // de geleerde sommen klappen open onder hun rij (alleen een vlag: geen nieuw scherm, geen meting)
  const knop = $('cijfer-geleerd-knop');
  if (knop) knop.onclick = () => {
    const open = knop.getAttribute('aria-expanded') !== 'true';
    knop.setAttribute('aria-expanded', open);
    $('cijfer-geleerd').hidden = !open;
  };
  $('confirm-modal').classList.add('open');
  syncBackGuard();
}
/* Kan dit toestel de stem laten horen? Een ouder ziet dat anders nergens: zonder
   stem blijft de telmodus speelbaar, maar valt de luisteroefening (fase 5) stil
   weg en klinkt er geen telwoord meer. Leeg als alles in orde is. Het geluid
   eerst: dat is één tik, en dan doet de rest er niet toe.

   Die tik zit er nu ook bij (#stem-aan, zie stemRijHtml): hier stond "zet het
   aan met het tandwiel op het beginscherm", en dan moest een ouder het ouderdeel
   uit, het tandwiel in en weer terug -- voor één schakelaar. (De schakelaar zelf
   staat inmiddels ook in het ouderdeel, onder ⋯.) */
function stemNotitie(naam) {
  if (!db.sound) return { ico: '🔇', titel: 'Geluid', sub: `${esc(naam || 'Je ster')} hoort de vragen niet` };
  if (!hasSpeech()) return { ico: '🔇', titel: 'Geen voorlezen', sub: 'Alles blijft speelbaar, maar de luisteroefening (fase 5) wordt overgeslagen.' };
  /* De spraak van het toestel weigerde deze sessie (zie stemZegtHet): dezelfde
     uitleg als bij de 🔇 onder de telvraag, zodat een ouder hem ook hier vindt. */
  if (stemStuk) return { ico: '🔇', titel: 'Geen stem',
    sub: '<details class="stem-hoe"><summary>Hoe?</summary>' + STEM_STUK_ZIN + '</details>' };
  /* Eén regel; de uitleg pas als een ouder erom vraagt. Hier stond een zin van
     vijfendertig woorden, de langste tekst op haar pagina, over een instelling
     van het toestel en niet van het spel. */
  if (!nlVoice()) return { ico: '🗣️', titel: 'Geen Nederlandse stem',
    sub: '<details class="stem-hoe"><summary>Hoe?</summary>Kies een Nederlandse stem bij de spraakinstellingen van het toestel'
    + ' (tekst-naar-spraak). Zonder klinkt het voorlezen met een vreemde uitspraak, en valt de luisteroefening (fase 5) weg.</details>' };
  return null;
}
/* Een tip voor de ouder: de getallengrens omhoog.

   Het leerpad (zie LEERPAD) houdt op bij de lijn "tot": daarna is het "alles
   door elkaar", binnen de grens die de ouder koos. Het spel zet die grens zelf niet hoger -- dat is de
   keuze van de ouder, en een kind dat ineens tot honderd moet zonder dat iemand
   het wist is geen verrassing maar een tegenvaller. Dus zegt het hier wanneer
   het tijd lijkt, en doet de ouder het met één tik (of niet).

   Wanneer: het kind speelt voorbij de laatste rij van het leerpad, en heeft
   daar al GRENS_TIP_SHOWS shows met drie sterren gehaald. Sterren en geen p.perf:
   die laatste is een gemiddelde over de laatste paar antwoorden en springt heen
   en weer; drie sterren in een hele reeks shows is een stand die blijft staan.
   Alleen voor rekenen, alleen als er nog een blok op de ladder is (10, 20,
   100, 1000 -- dezelfde blokken als op de open themakaart Rekenen).

   Zet de ouder de grens om (met de knop in haar rij of op de open themakaart), dan begint het tellen
   opnieuw: s.grensTipBasis onthoudt hoeveel drie-sterrenshows er toen al waren,
   en pas GRENS_TIP_SHOWS nieuwe op de nieuwe grens geven de volgende tip. Anders
   stond direct na "tot 20" al de vraag of het niet 100 moest.

   EERST HET ANTWOORDEN, DAN DE GETALLEN. Bij "kiezen uit 4" is een gok goedkoop
   (er is een hint en een tweede kans), en zelf typen is de grootste stap in
   uitdaging mét dezelfde getallen -- voor een kind van zes of zeven een
   vriendelijker stap dan ineens tot vijftig. Dus komt eerst Afwisselen, dan
   Zelf typen, en pas daarna een hogere grens. Elke stap telt opnieuw
   (grensTipBasis), net als bij de grens. Geeft { soort: 'mode' | 'grens', naar }.
   De antwoordstap ('mode') zet het leerpad zelf, aan het eind van de show
   (zie DE ANTWOORDSTAP in rondShowAf); wat de ouder als tip ziet, is dus de grens. */
const GRENS_LADDER = [10, 20, 100, 1000];
const GRENS_TIP_SHOWS = 6;
/* GESPEELDE SHOWS, NIET HALTES. Hier stond: hoeveel haltes vanaf wereld 6 drie
   sterren hebben. Dat zijn er hoogstens 48 (zes werelden van acht), en een halte
   die al drie sterren had overdoen telde niet. Dus stond een kind dat overal
   drie sterren had na één tip stil: de ouder tikte hem aan, grensTipBasis werd
   48, en er kwam nooit meer een -- ook niet als het daarna maanden dezelfde
   sommen speelde. Nu telt p.grensDrie elke show met drie sterren op "alles door
   elkaar", overdoen inbegrepen (zie telGrensDrie), net zoals de telmodus al
   shows telt (countTrack.plafond).

   Een save van vóór dit veld heeft het nog niet; dan is het beginpunt de oude
   telling, zodat grensTipBasis (die daarop gezet werd) blijft kloppen. De eerste
   show die meetelt schrijft het veld weg; tot dan wordt er niets opgeslagen.
   Die oude telling begon bij wereld 6 (index 5): de eerste wereld zonder nieuwe
   stap, toen een stap nog een wereld was. Dat getal hoort bij die oude saves en
   verandert dus niet mee met het leerpad. */
const GRENS_OUD_VANAF = 5;
function grensDrieHaltes(p) {
  const vanaf = GRENS_OUD_VANAF;
  if (vanaf >= WORLD_AVAIL) return 0;
  let drie = 0;
  for (let l = WORLD_START[vanaf]; l <= WORLD_LAST; l++) if ((p.stars || {})[l] >= 3) drie++;
  return drie;
}
function grensDrieSterren(p) {
  return typeof p.grensDrie === 'number' ? p.grensDrie : grensDrieHaltes(p);
}
// Na een rekenshow (zie rondShowAf): drie sterren voorbij de laatste rij telt.
function telGrensDrie(p, sterren) {
  if (sterren < 3 || padNu(p) !== 'alles') return;
  p.grensDrie = grensDrieSterren(p) + 1;
}
const MODE_LADDER = { kies: 'mix', mix: 'typ' };
function grensTip(p) {
  const s = p.settings;
  if (s.track === 'count' || zelfGekozen(s)) return null;   // Zelf kiezen: zie vgStand
  if (grensDrieSterren(p) - (s.grensTipBasis || 0) < GRENS_TIP_SHOWS) return null;
  if (MODE_LADDER[s.mode]) return { soort: 'mode', naar: MODE_LADDER[s.mode] };
  // de grens is alleen van plus en min: tafels lopen altijd tot × 10
  if (!s.ops.includes('+') && !s.ops.includes('-')) return null;
  const naar = GRENS_LADDER.find(v => v > s.max);
  return naar ? { soort: 'grens', naar } : null;
}
/* Dezelfde soort tip voor de telmodus. Daar groeit het spel zelf mee, maar
   alleen tot de grenzen die de ouder koos: de hoogste fase, cijfers aan/uit en
   de hoogste hoeveelheid. Staat het kind daar al GRENS_TIP_SHOWS shows lang met
   drie sterren tegenaan (countTrack.plafond, zie telPlafondTel), dan zegt het
   spel dat hier -- en is de volgende stap één tik.

   Op de allerlaatste fase is er in de telmodus niets meer te leren: dan is de
   volgende stap de rekenshow. Zonder deze tip speelde een kind dat het goed
   deed vanaf ongeveer wereld 3 tot het einde van de kaart dezelfde soort
   geschreven som tot tien.

   Geeft { soort, tekst, knop, doe(p) } terug, of null. De volgorde: eerst de
   fase (daar zit het meeste nieuws), dan de hoeveelheid, dan pas rekenen. */
function telTip(p) {
  const s = p.settings;
  if (s.track !== 'count' || !p.countTrack || zelfGekozen(s)) return null;
  if ((p.countTrack.plafond || 0) < GRENS_TIP_SHOWS) return null;
  const hi = countMaxStage(s);
  const qnaar = [6, 8, 10].find(v => v > (s.qmax || 10));
  const qtip = () => ({ soort: 'qmax',
    tekst: `Tot ${s.qmax} gaat foutloos. Grotere aantallen?`, knop: `Tot ${qnaar}`, kort: `Tot ${qnaar}`, doe: p => { p.settings.qmax = qnaar; } });
  // onder de tien houdt countMaxStage het bij fase 11: dan zijn het de aantallen
  if (qnaar && hi === COUNT_STAGE_MAX - 1 && (s.stageMax || COUNT_STAGE_MAX) >= COUNT_STAGE_MAX) return qtip();
  if (hi < COUNT_STAGE_MAX) {
    return { soort: 'fase',
      tekst: `Fase ${hi} gaat foutloos. Verder groeien?`, knop: `Tot fase ${hi + 1}`, kort: `Fase ${hi + 1} ↓`, doe: p => { p.settings.stageMax = hi + 1; } };
  }
  if (qnaar) return qtip();
  return { soort: 'rekenen',
    tekst: 'De laatste fase gaat foutloos. Klaar om te rekenen? <span class="tip-klein">Plus en min tot 10, ze leest de sommen zelf.</span>', knop: 'Naar rekenen', kort: 'Rekenen ↓', doe: naarRekenen };
}
/* Van tellen naar rekenen, zoals de tip het doet. Sterren, kaart en kleren
   hangen niet aan de modus, dus die blijven gewoon staan. Tot 10 en geen 20:
   de wereld waar het kind dan zit kan al over het tiental willen (leerstap 3),
   en tot 10 kán dat niet -- de grenstip stelt 20 later zelf voor. */
function naarRekenen(p) {
  const s = p.settings;
  s.track = 'math';
  s.ops = ['+', '-'];
  s.max = 10;
  s.mode = 'kies';
  s.grensTipBasis = grensDrieSterren(p);
  s.padVanaf = null;
  s.padTot = null;
  p.pad = null;                 // het leerpad begint vooraan (zie padNu)
}

// Tabblad "Oefening" — alle bewerkbare instellingen, gegroepeerd in kaarten.
// Meerkeuze- en enkelkeuze-chips zien er bewust hetzelfde uit (alleen kleur
// wisselt) -- dit is een laagdrempelig, direct-manipulatie schermpje: één tik
// laat meteen zien of een groep er meerdere naast elkaar toestaat of niet.
function chip(v, label, on, extra) {
  return `<button class="chip ${on ? 'on' : ''}${extra ? ' ' + extra : ''}" data-v="${v}">${label}</button>`;
}
const COUNT_STAGE_LABELS = ['', 'Tellen 1–3', 'Tellen 1–5', 'Meer / minder', 'Evenveel', 'Luister', 'Cijfers', 'Eén meer / minder', 'Samen / splitsen', 'Som met tekens', 'Cijfers met stippen', 'Geschreven som', 'Tot 20'];
// Per fase een voorbeeld, rechts in de ladder op de themakaart Tellen: wat het kind daar ziet.
const COUNT_STAGE_VB = ['', '🍎🍎🍎', '🍎🍎🍎🍎🍎', '🐞🐞 · 🐞🐞🐞🐞', '●●● = ●●●', '🔊 → ●●●●', '4 = ●●●●', '5 → 6', '●●● + ●●', '🍎 + 🍎🍎', '2 + 3', '4 + 3', '10 + 4'];
/* De oefenvelden zelf, los van de omlijsting eromheen. Het ouderdeel zet ze in
   .set-card primary met een icoonkop; het maakformulier zet ze plat in een
   openklapper. Eén bron, twee omlijstingen -- anders staan dezelfde zeven
   keuzes straks op twee plekken en lopen ze uit elkaar.

   pfx houdt de twee kopieën uit elkaar. #screen-settings staat vóór
   #screen-newstar in de DOM en schermen worden verborgen, niet weggehaald, dus
   zonder voorvoegsel vindt getElementById in bindOefenChips stilletjes de
   verkeerde kopie. Het ouderdeel houdt pfx = '' (alle bestaande selectors en
   tests blijven kloppen), het maakformulier gebruikt 'ns-'. */
/* WELKE INSTELLING IN WELKE KAART. Oefenen is een kaart per thema en dan één
   voor de show, in beide modi in dezelfde volgorde:
     rekenen  + en −, en het leerpad of de vinkjes (alleen als het thema aan staat)
     tafels   × en ÷, en de tafelladder of "Tafels van" (idem; zie THEMAS)
     plaatjes elk zijn ladder of zijn vinkjes, in de volgorde van de tegels
     show     hoe een show speelt (antwoorden, hoeveel vragen)
   Bij tellen is het nog altijd wat · pad · show: wat het kind oefent en hoe
   groot, het leerpad, en hoe een show speelt (met het memory-spel).
   Welke thema's aan staan, staat erboven, in de kaart Wat oefent ze (zie
   themaKaartHtml) -- niet hier, want het maakformulier heeft die ook.
   Elke instelling staat hier één keer, met zijn kaart, en heeft op het scherm
   precies één bediening (data-instelling). Hiervoor groeide er een tweede kaart
   waar alles in belandde wat nergens anders paste: de extra's stonden daar als
   schakelaar én op het leerpad als stap, en "Cijfers" deed wat de lijn "tot"
   op de faseladder al deed. test/kern.test.js zaak ZD houdt dit vast: een
   instelling met twee bedieningen, of een bediening in de verkeerde kaart, valt
   daar om. Komt er een instelling bij, dan kiest hij hier eerst zijn kaart. */
const OEFEN_INSTELLINGEN = {
  math:  { rekenen: ['ops', 'padVanaf', 'kies'], tafels: ['tafelOps', 'tafelLijn', 'tables'], ...Object.fromEntries(PLAATJE.map(k => [k, [LADDERS[k].lijn, LADDERS[k].kies]])), show: ['mode', 'perLevel'] },
  count: { wat: ['qmax'], pad: ['stage', 'kiesFasen'], show: ['repr', 'perLevel', 'memory'] },
};
function oefenGroups(s, pfx, p, opt) {  // -> [{ kaart, kop, ico?, html }], in de volgorde van OEFEN_INSTELLINGEN
  pfx = pfx || '';                       // p: het kind, als er een is (het maakformulier heeft er nog geen)
  opt = opt || {};                       // opt.deel(k): alleen op de pagina van een ster (sterPaginaHtml)
  // Het teken alleen, groot: een ouder leest + − × ÷ sneller dan "Plus" of "Delen".
  // Het woord staat er voor een schermlezer nog bij (aria-label).
  const opDefs = [['+', '+', 'Plus'], ['-', '−', 'Min'], ['x', '×', 'Maal'], [':', '÷', 'Delen']];
  const availMax = COUNT_STAGE_MAX;
  const stageNums = [];
  for (let v = 1; v <= availMax; v++) stageNums.push(v);
  const lo = Math.min(Math.max(1, s.stage || 1), availMax);
  const hi = Math.min(Math.max(lo, s.stageMax || availMax), availMax);
  /* DE LADDER, in beide modi dezelfde. Elke stap een rij: bolletje, naam, en
     rechts een voorbeeld in een vaste kolom ("8 + 5" zegt sneller wat "over het
     tiental" is dan een zin). Wat het kind speelt staat tussen twee lijnen,
     "vanaf" en "tot"; wat erbuiten valt is gedempt. In het bolletje van de stap
     waar het kind nu is staat haar eigen pop in plaats van het nummer.

     Er is geen keuzevenster: je tikt op de stap zelf, en dan verhuist de
     dichtstbijzijnde lijn (zie bindOefenChips). Bij rekenen is "tot" de grens
     van plus en min, en een grijze rij eronder aantikken laat hem zakken. "tot" is ook wat
     vroeger de schakelaar "Cijfers" deed: tot fase 5 komen er geen cijfers.

     DE LIJNEN NEMEN GEEN PLAATS IN. Eerst was een lijn een eigen regel tussen
     twee stappen, en die stond er alleen als hij iets afsneed. Dan schoof bij
     elke tik alles erachter een regel op -- soms ook de stap waar je net op
     tikte. Nu staat er tussen élke twee stappen dezelfde vaste naad
     (.fase-ladder.naad), en de lijn wordt ín die naad getekend: hij hangt aan
     de rand van zijn stap (.fl-lijn.boven / .onder) en duwt niets weg. Er
     verschuift dus nooit iets; alleen de lijn verhuist, en glijdt daarbij
     (zie lijnGlij in bindOefenChips). Beide lijnen staan er altijd, ook als ze
     niets afsnijden: dan leest de ladder altijd "vanaf ... tot".

     GEEN VINKJES OP HET LEERPAD. Hier stond rechts een kolom vinkjes, om zoek
     het getal en drie getallen over te slaan. Op een pad dat zelf doorschuift
     zijn begin en eind de enige keuzes die tellen; wie precies wil zeggen wat
     er gespeeld wordt, kiest Zelf kiezen (kiesHtml), en daar is het vinkje de
     hele bediening. Een oude save waarin er een uit stond, speelt nog zo
     (doorgestreept, padRijen); een tik die "tot" verzet neemt ze weer mee.

     GEEN BLOKKOPPEN. "TOT 20" en "TOT 100" boven de blokken zeiden wat de lijn
     "tot" al zegt ("tot 20" aan het eind van een blok) en wat de voorbeelden
     laten zien (12 + 5 tegen 56 + 23). Onzichtbaar maar wel plaats innemend
     gaf een gat dat er raar uitzag; nu is elke naad even groot.

     rijen: [{ v, naam, vb, uit?, blok? }] -- blok: de grens van zijn blok (rekenen).
     hi = Infinity: geen "tot" (rekenen zonder plus of min).
     staart: een rij om te lezen achteraan (zie het leerpad van rekenen). */
  const ava = p ? flAva(p) : '';
  const lijn = (woord, kant) => `<span class="fl-lijn ${kant}" aria-hidden="true">${woord}</span>`;
  /* DE LIJN "TOT" ZEGT WAT ER DAARNA KOMT (naTot): "tot 20 · daarna alles door
     elkaar". Hier stond onderaan een eigen rij ∞ "Alles door elkaar", en die
     las als nog een stap -- terwijl het is wat ze doet als ze aan de lijn is.
     Alleen als ze daar al is, staat die rij er (staart), met haar pop. Tellen
     heeft geen naTot: daar komt na de lijn niets, of rekenen. */
  const ladder = (id, instelling, rijen, lo, hi, hier, staart, deel, naTot) => {
    const uit = rijen.map((r, i) => {
      // "tot" aan het eind van een blok zegt welk: "tot 20"
      const totWoord = (r.blok && rijen[i + 1] && rijen[i + 1].blok !== r.blok ? `tot ${r.blok}` : 'tot') + (naTot ? ` · ${naTot}` : '');
      const html = flRij(`${r.v < lo ? ' voor' : r.v > hi ? ' uit' : ''}${r.v === hier ? ' hier' : ''}${r.uit ? ' overgeslagen' : ''}`,
        r.v === hier && ava ? ava : i + 1, r.naam, r.vb, r.v,
        (r.v === lo ? lijn('vanaf', 'boven') : '') + (r.v === hi ? lijn(totWoord, 'onder') : ''));
      return r.v === hier && deel != null ? metVul(html, deel) : html;
    });
    return `<div class="fase-ladder naad" id="${pfx}${id}" data-instelling="${instelling}">${uit.join('')}${staart || ''}</div>`;
  };
  const hierDeel = k => opt.deel ? opt.deel(k) : null;
  /* ZELF KIEZEN (zie zelfGekozen): dezelfde rijen, maar elk met een vinkje in
     het bolletje, zonder nummer -- een nummer zou een volgorde beloven die er
     hier niet is -- en zonder lijnen. Tussen de blokken een dun streepje.
     De laatste die aan staat mag niet uit (blockedMinOne). */
  const kiesHtml = (id, instelling, rijen, aan) => `<div class="fase-ladder kies-lijst" id="${pfx}${id}" data-instelling="${instelling}">${rijen.map((r, i) =>
    (r.blok && i && rijen[i - 1].blok !== r.blok ? '<div class="kies-naad" aria-hidden="true"></div>' : '')
    + flRij(` kies${aan.includes(r.v) ? ' aan' : ''}`, '✓', r.naam, r.vb, r.v).replace('<button ', `<button role="checkbox" aria-checked="${aan.includes(r.v)}" `)).join('')}</div>`;
  /* Elke kaart heeft een kop (kop, zie kaartKop); de velden daarbinnen krijgen
     kleine labels, geen hulpregels: het voorbeeld en de vorm van de bediening
     zeggen wat een tik doet. Drie vormen, elk voor één soort keuze:
       balk         één uit een rij (getallen tot, antwoord, vragen per show)
       meerbalk     dezelfde balk, maar meer tegelijk mag (+ − × ÷, de tafels)
       schakelaar   aan of uit (memory, alleen bij tellen)
     en bij Zelf kiezen de vinkjes hierboven. Alles blijft .chip met een data-v
     in een houder met het oude id -- daar hangt bindOefenChips aan, en de tests
     ook. */
  const lbl = oeLbl;
  /* Eén keuze uit een rij (kiezen · mix · typen, vragen per show): een
     balk met gelijke vakken, dezelfde vorm als de moduskeuze onderaan. Van links
     naar rechts wordt het moeilijker. Eerst was dit een trap met treden die naar
     rechts hoger werden, maar de lege treden lazen als uitgeschakeld in plaats
     van als te kiezen. */
  const balk = (id, instelling, items, sel) => `<div class="oe-seg" id="${pfx}${id}" data-instelling="${instelling}">${items.map(([v, t]) => chip(v, t, v === sel)).join('')}</div>`;
  // Een rij die aan of uit staat; de hele rij is de knop. data-v is wat een tik
  // ervan maakt ('on'/'off', zie bindOefenChips).
  const aanUit = (id, instelling, ico, woord, aan) => `<div id="${pfx}${id}"><button class="chip oe-rij${aan ? ' on' : ''}" data-v="${aan ? 'off' : 'on'}" data-instelling="${instelling}" role="switch" aria-checked="${aan}">`
    + `<span class="oe-i" aria-hidden="true">${ico}</span><span class="oe-w">${woord}</span><span class="oe-stand" aria-hidden="true"></span></button></div>`;
  const perLevelBalk = balk('set-perlevel', 'perLevel', [[5, '5'], [8, '8'], [10, '10']], s.perLevel);
  const perShow = `${lbl('Vragen per show')}${perLevelBalk}`;
  /* De kaart show heeft naast html ook regels: [[label, bediening, breed?]]. Het
     maakformulier zet html neer (labels erboven), de pagina van een ster zet
     de regels in de kaart Hoe (zie themaKaartHtml), met het label links. */
  /* De kaart pad wisselt met de modus (zie zelfGekozen): het leerpad met zijn
     lijnen, of bij Zelf kiezen de lijst met vinkjes. Wat erboven staat (wat)
     en eronder (show) is in beide modi precies hetzelfde. */
  const vrij = zelfGekozen(s);
  const fases = stageNums.map(v => ({ v, naam: COUNT_STAGE_LABELS[v], vb: COUNT_STAGE_VB[v] }));
  if (s.track === 'count') return [{
    kaart: 'wat', kop: 'Hoeveelheden tot', html: `${balk('set-qmax', 'qmax', [[6, '6'], [8, '8'], [10, '10']], s.qmax || 10)}`
  }, vrij ? {
    kaart: 'pad', kop: `Wat oefent ${p ? esc(p.name) : 'je ster'}?`, html: kiesHtml('set-kiesfasen', 'kiesFasen', fases, kiesFasen(s))
  } : {
    kaart: 'pad', kop: 'Leerpad', html: `${ladder('set-fase', 'stage', fases, lo, hi, p && countLiveStage(p), '', hierDeel('tellen'))}`
  }, (() => {
    const repr = balk('set-repr', 'repr', [['objects', 'Voorwerpen'], ['mix', 'Mix'], ['dots', 'Stippen']], s.repr || 'objects');
    const mem = aanUit('set-memory', 'memory', '🃏', 'Memory', s.memory !== false);
    return { kaart: 'show', kop: 'Tonen als', html: `${repr}${perShow}${mem}`,
      regels: [['Tonen als', repr, 'breed'], ['Per show', perLevelBalk], ['', mem]] };
  })()];
  /* Het leerpad van rekenen: de rijen van LEERPAD die op háár pad staan (zie
     padRijen), genummerd op plaats. Twee lijnen, net als bij tellen:
       vanaf  boven de rij waar het spel minstens begint (s.padVanaf)
       tot    onder de laatste rij die ze speelt (s.padTot, of het eind van
              het blok). Dit ís ook de grens: de balk "Getallen tot" is weg,
              want die zei met een getal wat de lijn hier met de rijen zegt.
     Onder "tot" staat grijs wat komt als de lijn zakt: de rest van het blok,
     en het volgende blok (Getallen bouwen, Tientallen, Tot 100 en Over het
     tiental) -- niet alles tot het eind, alleen de volgende stap. Wat er na
     de lijn komt, zegt de lijn zelf (naTot); alleen een kind voorbij de
     laatste rij krijgt onderaan de rij "Alles door elkaar", met haar pop. */
  const { rijen: padR, later: padL } = padRijen(s);
  const padAlle = padR.concat(padL);
  const blok = r => r.soort === 'bereik' && r.bereik > 20 ? r.bereik : 20;
  const speel = padR.filter(r => !r.uit);
  const startPos = speel.length ? padR.indexOf(padVanafRij(s, speel)) + 1 : 1;
  const nuId = p && padNu(p);
  const voorbij = nuId === 'alles';
  const hierPos = p && !voorbij ? padR.findIndex(r => r.id === nuId) + 1 : 0;
  const eind = voorbij ? flRij(' eind hier', ava || '∞', 'Alles door elkaar') : '';
  const padRijenLadder = padAlle.map((r, i) => ({ v: i + 1, naam: r.naam, vb: flVb(r.vb), uit: r.uit, blok: blok(r) }));
  // Zelf kiezen: de + − rijen (kiesRijen), met hun id als waarde
  const kiesLijst = kiesRijen(s).map(r => ({ v: r.id, naam: r.naam, vb: flVb(r.vb), blok: padBlok(r, { max: 20 }) }));
  /* + − en × ÷ staan elk in de kaart van hun thema, als een balk met alleen
     hun eigen twee tekens; de laatste van een thema kan niet uit (zet het thema
     uit, bovenaan). "Getallen tot" gold vroeger ongezegd ook voor de tafels:
     met tot 20 en de tafel van 7 kwam er nooit meer dan 7 × 2. Nu is "tot"
     alleen van plus en min, en is een tafel altijd heel: × 1 tot × 10 (zie
     genTriple).
     Er is geen stem-schakelaar (rekenen is zonder stem, zie stemAan) en bij
     rekenen geen memory (zie memoryAan). */
  const opsBalk = (id, instelling, defs) => `<div class="oe-ops" id="${pfx}${id}" data-instelling="${instelling}">${defs.map(([v, teken, woord]) =>
    `<button class="chip${s.ops.includes(v) ? ' on' : ''}" data-v="${v}" aria-label="${woord}" aria-pressed="${s.ops.includes(v)}">${teken}</button>`).join('')}</div>`;
  /* De ladders van tafels en geld (zie LADDERS): dezelfde ladder met dezelfde
     twee lijnen, en op "tot" wat daarna komt. Bij Zelf kiezen
     de balk "Tafels van" of de vinkjes van geld: daar tikt de ouder precies
     aan welke. */
  const themaLadder = k => {
    const L = LADDERS[k], lr = ladderRijen(s, k);
    const nu = p && ladderNu(p, k), voorbij = nu === 'alles';
    const staart = voorbij ? flRij(' eind hier', ava || '∞', L.eind) : '';
    return ladder(L.id, L.lijn, lr.rijen.map((r, i) => ({ v: i + 1, naam: r.naam, vb: flVb(r.vb) })),
      lr.lo + 1, lr.hi + 1, p && !voorbij ? L.idx[nu] + 1 : 0, staart, hierDeel(k), 'daarna alles door elkaar');
  };
  /* Onder Vragen per show hoe een show eruitziet: één icoontje per vraag, in
     de volgorde van themaPlan -- dan hoeft niemand uit te leggen wat "de helft
     sommen" betekent. Alleen als er meer dan één thema aan staat; anders is
     elke vraag hetzelfde. Onder Kiezen/Mix/Typen staat bewust niets: dat een
     vraag met een plaatje (PLAATJE) altijd kiest, ziet een ouder in de show
     zelf, en een regel uitleg erbij was er een te veel. */
  const showMix = themasAan(s).length > 1
    ? `<div class="oe-mix" role="img" aria-label="Een show: ${themaPlan(s, s.perLevel).map(k => THEMA[k].naam.toLowerCase()).join(', ')}">${themaPlan(s, s.perLevel).map(k => themaIcoon(k, 20)).join('')}</div>` : '';
  const rijenKies = k => { const L = LADDERS[k];
    return kiesHtml(`set-kies${k}`, L.kies, L.pad.map(r => ({ v: r.id, naam: r.naam, vb: L.vb(r) })), s[L.kies] || []); };
  const tafelsVan = `${lbl('Tafels van')}
      <div class="oe-tafels" id="${pfx}set-tables" data-instelling="tables">${[1,2,3,4,5,6,7,8,9,10].map(v => chip(v, v, s.tables.includes(v))).join('')}</div>`;
  return [themaAan(s, 'rekenen') && {
    kaart: 'rekenen', kop: 'Rekenen', ico: 'rekenen', html: `${opsBalk('set-ops', 'ops', opDefs.slice(0, 2))}${vrij
      ? kiesHtml('set-kies', 'kies', kiesLijst, (s.kies || []))
      : ladder('set-startstap', 'padVanaf', padRijenLadder, startPos, padR.length, hierPos, eind, hierDeel('rekenen'), 'daarna alles door elkaar')}`
  }, themaAan(s, 'tafels') && {
    kaart: 'tafels', kop: 'Tafels', ico: 'tafels', html: `${opsBalk('set-tafelops', 'tafelOps', opDefs.slice(2))}${vrij ? tafelsVan : themaLadder('tafels')}`
  }, ...PLAATJE.filter(k => themaAan(s, k)).map(k => ({
    kaart: k, kop: THEMA[k].naam, ico: k, html: vrij ? rijenKies(k) : themaLadder(k)
  })), (() => {
    const mode = balk('set-mode', 'mode', [['kies', 'Kiezen'], ['mix', 'Mix'], ['typ', 'Typen']], s.mode);
    return { kaart: 'show', kop: 'Antwoord', html: `${mode}${perShow}${showMix}`,
      regels: [['Antwoord', mode], ['Per show', perLevelBalk]].concat(showMix ? [['Een show', showMix]] : []) };
  })()].filter(Boolean);
}
/* Wat er in de dichte openklapper te lezen staat: een ouder die hem nooit opent
   ziet zo tóch waar haar kind mee begint. */
function oefenSamenvatting(s) {
  if (s.track === 'count') {
    const top = countMaxStage(s);   // klemt al op stageMax én op de cijfers-uit-grens
    return `fase ${s.stage}${top > s.stage ? '–' + top : ''}`
         + ` · hoeveelheden tot ${s.qmax || 10} · ${s.perLevel} ${mv(s.perLevel, 'vraag', 'vragen')}`;
  }
  // dezelfde volgorde en dezelfde tekens als de velden (zie oefenGroups)
  const glyph = { '+': '+', '-': '−', 'x': '×', ':': '÷' };
  const modes = { kies: 'kiezen', typ: 'typen', mix: 'mix' };
  const totRij = s.padTot && padRijen(s).rijen.slice(-1)[0];   // de lijn midden in een blok: zeg de rij
  const tot = (s.ops.includes('+') || s.ops.includes('-')) ? ` · tot ${totRij ? totRij.naam.toLowerCase() : s.max}` : '';
  // de tafels: op het leerpad zegt de ladder welke, bij Zelf kiezen de ouder
  const tafels = themaAan(s, 'tafels') && zelfGekozen(s)
    ? ` · tafels ${s.tables.slice().sort((a, b) => a - b).join(', ')}` : '';
  const rijen = padRijen(s).rijen.filter(r => !r.uit);
  const start = s.padVanaf && rijen.length && padVanafRij(s, rijen) !== rijen[0] && padVanafRij(s, rijen);
  return `${['+', '-', 'x', ':'].filter(o => s.ops.includes(o)).map(o => glyph[o]).join(' ')}${tot}${tafels}${PLAATJE.filter(k => themaAan(s, k)).map(k => ' · ' + THEMA[k].teken).join('')}`
       + ` · ${modes[s.mode] || s.mode}${start ? ` · vanaf ${start.naam.toLowerCase()}` : ''}`
       + ` · ${s.perLevel} ${mv(s.perLevel, 'vraag', 'vragen')}`;
}
/* De modus (tellen of rekenen) staat niet op de pagina van een ster: die wordt
   één keer gekozen, bij het maken van de ster, en daarna nog één keer als de
   tip op de kaart Tellen zegt dat het tijd is om te rekenen. Hij staat in haar
   blad, bij wie ze is (zie wieBladHtml). Onderaan de pagina was hij nog steeds
   het eerste waar een duim op viel na het scrollen. De volgorde van de pagina
   zelf: zie sterPaginaHtml. */
/* DE THEMA'S, als tegels: wat ze oefent (zie THEMAS). Meer tegelijk mag, de
   laatste kan niet uit. Elke tegel is een schakelaar (role=switch), met het
   woord onder het icoontje -- uit is grijs én lichter, niet alleen een andere
   kleur. Gedeeld met het maakformulier (pfx 'ns-'). */
function themaTegels(s, pfx) {
  return `<div class="thema-bar" id="${pfx || ''}set-themas">${THEMAS.map(t => {
    const aan = themaAan(s, t.id);
    return `<button class="chip thema${aan ? ' on' : ''}" data-v="${t.id}" role="switch" aria-checked="${aan}">${themaIcoon(t.id, 30)}<span>${t.naam}</span></button>`;
  }).join('')}</div>`;
}
/* WAT OEFENT ZE, EN HOE? Bovenaan de pagina van een ster twee kaarten met
   alles wat over de show gaat, voor alle thema's samen. De kaarten eronder
   gaan dan alleen nog over hoe ver ze is, per thema.
     Wat  de thema's (themaTegels; alleen bij rekenen -- tellen is één ding)
     Hoe  Niveau, en de regels van de kaart show (zie oefenGroups): antwoord,
          vragen per show en hoe een show eruitziet; bij tellen tonen als en
          memory. Elk op één regel, met het label links, zodat de kaart als
          een lijstje leest.
   Niveau is de manier (zie zelfGekozen):
     Leerpad      het spel schuift zelf door; de ouder zet begin en eind
     Zelf kiezen  precies wat de ouder aanvinkt, om de beurt
   Eerst stond Leerpad | Zelf kiezen onder de thema's in de kaart "Wat oefent
   ze?", maar het is een hoe, geen wat. Er staat geen uitleg onder de twee:
   wat ze betekenen, zegt een melding op het moment dat je wisselt (zie
   set-modus in bindOefenChips). De manier staat niet in oefenGroups, want het
   maakformulier begint altijd op het leerpad -- wie precies wil kiezen, doet
   dat als de ster er is.
   De koppen van deze twee zijn klein en grijs (.kaart-kop.klein): het zijn
   vragen boven een bediening, geen namen van iets. */
function themaKaartHtml(s, p, show) {
  const vrij = zelfGekozen(s);
  const tellen = s.track === 'count';
  const naam = p ? esc(p.name) : 'ze';
  // breed: een balk met lange woorden (Voorwerpen) zakt op een telefoon onder zijn label
  const regel = (label, html, breed) => `<div class="oe-regel${breed ? ' breed' : ''}">${label ? `<span class="oe-regel-lbl">${label}</span>` : ''}${html}</div>`;
  const kleinKop = t => kaartKop(t).replace('class="kaart-kop"', 'class="kaart-kop klein"');
  const modus = `<div class="oe-seg" id="set-modus" data-instelling="modus">${chip('pad', 'Leerpad', !vrij)}${chip('vrij', 'Zelf kiezen', vrij)}</div>`;
  return `${tellen ? '' : `
    <div class="set-card oefen-kaart primary wat-kaart" data-kaart="wat">${p ? stemRijHtml(p) + tot10RijHtml(p) : ''}${kleinKop(`Wat oefent ${naam}?`)}${themaTegels(s, '')}</div>`}
    <div class="set-card oefen-kaart primary modus-kaart" data-kaart="hoe">${tellen && p ? stemRijHtml(p) : ''}${kleinKop(`Hoe oefent ${naam}?`)}${regel('Niveau', modus)}${
      (show ? show.regels : []).map(([l, h, b]) => regel(l, h, b)).join('')}</div>`;
}

/* ---- Beheer: alles wat géén oefeninstelling is ----
   Twee soorten dingen, en het verschil moet te zien zijn:
     - kindgebonden : naam, meisje of jongen, opnieuw beginnen, verwijderen.
                      Die staan in haar blad, onder haar naam in de kop (wieBladHtml).
     - app-breed    : geluid, als app, back-up (exportData schrijft de héle db weg
                      -- alle sterren plus geluid -- en importData vervángt die
                      helemaal). Die staan op het overzicht, onder "Voor alle
                      sterren" (appWideCardsHtml).
   Eerst stonden de twee samen onder één tabblad, met een streepje ertussen. Dat
   streepje hielp niet: de gekozen ster stond erboven, dus las de back-up als de
   hare. Nu staat er boven het app-brede deel geen ster meer.
   Terugzetten bestaat óók als er nog geen enkele ster is, en dat is niet
   theoretisch: een familie met een nieuwe telefoon heeft nul sterren en wil
   juist dán bij "Back-up terugzetten". Daarom staat het overzicht er ook
   zonder sterren, en zet openBackupBlad dan ophalen vooraan.

   HIËRARCHIE IN DE KNOPPEN.
     vol paars  -- de knop die iets maakt en niets kan kwijtmaken (back-up maken;
                   dat is bovendien wat je hier het vaakst komt doen)
     .paper     -- de knoppen die iets vervángen (terugzetten). De bevestiging
                   erachter is ongewijzigd -- dit is de vindbaarheid, niet de
                   beveiliging.
   Overzetten naar een ander toestel staat er als eigen rij naast, niet ín de
   back-up: het is wat een ouder hier het vaakst komt doen, en wie een nieuw
   toestel heeft zoekt niet onder "Back-up" (zie appWideCardsHtml). */
/* Geluid: één rij, de eerste onder de sterren -- het geldt voor het
   hele toestel, niet voor één kind. Dezelfde rij als in "Show stoppen?" (zie
   renderGeluid); de hele rij is de schakelaar. */
function geluidRijHtml() {
  return `
      <button class="gear-item" id="set-sound" role="switch" aria-checked="${db.sound ? 'true' : 'false'}">
        <span class="gi-ico" aria-hidden="true">${db.sound ? '🔊' : '🔇'}</span><span class="gi-label">Geluid</span><span class="gi-state${db.sound ? '' : ' off'}" id="set-sound-state">${db.sound ? 'Aan' : 'Uit'}</span>
      </button>`;
}
/* Wat voor alle sterren geldt, onder de sterren op het overzicht: één glazen kaart met stille
   rijen zonder onderregel, in deze volgorde:

     * Geluid -- de schakelaar.
     * Ander toestel en back-up › -- één rij voor alles wat je sterren buiten
       dit toestel brengt (of terug). Erachter één blad met één paarse knop,
       "Naar ander toestel", en de rest als rijen (openBackupBlad). Het waren
       eerst twee rijen met elk een getekend icoon en een onderregel, en dat
       woog zwaarder dan iets wat een ouder een paar keer per jaar doet. De
       naam zegt wat erachter zit, dus hij heeft geen onderregel nodig; alleen
       een stipje als er lang geen back-up was (backupStandHtml). Zonder
       overzetten (vanaf file://) heet hij gewoon "Back-up".
     * Als app › -- zolang het spel nog in de browser draait. Die opent hetzelfde
       blad als het knopje op de sterrenkeuze (openAppBlad). Hij staat als laatste
       omdat hij verdwijnt zodra het spel geïnstalleerd is: dan schuift er niets.

   Elke rij heeft een emoji als icoon, zoals de rest van de app -- ook de rijen
   in het blad erachter. De getekende iconen (ozIco) staan alleen nog in de
   knoppen en de titels van het overzetten. */
// back‑up met een harde streep (U+2011): op een smalle telefoon breekt de titel
// van het blad anders midden in het woord, als "back-" en "up".
function sterrenRijNaam() { return overzetMag() ? 'Ander toestel en back\u2011up' : 'Back\u2011up'; }
function appWideCardsHtml() {
  const alsApp = !appUitlegNodig() ? '' : `
      <button class="gear-item" id="set-alsapp" type="button">
        <span class="gi-ico" aria-hidden="true">📲</span><span class="gi-label">Als app</span><span class="gi-pijl" aria-hidden="true">›</span>
      </button>`;
  return `
    <div class="set-card geluid-kaart">${opslagRijHtml()}${geluidRijHtml()}
      <button class="gear-item" id="set-backup" type="button">
        <span class="gi-ico" aria-hidden="true">💾</span><span class="gi-label">${sterrenRijNaam()}</span>${backupStandHtml()}<span class="gi-pijl" aria-hidden="true">›</span>
      </button>${alsApp}
    </div>
    ${importInvoerHtml()}`;
}
/* De opslag, alleen als die het niet doet (zie opslagWerkt): de eerste rij van
   de toestelkaart, om te lezen, in de vorm van de stemrij op haar pagina. Het is
   een instelling van de browser en niet van het spel, dus het enige wat het spel
   kan doen is het zeggen -- en zeggen dat een back-up hier dan het vangnet is. */
function opslagRijHtml() {
  if (opslagWerkt()) return '';
  return `
      <div class="gear-item opslag-rij"><span class="gi-ico" aria-hidden="true">⚠️</span>`
    + '<span class="gi-label">Dit toestel bewaart niets<span class="gi-sub">De browser laat het spel niets opslaan:'
    + ' de sterren zijn weg als het dichtgaat. Sta opslaan toe voor deze site in de instellingen van de browser.</span></span></div>';
}
/* Wanneer de laatste back-up was. Amber zolang er nooit een was of de laatste
   langer dan vier weken geleden is -- vier weken spelen is te veel om kwijt te
   raken; grijs daarna. Alleen hier, in het ouderdeel: een kind krijgt hier nooit
   een melding over te zien. */
const BACKUP_OUD_DAGEN = 28;
function backupDagen(nu) { return dagenGeleden(db.backupAt, nu); }
function dagenGeleden(wanneer, nu) {
  const t = wanneer ? Date.parse(wanneer) : NaN;
  return isNaN(t) ? null : Math.max(0, Math.floor(((nu || Date.now()) - t) / 86400000));
}
function backupOud(nu) {
  const dagen = backupDagen(nu);
  return dagen === null || dagen > BACKUP_OUD_DAGEN;
}
function backupWanneer(nu) { return dagenTekst(backupDagen(nu)); }
function dagenTekst(dagen) {
  return dagen === null ? 'Nog nooit gemaakt'
    : dagen === 0 ? 'Vandaag'
    : dagen === 1 ? 'Gisteren'
    : dagen < 14 ? `${dagen} dagen geleden`
    : dagen < 60 ? `${Math.floor(dagen / 7)} weken geleden`
    : `${Math.floor(dagen / 30)} maanden geleden`;
}
// Het stipje op de rij: alleen als er nooit een back-up was, of lang geleden. De
// datum zelf staat in het blad erachter (backupBladStandHtml). Het lege vak blijft
// staan, zodat exportData het ter plekke kan vervangen.
function backupStandHtml(nu) {
  // zonder sterren is er niets om kwijt te raken, dus ook geen amberen stip
  const oud = profileKeys().length > 0 && backupOud(nu);
  return `<span class="backup-stip${oud ? ' oud' : ''}" id="set-backup-stand">`
    + (oud ? '<span class="gi-dot" role="img" aria-label="Al lang geen back-up"></span>' : '') + '</span>';
}
// Het verborgen bestandsveld achter "terugzetten". Eén keer per paneel, en in
// beide panelen (met en zonder sterren) onder hetzelfde id -- bindSettings bindt
// het op dat id, en er staat er nooit meer dan één tegelijk.
function importInvoerHtml() {
  return `<input type="file" id="set-import-file" accept="application/json,.json" style="display:none">`;
}
/* De weg naar over/: de pagina die in een halve minuut zegt wat dit spel is,
   met het filmpje erop. Voor de ouder die het aan iemand anders wil laten zien --
   daarom staat hij hier en niet in het spel: een kind komt er zo nooit per
   ongeluk. Hij staat onderaan het overzicht, waar ⚙️ opent (ook zonder
   sterren). Eerder stond hij als allerlaatste
   onder ⋯, twee schermen diep achter de back-up, en dan vond geen ouder hem;
   daarna onder Voortgang, toen ⚙️ daar nog opende.

   EEN EIGEN KAARTJE, MET GEWONE RIJEN. Het zijn geen instellingen maar
   verwijzingen, dus ze staan niet ín de toestelkaart maar in een kaart
   eronder -- zonder eigen kopje: de twee rijen zeggen zelf waar ze over gaan.
   Wel in dezelfde rijen als erboven (icoon, woord, ›): als twee losse witte
   links onder de kaart zagen ze er niet uit als iets van het ouderdeel. Delen
   heet "Rekensterren delen" en niet "Deel de link": je sterren gaan ook met een
   link naar een ander toestel, en dan las het als hetzelfde. Het filmpje zit niet in de app zelf; het wordt pas
   opgehaald als iemand op afspelen tikt (en sw.js bewaart het niet).

   De link opent in hetzelfde venster, niet met target="_blank": over/ valt
   binnen de scope van het manifest, dus in de geïnstalleerde app blijft hij in
   de app. Een nieuw venster kan een app niet openen -- dat gaf hem aan de
   browser, en dan leek het alsof je uit de app gegooid werd. Terug gaat met
   "Terug naar het spel" bovenaan de pagina (of de terugknop van Android).
   Zonder net blijft hij hier: over/ staat met opzet niet in de voorraad, en in
   een schermvullende app op een iPhone is er geen terugknop -- je zou vastzitten
   op een foutpagina van de browser.

   Terug van over/ is history.back() (zie het scriptje daar): de browser zet je
   dan terug waar je was, zonder het spel opnieuw te laden. Gooit hij de pagina
   intussen toch weg, dan laadt hij hem opnieuw op hetzelfde adres -- en daarom
   zet naarOver vanuit Voor ouders #ouders op dat adres, zodat ook die weg in
   Voor ouders uitkomt (ouderLinkLees). De ?van= op de link zegt over/ dat je
   uit het spel komt: dan staat daar "← Terug" en niet "Speel meteen". */
const OVER_URL = 'https://www.rekensterren.be/over/';
/* ALLE RIJEN ÉÉN VORM. Elke rij is een korte zin zonder vraagteken, en elk
   icoon is iets anders: een vraag tussen twee zinnen las als een rommeltje, en
   💌 (delen) en ✉️ (mailen) onder elkaar waren twee keer dezelfde envelop. Daarom
   ⭐ voor het spel zelf en 💬 voor iets zeggen. Een regel met © of de versie
   eronder wilde Max niet: de versie gaat mee in de mail, waar hij nodig is. */
function overKaartHtml() {
  return `
    <div class="set-card geluid-kaart over-kaart">
      <a class="gear-item" id="set-over" href="over/index.html?van=ouders">
        <span class="gi-ico" aria-hidden="true">⭐</span><span class="gi-label">Over Rekensterren</span><span class="gi-pijl" aria-hidden="true">›</span>
      </a>
      <button class="gear-item" id="set-deel" type="button">
        <span class="gi-ico" aria-hidden="true">💌</span><span class="gi-label">Rekensterren delen</span><span class="gi-pijl" aria-hidden="true">›</span>
      </button>
      <a class="gear-item" id="set-mail" href="${mailAdres()}">
        <span class="gi-ico" aria-hidden="true">💬</span><span class="gi-label">Idee of foutje melden</span><span class="gi-pijl" aria-hidden="true">›</span>
      </a>
      <a class="gear-item" id="set-privacy" href="over/privacy.html?van=ouders">
        <span class="gi-ico" aria-hidden="true">🔒</span><span class="gi-label">Privacy</span><span class="gi-pijl" aria-hidden="true">›</span>
      </a>
    </div>`;
}
/* Een idee of foutje: gewoon een mail, met de mail-app van het toestel. Geen
   formulier (dat vraagt een server) en niets in het spel zelf, waar kinderen
   tikken -- alleen hier, in het ouderdeel. Onderaan de mail staat al wat een
   foutje terugvindbaar maakt: dezelfde versie als de foutmelder (zie
   src/05-foutmelder.js en docs/FOUTEN.md), het soort browser, app of niet, en
   telefoon of tablet. Geen naam, geen sterren, niets van het kind -- en de ouder
   ziet die regel staan en kan hem weghalen. Een gewone link en geen
   location.href: zo opent iOS de mail ook vanuit de geïnstalleerde app, en de
   pagina zelf blijft staan. */
const MAIL_ADRES = 'maxmakes.app@gmail.com';
function mailAdres() {
  let toestel = '';
  try { toestel = Math.min(screen.width, screen.height) < 600 ? 'telefoon' : 'tablet'; } catch (e) { /* geen scherm */ }
  let soort = '';
  try { soort = beginschermSoort(); } catch (e) { /* geen navigator */ }
  const voet = [foutVersie(), soort, speeltAlsApp() ? 'app' : 'browser', toestel].filter(Boolean).join(' · ');
  return 'mailto:' + MAIL_ADRES + '?subject=' + encodeURIComponent('Rekensterren')
    + '&body=' + encodeURIComponent('\n\n\n-- \n' + voet);
}
// Naar over/: eerst bewaren (we verlaten de pagina), en zonder net niet weg.
// Drie ingangen met dezelfde handler: de rijen onder het overzicht (set-over en
// set-privacy, naar over/privacy.html) en de stille regel op het lege beginscherm
// (over-hint, in de markup van index.html).
function naarOver(e) {
  if (navigator.onLine === false) {
    e.preventDefault();
    showToast('📶 Geen internet');
    return;
  }
  save();
  // history.state blijft staan: dat is de wacht van de terugknop (= Terug)
  if (e.currentTarget && /^set-(over|privacy)$/.test(e.currentTarget.id)) {
    try { history.replaceState(history.state, '', location.href.split('#')[0] + '#ouders'); } catch (e2) { /* dan het beginscherm */ }
  }
}
/* #ouders: het spel opent meteen in Voor ouders. Zo komt Terug van over/ daar
   uit, ook als de browser het spel intussen weggooide (zie hierboven). Het hekje
   gaat er meteen weer af, net als bij een ophaallink: een herlaad later hoort op
   het beginscherm te beginnen. Kwam de pagina gewoon uit de voorraad terug
   (pageshow met persisted), dan staat Voor ouders er al -- alleen het hekje weg. */
function ouderLinkLees() {
  if (location.hash !== '#ouders') return false;
  try { history.replaceState(history.state, '', location.href.split('#')[0]); } catch (e) { /* laat staan */ }
  return true;
}
addEventListener('pageshow', e => { if (e.persisted) ouderLinkLees(); });
// Delen: eerst het deelmenu van het toestel, anders de link naar het klembord,
// en lukt ook dat niet, dan staat hij in de melding zodat je hem kunt overtikken.
function deelOver() {
  const melding = t => showToast(t);
  if (navigator.share) {
    navigator.share({ title: 'Rekensterren', text: 'Rekenen en tellen als een show, voor kinderen van 5 tot 8.', url: OVER_URL })
      .catch(() => {});   // wegtikken is geen fout
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(OVER_URL)
      .then(() => melding('✓ Link gekopieerd'), () => melding(esc(OVER_URL)));
    return;
  }
  melding(esc(OVER_URL));
}
/* = Onomkeerbaar: één vraag, één vorm =========================================
   Alles wat sterren weggooit (voortgang wissen, een ster verwijderen, een
   back-up terugzetten over wat er staat) vraagt het hier, en nergens anders.
   Ze schreven hun venster eerst elk met de hand, en liepen daardoor uiteen: een
   andere titel, Weg/Blijft in het ene en een lap tekst in het andere, trofeeën
   die in de ene lijst wel en in de andere niet stonden, en geen woord over de
   back-up. De keuring houdt het zo (kern zaak ZG): showConfirm wordt alleen
   hiervandaan aangeroepen.
     titel   wat er gebeurt, als vraag ("Lotte verwijderen?") -- tekst, geen html
     weg     wat er verdwijnt (html: namen dus door esc)
     komt    wat ervoor in de plaats komt (html); leeg laat de regel weg
     blijft  wat er blijft; leeg laat de regel weg
     ja      het woord op de rode knop
     nee     optioneel: waar "Nee, terug" heen gaat (anders: venster dicht)
     doe     doet het, en geeft { melding, terug } terug: de melding onderaan en
             hoe het teruggedraaid wordt (zie meldMetTerug)
   Staat er geen recente back-up (backupOud), dan staat er een amberen regel
   onder, met "Eerst maken": dat maakt hem meteen, zonder de vraag te verlaten. */
function gevaarVraag({ titel, weg, komt, blijft, ja, nee, doe }) {
  showConfirm(titel, '', ja, () => {
    const { melding, terug } = doe();
    if (melding) meldMetTerug(melding, terug);   // geen melding: het ging niet door
  });
  $('confirm-body').innerHTML = `<div class="gv-lijst"><div><b>Weg:</b> ${weg}</div>`
    + (komt ? `<div><b>Komt:</b> ${komt}</div>` : '')
    + (blijft ? `<div><b>Blijft:</b> ${blijft}</div>` : '') + '</div>'
    + (profileKeys().length && backupOud() ? `<button class="gv-backup" id="gv-backup" type="button">`
      + `<span aria-hidden="true">🗄️</span><span class="gv-wanneer">${backupDagen() === null ? 'Geen back-up' : `Back-up ${backupWanneer().replace(' geleden', '')} oud`}</span>`
      + '<b>Eerst maken ›</b></button>' : '');
  const bk = $('gv-backup');
  if (bk) bk.onclick = () => {
    sndClick();
    exportData();
    bk.outerHTML = '<div class="gv-backup klaar"><span aria-hidden="true">✓</span><span class="gv-wanneer">Back-up gemaakt</span></div>';
  };
  if (nee) $('confirm-no').onclick = nee;
}
/* De melding na iets onomkeerbaars, met "↶ Terug" erin. Onderaan, en niet op
   de gewone plek bovenin: daar viel hij over de tabs of over de rij van de ster
   die er nog staat. TERUG_DUUR lang; daarna is het echt weg. terug() zet alleen
   de gegevens terug -- opslaan en opnieuw tekenen gebeurt hier, voor elk scherm
   waar je dan toevallig staat. */
const TERUG_DUUR = 6000;
function meldMetTerug(melding, terug) {
  showToast(`${melding}<button class="toast-terug" type="button">↶ Terug</button>`, null, null, null, TERUG_DUUR);
  const t = $('toast');
  t.classList.add('onder', 'met-knop');
  t.querySelector('.toast-terug').onclick = () => {
    sndClick();
    hideToast();
    terug();
    save();
    if ($('screen-settings').classList.contains('active')) { renderSettings(); settingsToTop(); }
    renderProfiles();
  };
}
// "Sem", "Sem en Noor", "Sem, Noor en Lina"
function opsomming(woorden) {
  return woorden.length < 2 ? woorden.join('') : woorden.slice(0, -1).join(', ') + ' en ' + woorden[woorden.length - 1];
}
/* HET BLAD VAN ÉÉN STER -- een tik op haar naam in de kop (zie renderWie).
   Wie ze is (meisje of jongen, de naam) en, onder een lijn, de twee onomkeerbare
   dingen. Hier stond eerst een derde tabblad "✏️" naast de tabbladen die er toen waren;
   maar haar pagina zegt hoe het gaat en wat ze oefent, en dit doe je zelden. Haar
   naam aantikken om hem te veranderen is een gebaar dat een ouder al kent.
   "Hoe speelt ze?" (tellen of rekenen) staat hier ook, met dezelfde twee
   helften als op het maakformulier: net als meisje of jongen kies je het één
   keer en verander je het zelden. Wisselen kost niets -- elke modus houdt zijn
   eigen instellingen -- dus er komt geen "weet je het zeker" tussen.
   Het blad staat in het gewone bevestigingsvenster, net als het blad "als app".
   Onderaan, onder een lijn, de twee onomkeerbare dingen als rijen. Ze zeggen
   allebei wat er blíjft ("Alles op nul, Lotte blijft" tegen "Weg van dit
   toestel"): dat is precies het verschil tussen de twee. Een tik vervangt het
   blad door één vraag (gevaarVraag); "Nee, terug" brengt je terug in haar blad. */
function wieBladHtml(p) {
  return `<div class="settings-sheet wie-blad">
    <div class="wb-pop" aria-hidden="true">${avatarSVG(p, 64)}</div>
    <div class="chip-row mode-row" id="set-base" role="group" aria-label="Meisje of jongen">${BASE_CHOICES.map(b =>
      `<button class="chip gestapeld${baseOf(p) === b.id ? ' on' : ''}" data-v="${b.id}">`
      + `<span class="mc-ico" aria-hidden="true">${b.emoji}</span><span class="mc-label">${b.name}</span></button>`).join('')}</div>
    <div class="name-edit-wrap"><input type="text" id="set-name" aria-label="Naam" value="${esc(p.name)}" maxlength="12" enterkeyhint="done"><span class="name-edit-ico" aria-hidden="true">✏️</span></div>
    <div class="set-field wb-modus"><div class="lbl">Hoe speelt <span class="set-naam">${esc(p.name)}</span>?</div>
      <div class="chip-row mode-row" id="set-track" role="group" aria-label="Tellen of rekenen">${[['count', 'Leren tellen'], ['math', 'Rekenen']].map(([v, woord]) =>
        `<button class="chip gestapeld${(p.settings.track === 'count') === (v === 'count') ? ' on' : ''}" data-v="${v}">`
        + `<span class="mc-ico" aria-hidden="true">${spoorIcoon(v, 30)}</span><span class="mc-label">${woord}</span></button>`).join('')}</div></div>
    <!-- twee rijen in rode letters: ze zeggen wat er gebeurt en openen elk één
         vraag (gevaarVraag). Geen openklapper meer ervoor -- die herhaalde
         dezelfde uitleg als de vraag erachter, en klapte het blad open tot de knop
         op een smalle telefoon onder de rand viel. -->
    <div class="wb-gevaar">
      <button class="gear-item" id="set-reset" type="button"><span class="gi-ico" aria-hidden="true">🔄</span>`
        + `<span class="gi-label">Voortgang wissen<span class="gi-sub">Alles op nul, <span class="set-naam">${esc(p.name)}</span> blijft</span></span>`
        + `<span class="gi-pijl" aria-hidden="true">›</span></button>
      <button class="gear-item" id="set-delete" type="button"><span class="gi-ico" aria-hidden="true">🗑️</span>`
        + `<span class="gi-label"><span class="set-naam">${esc(p.name)}</span> verwijderen<span class="gi-sub">Weg van dit toestel</span></span>`
        + `<span class="gi-pijl" aria-hidden="true">›</span></button>
    </div>
  </div>`;
}
function openWieBlad() {
  const p = setKey && db.profiles[setKey];
  if (!p) return;
  $('confirm-title').textContent = '';
  $('confirm-body').innerHTML = wieBladHtml(p);
  $('confirm-actions').innerHTML = klaarKnop('wie-klaar');
  $('wie-klaar').onclick = closeConfirmModal;
  bindWie(p);
  $('confirm-modal').classList.add('open');
  syncBackGuard();
}
/* Het overzicht: waar ⚙️ opent. Bovenaan elke ster als één rij, met wat ze
   oefent, en een gouden stip alleen bij wie er iets te doen is -- wie
   alleen even wil kijken, ziet het hier al voor alle kinderen tegelijk. Een tik
   opent haar pagina. "Nieuwe ster" is de laatste rij, met dezelfde gestreepte
   cirkel als de "+"-tegel op de sterrenkeuze; bij zes sterren is er geen plek
   meer, en dan staat hij er niet (openNewStar weigert dan toch).
   Daaronder, in glas, wat voor het hele toestel geldt, en de over-kaart: geen
   kopje, de kleur zegt al dat dit de rest is (zie #set-sterren ~ .geluid-kaart). */
function overzichtHtml() {
  const rij = key => {
    const p = db.profiles[key];
    /* Naast haar naam: wát ze oefent, als kleine grijze icoontjes van de tegels
       op haar pagina (bij tellen de stippen, telIcoon), op dezelfde regel -- de naam voorop,
       zodat de rij laag blijft en de naam leidt. Hier stond haar stap met "Stap 3 van 5" en
       een label ("Net begonnen", "Past goed" ...) bij elk kind: het label was
       meestal grijs en voor iedereen hetzelfde, en "Stap 3 van 5" telde iets
       wat je hier niet zag. Waar ze staat, en hoe ver, ziet een ouder op haar
       pagina, in haar rij die volloopt.
       Als de ouder iets kan doen (vgStand 'meer') staat er een gouden stip
       rechts, vlak voor de ›: altijd op dezelfde plek, zodat niets in de rij
       verschuift, en naast de tik die je erheen brengt. Op haar pagina is het
       dezelfde goudkleur, als knop in haar rij (kaartTip). Een label met
       tekst was hier te veel: het staat er juist omdat het er anders niet staat. */
    const iconen = p.settings.track === 'count'
      ? telIcoon(18)
      : themasAan(p.settings).map(k => themaIcoon(k, 18)).join('');
    return `<button class="ster-rij" type="button" data-key="${key}">`
      + `<span class="who-portrait" aria-hidden="true">${avatarSVG(p, 90)}</span>`
      + `<span class="sr-tekst"><b>${esc(p.name)}</b>`
      + `<span class="sr-themas" aria-label="Oefent ${p.settings.track === 'count' ? 'tellen' : themasAan(p.settings).map(k => THEMA[k].naam.toLowerCase()).join(', ')}">${iconen}</span></span>`
      + (klaarVoorMeer(p) ? '<span class="sr-stip" role="img" aria-label="Klaar voor meer"></span>' : '')
      + `<span class="sr-pijl" aria-hidden="true">›</span></button>`;
  };
  const nieuw = profileKeys().length < MAX_PROFILES
    ? `<button class="ster-rij sr-nieuw" type="button" id="set-newstar"><span class="sr-plus" aria-hidden="true">＋</span><span class="sr-tekst"><b>Nieuwe ster</b></span></button>`
    : '';
  return `<div class="settings-panel">
    <div class="set-card ster-lijst" id="set-sterren">${profileKeys().map(rij).join('')}${nieuw}</div>
    ${appWideCardsHtml()}${overKaartHtml()}
  </div>`;
}

// Feedback wanneer een meerkeuze-chip niet uit mag (de laatste blijft altijd aan).
function blockedMinOne(el) {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  showToast('Minstens 1', null, null, null, 1500);
}
// gewone instellingen slaan meteen op -- geen aparte "Opslaan"-knop nodig,
// alleen een kort, subtiel pilletje in de kop dat het bevestigt
// Bij een wissel van onderdeel bovenaan beginnen: van een lang paneel naar een
// kort paneel landde je anders halverwege. Twee keer, want de nieuwe inhoud staat
// er pas na de hertekening.
function settingsToTop() {
  const el = $('screen-settings');
  if (!el) return;
  el.scrollTop = 0;
  requestAnimationFrame(() => { el.scrollTop = 0; });
  ouderScroll();          // bovenaan = de doorschijnende plaat
}
/* De plaat van de kop van het ouderdeel wordt dekkend zodra er kaarten onderdoor
   schuiven (zie #screen-settings.gescrold in het stijlblad); van maat verandert
   hij niet. Dezelfde drempel van 4px als in de trofeeënkast (kastScroll) -- op 0
   wisselt hij bij het minste duimtrilletje heen en weer -- en dezelfde rAF-rem,
   want scroll vuurt vaker dan er beeldjes zijn. */
function ouderScroll() { rafKlem(ouderGescrold); }
function ouderGescrold() { gescrold($('screen-settings')); }
/* Elke keuze in het ouderdeel wordt meteen bewaard; er is geen Opslaan-knop.
   Hier flitste eerst na elke tik een groen "✓ Opgeslagen" rechtsboven. Dat is
   weg: de keuze die oplicht ís de bevestiging (zoals in de instellingen van een
   telefoon), en de rechterkop is nu van ▶.

   ▶ rechtsboven: meteen spelen als het kind dat je net bekeek. Het spiegelbeeld
   van ← linksboven, dat terug naar het keuzescherm gaat -- waar je dan dat kind
   weer moest opzoeken en aantikken. Dit is precies die tik (selectProfile),
   zonder de omweg. Goud, want goud is spelen. */
function speelAlsGekozen() {
  if (!setKey || !db.profiles[setKey]) return;
  save();
  selectProfile(setKey);
}
function speelAlsKnop(p) {
  const b = $('speel-als');
  if (!b) return;
  b.hidden = $('cijfers-knop').hidden = !p;   // de cijfers staan ernaast, en alleen op haar pagina (zie openCijfers)
  if (!p) return;
  b.setAttribute('aria-label', 'Speel als ' + p.name);
  b.title = 'Speel als ' + p.name;
}
/* De kop van één ster: haar portret en haar naam, tussen ← en ▶ in. Hier stond
   eerst een scrollende rij met álle sterren plus een "+", om van kind te
   wisselen zonder terug te gaan. Dat wisselen doet nu het overzicht, één ← terug,
   en de kop zegt nog maar één ding: over wie dit gaat.
   Portret, naam en ✏️ zijn samen één knop (#settings-wie, een pil): een tik
   opent haar blad (openWieBlad). Groot genoeg om te raken, en "tik op de naam om
   hem te veranderen" hoeft niemand uitgelegd te worden.
   renderSettings loopt bij élke tik op een schakelaar of chip; de pop wordt
   alleen opnieuw getekend als er iets aan veranderde (zelfde reden als vroeger
   bij de rij: op een trage tablet was dat het dure deel). */
let lastWieHtml = null;
function renderWie(p) {
  const html = `<span class="who-portrait" aria-hidden="true">${avatarSVG(p, 65)}</span>`
    + `<span class="wie-naam">${esc(p.name)}</span><span class="wie-pen" aria-hidden="true">✏️</span>`;
  if (html === lastWieHtml && $('settings-wie').childElementCount) return;
  lastWieHtml = html;
  $('settings-wie').innerHTML = html;
  $('settings-wie').setAttribute('aria-label', p.name + ' aanpassen');
}

function renderSettings() {
  // De selectie kan naar een verdwenen ster wijzen (net verwijderd, of een import
  // met andere sleutels): dan terug naar het overzicht.
  if (setKey && !db.profiles[setKey]) setKey = null;
  const p = setKey ? db.profiles[setKey] : null;
  // Op het overzicht (en zonder sterren) is er geen "wie"; dan staat de titel
  // er, zonder ▶.
  $('screen-settings').classList.toggle('met-ster', !!p);
  $('settings-wie').style.display = p ? '' : 'none';
  speelAlsKnop(p);
  if (!p) {
    lastWieHtml = null;
    $('settings-wie').innerHTML = '';
    /* Eén overzicht, ook zonder sterren. Er was een aparte lege pagina, en die
       liep op alles achter: witte kaarten, drie knoppen in drie stijlen, een
       eigen uitlegkaart voor het beginscherm en nog eens "Al gespeeld op een
       ander toestel?". Nu staat er gewoon het overzicht met alleen "＋ Nieuwe
       ster" in de witte kaart; sterren terughalen zit waar het altijd zit, in
       💾 Ander toestel en back-up (openBackupBlad weet dat er niets te bewaren
       valt). Eén bron, dus kan de lege versie niet meer afdrijven. */
    $('settings-body').innerHTML = overzichtHtml();
    bindSettings(null, null);
    return;
  }
  renderWie(p);
  const s = p.settings;
  $('settings-body').innerHTML = sterPaginaHtml(p, s);
  // hoe hoog de donkere kop is: daaronder blijft de kop van een open kaart staan (.thema-kaart.open)
  const kop = $('screen-settings').querySelector('.hub-sticky');
  if (kop && setOpen) $('screen-settings').style.setProperty('--ouder-kop', kop.offsetHeight + 'px');
  bindSettings(p, s);
}

/* Elk onderdeel toont maar een déél van de bedieningen, dus alles wordt alleen
   gebonden als het er ook echt staat. Vijf regels deden dat hiervoor niet
   ($('set-name') e.d. zonder controle) -- die wierpen meteen een TypeError zodra
   een paneel ze niet bevat, waarna de rest van de bindingen stilletjes wegviel. */
/* De bediening bij oefenGroups, gedeeld door het ouderdeel en het maakformulier.

   p mag null zijn: bij het maken bestáát er nog geen ster om countTrack op bij
   te stellen (defaultProfile leidt die straks zelf af uit opts.stage).
   done(id) is wat er ná een geslaagde wijziging moet gebeuren -- opslaan +
   hertekenen in het ouderdeel, alleen hertekenen op het maakformulier -- en
   krijgt de groep mee, zodat de aanroeper kan zien wát er veranderde.
   Een handler die de wijziging wéigert geeft false terug; dan volgt er geen
   done() (de "kies er minstens 1"-schud sloeg het opslaan hiervoor ook over). */
/* De lijnen van de ladder glijden naar hun nieuwe plek. Na een tik wordt het
   paneel opnieuw opgebouwd, dus de oude lijn bestaat dan niet meer: vóór de tik
   onthouden we waar elke lijn stond (ten opzichte van de ladder, want de
   stappen zelf bewegen niet -- zie oefenGroups), en na de opbouw laten we de
   nieuwe lijn van daar naar zijn plek schuiven. */
let lijnGlij = null;
const lijnKant = l => l.classList.contains('boven') ? 'vanaf' : 'tot';
function lijnPlekken(ladder) {
  const top = ladder.getBoundingClientRect().top, plek = {};
  // op kant en niet op woord: "tot" kan "tot 20" heten, en dan glijdt hij nog steeds
  ladder.querySelectorAll('.fl-lijn').forEach(l => { plek[lijnKant(l)] = l.getBoundingClientRect().top - top; });
  return plek;
}
/* Welke lijn verhuist een tik op rij v, met "vanaf" op lo en "tot" op hi?
   Eén regel voor beide ladders (tellen en rekenen), zodat ze hetzelfde doen:
   boven de band "vanaf", eronder "tot", erbinnen de dichtste (even ver: "tot"),
   en op de rij van "vanaf" zelf "tot" -- dan wordt de band die ene rij, waar
   die tik anders niets deed. Geeft 'vanaf' of 'tot'. */
function dichtsteLijn(v, lo, hi) {
  return v < lo || (v > lo && v <= hi && v - lo < hi - v) ? 'vanaf' : 'tot';
}
function bindOefenChips(s, p, pfx, done) {
  const bind = (id, fn) => {
    const el = $((pfx || '') + id);
    if (el) el.querySelectorAll('.chip').forEach(c => c.onclick = () => {
      if (el.classList.contains('naad')) lijnGlij = { id: el.id, plek: lijnPlekken(el) };
      if (fn(c) !== false) done(id);
    });
  };
  const glij = lijnGlij && $(lijnGlij.id);
  if (glij && !motionOff()) {
    const nu = lijnPlekken(glij);
    glij.querySelectorAll('.fl-lijn').forEach(l => {
      const d = lijnGlij.plek[lijnKant(l)] - nu[lijnKant(l)];
      if (!d) return;
      l.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }],
        { duration: 160, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    });
  }
  if (glij) lijnGlij = null;
  // meerkeuze-chips (aan/uit) -- de laatst overgebleven mag niet uit (er moet altijd
  // iets geoefend worden); dat blokkeren gebeurde eerst stilletjes, nu met een
  // duidelijke schud + tekstje zodat het niet als "kapot" aanvoelt
  // + − en × ÷: de laatste van een thema blijft aan (een thema uitzetten gaat bovenaan)
  const opTik = c => {
    const v = c.dataset.v, eigen = THEMAS.find(t => t.ops && t.ops.includes(v)).ops;
    if (s.ops.includes(v)) {
      if (s.ops.filter(o => eigen.includes(o)).length > 1) s.ops = s.ops.filter(o => o !== v);
      else return blockedMinOne(c), false;
    } else s.ops.push(v);
  };
  bind('set-ops', opTik);
  bind('set-tafelops', opTik);
  // de thema's (zie themaZet): het laatste blijft aan
  bind('set-themas', c => {
    if (!themaZet(s, c.dataset.v, !themaAan(s, c.dataset.v))) return blockedMinOne(c), false;
    rijenKiesStart(s, p);
  });
  bind('set-tables', c => {
    const v = parseInt(c.dataset.v, 10);
    if (s.tables.includes(v)) {
      if (s.tables.length > 1) s.tables = s.tables.filter(t => t !== v);
      else return blockedMinOne(c), false;
    } else s.tables.push(v);
  });
  // enkelkeuze-chips
  bind('set-mode', c => {
    s.mode = c.dataset.v;
    if (p) s.grensTipBasis = grensDrieSterren(p);   // ook een antwoordstap telt opnieuw
  });
  bind('set-perlevel', c => { s.perLevel = parseInt(c.dataset.v, 10); });
  /* Leerpad of Zelf kiezen (zie themaKaartHtml). Naar Zelf kiezen: is er nog
     niets aangevinkt, dan staat de stap waar ze nu is al aan (kiesStart, of de
     fase van nu), en een toast zegt welke -- zo begint de lijst nooit leeg.
     Wat er al eens aangevinkt was, blijft. Terug naar het leerpad: ze staat
     waar ze stond, want p.pad en countTrack zijn niet aangeraakt. */
  bind('set-modus', c => {
    const vrij = c.dataset.v === 'vrij';
    if (vrij === zelfGekozen(s)) return false;
    if (!vrij) {
      delete s.modus;
      showToast(themasAan(s).length > 1 ? '🧭 Elk thema groeit vanzelf mee' : '🧭 Groeit vanzelf mee');
      return;
    }
    s.modus = 'vrij';
    s.missNum = s.chain3 = true;   // overslaan was iets van het leerpad
    rijenKiesStart(s, p);
    const count = s.track === 'count';
    const had = count ? kiesFasen(s).length : kiesGekozen(s).length;
    let eerste = null;
    if (!had && p) {
      if (count) s.kiesFasen = [countLiveStage(p)];
      else s.kies = kiesStart(p);
      eerste = zelfRijen(s)[0];
    }
    showToast('✋ Alleen wat je aanvinkt', null, eerste ? `✓ ${eerste.naam} · daar was ${esc(p.name)}` : null);
  });
  // Zelf kiezen: een vinkje aan of uit. De laatste blijft aan -- er moet iets te spelen zijn.
  const vink = (lijst, v, geldig) => {
    const aan = lijst.filter(x => geldig.includes(x));
    if (!aan.includes(v)) return aan.concat(v);
    return aan.length > 1 ? aan.filter(x => x !== v) : null;
  };
  bind('set-kies', c => {
    const nu = vink(s.kies || [], c.dataset.v, kiesRijen(s).map(r => r.id));
    if (!nu) return blockedMinOne(c), false;
    s.kies = nu;
  });
  PLAATJE.forEach(k => bind(`set-kies${k}`, c => {
    const L = LADDERS[k], nu = vink(s[L.kies] || [], c.dataset.v, L.pad.map(r => r.id));
    if (!nu) return blockedMinOne(c), false;
    s[L.kies] = nu;
  }));
  bind('set-kiesfasen', c => {
    const nu = vink(s.kiesFasen || [], parseInt(c.dataset.v, 10), Array.from({ length: COUNT_STAGE_MAX }, (_, i) => i + 1));
    if (!nu) return blockedMinOne(c), false;
    s.kiesFasen = nu;
  });
  // telmodus-instellingen
  /* De faseladder: een tik verhuist de dichtstbijzijnde lijn naar die fase.
     Welke lijn dat is zegt dichtsteLijn. Daarna doet het wat de twee losse
     kiezers hiervoor deden: de start tilt het kind mee omhoog, de grens houdt
     het tegen. */
  bind('set-fase', c => {
    const v = parseInt(c.dataset.v, 10);
    const top = COUNT_STAGE_MAX;                       // dezelfde klem als de ladder
    const lo = Math.min(Math.max(1, s.stage || 1), top);
    const hi = Math.min(Math.max(lo, s.stageMax || top), top);
    const vanaf = dichtsteLijn(v, lo, hi) === 'vanaf';
    if (vanaf) {
      s.stage = v;
      if (s.stageMax < v) s.stageMax = v;               // plafond mag niet onder de start
    } else {
      s.stageMax = v;
      if (s.stage > v) s.stage = v;                     // start mag niet boven het plafond
    }
    telPlafondOpnieuw(p);                               // de tip telt opnieuw (zie telTip)
    if (p) {
      if (!p.countTrack) p.countTrack = { stage: s.stage, rung: 0, streak: 0, seen: 0, acc: 0.5 };
      const st = vanaf ? Math.max(p.countTrack.stage, v) : p.countTrack.stage;
      p.countTrack.stage = Math.min(st, countMaxStage(s)); // live-stand binnen bereik
    }
  });
  /* Het leerpad van rekenen (zie oefenGroups): precies zoals de faseladder
     hierboven -- een tik verhuist de lijn die dichtsteLijn zegt naar die rij,
     en een grijze rij eronder haalt "tot" erheen. "tot" is ook de grens van de getallen: padTotOp zet die op het blok
     van de rij (tot 10, 20, 100), met wennen als hij omhoog gaat. Zonder plus en
     min is er geen "tot" en verhuist alleen "vanaf".
     Haar plek op het pad blijft (padNu): "vanaf" tilt haar hoogstens mee omhoog. */
  bind('set-startstap', c => {
    const v = parseInt(c.dataset.v, 10);
    const { rijen, later } = padRijen(s);
    const r = rijen.concat(later)[v - 1];
    if (!r) return false;
    const speel = rijen.filter(x => !x.uit);
    const lo = speel.length ? rijen.indexOf(padVanafRij(s, speel)) + 1 : 1, hi = rijen.length;
    const plusMin = s.ops.includes('+') || s.ops.includes('-');
    if (plusMin && dichtsteLijn(v, lo, hi) === 'tot') {
      const max = s.max;
      s.missNum = s.chain3 = true;   // een oude save die er een oversloeg: "tot" verzetten neemt ze weer mee
      padTotOp(s, r);
      if (p && s.max !== max) s.grensTipBasis = grensDrieSterren(p);   // de tip telt opnieuw (zie grensTip)
      return;
    }
    s.padVanaf = v === 1 ? null : r.id;
  });
  /* De ladders van tafels en geld (zie LADDERS): dezelfde regel als de twee
     ladders hierboven. "vanaf" tilt haar hoogstens mee omhoog (ladderNu), en
     de twee lijnen kunnen elkaar niet kruisen. */
  Object.entries(LADDERS).forEach(([k, L]) => bind(L.id, c => {
    const v = parseInt(c.dataset.v, 10);
    if (!L.pad[v - 1]) return false;
    const { lo, hi } = ladderRijen(s, k);
    const l = s[L.lijn] = { ...s[L.lijn] };
    const id = (i, rand) => i === rand ? null : L.pad[i].id;
    if (dichtsteLijn(v, lo + 1, hi + 1) === 'vanaf') {
      l.vanaf = id(v - 1, 0);
      if (v - 1 > hi) l.tot = id(v - 1, L.pad.length - 1);
    } else {
      l.tot = id(v - 1, L.pad.length - 1);
      if (v - 1 < lo) l.vanaf = id(v - 1, 0);
    }
  }));
  bind('set-qmax', c => { s.qmax = parseInt(c.dataset.v, 10); telPlafondOpnieuw(p); });
  bind('set-memory', c => { s.memory = (c.dataset.v === 'on'); });
  bind('set-repr', c => { s.repr = c.dataset.v; });
}
/* De bediening van haar blad (openWieBlad). Alleen gebonden als het blad open
   gaat, en opnieuw na elke hertekening ervan. */
function bindWie(p) {
  const on = (id, ev, fn) => { const el = $(id); if (el) el[ev] = fn; };
  on('set-name', 'oninput', e => {
    p.name = e.target.value.trim() || p.name;
    save();
    // de naam staat ook in de kop: die meteen laten meelopen, zonder hertekenen
    // (dat zou de focus uit het invulveld halen)
    const lbl = $('settings-wie').querySelector('.wie-naam');
    if (lbl) lbl.textContent = p.name;
    lastWieHtml = null;
    // en in het blad zelf, dat haar ook bij naam noemt (.set-naam)
    document.querySelectorAll('#confirm-body .set-naam').forEach(n => { n.textContent = p.name; });
    // en in wat ▶ rechtsboven voorleest
    speelAlsKnop(p);
  });
  /* Enter betekent "klaar met dit veld", net als op het maakformulier (zie daar):
     het toetsenbord gaat weg en de kaarten eronder zijn weer te zien. Er wordt
     niets verzonden -- de naam is al opgeslagen bij elke aanslag -- dus dit is
     alleen de uitgang die een telefoontoetsenbord zelf aanbiedt en die hier
     eerder in het niets viel. */
  on('set-name', 'onkeydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    e.target.blur();
  });
  on('set-reset', 'onclick', () => {
    sndClick();
    gevaarVraag({
      titel: `Voortgang van ${p.name} wissen?`,
      weg: 'alle diamanten, sterren, trofeeën en spulletjes.',
      blijft: `${esc(p.name)} zelf: naam, figuur, startoutfit en oefeninstellingen.`,
      ja: 'Ja, wissen',
      nee: openWieBlad,                       // nee: terug in haar blad, niet ernaast
      doe: () => {
        // Wissen raakt de voortgang, niet wie ze is en niet hoe ze oefent: haar
        // startoutfit, plek in de rij én álle instellingen gaan mee.
        const dress = p.startDress || p.equipped.dress || 'dress_roze';
        // settings kent geen haar en geen basisfiguur, dus zonder dit werd een
        // bruinharige ster blond en een jongen een meisje
        const opts = { ...p.settings, hair: p.startHair || 'hair_blond', base: p.base };
        const key = setKey;
        const nieuw = db.profiles[key] = defaultProfile(p.name, dress, opts);
        /* De instellingen in hun geheel, en niet alleen wat defaultProfile kent:
           die lijst liep achter bij elk nieuw veld ("Zelf kiezen" en de lijn "tot"
           vielen stil terug). Een kopie, want ↶ Terug zet het oude profiel terug.
           Twee velden zijn voortgang en geen keuze: hoe ver ze gewend is aan een
           grotere grens, en bij hoeveel shows de vorige tip kwam. */
        Object.assign(nieuw.settings, JSON.parse(JSON.stringify(p.settings)));
        delete nieuw.settings.wennen;
        delete nieuw.settings.grensTipBasis;
        db.profiles[key].order = p.order;   // plek in de rij behouden na een reset
        save(); renderSettings();
        // p zelf is niet aangeraakt: er staat een nieuw profiel op haar plek
        return { melding: '✓ Voortgang gewist', terug: () => { db.profiles[key] = p; } };
      },
    });
  });
  /* Meisje of jongen, ook na het maken. Op het maakformulier is dat de enige vraag
     zonder voorkeuze, en een verkeerde tik was daarna nergens meer recht te zetten
     dan door de ster te verwijderen -- met al haar voortgang. Haar en kleren gaan
     mee naar de andere figuur, net als in het voorbeeld van het formulier. */
  /* Tellen of rekenen: wisselen tussen de rekenshow en de lees-vrije telmodus
     (het maakformulier heeft zijn eigen #newstar-track). De themakaarten
     eronder schakelen mee om, en het blad blijft open. */
  const modus = $('set-track');
  if (modus) modus.querySelectorAll('.chip').forEach(c => c.onclick = () => {
    const s = p.settings;
    if (s.track === c.dataset.v) return;
    sndClick();
    s.track = c.dataset.v;
    telPlafondOpnieuw(p);
    if (s.track === 'count' && !p.countTrack) p.countTrack = { stage: s.stage, rung: 0, streak: 0, seen: 0, acc: 0.5 };
    save();
    renderSettings();
    openWieBlad();
  });
  const basis = $('set-base');
  if (basis) basis.querySelectorAll('.chip').forEach(c => c.onclick = () => {
    if (p.base === c.dataset.v) return;
    sndClick();
    p.base = c.dataset.v;
    save();
    renderSettings();      // haar portret in de kop
    openWieBlad();         // en het blad zelf, met de nieuwe figuur en keuze
  });
  on('set-delete', 'onclick', () => {
    sndClick();
    const andere = profileKeys().filter(k => k !== setKey).map(k => esc(db.profiles[k].name));
    gevaarVraag({
      titel: `${p.name} verwijderen?`,
      weg: `${esc(p.name)}, met alle diamanten, sterren, trofeeën en spulletjes.`,
      // de laatste ster: dan blijft er niets, en dat hoeft geen regel te krijgen
      blijft: andere.length ? opsomming(andere) + '.' : '',
      ja: 'Ja, verwijderen',
      nee: openWieBlad,
      doe: () => {
        const key = setKey;
        delete db.profiles[key];
        if (cur === key) cur = null;         // niet met een verdwenen ster verder spelen
        setKey = null;                       // terug naar het overzicht, waar de anderen staan
        save();
        if (profileKeys().length) { renderSettings(); settingsToTop(); }
        else closeSettings();                // laatste ster weg -> terug naar het welkomscherm
        return {
          melding: `✓ ${esc(p.name)} is verwijderd`,
          terug: () => {
            // in die paar tellen kan er een nieuwe ster op haar sleutel gekomen zijn
            const k = db.profiles[key] ? nextProfileKey() : key;
            db.profiles[k] = p;
            // stond Voor ouders nog open, dan weer op haar pagina, waar het begon
            if ($('screen-settings').classList.contains('active')) setKey = k;
          },
        };
      },
    });
  });
}
function bindSettings(p, s) {
  const bind = (id, fn) => { const el = $(id); if (el) el.querySelectorAll('.chip').forEach(c => c.onclick = () => fn(c)); };
  const on = (id, ev, fn) => { const el = $(id); if (el) el[ev] = fn; };
  /* "Tot 100 ↓", "Erbij" en zo in haar rij (zie kaartTip): de stap meteen, en een
     melding met ↶ Terug (meldMetTerug). Terug zet haar instellingen en haar
     plek op het pad terug zoals ze vóór de tik waren -- een tik die
     naarRekenen doet, raakt die allebei. */
  const metTerug = (melding, doe) => {
    sndClick();
    const voor = JSON.stringify({ settings: p.settings, pad: p.pad, countTrack: p.countTrack });
    doe();
    save();
    renderSettings();
    meldMetTerug(melding, () => { Object.assign(p, JSON.parse(voor)); });
  };
  // rekenen (zie grensTip): eerst het antwoorden, dan de getallen
  on('grens-tip-ja', 'onclick', e => {
    const d = e.currentTarget.dataset;
    metTerug(d.soort === 'grens' ? `↑ Nu tot ${d.v}` : d.v === 'mix' ? '↑ Nu af en toe zelf typen' : '↑ Nu zelf typen', () => {
      if (d.soort === 'mode') s.mode = d.v;
      else grensOmhoog(s, parseInt(d.v, 10));
      s.grensTipBasis = grensDrieSterren(p);
    });
  });
  // tellen (zie telTip): de tip weet zelf wat de volgende stap is
  on('tel-tip-ja', 'onclick', () => {
    const tt = telTip(p);
    if (tt) metTerug(`↑ ${tt.knop}`, () => { tt.doe(p); telPlafondOpnieuw(p); });
  });
  // Zelf kiezen (zie zelfErbij): de volgende rij erbij
  on('erbij-ja', 'onclick', () => {
    const e = zelfErbij(p);
    if (e) metTerug(`✓ ${e.naam} erbij`, e.doe);
  });
  /* ✏️ en ✓ op een themakaart (zie themaKaart). Na het hertekenen staat de kop
     van die kaart op dezelfde plek op het scherm als vóór de tik: de kaart
     groeit naar beneden, en ging er boven hem een andere dicht, dan schuift
     de pagina mee in plaats van onder je duim weg. */
  document.querySelectorAll('#settings-body .kaart-pen').forEach(b => b.onclick = () => {
    sndClick();
    // gemeten op het moment van de tik; het hertekenen een beeldje later (naTik)
    const k = b.dataset.kaart, voor = b.getBoundingClientRect().top;
    naTik(() => {
      setOpen = setOpen === k ? null : k;
      renderSettings();
      const na = document.querySelector(`#settings-body .kaart-pen[data-kaart="${k}"]`);
      if (na) $('screen-settings').scrollTop += na.getBoundingClientRect().top - voor;
    });
  });
  // een tik op haar stap: de uitleg van hoe ver ze is aan of uit (zie vgUitleg)
  document.querySelectorAll('#settings-body [data-uitleg]').forEach(r => {
    const wissel = e => {
      if (e.target.closest('.kaart-tip')) return;   // de knop in dezelfde rij doet zijn eigen ding
      sndClick();
      setUitleg = setUitleg === r.dataset.uitleg ? null : r.dataset.uitleg;
      renderSettings();
    };
    r.onclick = wissel;
    r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wissel(e); } };
  });
  // "+3" bij de lastige sommen (zie lastigHtml): de rest erbij, zonder te hertekenen
  document.querySelectorAll('#settings-body .lastig-meer').forEach(b => b.onclick = () => {
    sndClick();
    b.parentNode.querySelectorAll('.verborgen').forEach(c => c.classList.remove('verborgen'));
    b.remove();
  });
  // De velden zelf staan óók op het maakformulier; de bediening is gedeeld.
  // Het maakformulier heeft niets op te slaan, dus wat er ná een wijziging
  // gebeurt komt van de aanroeper (hier: opslaan + hertekenen).
  bindOefenChips(s, p, '', () => { save(); renderSettings(); });
  on('set-newstar', 'onclick', () => naTik(() => openNewStar('settings')));
  // het geluid aan, vanaf de notitie op haar pagina (zie stemNotitie): dezelfde
  // schakelaar als op het overzicht, en dan staat de notitie er niet meer
  on('tot10-lastig', 'onclick', () => { sndClick(); openWieBlad(); });
  on('stem-aan', 'onclick', () => { if (!db.sound) toggleSound(); renderSettings(); });
  on('set-sound', 'onclick', toggleSound);
  on('set-alsapp', 'onclick', () => openAppBlad(false));
  on('set-backup', 'onclick', openBackupBlad);
  on('set-overzet', 'onclick', openOverzetBlad);
  // het overzicht: een tik op een ster opent haar pagina
  /* Haar pagina wordt in z'n geheel opgebouwd: een beeldje later (naTik), zodat
     de tik eerst getekend wordt. Op een trage tablet was dat anders 150 ms stil. */
  document.querySelectorAll('#set-sterren .ster-rij[data-key]').forEach(b => {
    b.onclick = () => naTik(() => openSter(b.dataset.key));
  });
  on('set-export', 'onclick', exportData);
  on('set-deel', 'onclick', deelOver);
  on('set-over', 'onclick', naarOver);
  on('set-privacy', 'onclick', naarOver);
  on('set-import-file', 'onchange', e => {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = '';   // zelfde bestand opnieuw kunnen kiezen
  });
}

// Alle profielen + instellingen als JSON-bestand downloaden.
function exportData() {
  /* Wanneer de laatste back-up was, voor de regel in de back-upkaart. Hij staat
     in db, dus hij reist mee ín het bestand: wie dat later terugzet, ziet de
     datum van díe back-up -- en dat klopt ook. Een tik op de knop telt als een
     back-up; of het bestand echt bewaard werd kan een webpagina niet weten. */
  db.backupAt = new Date().toISOString();
  save();
  opslagVasthouden(true);
  const data = JSON.stringify(db, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  // tot op de seconde: met alleen een datum overschreef een tweede back-up op
  // dezelfde dag de eerste in de downloadmap
  const stamp = new Date().toISOString().slice(0, 19).replace('T', '-').replace(/:/g, '');
  a.href = url;
  a.download = `rekensterren-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  // de regel bovenaan de kaart meteen bijwerken, zonder het hele paneel te herbouwen
  const stand = $('set-backup-stand');
  if (stand) stand.outerHTML = backupStandHtml();
  const blad = $('bb-stand');
  if (blad) blad.outerHTML = backupBladStandHtml();
}

/* Is dit een save van óns? Hiervoor stond hier "heeft p1 én p2". Die sleutels
   zijn niet meer heilig: een familie kan één ster hebben, of vijf, of er net
   eentje verwijderd hebben. Dus kijken we naar de vórm van elk profiel in plaats
   van naar de namen van de sleutels -- en meteen streng genoeg dat migrate() er
   verderop niet op stukloopt. Een lege back-up (familie wiste iedereen) mag ook;
   data.sound is dan het merkteken dat dit een bestand van óns is.
   Gedeeld door het back-upbestand en overzetten (= Overzetten): één keuring. */
function backupVormOk(data) {
  const profs = data && typeof data === 'object' ? data.profiles : null;
  const okShape = p => !!p && typeof p === 'object' && typeof p.name === 'string'
    && Array.isArray(p.owned) && !!p.stars && typeof p.stars === 'object'
    && !!p.equipped && typeof p.equipped === 'object';
  return !!profs && typeof profs === 'object' && !Array.isArray(profs)
    && Object.values(profs).every(okShape)
    && (Object.keys(profs).length > 0 || typeof data.sound === 'boolean');
}
/* Alle sterren gaan zo vervangen worden, dus er is straks geen ster gekozen. In
   het ouderdeel is dat gewoon. Maar een ophaallink kan ook binnenkomen terwijl
   de kaart, een show of de kleedkamer openstaat, en "↶ Terug" staat er nog als
   er al iemand speelt: die schermen lezen P() bij elke tik, en dan deed niets het
   nog, ook Stoppen niet, tot een herstart. Dus eerst terug naar de sterrenkeuze,
   zoals quitGame: G en M op null meldt elke geplande volgende vraag af. */
function sterLos() {
  if ($('screen-settings').classList.contains('active')) { cur = null; return; }
  modalDicht('quit-modal');
  stopSpot();
  cancelSpeech();
  G = M = null;
  goProfiles();
}
/* Een gekeurde save in de plaats van de huidige zetten. false = niets veranderd.
   Eerst in een lokale kopie bijwerken en pas daarna de echte db vervangen:
   migrate() kan op een beschadigd profiel gooien, en dat gebeurde hiervoor ná
   "db = data" -- dan was de app dood terwijl de opslag nog goed was. */
function backupToepassen(data) {
  const next = data;
  if (typeof next.sound !== 'boolean') next.sound = true;
  if (typeof next.haptics !== 'boolean') next.haptics = true;
  try { saveHerstel(next); }
  catch (e) { return false; }
  const oud = db;
  sterLos();             // vóór de wissel: opruimen gaat nog over de oude ster
  db = next;             // normalizeProfiles leest de globale db
  normalizeProfiles();
  setKey = null;         // naar het overzicht: daar staan alle teruggezette sterren
  save();
  // pas ná save(): is de opslag bijna vol, dan gaan de nieuwe sterren voor
  if (profileKeys(oud.profiles).length) vorigeZet(JSON.stringify({ op: new Date().toISOString(), save: oud }));
  return true;
}

/* ---- De vorige stand --------------------------------------------------------
   Terugzetten en overzetten vervangen alle sterren tegelijk, en een ouder die het
   verkeerde bestand kiest merkt dat pas als een kind gaat spelen -- lang nadat de
   melding met "↶ Terug" weg is (TERUG_DUUR). Dus blijft wat er stond onder een
   eigen sleutel bewaard, en staat er in het blad een rij om het terug te halen.
   Eén stand, de laatste. Die rij gaat door dezelfde deur (backupToepassen) en
   bewaart dus op zijn beurt wat hij vervangt: ook dat is terug te draaien.
   Lukt het bewaren niet (opslag vol), dan blijft de melding met Terug over. */
const VORIGE_KEY = LS_KEY + '.vorige';
function vorigeRuw() { try { return localStorage.getItem(VORIGE_KEY); } catch (e) { return null; } }
function vorigeZet(tekst) {
  if (demoStand) return;
  try {
    if (tekst === null) localStorage.removeItem(VORIGE_KEY); else localStorage.setItem(VORIGE_KEY, tekst);
  } catch (e) {
    // vol of dicht: dan alleen de melding met Terug. Een oudere stand mag dan
    // niet blijven staan, want die is niet "de vorige".
    try { localStorage.removeItem(VORIGE_KEY); } catch (e2) { /* dicht */ }
  }
}
// { op, save }, of null als er niets (leesbaars) staat
function vorigeStand() {
  try {
    const v = JSON.parse(vorigeRuw());
    return v && backupVormOk(v.save) ? v : null;
  } catch (e) { return null; }
}
// "Sem ⭐ 12 en Noor ⭐ 3" -- voor beide kanten van de vraag, zodat je ziet welke de volste is
function sterrenLijst(profielen) {
  return opsomming(profileKeys(profielen).map(k => `${esc(profielen[k].name)} ⭐ ${totalStarCount(profielen[k])}`));
}
/* De vraag vóór alle sterren vervangen worden, voor een bestand en voor de vorige
   stand. data is gekeurd (backupVormOk); wanneer is de datum van die stand. */
function vervangVraag({ titel, data, wanneer, melding }) {
  let kopie;
  try {
    kopie = JSON.parse(JSON.stringify(data));
    saveHerstel(kopie);
  } catch (e) {
    showNotice('Oeps!', 'Dit back-upbestand is beschadigd; er is niets veranderd.');
    return;
  }
  const dagen = dagenGeleden(wanneer);
  gevaarVraag({
    titel,
    weg: profileKeys().length ? `wat er nu op dit toestel staat: ${sterrenLijst(db.profiles)}.` : 'niets, er staan hier nog geen sterren.',
    komt: `${sterrenLijst(kopie.profiles) || 'geen sterren'}${dagen === null ? '' : `, van ${dagenTekst(dagen).toLowerCase()}`}.`,
    ja: 'Ja, terugzetten',
    doe: () => {
      const oud = db, oudeVorige = vorigeRuw();   // backupToepassen zet een nieuwe db neer; deze blijft heel
      if (!backupToepassen(data)) {
        showNotice('Oeps!', 'Dit back-upbestand is beschadigd; er is niets veranderd.');
        return { melding: '', terug: null };
      }
      renderSettings();
      return { melding, terug: () => { sterLos(); db = oud; setKey = null; vorigeZet(oudeVorige); } };
    },
  });
}

// Een eerder opgeslagen back-upbestand inlezen en terugzetten. Overschrijft
// ALLE huidige profielen, dus (net als bij wissen) eerst een bevestiging --
// pas ná "ja" wordt de huidige voortgang echt vervangen.
function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try {
      data = JSON.parse(reader.result);
      if (!backupVormOk(data)) throw new Error('ongeldig back-upbestand');
    } catch (e) {
      showNotice('Oeps!', 'Kon dit bestand niet lezen. Kies een geldig back-upbestand.');
      return;
    }
    vervangVraag({ titel: 'Back-up terugzetten?', data, wanneer: data.backupAt, melding: '✓ Back-up geladen' });
  };
  reader.onerror = () => showNotice('Oeps!', 'Kon dit bestand niet lezen.');
  reader.readAsText(file);
}

/* ================= Het back-upblad =========================================
   Achter de rij "Ander toestel en back-up ›" op het overzicht van Voor ouders.
   EÉN KNOP, DE REST RIJEN. "Naar ander toestel" is wat je hier meestal komt doen
   (een nieuwe telefoon, de app op het beginscherm na Safari), dus dat is de enige
   paarse knop. Daaronder dezelfde rijen als op de pagina zelf:

     Van ander toestel ›   de code invullen (openCodeBlad). Met ›, want er gaat
                           een blad open. Zonder sterren is dit de paarse knop
                           (zie hieronder).
     Back-up maken         het bestand (exportData), met de datum eronder
     Terugzetten           het bestand terug (importData)
     Vorige stand terug    alleen als er net iets vervangen is (= De vorige stand)

   Een rij zonder › doet meteen iets, zoals Geluid. Hier stonden eerst vier tegels
   van hetzelfde gewicht en daarna twee bladen; allebei maakten ze niet duidelijk
   wat de gewone weg was. Zonder overzetten (vanaf file://) vallen de knop en de
   eerste rij weg. */
function backupBladStandHtml() {
  const w = backupWanneer();
  const oud = backupOud();
  const tekst = backupDagen() === null ? w : 'Laatste: ' + w.toLowerCase();
  return `<span class="gi-sub backup-stand${oud ? ' oud' : ''}" id="bb-stand">${tekst}${oud ? '<span class="gi-dot" aria-hidden="true"></span>' : ''}</span>`;
}
function openBackupBlad() {
  sndClick();
  // emoji als icoon, net als elke andere rij in het ouderdeel
  const rij = (id, ico, label, pijl) => `<button class="gear-item" id="${id}" type="button">`
    + `<span class="gi-ico" aria-hidden="true">${ico}</span><span class="gi-label">${label}</span>`
    + (pijl ? '<span class="gi-pijl" aria-hidden="true">›</span>' : '') + '</button>';
  const oz = overzetMag();
  /* Zonder sterren valt er niets te versturen of te bewaren: dan is ophalen de
     paarse knop (de sterren van het andere toestel hierheen), en blijft alleen
     Terugzetten als rij. Een back-up van nul sterren schreef een leeg bestand
     weg dat er precies zo uitzag als een echte. */
  const leeg = !profileKeys().length;
  const vorige = vorigeStand();
  $('confirm-title').textContent = '💾 ' + sterrenRijNaam();
  $('confirm-body').innerHTML = `<div class="bb-blad">`
    + (oz ? (leeg
      ? `<button class="btn purple oz-groot" id="bb-van" type="button">${ozIco('hier')} Van ander toestel</button>`
      : `<button class="btn purple oz-groot" id="bb-naar" type="button">${ozIco('zet')} Naar ander toestel</button>`) : '')
    + `<div class="bb-lijst">`
    + (oz && !leeg ? rij('bb-van', '🔢', 'Van ander toestel', true) : '')
    + (leeg ? '' : rij('bb-maak', '📥', 'Back-up maken' + backupBladStandHtml()))
    + rij('bb-terug', '📤', 'Terugzetten')
    + (vorige ? rij('bb-vorige', '↩️', `Vorige stand terug<span class="gi-sub">${sterrenLijst(vorige.save.profiles)}</span>`) : '')
    + '</div></div>';
  $('confirm-actions').innerHTML = klaarKnop('bb-dicht');
  $('bb-dicht').onclick = closeConfirmModal;
  if (oz) {
    if (!leeg) $('bb-naar').onclick = openOverzetBlad;
    $('bb-van').onclick = () => { sndClick(); openCodeBlad(false); };
  }
  if (!leeg) $('bb-maak').onclick = exportData;
  // het bestandsveld staat in het paneel (importInvoerHtml); de vraag erna gebruikt
  // dit venster opnieuw, dus eerst dicht
  $('bb-terug').onclick = () => { closeConfirmModal(); const f = $('set-import-file'); if (f) f.click(); };
  if (vorige) $('bb-vorige').onclick = () => {
    sndClick();
    vervangVraag({ titel: 'Vorige stand terug?', data: vorige.save, wanneer: vorige.op, melding: '✓ Vorige stand staat er weer' });
  };
  $('confirm-modal').classList.add('open');
  syncBackGuard();
}

/* ================= Overzetten ===============================================
   Je sterren naar een ander toestel, met een link (of de code van zes cijfers erin). Voor de
   iPhone vooral: de app op het beginscherm krijgt een eigen opslag, los van
   Safari, en begint dus leeg -- ook als er in Safari al weken gespeeld is. En
   voor een nieuwe telefoon of tablet.

     toestel A  "Overzetten"     -> de hele save naar de ontvanger, een code terug,
                                    gedeeld als link (Deel link)
     toestel B  de link, of "Ophalen" -> de save terug, de ontvanger gooit hem weg
                "Zet op dit toestel" / "Vervangen" -> backupToepassen

   Het is een kopie, geen verhuizing: A houdt zijn sterren. Het is ook dezelfde
   save als het back-upbestand (JSON.stringify(db)), met dezelfde keuring
   (backupVormOk) en dezelfde vervanging (backupToepassen) -- er is geen tweede
   weg om sterren terug te zetten.

   DE ONTVANGER is een Cloudflare Worker (worker/overzetten.js, docs/OVERZETTEN.md):
   een code leeft een kwartier en werkt één keer, raden wordt per adres geremd,
   en er blijft niets van over. Er gaat pas iets naar buiten als een ouder hier op
   een knop tikt; een gewone start doet niets.

   overzetMag: alleen op https (de ontvanger neemt alleen rekensterren.be aan, en
   vanaf file:// is er geen herkomst). ?debug&overzet zet hem ook vanaf file://
   aan, zodat de browsertests er met een nagebootste ontvanger doorheen kunnen. */
// Een functie en geen const: overzetMag wordt al bij het opstarten gelezen
// (renderProfiles), en dit stuk staat ná de code die dat doet (CLAUDE.md, regel 0).
function overzetAdres() { return 'https://rekensterren-overzetten.maxheyrman.workers.dev/'; }
function overzetMag() {
  if (!overzetAdres()) return false;
  const q = location.search || '';
  return location.protocol === 'https:' || (/[?&]debug\b/.test(q) && /[?&]overzet\b/.test(q));
}
// Getekende iconen, in de lijn van de tegeltjes in het blad "als app". Ook een
// functie, om dezelfde reden als overzetAdres.
function ozIco(naam) {
  const i = d => `<svg class="oz-i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  return i({
    zet: '<rect x="2" y="5" width="8" height="14" rx="2"/><rect x="14" y="5" width="8" height="14" rx="2"/><path d="M8 12h8M13.5 9.5 16 12l-2.5 2.5"/>',
    // een telefoon met een pijl erin: de back-up, die op dít toestel blijft
    hier: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 6v7M9 10.5l3 3 3-3M10 18h4"/>',
    plak: '<rect x="7" y="4" width="10" height="4" rx="1.5"/><path d="M7 6H5.5A1.5 1.5 0 0 0 4 7.5v12A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 18.5 6H17"/>',
  }[naam]);
}
const OVERZET_POLL = 3000;   // hoe vaak het toestel met de code vraagt of hij al opgehaald is

// Eén aanroep. Geeft { status, data } of gooit bij geen net. text/plain: dan is
// er geen preflight nodig (zie de Worker).
async function ozVraag(pad, body) {
  const r = await fetch(overzetAdres() + pad, {
    method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, cache: 'no-store',
  });
  let data = null;
  try { data = await r.json(); } catch (e) { data = null; }
  return { status: r.status, data };
}
function ozFoutTekst(status) {
  if (status === 0) return navigator.onLine === false ? 'Geen internet' : 'Dat lukte niet. Probeer het nog eens.';
  if (status === 429) return 'Even te veel geprobeerd. Wacht tien minuten.';
  if (status === 413) return 'Te veel om over te zetten. Maak een back-upbestand.';
  return 'Dat lukte niet. Probeer het nog eens.';
}
function ozKaart(p, soort) {
  const sterren = soort === 'ok' ? '' : `<small><span aria-hidden="true">⭐</span> ${totalStarCount(p)}</small>`;
  return `<div class="oz-ster${soort ? ' ' + soort : ''}"><span class="who-portrait" aria-hidden="true">${avatarSVG(p, 90)}</span>`
    + `<b>${esc(p.name)}</b>${sterren}${soort === 'ok' ? '<span class="oz-vink" aria-hidden="true">✓</span>' : ''}</div>`;
}
// De profielen van een save, in hun eigen volgorde.
function ozProfielen(data) { return profileKeys(data.profiles).map(k => data.profiles[k]); }
function ozCodeHtml(code, soort, nu) {
  let h = `<div class="oz-code${soort ? ' ' + soort : ''}" aria-hidden="true">`;
  for (let i = 0; i < 6; i++) {
    if (i === 3) h += '<span class="oz-gat"></span>';
    h += `<span class="oz-c${i === nu ? ' nu' : ''}">${code[i] || ''}</span>`;
  }
  return h + '</div>';
}
function ozToon(titel, body, acties) {
  $('confirm-title').innerHTML = titel;
  $('confirm-body').innerHTML = `<div class="oz-blad" id="oz-blad">${body}</div>`;
  $('confirm-actions').innerHTML = acties;
  $('confirm-modal').classList.add('open');
  syncBackGuard();
}
const ozOpen = nr => { const b = $('oz-blad'); return !!b && b.dataset.nr === String(nr) && $('confirm-modal').classList.contains('open'); };
let ozNr = 0;   // elk blad een eigen nummer: een antwoord voor een gesloten blad doet niets

/* ---- Toestel A: een ophaallink maken ----
   Wat er weggaat is een link (ozLinkVan): wie hem op het andere toestel aantikt,
   opent het spel met de code al ingevuld (ophaalLinkLees). De zes cijfers staan
   er klein onder, voor wie liever overtypt.

   EEN STAP TEGELIJK. Het blad toont nooit meer dan één ding om te doen:
     1 delen      één paarse knop "Deel link" (of "Kopieer link" waar het toestel
                  niet kan delen)
     2 wachten    zodra er gedeeld is: "Open de link op het andere toestel" met
                  drie puntjes, en klein "Opnieuw delen"
     3 klaar      de ontvanger meldt dat hij opgehaald is: "Overgezet"
   Er staat geen klok of balk bij: een link leeft een kwartier, en pas als hij
   verlopen is zegt het blad dat (ozVerlopen). Eerder stond er een balk die
   leegliep en een groene "Gekopieerd"; samen met de knop en de code was dat te
   veel tegelijk, en niemand wist waar de balk voor was.

   METEEN DELEN. De tik op "Naar ander toestel" probeert het deelvenster meteen
   te openen, zodra de link er is (een halve tel later). Een browser mag dat
   weigeren, want delen hoort bij een tik en die tik is dan net voorbij; dan
   blijft gewoon stap 1 staan en is "Deel link" de tik. Wegtikken van het
   deelvenster laat ook stap 1 staan.

   KOPIËREN IN DEZELFDE TIK. Safari kopieert alleen tijdens een tik, en de code
   komt pas later van de ontvanger. kopieerBelofte geeft het klembord daarom
   meteen een belofte (ClipboardItem), die vult als de code er is. Dat gebeurt
   stil: het is er voor Plakken in de app op een iPhone (openCodeBlad), en wie
   deelt hoeft er niets van te weten. */
function ozMaakLink() {
  return ozVraag('zet', JSON.stringify(db)).then(r => {
    if (r.status !== 201 || !r.data || !/^\d{6}$/.test(r.data.code)) throw r.status;
    return r.data;
  }, () => { throw 0; });
}
// De link naar dit spel met de code erachter. Een hekje, geen ?: dat gaat nooit
// naar een server, en ophaalLinkLees haalt het meteen weer uit de adresbalk.
function ozLinkVan(code) { return location.href.split('#')[0] + '#ophalen=' + code; }
// Zes cijfers uit wat er geplakt of gedeeld is: een link, "482 913", of een hele zin.
function codeUit(tekst) {
  const t = String(tekst || '');
  const m = /ophalen=(\d{6})/.exec(t) || /(?:^|\D)(\d{3})\s?(\d{3})(?!\d)/.exec(t);
  return !m ? null : m[2] ? m[1] + m[2] : m[1];
}
function kopieer(tekst) {
  try { return navigator.clipboard.writeText(tekst).then(() => true, () => false); }
  catch (e) { return Promise.resolve(false); }
}
// Kopieert wat de belofte oplevert, maar vraagt het klembord al in deze tik.
// Geeft true als het gelukt is; gooit als de belofte zelf gooit.
function kopieerBelofte(belofte) {
  const cb = navigator.clipboard;
  if (cb && cb.write && typeof ClipboardItem === 'function') {
    try {
      /* De blob-belofte krijgt een eigen lege catch: weigert het klembord meteen
         (geen tik meer, geen rechten), dan wacht niemand er nog op, en een
         ontvanger die daarna ook nog wegblijft gaf anders een onafgehandelde
         weigering -- een "fout" voor de foutmelder, terwijl het blad gewoon
         "Opnieuw" zegt. */
      const blob = belofte.then(t => new Blob([t], { type: 'text/plain' }));
      blob.catch(() => {});
      const item = new ClipboardItem({ 'text/plain': blob });
      return cb.write([item]).then(() => true, () => belofte.then(kopieer));
    } catch (e) { /* een oude browser: hieronder */ }
  }
  return belofte.then(kopieer);
}
function openOverzetBlad() {
  sndClick();
  const nr = ++ozNr;
  const gezichten = profileKeys().map(k => `<span class="oz-mini">${avatarSVG(db.profiles[k], 60)}</span>`).join('');
  ozToon(ozIco('zet') + ' Naar ander toestel',
    `<div class="oz-mee">${gezichten}</div><div id="oz-stap"></div>`,
    klaarKnop('oz-dicht'));
  $('oz-blad').dataset.nr = nr;
  $('oz-dicht').onclick = closeConfirmModal;
  ozStapDelen(null);
  const link = ozMaakLink();
  kopieerBelofte(link.then(d => ozLinkVan(d.code))).catch(() => false);
  link.then(
    d => {
      if (!ozOpen(nr)) return;
      ozStapDelen(nr, d);
      ozWachtOpOphalen(nr, d);
      if (navigator.share) ozDeel(nr, d);
    },
    st => { if (ozOpen(nr)) ozZetFout(nr, st); });
}
function ozZetFout(nr, status) {
  $('oz-blad').innerHTML = `<div class="oz-fout">${ozFoutTekst(status)}</div>`;
  $('confirm-actions').innerHTML = '<button class="btn small paper" id="oz-dicht">Sluiten</button><button class="btn small purple" id="oz-weer">Opnieuw</button>';
  $('oz-dicht').onclick = closeConfirmModal;
  $('oz-weer').onclick = openOverzetBlad;
}
// Het deel-icoon, in de lijn van ozIco maar in de kleur van de knop.
const OZ_DEEL = '<svg class="oz-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
// De code klein, voor wie overtypt. Leeg zolang hij er nog niet is, maar even
// hoog: dan springt het blad niet als hij binnenkomt.
function ozCodeRegel(code) {
  return code
    ? `<div class="oz-waar oz-regel">of typ daar <b class="oz-klein-code" data-code="${code}">${code.slice(0, 3)} ${code.slice(3)}</b></div>`
    : '<div class="oz-waar oz-regel"></div>';
}
// Stap 1: de paarse knop. Zonder d (de link komt nog) staat hij er al, uit.
function ozStapDelen(nr, d) {
  const kan = !!navigator.share;
  $('oz-stap').innerHTML = `<button class="btn purple oz-groot" id="oz-deel" type="button"${d ? '' : ' disabled'}>`
    + `${OZ_DEEL} ${kan ? 'Deel link' : 'Kopieer link'}</button>` + ozCodeRegel(d && d.code);
  if (d) $('oz-deel').onclick = () => ozDeel(nr, d);
}
// Stap 2: gedeeld, nu op het andere toestel.
function ozStapWacht(nr, d) {
  const kan = !!navigator.share;
  $('oz-stap').innerHTML = '<div class="oz-stap-zin">Open de link op het andere toestel</div>'
    + '<div class="oz-wacht" aria-hidden="true"><i></i><i></i><i></i></div>'
    + `<button class="btn small paper oz-opnieuw" id="oz-opnieuw" type="button">${OZ_DEEL} ${kan ? 'Opnieuw delen' : 'Kopieer opnieuw'}</button>`
    + ozCodeRegel(d.code);
  $('oz-opnieuw').onclick = () => ozDeel(nr, d);
}
/* Delen: het deelvenster van het toestel, met de cijfers ook in de tekst -- dan
   vindt Plakken ze ook als iemand alleen de tekst kopieert. Waar delen niet kan
   (een computer, een oude browser), kopieert de knop de link. Pas als het gelukt
   is, gaat het blad naar stap 2. */
function ozDeel(nr, d) {
  const url = ozLinkVan(d.code);
  const verder = ok => { if (ok && ozOpen(nr) && $('oz-stap')) ozStapWacht(nr, d); };
  if (!navigator.share) { kopieer(url).then(verder); return; }
  const tekst = `Rekensterren: ${d.code.slice(0, 3)} ${d.code.slice(3)} · een kwartier geldig`;
  let p;
  try { p = navigator.share({ title: 'Rekensterren', text: tekst, url }); } catch (e) { return; }
  Promise.resolve(p).then(() => verder(true), () => {});   // geweigerd of weggetikt: stap 1 blijft
}
// Vraagt de ontvanger om de paar tellen of de link al opgehaald is.
function ozWachtOpOphalen(nr, { code, sleutel }) {
  const vraag = () => {
    if (!ozOpen(nr)) return;
    if (document.hidden) { setTimeout(vraag, OVERZET_POLL); return; }
    ozVraag('stand', JSON.stringify({ code, sleutel })).then(r => {
      if (!ozOpen(nr)) return;
      if (r.data && r.data.opgehaald) { ozOvergezet(); return; }
      if (r.data && r.data.verlopen) { ozVerlopen(); return; }
      setTimeout(vraag, OVERZET_POLL);
    }, () => setTimeout(vraag, OVERZET_POLL));
  };
  setTimeout(vraag, OVERZET_POLL);
}
function ozOvergezet() {
  $('confirm-title').innerHTML = ozIco('zet') + ' Overgezet';
  $('oz-blad').innerHTML = `<div class="oz-sterren">${profileKeys().map(k => ozKaart(db.profiles[k], 'ok')).join('')}</div>`;
  $('confirm-actions').innerHTML = klaarKnop('oz-dicht');
  $('oz-dicht').onclick = closeConfirmModal;
  sndClick();
}
function ozVerlopen() {
  const s = $('oz-stap');
  if (s) s.innerHTML = '<div class="oz-waar oz-verlopen">Deze link is verlopen</div>';
  $('confirm-actions').innerHTML = '<button class="btn small paper" id="oz-dicht">Sluiten</button><button class="btn small purple" id="oz-weer">Nieuwe link</button>';
  $('oz-dicht').onclick = closeConfirmModal;
  $('oz-weer').onclick = openOverzetBlad;
}

/* ---- Toestel B: de code invullen ----
   Zes vakjes, met één echt invoerveld er onzichtbaar overheen: dan krijgt een
   telefoon het grote cijferklavier (inputmode numeric) en kan iOS een code uit
   een bericht voorstellen (one-time-code). Bij het zesde cijfer gaat hij meteen
   weg -- geen "Ophalen"-knop. Klopt hij niet, dan worden de vakjes rood en
   begint het volgende cijfer opnieuw. vanStart: geopend vanaf het lege
   beginscherm (dan daarheen terug, met confetti), anders vanuit Voor ouders. */
function openCodeBlad(vanStart, code) {
  sndClick();
  const nr = ++ozNr;
  // Plakken alleen waar de browser het klembord laat lezen (iOS vraagt het dan
  // zelf met een "Plakken"-bubbel). Het is de weg voor de app op het beginscherm
  // van een iPhone: een link opent daar Safari, nooit de app.
  const plak = !!(navigator.clipboard && navigator.clipboard.readText);
  /* De kop zegt wat je aantikte: "Van ander toestel", het spiegelbeeld van
     "Naar ander toestel" aan de andere kant, met hetzelfde getekende icoon als
     de knop. */
  // op een iPhone in de browser: de app op het beginscherm heeft een eigen opslag
  const inBrowser = code && /^ios/.test(beginschermSoort()) && !speeltAlsApp();
  ozToon(ozIco('hier') + ' Van ander toestel',
    (plak && !code ? `<button class="btn purple oz-groot" id="oz-plak" type="button">${ozIco('plak')} Plakken</button><div class="oz-of">of typ de code</div>` : '')
    + `<div class="oz-invoer">${ozCodeHtml('', '', 0)}
       <input id="oz-veld" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" maxlength="6" aria-label="Code van zes cijfers"></div>
     ${code ? '<button class="btn purple oz-groot" id="oz-haal" type="button">Haal de sterren op</button>' : ''}
     <div class="oz-onder" id="oz-onder">${!code ? `<div class="oz-waar">Op het andere toestel: <span class="ab-kbd">⚙️ Ouders › ${sterrenRijNaam()}</span></div>`
      : inBrowser ? `<div class="oz-waar">Speel je via het icoon op je beginscherm? Typ de code dan daar: <span class="ab-kbd">⚙️ Ouders › ${sterrenRijNaam()}</span></div>` : ''}</div>`,
    '<button class="btn small paper" id="oz-dicht">Annuleer</button>');
  $('oz-blad').dataset.nr = nr;
  $('oz-dicht').onclick = closeConfirmModal;
  const veld = $('oz-veld');
  let fout = '', bezig = false;
  const teken = () => {
    const v = veld.value;
    const soort = fout ? 'fout' : bezig ? 'laden' : '';
    $('oz-blad').querySelector('.oz-code').outerHTML = ozCodeHtml(fout || v, soort, fout || bezig || $('oz-haal') ? -1 : Math.min(v.length, 5));
  };
  veld.oninput = () => {
    if (bezig) return;
    const v = veld.value.replace(/\D/g, '').slice(0, 6);
    veld.value = v;
    if (fout) { fout = ''; $('oz-onder').innerHTML = ''; }
    teken();
    if (v.length < 6) return;
    bezig = true;
    if ($('oz-haal')) { $('oz-haal').remove(); $('oz-onder').innerHTML = ''; }   // de knop van een ophaallink heeft zijn werk gedaan
    teken();
    ozVraag('haal', JSON.stringify({ code: v })).then(
      r => {
        if (!ozOpen(nr)) return;
        bezig = false;
        let data = r.data && r.data.save;
        if (r.status === 200 && backupVormOk(data)) { veld.blur(); ozGevonden(data, vanStart); return; }
        fout = v;
        veld.value = '';
        $('oz-onder').innerHTML = `<div class="oz-fout">${r.status === 404 || r.status === 400 ? 'Klopt niet of is verlopen' : r.status === 200 ? 'Deze sterren konden niet gelezen worden' : ozFoutTekst(r.status)}</div>`;
        teken();
      },
      () => {
        if (!ozOpen(nr)) return;
        bezig = false; fout = v; veld.value = '';
        $('oz-onder').innerHTML = `<div class="oz-fout">${ozFoutTekst(0)}</div>`;
        teken();
      });
  };
  const p = $('oz-plak');
  if (p) p.onclick = () => navigator.clipboard.readText().then(t => {
    if (!ozOpen(nr) || bezig) return;
    const c = codeUit(t);
    if (!c) { $('oz-onder').innerHTML = '<div class="oz-fout">Geen link of code gevonden</div>'; return; }
    veld.value = c;
    veld.oninput();
  }, () => {});
  /* Uit een ophaallink: de code staat er al, maar het ophalen wacht op een tik.
     Een code werkt één keer. Een link opent op een iPhone altijd Safari, en
     haalde die meteen op, dan was de code op terwijl de sterren in de app op het
     beginscherm moesten komen -- en het andere toestel zei al "Overgezet". */
  if (code) {
    veld.value = code;
    teken();
    $('oz-haal').onclick = () => { sndClick(); veld.oninput(); };
    return;
  }
  // Zonder Plakken: in dezelfde tik als de knop het veld in, alleen dan opent een
  // telefoon het klavier. Mét Plakken niet: dan schuift het klavier over de knop.
  if (!plak) veld.focus();
}
/* ---- Een ophaallink ----
   Opent iemand het spel via een link van "Deel link" (#ophalen=482913), dan gaat
   het hekje meteen uit de adresbalk -- anders zou een herlaad of een bladwijzer
   dezelfde, intussen verbruikte code nog eens proberen -- en opent het blad
   "Van ander toestel" met de code al ingevuld; een tik haalt ze op. Ná het spelogo, dat bij het
   opstarten binnenkomt. */
function ophaalLinkLees() {
  const c = /[#&]ophalen=(\d{6})(?!\d)/.exec(location.hash || '');
  if (!c) return;
  try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) { /* dan blijft het staan */ }
  if (!overzetMag()) return;
  const doe = () => { if (!$('confirm-modal').classList.contains('open')) openCodeBlad(true, c[1]); };
  setTimeout(doe, motionOff() ? 0 : 900);
}
addEventListener('hashchange', ophaalLinkLees);

/* Wat er in de save zit, vóór er iets verandert. De pop van elke ster met haar
   sterren; staan er op dit toestel al sterren, dan staan die er grijs onder,
   met de zin dat ze verdwijnen -- en heet de knop "Vervangen". Pas die knop zet
   de save in de plaats (backupToepassen); Annuleer laat alles staan. */
function ozGevonden(data, vanStart) {
  let kopie;
  try {
    kopie = JSON.parse(JSON.stringify(data));
    saveHerstel(kopie);   // de kaartjes tekenen een gemigreerde kopie
  } catch (e) {
    $('oz-onder').innerHTML = '<div class="oz-fout">Deze sterren konden niet gelezen worden</div>';
    return;
  }
  const nieuw = ozProfielen(kopie);
  const hier = profileKeys().map(k => db.profiles[k]);
  $('confirm-title').innerHTML = '<span aria-hidden="true">⭐</span> Sterren gevonden';
  $('oz-blad').innerHTML = `<div class="oz-sterren">${nieuw.map(p => ozKaart(p)).join('')}</div>`
    + (nieuw.length ? '' : '<div class="oz-waar">Er staan geen sterren in.</div>')
    + (hier.length ? `<div class="oz-vervang"><div class="oz-sterren">${hier.map(p => ozKaart(p, 'weg')).join('')}</div>`
      + '<span>Staat nu op dit toestel en verdwijnt</span></div>' : '');
  $('confirm-actions').innerHTML = '<button class="btn small paper" id="oz-dicht">Annuleer</button>'
    + `<button class="btn small purple" id="oz-ja">${hier.length ? 'Vervangen' : 'Zet op dit toestel'}</button>`;
  $('oz-dicht').onclick = closeConfirmModal;
  $('oz-ja').onclick = () => {
    closeConfirmModal();
    const oud = db, oudeVorige = vorigeRuw();   // backupToepassen zet een nieuwe db neer; deze blijft heel
    if (!backupToepassen(data)) { showNotice('Oeps!', 'Deze sterren zijn beschadigd; er is niets veranderd.'); return; }
    if ($('screen-settings').classList.contains('active')) renderSettings();
    renderProfiles();
    // Vervangen gooit weg wat er stond, dus net als bij elke ander verlies een
    // melding met Terug (zie meldMetTerug). Het blad zelf blijft zijn eigen vorm:
    // het is geen vraag maar een voorbeeld van wat er komt.
    if (hier.length) meldMetTerug('✓ Sterren overgezet', () => { sterLos(); db = oud; setKey = null; vorigeZet(oudeVorige); });
    else showToast('✓ Sterren overgezet');
    if (vanStart) confetti(50);
  };
}

/* ================= Op het beginscherm =======================================
   Eén kaart in Beheer, ná "Back-up & herstel": uitleg voor een ouder over hoe
   Rekensterren als app op dit toestel komt. Uitleg en niets anders -- geen knop,
   geen schakelaar, geen vraag op de kaart van het kind.

   DE BROWSER DOET HET INSTALLEREN, NIET WIJ. Chrome stelt het soms zelf voor
   (ook bij een eerste bezoek), en dat voorstel blijft precies zoals het is: er
   luistert hier met opzet niets naar beforeinstallprompt, dus er wordt niets
   tegengehouden, uitgesteld of vervangen door een eigen knop. Die knop zou
   bovendien alleen in Chromium bestaan en elders dood op het scherm staan. Wat
   de app wél kan is vertellen waar het zit als het voorstel voorbij is -- per
   soort browser, want het menu heet overal anders. inhoud.test.js zaak J kijkt
   na dat die luisteraar er ook niet stilletjes bij komt.

   NIETS HIERVAN WORDT BEWAARD. Niet in db (die gaat in zijn geheel de back-up
   in, en een terugzetting vervángt hem), en ook niet in een eigen sleutel: een
   vlag "geïnstalleerd" wordt fout zodra iemand de app weer verwijdert. Of de
   kaart er staat wordt dus elke keer opnieuw aan de browser gevraagd.

   GEÏNSTALLEERD HERKENNEN. manifest.json zet display:fullscreen, dus een
   geïnstalleerde app op Android antwoordt op (display-mode: fullscreen) en
   níét op standalone -- wie alleen naar standalone kijkt, toont deze kaart in de
   app zelf. Een browser die fullscreen niet kan valt terug op standalone of
   minimal-ui, en iOS zegt het alleen via navigator.standalone. Alle vier dus.

   HET IOS-VOORBEHOUD. Een app op het beginscherm van een iPhone of iPad krijgt
   zijn eigen opslag, los van Safari: de sterren uit Safari staan er niet in. Wie
   al gespeeld heeft, maakt dus eerst een back-up -- en daarom staat deze kaart
   vlak onder die van de back-up, en zegt de waarschuwing "hierboven". */
function speeltAlsApp(w) {
  w = w || window;
  const mm = w.matchMedia;
  const stand = m => { try { return !!(mm && mm.call(w, '(display-mode: ' + m + ')').matches); } catch (e) { return false; } };
  return stand('fullscreen') || stand('standalone') || stand('minimal-ui')
    || !!(w.navigator && w.navigator.standalone === true);
}
/* Welke uitleg past bij deze browser. Een grove indeling op de user agent, en dat
   mag: er hangt geen gedrag aan, alleen een zin, en de 'anders'-zin klopt overal.

     ios          Safari op iPhone of iPad
     ios-firefox  Firefox op iOS, en ios-chrome: Chrome op iOS. Sinds iOS 16.4
     ios-chrome   kunnen die zelf een app op het beginscherm zetten (Deel in de
                  adresbalk), en dat is béter dan naar Safari sturen: de sterren
                  staan in déze browser, en Safari ziet ze niet
     ios-elders   een andere browser of een app-in-app op iOS: daar kan het
                  niet (betrouwbaar), dus eerst naar Safari
     android      Chrome op Android
     firefox-android  Firefox op Android: ⋮ › Meer › Toevoegen aan startscherm.
                  Niet naar Chrome sturen: de sterren blijven in Firefox achter
     desktop      Chrome of Edge op een computer
     firefox-windows  Firefox 143 of nieuwer op Windows: een knopje voor webapps
                  in de adresbalk
     geen         Firefox op een Mac, Linux of een oudere Windows-Firefox: daar
                  kán het niet. Dan is er ook geen knop Als app (appUitlegNodig),
                  want een blad dat "dat lukt hier niet" zegt helpt niemand
     inapp        een ingebouwde browser (WhatsApp, Facebook, Gmail...) op Android
     anders       de rest: het menu, en anders Chrome

   Een iPad vermomt zich sinds iPadOS 13 als Mac ("Macintosh" in de user agent);
   hij verraadt zich doordat een Mac geen aanraakscherm heeft. */
function beginschermSoort(nav) {
  nav = nav || navigator;
  const ua = String(nav.userAgent || '');
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Snapchat|Pinterest|LinkedInApp|musical_ly|TikTok|GSA\/|; wv\)/.test(ua);
  const ipadAlsMac = /Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1;
  if (/iPhone|iPad|iPod/.test(ua) || ipadAlsMac) {
    if (inApp) return 'ios-elders';
    if (/FxiOS\//.test(ua)) return 'ios-firefox';
    if (/CriOS\//.test(ua)) return 'ios-chrome';
    const safari = /Safari\//.test(ua) && !/EdgiOS|OPiOS|YaBrowser|DuckDuckGo/.test(ua);
    return safari ? 'ios' : 'ios-elders';
  }
  if (inApp) return 'inapp';
  if (/Android/.test(ua)) {
    if (/Firefox\//.test(ua) && !/Focus|Klar/.test(ua)) return 'firefox-android';
    return /Chrome\//.test(ua) && !/SamsungBrowser|OPR\/|Firefox|EdgA|YaBrowser|UCBrowser/.test(ua) ? 'android' : 'anders';
  }
  if (/Mobi/.test(ua)) return 'anders';
  const fx = /Firefox\/(\d+)/.exec(ua);
  if (fx) return /Windows/.test(ua) && +fx[1] >= 143 ? 'firefox-windows' : 'geen';
  return /Chrome\/|Edg\//.test(ua) && !/OPR\//.test(ua) ? 'desktop' : 'anders';
}
// De zinnen per soort. De eerste is de uitleg; een tweede staat er los onder.
function beginschermUitleg(soort, hasStars) {
  // Alleen iets om te redden als er ook iets gespeeld is.
  const redden = kant => hasStars
    ? `Heb je al gespeeld in ${kant}? Maak dan hierboven eerst een back-up. Zet die terug nadat je Rekensterren vanaf het beginscherm hebt geopend.`
    : null;
  switch (soort) {
    case 'android': return ['Chrome stelt soms zelf voor om Rekensterren te installeren.',
      'Geen voorstel gezien? Tik op ⋮ en kies ‘App installeren’ of ‘Toevoegen aan startscherm’.'];
    case 'ios': return ['Tik in Safari op Deel en kies ‘Zet op beginscherm’.', redden('Safari')];
    case 'ios-firefox': case 'ios-chrome': {
      const b = soort === 'ios-firefox' ? 'Firefox' : 'Chrome';
      return [`Tik in ${b} op Deel en kies ‘Zet op beginscherm’.`, redden(b)];
    }
    case 'ios-elders': return ['Open deze pagina in Safari. Tik daar op Deel en kies ‘Zet op beginscherm’.',
      redden('deze browser')];
    case 'firefox-android': return ['Tik in Firefox op ⋮ en kies ‘Meer’ › ‘Toevoegen aan startscherm’.'];
    case 'firefox-windows': return ['Klik in Firefox rechts in de adresbalk op het knopje voor webapps.'];
    case 'geen': return ['Firefox kan op deze computer geen apps maken. Speel gewoon hier verder: je sterren blijven bewaard.'];
    case 'desktop': return ['Klik op het installeer-icoon in de adresbalk, of kies ‘App installeren’ in het menu van je browser.'];
    case 'inapp': return ['Je bekijkt deze pagina in een andere app. Open hem in Chrome om Rekensterren als app te installeren.'];
    default: return ['Kies in het menu van je browser ‘App installeren’ of ‘Toevoegen aan startscherm’. Staat dat er niet bij? Open de pagina dan in Chrome.'];
  }
}
/* Net geïnstalleerd in déze sessie. Alleen in het geheugen: het tabblad waarin
   het gebeurde draait zelf nog in de browser, dus speeltAlsApp() zegt daar nog
   nee -- maar de kaart heeft haar werk gedaan. Bij de volgende start wordt het
   gewoon weer aan de browser gevraagd. */
let beginschermNetErop = false;
addEventListener('appinstalled', () => {
  beginschermNetErop = true;
  { const k = $('set-alsapp'); if (k) k.remove(); }
  installVoorstel = null;
  appKnopZet();
  renderGeluid();
  if ($('app-blad')) closeConfirmModal();
  // Het tabblad blijft gewoon in de browser staan: zeg dan dat het gelukt is.
  showToast('✓ Staat op je beginscherm');
});

/* ================= Speel als app ============================================
   In het ouderdeel is het een rij op het overzicht, en daar komt een ouder
   zelden. Dit is de weg ernaartoe die je wél ziet: een knopje "⊞ Als app" linksboven op de
   sterrenkeuze, het spiegelbeeld van het tandwiel. Een tik opent een blad met
   de stappen voor déze browser.

   WAT EROP STAAT. "Als app", en niet "Speel als app": een kind leest "Speel"
   en tikt, en dit knopje is voor de ouder. Het teken is het vierkantje met de
   plus (#ico-erbij), omdat Safari precies dat teken naast "Zet op beginscherm"
   zet: wat de ouder hier ziet, zoekt die straks in dat menu. Eerder stond er 📲,
   en dat ziet er op elk toestel anders uit.

   WAAR, EN WAAROM DAAR. Linksboven, op dezelfde hoogte als het tandwiel. Daar
   raakt het op geen enkele schermmaat het logo, de tegels of de MAX-ster (die
   is ook een verstopte tik, zie maxPlekZet), en het blijft staan waar het staat
   bij één ster of zes. Onderaan midden lag het op een kleine telefoon over MAX,
   en daar tikken kinderen; onder de tegels schoof het mee met het raster.

   WANNEER. Altijd, op de sterrenkeuze in de browser -- ook bij het eerste
   bezoek. Het is één stille pil in een hoek, en een ouder die het zoekt moet het
   kunnen vinden; een knopje dat na "Niet nu" verdwijnt, is net weg als die het
   wél wil. Het blad zegt dus "Sluiten", en er wordt niets geteld of bewaard.
   Weg is het alleen waar het niets te doen heeft: in de app zelf, en net na
   installeren (appUitlegNodig).

   HET VOORSTEL VAN CHROME. Chrome geeft de pagina een beforeinstallprompt mee
   als hij hem installeerbaar vindt. Dat event wordt hier bewaard, zodat de knop
   "Installeren" in het blad in één tik het installeervenster van Chrome opent.
   Er wordt NOOIT preventDefault op gezet: Chrome toont zijn eigen voorstel dus
   precies zoals vroeger, en dit is er alleen een tweede deur naar. Elders
   (Safari, Samsung Internet, Firefox) komt het event niet, en staan er gewoon
   de stappen. inhoud.test.js zaak J kijkt na dat het bij bewaren blijft.

   ?debug. Onder ?debug blijft het knopje weg, tenzij er &appknop bij staat: de
   browsersuites zetten anders allemaal een knop in hun beeld. */
let installVoorstel = null;
addEventListener('beforeinstallprompt', e => { installVoorstel = e; });
/* Een oude sleutel van dit knopje (een bezoekteller en een rustdatum), waar
   geen code meer bij hoort: bij het opstarten opruimen. */
try { localStorage.removeItem('rekenPopsterren_appknop'); } catch (e) { /* dicht: dan blijft hij staan */ }
// Mag er iets over "als app" staan: niet in de app zelf, niet net na installeren,
// en niet waar de browser het niet kan (soort 'geen', zie beginschermSoort).
function appUitlegNodig() {
  if (beginschermNetErop || speeltAlsApp()) return false;
  try { return beginschermSoort() !== 'geen'; } catch (e) { return true; }
}
function appKnopTonen() {
  if (!appUitlegNodig()) return false;
  const zoek = location.search || '';
  return !(zoek.indexOf('debug') !== -1 && zoek.indexOf('appknop') === -1);
}
// Het knopje volgt het scherm: show() en renderProfiles roepen dit aan.
function appKnopZet() {
  const k = $('app-knop');
  if (!k) return;
  const opLanding = $('screen-profile').classList.contains('active');
  k.style.display = opLanding && appKnopTonen() ? '' : 'none';
}
/* Het deel-icoon van Safari, getekend en niet als plaatje: dan klopt het op
   elke schermmaat en kost het niets. Het plus-vierkantje van "Zet op
   beginscherm" is #ico-erbij uit de tekenset, hetzelfde als op het knopje. */
const DEEL_SVG = '<svg class="ab-svg" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
function isIpad(nav) {
  nav = nav || navigator;
  const ua = String(nav.userAgent || '');
  return /iPad/.test(ua) || (/Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1);
}
/* Safari 26 (iOS 26) zet op een iPhone standaard een smalle balk onderaan:
   ‹, het adres, en ···. De deelknop zit dáárachter; de oude werkbalk met Deel
   in het midden zie je alleen nog als iemand die indeling zelf terugzet. Het
   systeem in de user agent staat sinds 26 bevroren op 18_x, maar "Version/26"
   klopt wel -- daar wordt dus op gekeken. */
function isSafari26(nav) {
  const m = /Version\/(\d+)/.exec(String((nav || navigator).userAgent || ''));
  return !!m && +m[1] >= 26;
}
/* Wat er in het blad staat: alleen genummerde stappen, en per toestel één knop.
   Geeft { html, installeer, meenemen, kopieer } terug:
     installeer  er hoort een knop "Installeren" bij (alleen als Chrome zijn voorstel gaf)
     meenemen    stap 1 is de knop "Neem je sterren mee" (#ab-mee)
     kopieer     er hoort een knop "Kopieer link" bij (in een app-in-app-browser)
   nieuw: Safari 26 of later (zie isSafari26).

   NEEM JE STERREN MEE. Een app op het beginscherm van een iPhone of iPad krijgt
   een eigen, lege opslag, los van Safari. Wie al sterren heeft, neemt ze dus
   eerst mee: stap 1 maakt een ophaallink (= Overzetten) en kopieert hem, de
   laatste stap plakt hem in de app, langs dezelfde weg als op elk ander toestel
   (⚙️ Ouders › Ander toestel en back-up › Van ander toestel › Plakken). Kan overzetten hier
   niet (overzetMag), dan blijft het de weg via een back-upbestand. */
function appBladInhoud(soort, ipad, hasStars, kanInstalleren, nieuw) {
  const kbd = t => `<span class="ab-kbd">${t}</span>`;
  const erbij = kbd(ico('erbij') + ' Zet op beginscherm');
  const stappen = l => l.map((t, i) => `<div class="ab-stap"><span class="ab-nr">${i + 1}</span><span class="ab-tekst">${t}</span></div>`).join('');
  let html = '<div class="ab-voor">Voor papa of mama</div>';
  if (soort === 'ios' || soort === 'ios-firefox' || soort === 'ios-chrome') {
    let zet;
    /* Firefox en Chrome op iOS hebben Deel in hun eigen adresbalk (boven of
       onder, wat de ouder zelf koos): dus geen plek noemen, wel de balk tekenen
       met het deel-icoon als doel. Daarna is het het deelblad van iOS zelf,
       en dat is hetzelfde als vanuit Safari. */
    if (soort !== 'ios') zet = [`Tik in ${soort === 'ios-firefox' ? 'Firefox' : 'Chrome'} op ${kbd(DEEL_SVG + ' Deel')}`
        + '<span class="ab-balk26" aria-hidden="true"><span class="ab-adres">rekensterren.be</span><span class="ab-rond ab-doel">' + DEEL_SVG + '</span></span>',
      `${erbij} › ${kbd('Voeg toe')}`];
    else if (ipad) zet = [`Tik in Safari rechtsboven op ${kbd(DEEL_SVG + ' Deel')}`, `${erbij} › ${kbd('Voeg toe')}`];
    else if (nieuw) zet = [`Tik onderaan op ${kbd('···')}`
        + '<span class="ab-balk26" aria-hidden="true"><span class="ab-rond">‹</span><span class="ab-adres">rekensterren.be</span><span class="ab-rond ab-doel">···</span></span>',
      `${kbd(DEEL_SVG + ' Deel')} › ${erbij} › ${kbd('Voeg toe')}`];
    else zet = [`Tik in Safari onderaan op ${kbd(DEEL_SVG + ' Deel')}`
        + '<span class="ab-balk" aria-hidden="true"><span>‹</span><span>›</span><span class="ab-doel">' + DEEL_SVG + '</span><span>📖</span><span>⧉</span></span>',
      `${erbij} › ${kbd('Voeg toe')}`];
    const meenemen = hasStars && overzetMag();
    if (meenemen) {
      html += stappen(['<button class="btn small purple ab-mee" id="ab-mee" type="button"><span aria-hidden="true">⭐</span> Neem je sterren mee</button>'
          + '<span class="ab-ok" id="ab-mee-ok" aria-live="polite"></span>']
        .concat(zet, [`Open de app › ${kbd('⚙️ Ouders')} › ${kbd(sterrenRijNaam())} › ${kbd(ozIco('hier') + ' Van ander toestel')} › ${kbd('Plakken')}`]));
    } else {
      html += stappen(zet);
      if (hasStars) html += '<div class="ab-noot">⭐ De app begint leeg. Maak eerst een back-up via ⚙️ Ouders › ' + sterrenRijNaam() + ', en zet hem in de app terug.</div>';
    }
    return { html, installeer: false, meenemen, kopieer: false };
  }
  if (soort === 'android' && kanInstalleren) return { html, installeer: true, meenemen: false, kopieer: false };
  if (soort === 'android') {
    html += stappen([`Tik in Chrome rechtsboven op ${kbd('⋮')}`
        + '<span class="ab-balk26" aria-hidden="true"><span class="ab-adres">rekensterren.be</span><span class="ab-rond ab-doel">⋮</span></span>',
      `${kbd(ico('erbij') + ' App installeren')} › ${kbd('Installeren')}`]);
    return { html, installeer: false, meenemen: false, kopieer: false };
  }
  /* Firefox op Android: het zit onder Meer. Een app van Firefox deelt zijn
     opslag met Firefox zelf, dus de sterren zijn er gewoon -- geen meenemen. */
  if (soort === 'firefox-android') {
    html += stappen([`Tik in Firefox op ${kbd('⋮')}`
        + '<span class="ab-balk26" aria-hidden="true"><span class="ab-adres">rekensterren.be</span><span class="ab-rond ab-doel">⋮</span></span>',
      `${kbd('Meer')} › ${kbd(ico('erbij') + ' Toevoegen aan startscherm')} › ${kbd('Toevoegen')}`]);
    return { html, installeer: false, meenemen: false, kopieer: false };
  }
  /* Firefox op Windows: hoe het knopje eruitziet, beschrijft Mozilla zelf niet,
     dus het wordt hier ook niet nagetekend. Eén zin, en een uitweg zonder
     "open in Chrome" (de sterren staan in Firefox). */
  if (soort === 'firefox-windows') {
    html += `<p class="ab-uitleg">${beginschermUitleg(soort, false)[0]} Rekensterren krijgt dan een eigen venster in je taakbalk.</p>`
      + '<p class="ab-uitleg ab-stil">Geen knopje? Speel gewoon hier verder: je sterren blijven bewaard.</p>';
    return { html, installeer: false, meenemen: false, kopieer: false };
  }
  // In WhatsApp, Facebook... kan het niet: de link naar de echte browser brengen.
  if (soort === 'inapp' || soort === 'ios-elders') {
    const browser = soort === 'inapp' ? 'Chrome' : 'Safari';
    html += stappen([`Tik op ${kbd('Kopieer link')}`, `Open ${browser} en plak de link`, `Tik daar op ${kbd(ico('erbij') + ' Als app')}`]);
    return { html, installeer: false, meenemen: false, kopieer: true };
  }
  const [uitleg] = beginschermUitleg(soort, false);
  html += `<p class="ab-uitleg">${uitleg}</p>`;
  return { html, installeer: false, meenemen: false, kopieer: false };
}
function openAppBlad() {
  sndClick();
  const hasStars = profileKeys().length > 0;   // zoals in Beheer: wie een ster heeft, heeft iets te redden
  // kopieer heet hier anders: die naam zou de functie kopieer() verbergen.
  const { html, installeer, meenemen, kopieer: kopieerKnop } = appBladInhoud(beginschermSoort(), isIpad(), hasStars, !!installVoorstel, isSafari26());
  $('confirm-title').innerHTML = ico('erbij') + ' Rekensterren als app';
  $('confirm-body').innerHTML = `<div id="app-blad">${html}</div>`;
  /* Sluiten naast een paarse knop; alleen is het de ene afsluiter van elk blad,
     "Klaar" (zie klaarKnop). */
  $('confirm-actions').innerHTML = (installeer || kopieerKnop
    ? '<button class="btn small paper" id="app-blad-dicht">Sluiten</button>' : klaarKnop('app-blad-dicht'))
    + (installeer ? '<button class="btn small purple" id="app-blad-installeer">Installeren</button>' : '')
    + (kopieerKnop ? '<button class="btn small purple" id="app-blad-kopieer">Kopieer link</button>' : '');
  $('app-blad-dicht').onclick = closeConfirmModal;
  const mee = $('ab-mee');
  if (mee && meenemen) mee.onclick = () => neemSterrenMee(mee);
  const kop = $('app-blad-kopieer');
  if (kop) kop.onclick = () => kopieer(location.href.split('#')[0]).then(ok => {
    kop.textContent = ok ? '✓ Gekopieerd' : 'Kopiëren lukte niet';
  });
  const ik = $('app-blad-installeer');
  if (ik) ik.onclick = () => {
    const e = installVoorstel;
    installVoorstel = null;   // het voorstel kan maar één keer opgevraagd worden
    closeConfirmModal();
    if (e) e.prompt();
  };
  $('confirm-modal').classList.add('open');
  syncBackGuard();
}
/* Stap 1 op een iPhone met sterren: een ophaallink maken en kopiëren, in
   dezelfde tik (zie kopieerBelofte). Lukt kopiëren niet, dan staat de code er,
   om in de app over te typen. */
function neemSterrenMee(knop) {
  const ok = $('ab-mee-ok');
  knop.disabled = true;
  const link = ozMaakLink();
  kopieerBelofte(link.then(r => ozLinkVan(r.code))).then(gekopieerd => link.then(r => {
    if (!$('app-blad')) return;
    knop.style.display = 'none';
    ok.innerHTML = gekopieerd ? '✓ Gekopieerd' : `Code: <b>${r.code.slice(0, 3)} ${r.code.slice(3)}</b>`;
  })).catch(st => {
    if (!$('app-blad')) return;
    knop.disabled = false;
    ok.innerHTML = `<span class="oz-fout">${ozFoutTekst(typeof st === 'number' ? st : 0)}</span>`;
  });
}

