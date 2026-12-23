(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const form = byId('form');
  const input = byId('domain');
  const start = byId('start');
  const cancel = byId('cancel');
  const alert = byId('error');
  const status = byId('status');
  const fallback = byId('fallback');
  const report = byId('report');
  const manual = byId('manual');
  const self = byId('self');
  const selfStart = self.querySelector('button');
  const manualIntro = manual.querySelector('summary');
  const groups = [
    {
      key:'mobil', title:'Handyansicht',
      next:'Teste zusätzlich auf einem zweiten Handy mit größer eingestellter Schrift, ob alle Texte und Schaltflächen sichtbar bleiben.',
      question:'Kannst du am Handy alle Texte lesen und das Menü bedienen, ohne zu zoomen oder seitlich zu scrollen?',
      tip:'Öffne die Seite im Hochformat auf einem schmalen Handy. Passe zu breite Bilder und feste Spaltenbreiten an. Lass zwischen den Schaltflächen genügend Platz für einen Finger.'
    },
    {
      key:'tempo', title:'Ladezeit',
      next:'Wiederhole den Test nach dem nächsten Bildwechsel mit leerem Browser-Cache.',
      question:'Sind Überschrift und Angebot beim ersten Aufruf über Mobilfunk zügig lesbar?',
      tip:'Teste die Startseite bei ausgeschaltetem WLAN. Verkleinere das größte Bild auf die angezeigte Größe und lade Videos erst nach einem Klick.'
    },
    {
      key:'suche', title:'Suchsichtbarkeit',
      next:'Prüfe als Nächstes, ob jede Leistungsseite einen eigenen passenden Titel hat.',
      question:'Nennt der Titel im Browser-Tab deine wichtigste Leistung und bei einem regionalen Angebot auch den Ort?',
      tip:'Öffne die Seiteneinstellungen. Gib der Startseite einen eigenen Titel, etwa „Fahrradreparatur in Ulm | Radwerk“. Beschreibe darunter kurz Leistung und Einzugsgebiet.'
    },
    {
      key:'angebot', title:'Angebot und Struktur',
      next:'Zeig die Startseite kurz einer Person, die deinen Betrieb noch nicht kennt. Lass sie dein Angebot in einem Satz beschreiben.',
      question:'Sieht man auf den ersten Blick, was dein Betrieb anbietet und für wen?',
      tip:'Ersetze eine allgemeine Begrüßung durch deine konkrete Leistung. Ergänze einen Satz zur Zielgruppe und gliedere die wichtigsten Angebote mit Zwischenüberschriften.'
    },
    {
      key:'kontakt', title:'Kontaktwege',
      next:'Teste auch die letzte Station. Kommt eine eigene Testanfrage im richtigen Postfach an?',
      question:'Kannst du von der Startseite aus direkt anrufen, eine E-Mail schreiben oder eine Anfrage öffnen?',
      tip:'Setze neben das Angebot eine eindeutige Schaltfläche wie „Termin anfragen“. Prüfe auf dem Handy, ob sich das richtige Formular oder die richtige Telefonnummer öffnet.'
    }
  ];
  const labels = {gut:'Positives Signal', hinweis:'Verbesserung möglich', offen:'Offen'};
  const choices = {gut:'Ja', hinweis:'Nein', offen:'Unsicher'};
  function hostOf(raw) {
    // Reject paths, credentials, ports and encoded delimiters before URL normalisation.
    const short = raw.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
    if (short.length > 253 || !/^[\p{L}\p{M}\p{N}.-]+$/u.test(short) || short.endsWith('.')) return '';
    try {
      const host = new URL('https://' + short).hostname;
      if (host.length > 253 || !host.includes('.') || /^\d+(?:\.\d+){3}$/.test(host)) return '';
      const parts = host.split('.');
      if (!parts.every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))) return '';
      const tld = parts[parts.length - 1];
      if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(tld)) return '';
      if (/(^|\.)(?:localhost|local|internal|intranet|lan|home|localdomain|test|invalid|example|onion|arpa|example\.(?:com|net|org))$/.test(host)) return '';
      return host;
    } catch { return ''; }
  }
  function focusOn(node) {
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'start', behavior:'instant'});
  }
  function clearReport() {
    report.hidden = true;
    byId('rows').replaceChildren();
    byId('contact').href = '/anfrage/?paket=check';
  }
  function resetNotice() {
    alert.textContent = '';
    input.removeAttribute('aria-invalid');
    fallback.hidden = true;
    status.textContent = '';
  }
  function invalid() {
    input.setAttribute('aria-invalid', 'true');
    alert.textContent = 'Gib eine öffentliche Domain wie dein-betrieb.de ein. Lass Unterseiten, Zusätze, IP-Adressen und Zugangsdaten weg.';
    input.focus();
    fallback.hidden = false;
  }
  function result(host, items, isSelf) {
    clearReport();
    resetNotice();
    byId('origin').textContent = isSelf ? 'Selbstprüfung' : 'Startseiten-Check';
    if (host) {
      const typed = input.value.trim().replace(/^https?:\/\//i,'').replace(/\/$/,'');
      const display = hostOf(typed) === host ? typed.toLowerCase() : host;
      byId('origin').append(' · ', el('bdi', display));
    }
    byId('report-title').textContent = isSelf ? 'Deine eigenen Angaben' : 'Dein Ergebnis';
    const rows = byId('rows');
    let useful = 0;
    for (const group of groups) {
      const finding = items.find(row => row?.key === group.key);
      const text = typeof finding?.detail === 'string' ? finding.detail.trim() : '';
      const valid = text && ['gut','hinweis','offen'].includes(finding.status);
      const state = valid ? finding.status : 'offen';
      const detail = valid ? text : 'Für diesen Bereich liegt kein auswertbarer Befund vor.';
      const tip = valid && typeof finding.tipp === 'string' && finding.tipp.trim() || group.tip;
      const card = el('article');
      card.dataset.state = state;
      const left = el('div', undefined, 'result-title');
      const heading = el('h3', group.title);
      heading.id = 'title-' + group.key;
      card.setAttribute('aria-labelledby', heading.id);
      left.append(heading, el('span', isSelf ? ({gut:'Ja',hinweis:'Nein',offen:'Offen'})[state] : labels[state], 'badge'));
      const right = el('div');
      right.append(el('p', detail), el('p', tip));
      card.append(left,right);
      rows.append(card);
      if (state !== 'offen') useful++;
    }
    const reason = isSelf ? 'Die Hinweise beruhen auf deinen Antworten.' : 'Das Ergebnis ist eine Momentaufnahme der über HTTPS abgerufenen Startseite.';
    const scope = useful === 5 ? '' : 'Bei „Offen“ fehlen Angaben. Du kannst diese Punkte selbst prüfen.';
    byId('summary').textContent = [reason, scope].filter(Boolean).join(' ');
    if (host) byId('contact').href = '/anfrage/?paket=check&website=' + encodeURIComponent(host);
    report.hidden = false;
    focusOn(report);
  }
  function busy(value) {
    byId('entry').setAttribute('aria-busy', String(value));
    document.body.classList.toggle('busy', value);
    start.disabled = value;
    input.readOnly = value;
    selfStart.disabled = value;
    cancel.hidden = !value;
    start.querySelector('span').textContent = value ? 'Prüfung läuft' : 'Jetzt prüfen';
    status.textContent = value ? 'Deine Startseite wird abgerufen …' : '';
  }
  let active;
  function stop() {
    if (!active) return;
    clearTimeout(active.timer);
    active.cancelWait?.();
    active = null;
    busy(false);
    status.textContent = 'Du hast das Warten beendet. Du kannst neu starten.';
    input.focus();
  }
  cancel.addEventListener('click', stop);
  input.addEventListener('input', () => {
    if (!active) {
      clearReport();
      resetNotice();
      self.reset();
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (active) return;
    clearReport();
    resetNotice();
    const host = hostOf(input.value);
    if (!host) return invalid();
    const request = {};
    active = request;
    busy(true);
    try {
      if (typeof window.BlazeSales?.check !== 'function') throw new Error('Die automatische Prüfung ist gerade nicht verfügbar.');
      const timeout = new Promise((_,reject) => {
        request.cancelWait = () => reject(new Error('Warten beendet.'));
        request.timer = setTimeout(() => reject(new Error('Die Startseite hat innerhalb von 20 Sekunden kein Ergebnis geliefert.')), 20000);
      });
      const data = await Promise.race([window.BlazeSales.check(host), timeout]);
      if (request !== active) return;
      if (data?.ok !== true || !Array.isArray(data.checks) || !data.checks.length) throw new Error('Die Startseite konnte nicht ausgewertet werden.');
      const scanned = typeof data.host === 'string' && hostOf(data.host) || host;
      busy(false);
      manual.open = false;
      result(scanned, data.checks, false);
    } catch (error) {
      if (request !== active) return;
      busy(false);
      const msg = typeof error?.message === 'string' && error.message.trim();
      alert.textContent = (msg && msg.length <= 280 && !/^(?:Failed to fetch|Load failed|NetworkError)/i.test(msg) ? msg : 'Die automatische Prüfung ist gerade nicht verfügbar.');
      fallback.hidden = false;
    } finally {
      clearTimeout(request.timer);
      if (request === active) active = null;
    }
  });
  fallback.addEventListener('click', () => {
    manual.open = true;
    focusOn(manualIntro);
  });
  byId('restart').addEventListener('click', () => {
    clearReport();
    resetNotice();
    input.value = '';
    self.reset();
    manual.open = false;
    input.focus({preventScroll:true});
    byId('headline').scrollIntoView({block:'start'});
  });
  for (const group of groups) {
    const field = el('fieldset');
    field.append(el('legend', group.question));
    const answers = el('div', undefined, 'answers');
    for (const [value,text] of Object.entries(choices)) {
      const label = el('label');
      const radio = el('input');
      radio.type = 'radio';
      radio.value = value;
      radio.name = group.key;
      label.append(radio, text);
      answers.append(label);
    }
    field.append(answers);
    byId('questions').append(field);
  }
  self.addEventListener('change', () => {
    if (byId('origin').textContent.startsWith('Selbstprüfung')) clearReport();
  });
  self.addEventListener('submit', event => {
    event.preventDefault();
    if (active) return;
    const values = new FormData(self);
    const findings = groups.map(group => {
      const answer = values.get(group.key);
      return {
        key:group.key,
        status:answer || 'offen',
        detail:group.question,
        tipp:answer === 'gut' ? group.next : group.tip
      };
    });
    result(hostOf(input.value), findings, true);
  });
  start.disabled = false;
  selfStart.disabled = false;
})();
