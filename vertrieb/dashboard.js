(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const text = value => String(value ?? '');
  const node = (tag, content, cls) => {
    const item = document.createElement(tag);
    if (content !== undefined) item.textContent = text(content);
    if (cls) item.className = cls;
    return item;
  };
  const stages = new Map([
    ['neu','Neu'], ['gespraech','Im Gespräch'], ['angebot','Angebot'],
    ['gewonnen','Gewonnen'], ['verloren','Verloren']
  ]);
  const offers = new Map([
    ['p23','Website und vier Videos'], ['website','Website'],
    ['video','Kurzvideos'], ['check','Website-Check']
  ]);
  const views = Array.from(document.querySelectorAll('[data-view]'));
  const detailIds = ['offer','when','business','subtitle','person','email','site','message','length','feedback','save-error','due'];
  let rows = [], selected = null, view = 'alle', limit = 30;
  let generation = 0, saving = false, loggingOut = false;
  const berlin = 'Europe/Berlin';
  const formatter = new Intl.DateTimeFormat('sv-SE', {timeZone:berlin, year:'numeric', month:'2-digit', day:'2-digit'});
  const longDate = new Intl.DateTimeFormat('de-DE',{timeZone:berlin,dateStyle:'full'});
  const shortDate = new Intl.DateTimeFormat('de-DE',{timeZone:berlin,dateStyle:'short'});
  const received = new Intl.DateTimeFormat('de-DE',{timeZone:berlin,dateStyle:'medium',timeStyle:'short'});
  let today = formatter.format(new Date());
  function stamp(iso, format) {
    if (!iso) return '—';
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '—' : format.format(date);
  }
  function due(item) {
    const date = item.wiedervorlage;
    if (!date || ['gewonnen','verloren'].includes(item.status)) return '';
    if (date === today) return 'heute';
    return date < today ? 'offen' : 'spaeter';
  }
  function dueText(item) {
    const kind = due(item);
    const date = text(item.wiedervorlage).split('-').reverse().join('.');
    if (kind === 'heute') return 'Heute fällig';
    if (kind === 'offen') return 'Überfällig · ' + date;
    if (kind === 'spaeter') return date;
    return '';
  }
  function dueClass(item) {
    return due(item) === 'offen' ? 'late' : due(item) === 'heute' ? 'now' : '';
  }
  function setOptions(id, choices) {
    for (const [value,name] of choices) $(id).add(new Option(name,value));
  }
  setOptions('filter-status', stages);
  setOptions('stage', stages);
  setOptions('filter-offer', offers);
  function payload() {
    return {status:$('stage').value, notiz:$('notes').value, wiedervorlage:$('follow').value || null};
  }
  function dirty() {
    if (!selected) return false;
    const edit = payload();
    return edit.status !== selected.status || edit.notiz !== text(selected.notiz).replace(/\r\n?/g,'\n') ||
      edit.wiedervorlage !== (selected.wiedervorlage || null);
  }
  function canDiscard() {
    return !dirty() || window.confirm('Ungespeicherte Änderungen verwerfen?');
  }
  function clearDetail() {
    selected = null;
    $('detail').hidden = true;
    $('outside').hidden = true;
    $('empty').hidden = false;
    $('reply').hidden = true;
    $('reply').removeAttribute('href');
    for (const id of detailIds) $(id).textContent = '';
    $('update').reset();
    $('notes').value = '';
    $('follow').value = '';
    $('fields').disabled = false;
  }
  function resetFilters(next = 'alle') {
    view = next;
    limit = 30;
    for (const id of ['search','filter-status','filter-offer']) $(id).value = '';
  }
  function clearPrivate() {
    generation++;
    $('desk').hidden = true;
    $('refresh').hidden = true;
    $('refresh').disabled = false;
    $('logout').hidden = true;
    rows = [];
    setSaving(false);
    clearDetail();
    resetFilters();
    $('records').replaceChildren();
    $('matches').textContent = '';
    $('today').textContent = '';
    $('empty').textContent = '';
    for (const btn of views) $('n-'+btn.dataset.view).textContent = '';
    $('n-offen').parentElement.classList.remove('late');
  }
  function showGate(mode) {
    clearPrivate();
    const messages = {
      loading:'Zugang wird geprüft …',
      LOGIN:'Melde dich im neuen Tab an. Komm danach hierher zurück und prüfe deinen Zugang erneut. Der Vertrieb ist für freigeschaltete Konten reserviert.',
      DENIED:'Dieses Konto hat keinen Zugriff auf den Vertrieb. Melde dich ab, um das Konto zu wechseln.',
      error:'Die Anfragen konnten nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.',
      leaving:'Du wirst abgemeldet …',
      left:'Du bist abgemeldet. Für den Zugriff musst du dich erneut anmelden.',
      failed:'Die Anzeige wurde geleert. Die Abmeldung ist fehlgeschlagen. Bitte versuche es erneut.',
      changed:'Die Sitzung hat sich geändert. Bitte prüfe deinen Zugang erneut.'
    };
    $('gate').hidden = false;
    $('gate-text').textContent = messages[mode];
    $('auth-links').hidden = !['LOGIN','left'].includes(mode);
    $('retry').hidden = ['loading','leaving'].includes(mode);
    $('logout').hidden = !['DENIED','failed','error'].includes(mode);
  }
  function belongs(item, scope) {
    if (scope === 'alle') return true;
    if (scope === 'neu') return item.status === 'neu';
    return due(item) === scope;
  }
  function overview() {
    today = formatter.format(new Date());
    $('today').textContent = longDate.format(new Date()) + ' · Berlin';
    for (const button of views) {
      const key = button.dataset.view;
      const count = rows.filter(r => belongs(r,key)).length;
      $('n-'+key).textContent = count;
      button.setAttribute('aria-pressed',String(key===view));
      button.classList.toggle('late',key==='offen' && count>0);
    }
  }
  function filteredRows() {
    const search = $('search').value.toLocaleLowerCase('de').trim().split(/\s+/).filter(Boolean);
    const status = $('filter-status').value;
    const offer = $('filter-offer').value;
    return rows.filter(r => {
      if (!belongs(r,view) || (status && r.status !== status) || (offer && r.paket !== offer)) return false;
      if (!search.length) return true;
      const all = [r.betrieb,r.name,r.ort,r.email,r.branche,r.website,r.nachricht,r.notiz,offers.get(r.paket)].join(' ').toLocaleLowerCase('de');
      return search.every(term=>all.includes(term));
    });
  }
  function drawList() {
    if ($('desk').hidden) return;
    overview();
    const results = filteredRows();
    $('matches').textContent = results.length + (results.length===1 ? ' Anfrage' : ' Anfragen');
    $('more').hidden = results.length<=limit;
    $('outside').hidden = !selected || results.some(item=>item.id===selected.id);
    $('clear').disabled = !($('search').value || $('filter-status').value || $('filter-offer').value || view !== 'alle');
    const frag = document.createDocumentFragment();
    for (const item of results.slice(0,limit)) {
      const li = node('li');
      const button = node('button',undefined,'record');
      button.type = 'button';
      button.setAttribute('aria-controls','detail');
      if (item.id === selected?.id) button.setAttribute('aria-current','true');
      button.disabled = saving;
      const title = node('span',undefined,'rowtop');
      title.append(node('strong',item.betrieb || item.name || 'Anfrage'),node('time',stamp(item.created_at,shortDate)));
      const info = node('span',[item.ort,offers.get(item.paket)].filter(Boolean).join(' · '),'context');
      const bottom = node('span',undefined,'bottom');
      const state = node('span',stages.get(item.status) || 'Offen','status');
      if (stages.has(item.status)) state.dataset.status = item.status;
      bottom.append(state,node('span',dueText(item),dueClass(item)));
      button.append(title,info,bottom);
      button.addEventListener('click',() => {
        if (saving || $('desk').hidden) return;
        if (item.id !== selected?.id) {
          if (!canDiscard()) return;
          select(item);
          drawList();
        }
        $('detail').focus({preventScroll:true});
        if (window.matchMedia('(max-width:870px)').matches) $('detail').scrollIntoView({block:'start'});
        else if ($('detail').getBoundingClientRect().top < 0) $('detail').scrollIntoView({block:'start'});
      });
      li.append(button);
      frag.append(li);
    }
    if (!results.length) frag.append(node('li',rows.length ? 'Keine passenden Anfragen.' : 'Noch keine Anfragen.','hint'));
    $('records').replaceChildren(frag);
    if (!selected) $('empty').textContent = rows.length ? 'Wähle eine Anfrage aus.' : 'Neue Anfragen erscheinen hier.';
  }
  function valuesChanged() {
    if (!selected) return;
    const edit = payload();
    $('length').textContent = edit.notiz.length + ' / 3000 Zeichen';
    $('clear-date').disabled = !edit.wiedervorlage;
    $('due').textContent = edit.wiedervorlage ? dueText(edit) || 'Abgeschlossen · keine Fälligkeit' : 'Kein Termin';
    $('due').className = dueClass(edit);
    $('save').disabled = $('undo').disabled = !dirty() || saving;
  }
  function select(item) {
    clearDetail();
    selected = item;
    $('empty').hidden = true;
    $('detail').hidden = false;
    $('offer').textContent = offers.get(item.paket) || 'Anfrage';
    $('when').textContent = stamp(item.created_at,received) + ' · Berlin';
    $('business').textContent = item.betrieb || item.name || 'Anfrage';
    $('subtitle').textContent = [item.branche,item.ort].filter(Boolean).join(' · ');
    $('person').textContent = item.name || '—';
    $('site').textContent = item.website || '—';
    $('email').textContent = item.email || '—';
    $('message').textContent = item.nachricht || 'Keine Nachricht.';
    const mail = text(item.email).trim();
    if (mail.length <= 254 && /^[a-z0-9._+\-]+@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(mail)) {
      $('reply').href = 'mailto:' + encodeURIComponent(mail).replace('%40','@');
      $('reply').hidden = false;
    }
    $('stage').value = item.status;
    $('follow').value = item.wiedervorlage || '';
    $('notes').value = text(item.notiz);
    valuesChanged();
  }
  function authProblem(error) {
    return error?.code === 'LOGIN' || error?.code === 'DENIED';
  }
  async function load() {
    if (saving || loggingOut || !canDiscard()) return;
    showGate('loading');
    const token = generation;
    try {
      const data = await window.BlazeCRM.list();
      if (token !== generation) return;
      if (!Array.isArray(data)) throw new Error();
      rows = data.slice();
      $('gate').hidden = true;
      $('desk').hidden = false;
      $('refresh').hidden = false;
      $('logout').hidden = false;
      if (rows.length) select(rows[0]);
      drawList();
    } catch (error) {
      if (token === generation) showGate(authProblem(error) ? error.code : 'error');
    }
  }
  function applyFilter() {
    if ($('desk').hidden || saving) return;
    limit = 30;
    const matches = filteredRows();
    if (!dirty() && !matches.some(item=>item.id===selected?.id)) {
      if (matches.length) select(matches[0]);
      else clearDetail();
    }
    drawList();
  }
  for (const btn of views) btn.addEventListener('click',() => {
    if (saving) return;
    resetFilters(btn.dataset.view);
    applyFilter();
  });
  $('filter-status').addEventListener('change',() => {
    if (view === 'neu' && $('filter-status').value && $('filter-status').value !== 'neu') view = 'alle';
    applyFilter();
  });
  $('filter-offer').addEventListener('change',applyFilter);
  $('search').addEventListener('input',applyFilter);
  $('clear').addEventListener('click',() => {
    resetFilters();
    applyFilter();
  });
  $('more').addEventListener('click',() => {
    limit += 30;
    drawList();
  });
  $('refresh').addEventListener('click',load);
  $('retry').addEventListener('click',event=>{ event.preventDefault(); load(); });
  $('clear-date').addEventListener('click',() => {
    $('follow').value = '';
    $('follow').dispatchEvent(new Event('input',{bubbles:true}));
  });
  $('update').addEventListener('input',() => {
    $('feedback').textContent = '';
    $('save-error').textContent = '';
    valuesChanged();
  });
  $('undo').addEventListener('click',() => {
    if (selected && !saving && canDiscard()) select(selected);
  });
  function setSaving(value) {
    saving = value;
    $('update').setAttribute('aria-busy',String(value));
    $('fields').disabled = value;
    $('refresh').disabled = value;
    for (const control of [...views,$('search'),$('filter-status'),$('filter-offer'),$('clear'),$('more')]) control.disabled = value;
    $('save').textContent = value ? 'Speichert …' : 'Speichern';
  }
  $('update').addEventListener('submit',async event => {
    event.preventDefault();
    if (saving || !dirty() || !selected || $('desk').hidden) return;
    const edit = payload();
    if (!stages.has(edit.status) || edit.notiz.length>3000) return;
    const token = generation;
    const id = selected.id;
    $('feedback').textContent = '';
    $('save-error').textContent = '';
    setSaving(true);
    try {
      const updated = await window.BlazeCRM.update(id,selected.updated_at,edit);
      if (token !== generation) return;
      if (!updated || updated.id !== id) throw new Error('Die Änderung konnte nicht bestätigt werden. Bitte aktualisieren.');
      rows = rows.map(item=>item.id===id ? updated : item);
      select(updated);
      $('feedback').textContent = 'Gespeichert.';
    } catch (error) {
      if (token !== generation) return;
      if (authProblem(error)) { showGate(error.code); return; }
      const message = text(error?.message);
      $('save-error').textContent = message && message.length<=240 ? message : 'Speichern fehlgeschlagen. Prüfe die Verbindung und versuche es erneut.';
    } finally {
      if (token === generation) {
        setSaving(false);
        valuesChanged();
        drawList();
      }
    }
  });
  $('logout').addEventListener('click',async () => {
    if (loggingOut || (!saving && !canDiscard())) return;
    loggingOut = true;
    showGate('leaving');
    const token = generation;
    try {
      await window.BlazeCRM.logout();
      if (token===generation) showGate('left');
    } catch {
      if (token===generation) showGate('failed');
    } finally {
      loggingOut = false;
    }
  });
  window.addEventListener('br:session-ended', () => showGate('LOGIN'));
  window.addEventListener('storage',event => {
    if (!loggingOut && (event.key === null || event.key === 'blazeridge-auth')) showGate('changed');
  });
  window.addEventListener('beforeunload',event=>{
    if (dirty()) { event.preventDefault(); event.returnValue = true; }
  });
  window.addEventListener('pagehide',() => showGate('changed'));
  window.addEventListener('pageshow',event=>{ if (event.persisted) load(); });
  function midnight() {
    if (!$('desk').hidden && today !== formatter.format(new Date())) {
      drawList();
      valuesChanged();
    }
  }
  window.setInterval(midnight,60000);
  document.addEventListener('visibilitychange',midnight);
  load();
})();
