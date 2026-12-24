/* One small designer for both entry points. No customer data leaves the
   document while editing. Only "Entwurf anfragen" hands it to the form. */
(() => {
  'use strict';
  const root = document.querySelector('[data-designer]');
  if (!root) return;
  const $ = sel => root.querySelector(sel);
  const all = sel => Array.from(root.querySelectorAll(sel));
  const company = $('[name=company]'), sector = $('[name=industry]'), customSector = $('[name=business]');
  const extra = $('[name=extra]'), picker = $('[name=color]'), reference = $('[name=reference]');
  const key = 'br.designer.v1';
  const presets = {
    baeckerei: ['Korn & Kruste', 'Brot mit', 'Charakter.', 'kruste', 'Unser Sortiment', ['Sauerteigbrot','Feingebäck','Torten','Vorbestellung']],
    handwerk: ['Werkstück', 'Holz nach', 'Maß.', 'kantwerk', 'Projekt anfragen', ['Möbelbau','Innenausbau','Montage','Reparaturen']],
    friseur: ['Studio Luma', 'Ein Schnitt.', 'Dein Stil.', 'luma', 'Termin anfragen', ['Haarschnitt','Farbe','Styling','Beratung']],
    restaurant: ['Casa Oliva', 'Ein Stück', 'Italien.', 'oliva', 'Tisch anfragen', ['Mittagstisch','Abendkarte','Catering','Feiern']],
    rad: ['Ritzelwerk', 'Dein Rad.', 'Dein Weg.', 'ritzel', 'Service anfragen', ['Inspektion','Bremsen','E-Bike','Reifenwechsel']],
    service: ['Form & Feld', 'Ideen mit', 'Wirkung.', null, 'Kontakt aufnehmen', ['Beratung','Planung','Umsetzung','Betreuung']],
    anders: ['Deine Marke', 'Gut, dich', 'zu sehen.', null, 'Kontakt aufnehmen', ['Beratung','Angebot','Service','Kontakt']]
  };
  const goals = {
    onepager: ['Onepager','Alle Leistungen auf einer Seite mit direktem Kontakt','Ein kompakter Auftritt mit deinen Leistungen, Bildern und einem direkten Weg zur Anfrage.','Angebot'],
    'business-website': ['Business-Website','Leistungen und Team auf eigenen Unterseiten','Eigene Seiten für Leistungen, Referenzen und Kontakt. Den Umfang legen wir mit dir fest.','Leistungen'],
    'shop-experience': ['Shop & Experience','Produkte auf Detailseiten zeigen und vergleichen','Produktseiten mit Vergleich und interaktiven Elementen. Eine Shop-Anbindung vereinbaren wir separat.','Produkte'],
    p23: ['Sichtbar in 14 Tagen','Ein Onepager und vier kurze Erklärvideos','Deine Website auf einer Seite plus vier Erklärvideos zu Kundenfragen. Die 14 Tage zählen ab dem vereinbarten Start.','Videos']
  };
  const palette = {'#eb8043':'Terrakotta','#e3b24c':'Honig','#56bd8d':'Salbei','#609cff':'Kornblume','#ab8dec':'Lavendel','#eb758e':'Himbeere'};
  const feedback = $('[data-feedback]'), pills = $('.wd-pills');
  const dialog = $('.wd-dialog');
  const inquire = $('[data-inquire]');
  const demo = new Map(), services = new Map();
  let active = '', lastBrief = null, dirty = false;
  function make(tag, label, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (label) el.textContent = label;
    return el;
  }
  function line(text) { return text.trim().replace(/[\u0000-\u001f\u007f\u2028\u2029\ud800-\udfff]/gu, ' '); }
  function chosen(group) { return $('input[name=' + group + ']:checked').value; }
  function option(group, value) {
    const el = all('[name='+group+']').find(o => o.value === value);
    if (el) el.checked = true;
  }
  function textColor(hex) {
    const rgb = hex.slice(1).match(/../g).map(h => parseInt(h,16)/255)
      .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
    return rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722 > .179 ? '#070607' : '#fff';
  }
  for (const [hex, name] of Object.entries(palette)) {
    const b = make('button');
    b.type = 'button';
    b.title = name;
    b.setAttribute('aria-label', name);
    b.dataset.swatch = hex;
    b.style.setProperty('--swatch',hex);
    b.style.color = textColor(hex);
    b.addEventListener('click', () => { picker.value = hex; update(); });
    $('.wd-swatches').append(b);
  }
  function chooseServices(list) {
    const defaults = presets[sector.value][5];
    const state = services.get(sector.value) || {items:defaults, selected:defaults.slice(0,3)};
    if (list) {
      state.items = [...new Set([...defaults, ...list])];
      state.selected = list;
    }
    services.set(sector.value,state);
    pills.replaceChildren();
    for (const name of state.items) {
      const row = make('label'), input = make('input');
      input.type = 'checkbox';
      input.name = 'service';
      input.value = name;
      input.checked = state.selected.includes(name);
      row.append(input,make('span',name));
      pills.append(row);
    }
    active = sector.value;
  }
  function selected() {
    return all('[name=service]:checked').map(i=>i.value);
  }
  function changeIndustry() {
    if (active && sector.value !== active) extra.value = '';
    chooseServices();
    $('[data-own-industry]').hidden = sector.value !== 'anders';
    company.placeholder = 'z. B. ' + presets[sector.value][0];
  }
  function addService(focus = true) {
    const name = line(extra.value);
    if (!name) { extra.focus(); return; }
    const items = services.get(sector.value).items;
    const match = items.find(n => n.toLocaleLowerCase('de') === name.toLocaleLowerCase('de'));
    const pick = [...new Set([...selected(), match || name])];
    if (pick.length > 4) {
      feedback.textContent = 'Wähle erst eine Leistung ab. In die Vorschau passen vier.';
      return;
    }
    chooseServices(pick);
    extra.value = '';
    update();
    if (focus) extra.focus();
  }
  function brief() {
    const pkg = chosen('goal');
    const industry = sector.value === 'anders' && line(customSector.value) || sector.selectedOptions[0].textContent;
    return {version:1, created: Date.now(), company:line(company.value), industry,
      color:picker.value.toUpperCase(), style:chosen('look'), services:selected(),
      goal:goals[pkg][1], package:pkg, reference:pkg==='p23' && reference.checked};
  }
  function renderDevice(card, data, preset, pkg) {
    const get = q => card.querySelector(q);
    const [sample, first, second, art, button] = preset;
    const shop = data.package === 'shop-experience', videos = data.package === 'p23';
    get('[data-brand]').textContent = data.company || sample;
    get('[data-pages]').textContent = pkg[3];
    get('[data-sector]').textContent = data.industry;
    get('[data-first]').textContent = first;
    get('[data-second]').textContent = second;
    get('[data-button]').textContent = shop ? 'Produkte entdecken' : videos ? 'Videos ansehen' : button;
    const area = get('.wd-image');
    if (area.dataset.industry !== sector.value) {
      area.dataset.industry = sector.value;
      area.replaceChildren();
      if (art) {
        const image = make('img');
        image.src = '/beispiele/' + art + '.svg';
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        area.append(image);
      } else {
        for (let i=0;i<5;i++) area.append(make('i'));
      }
    }
    const offerings = data.services.length ? data.services : ['Über uns','Kontakt'];
    const bar = get('.wd-services');
    bar.replaceChildren(...offerings.map((label,i)=>{
      const part = make('span');
      part.append(make('small',videos ? '▷' : shop ? '↗︎' : '0'+(i+1)), make('b',label));
      return part;
    }));
  }
  function mount(el) {
    const page = $('.wd-page').content.firstElementChild.cloneNode(true);
    el.replaceChildren(page);
    return page;
  }
  for (const el of all('.wd-display')) demo.set(el, mount(el));
  function update(fromInput=true) {
    if (fromInput) dirty = true;
    if (active !== sector.value) changeIndustry();
    const d = brief(), pkg = goals[d.package], preset = presets[sector.value];
    services.get(sector.value).selected = d.services;
    feedback.textContent = '';
    root.style.setProperty('--wd-color', d.color);
    root.style.setProperty('--wd-contrast', textColor(d.color));
    root.dataset.look = d.style;
    root.dataset.sector = sector.value;
    root.dataset.packageId = d.package;
    for (const btn of all('[data-swatch]')) btn.setAttribute('aria-pressed', btn.dataset.swatch===picker.value ? 'true':'false');
    $('.wd-picker').classList.toggle('is-custom', !Object.hasOwn(palette,picker.value));
    $('[data-industry-label]').textContent = d.industry;
    $('[data-style-label]').textContent = d.style;
    $('[data-color-label]').textContent = d.color;
    demo.forEach(card=>renderDevice(card,d,preset,pkg));
    const fixed = d.package === 'p23';
    if (!fixed) reference.checked=false;
    const target = fixed ? 'p23' : 'website&design=' + d.package;
    inquire.href = '/anfrage/?paket=' + target + '&entwurf=1';
    if (lastBrief?.package !== d.package) {
      $('[data-package-title]').textContent = pkg[0];
      $('[data-description]').textContent = pkg[2];
      $('[data-price]').textContent = fixed ? '891 €' : 'Preis auf Anfrage';
      $('[data-discount]').hidden = !fixed;
      $('[data-details]').href = fixed ? '/shop.html#umfang' : '/webdesign/shop/'+d.package+'/';
    }
    lastBrief = d;
  }
  function restore() {
    const stamp = history.state?.brDraft;
    if (!stamp) return false;
    try {
      const data = JSON.parse(sessionStorage.getItem(key));
      if (!data || data.version !== 1 || data.created !== stamp || data.created > Date.now() ||
          Date.now()-data.created > 7200000 || !Object.hasOwn(goals, data.package) ||
          !/^#[a-f0-9]{6}$/i.test(data.color) || !Array.isArray(data.services) ||
          data.services.length > 4 || data.services.some(s => typeof s !== 'string' || s.length > 40) ||
          typeof data.industry !== 'string' || typeof data.company !== 'string') return false;
      company.value = data.company.slice(0,90);
      sector.value = Array.from(sector.options).find(o=>o.textContent===data.industry)?.value || 'anders';
      if (sector.value==='anders') customSector.value = data.industry.slice(0,60);
      changeIndustry();
      chooseServices(data.services);
      picker.value = data.color;
      option('look',data.style);
      option('goal',data.package);
      reference.checked = data.reference === true;
      return true;
    } catch { return false; }
  }
  function finishExtra() {
    if (!line(extra.value)) return true;
    addService(false);
    if (!line(extra.value)) return true;
    extra.focus();
    return false;
  }
  function handover(event) {
    if (!finishExtra()) { event.preventDefault(); return; }
    const d = brief();
    try {
      sessionStorage.setItem(key,JSON.stringify(d));
      history.replaceState({...history.state,brDraft:d.created},'');
    } catch {}
  }
  inquire.addEventListener('click', handover);
  inquire.addEventListener('auxclick', e=>{if(e.button===1) handover(e);});
  root.addEventListener('input',e=>{
    if (e.target.name==='extra' || e.target.name==='service' || e.target.type==='radio') return;
    update();
  });
  root.addEventListener('change',e=>{
    if (e.target.name==='service' && selected().length>4) {
      e.target.checked = false;
      feedback.textContent = 'Wähle erst eine Leistung ab. In die Vorschau passen vier.';
      return;
    }
    if (e.target.name!=='extra') update();
  });
  $('[data-add]').addEventListener('click',()=>addService());
  extra.addEventListener('keydown',e=>{ if(e.key==='Enter' && !e.isComposing){e.preventDefault();addService();} });
  $('[data-reset]').addEventListener('click',()=>{
    try {
      const {brDraft,...rest} = history.state || {};
      if (brDraft === JSON.parse(sessionStorage.getItem(key))?.created) sessionStorage.removeItem(key);
      history.replaceState(rest,'');
    } catch {}
    services.clear();
    sector.selectedIndex=0;
    company.value=customSector.value=extra.value='';
    picker.value=picker.defaultValue;
    option('look','Editorial');
    option('goal','onepager');
    reference.checked=false;
    active='';
    update();
    feedback.textContent='Beispielentwurf wiederhergestellt.';
  });
  $('[data-download]').addEventListener('click',()=>{
    if (!finishExtra()) return;
    const d = brief(), pkg = goals[d.package];
    const lines=['BlazeRidge · Website-Entwurf', '', d.company || '(Firmenname noch offen)', d.industry,
      d.style+' · '+d.color, 'Leistungen – '+(d.services.join(', ') || 'noch offen'), '', d.goal,
      pkg[0]+' · '+(d.package==='p23' ? '891 € statt 990 € (10 % Startrabatt bis 31.01.2027)' : 'Preis auf Anfrage'),
      pkg[2], d.package==='p23' ? (d.reference ? 'Referenzpreis angefragt, vorbehaltlich Prüfung. ' : '') +
        '621 € statt 690 € für die ersten drei regionalen Betriebe mit Freigabe als Beispiel. Endpreise gemäß § 19 UStG. Keine Umsatzsteuer.' : '',
      'https://blazeridge.de'+$('[data-details]').getAttribute('href'),'','Unverbindlicher Entwurf. Keine Anfrage versendet.'];
    const url = URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
    const a=make('a');
    a.href=url;
    a.download='BlazeRidge-Website-Entwurf.txt';
    document.body.append(a);
    a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),20000);
  });
  function zoomView(kind) {
    const box = $('.wd-zoom-frame');
    box.dataset.size = kind;
    for (const b of all('[data-view]')) b.setAttribute('aria-pressed',String(b.dataset.view===kind));
    const d = brief();
    renderDevice(mount(box),d,presets[sector.value],goals[d.package]);
  }
  all('[data-view]').forEach(btn=>btn.addEventListener('click',()=>zoomView(btn.dataset.view)));
  $('[data-zoom]').addEventListener('click',()=>{
    zoomView(innerWidth < 720 ? 'phone' : 'laptop');
    dialog.showModal();
  });
  $('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  const preset = new URLSearchParams(location.search).get('paket');
  if (preset && Object.hasOwn(goals,preset)) option('goal',preset);
  restore();
  update(false);
  $('.wd-tools').hidden=$('.wd-work').hidden=false;
  addEventListener('pageshow',e=>{
    if (!dirty && !e.persisted) restore();
    update(false);
  });
  let off = false;
  try { off = localStorage.getItem('blazeridge.reduceMotion') === '1'; } catch {}
  if (!off && 'IntersectionObserver' in window && !navigator.connection?.saveData &&
     !matchMedia('(prefers-reduced-motion: reduce)').matches && !root.closest('.motion-off') &&
     !new URLSearchParams(location.search).has('static')) {
    const observer = new IntersectionObserver(items=>{
      if (!items[0].isIntersecting) return;
      root.classList.add('wd-in');
      observer.disconnect();
    },{threshold:.18});
    observer.observe($('.wd-stage'));
  }
})();
