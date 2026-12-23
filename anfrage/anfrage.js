(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const form = byId('request');
  const topics = byId('topics');
  const more = byId('more');
  const submit = byId('submit');
  const submitLabel = submit.querySelector('span');
  const reference = byId('reference');
  const design = byId('design');
  const designs = new Map([
    ['onepager', 'Onepager'],
    ['business-website', 'Business-Website'],
    ['shop-experience', 'Shop & Experience']
  ]);
  const message = byId('nachricht');
  const problem = byId('problem');
  const draft = byId('mail-draft');
  const fallbackAddress = 'einkaufnow@outlook.de';
  const referenceRequest = 'Bitte prüft den Referenzpreis für uns.';
  const params = new URLSearchParams(window.location.search);
  const transferKey = 'br.designer.v1';
  const transfer = byId('design-transfer');
  const transferStatus = byId('transfer-status');
  const removeDesign = byId('remove-design');
  const reviewDesign = byId('review-design');
  let transferSource = null;
  // Kept only in this page. A retry of the same submission reuses its key.
  const sentKeys = new Map();
  let pending = false;
  let accepted = false;

  const packages = {
    p23: {
      subject: 'Anfrage – Sichtbar in 14 Tagen',
      opening: 'ich interessiere mich für den Onepager mit vier Erklärvideos.',
      prompt: 'Was bietest du an und was sollen deine Kunden online machen können?'
    },
    website: {
      subject: 'Anfrage – Webdesign',
      opening: 'ich interessiere mich für eine Website.',
      prompt: 'Zum Beispiel möchte ich, dass Kunden unsere Leistungen finden und einen Termin anfragen können.'
    },
    video: {
      subject: 'Anfrage – Kurzvideos',
      opening: 'ich interessiere mich für Kurzvideos.',
      prompt: 'Welche Frage soll dein Video beantworten und wo möchtest du es zeigen?'
    },
    check: {
      subject: 'Anfrage – Beratung nach dem Website-Check',
      opening: 'ich möchte einen Punkt aus dem Website-Check besprechen.',
      prompt: 'Was ist dir beim Check aufgefallen und wobei brauchst du Hilfe?'
    }
  };

  function packageId() {
    return topics.querySelector('input:checked').value;
  }
  function referenceSelected() {
    return packageId() === 'p23' && reference.checked;
  }
  function selectedDesign() {
    return packageId() === 'website' ? designs.get(design.value) : undefined;
  }
  function suffix() {
    const name = selectedDesign();
    if (name) return '\n\nWebdesign-Paket: ' + name;
    return referenceSelected() ? '\n\n' + referenceRequest : '';
  }
  // Optional website preferences use the existing inquiry text field, including
  // its length limit and the email fallback. Do not modify the visitor's text.
  const preferences = byId('preferences');
  const prefPreview = byId('pref-preview');
  const prefCount = byId('pref-count');
  function wishLines() {
    if (packageId() === 'video') return [];
    const extras = Array.from(preferences.querySelectorAll('input[name=wunsch]:checked'), item => item.value);
    const lines = [];
    function include(label, value) {
      const text = value.trim().replace(/\r\n?/g, '\n');
      if (text) lines.push(label + ' – ' + text);
    }
    include('Stil', byId('pref-style').value);
    include('Wunschfarben', byId('pref-color').value);
    include('Funktionen', extras.join(', '));
    include('Beispielseite', byId('pref-example').value);
    include('Budget', byId('pref-budget').value);
    include('Wunschtermin', byId('pref-date').value);
    include('Weitere Wünsche', byId('pref-notes').value);
    return lines;
  }
  function combinedSuffix(lines = wishLines()) {
    return (lines.length ? '\n\nMeine Website-Wünsche\n' + lines.join('\n') : '') + suffix();
  }
  function updatePreferences() {
    const lines = wishLines();
    const has = lines.length > 0;
    preferences.hidden = packageId() === 'video';
    prefPreview.closest('.pref-result').hidden = !has;
    prefPreview.textContent = lines.join('\n');
    byId('pref-status').textContent = has ? (lines.length === 1 ? '1 Angabe' : lines.length + ' Angaben') : 'Optional';
    const limit = 2000 - combinedSuffix(lines).length;
    message.maxLength = Math.max(0, limit);
    const excess = message.value.trim().length - limit;
    prefCount.hidden = !has;
    prefCount.textContent = !has ? '' : excess > 0
      ? 'Bitte kürze deine Nachricht oder Wünsche um ' + excess + ' Zeichen.'
      : (2000 + excess) + ' von 2.000 Zeichen mit Nachricht und Auswahl';
    prefCount.classList.toggle('over',excess > 0);
    if (excess > 0) {
      fieldError(message, has ? prefCount.textContent : 'Bitte kürze deine Nachricht um ' + excess + ' Zeichen.');
    } else if (message.value.trim() && message.hasAttribute('aria-invalid')) {
      fieldError(message, '');
    }
  }
  function updateTopic() {
    const current = packageId();
    form.querySelectorAll('[data-package]').forEach(section => {
      section.hidden = section.dataset.package !== current;
    });
    reference.disabled = pending || current !== 'p23';
    design.disabled = pending || current !== 'website';
    const name = selectedDesign();
    byId('design-note').textContent = name ? 'Du fragst „' + name + '“ unverbindlich an.' : '';
    const withReference = referenceSelected();
    byId('referenz-text').hidden = !withReference;
    byId('location-note').hidden = !withReference;
    message.setAttribute('aria-describedby', withReference ? 'nachricht-error referenz-text pref-count' : 'nachricht-error pref-count');
    if (withReference) byId('ort').setAttribute('aria-describedby', 'location-note');
    else byId('ort').removeAttribute('aria-describedby');
    updatePreferences();
    message.placeholder = packages[current].prompt;
    if (withReference || current === 'check') more.open = true;
  }

  // Read only a hostname. Never follow the submitted URL, embed it or send a path.
  function domainOnly(value) {
    const raw = value.trim();
    if (!raw) return '';
    if (/[\u0000-\u0020\u007f<>"'@\\]/.test(raw)) return null;
    const input = raw.replace(/^https?:\/\//i, '');
    const hostPart = input.split(/[/?#]/, 1)[0];
    if (!hostPart || hostPart.includes(':') || hostPart.includes('%')) return null;
    try {
      const parsed = new URL('https://' + input);
      const host = parsed.hostname.replace(/\.$/, '').toLowerCase();
      if (host.length > 253 || !host.includes('.') || /^\d+(?:\.\d+){3}$/.test(host)) return null;
      if (!host.split('.').every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))) return null;
      return host;
    } catch {
      return null;
    }
  }

  // Only an explicit handoff in this tab can prefill the form. Never read a
  // business name or message from URL parameters, or post anything on load.
  function readBrief() {
    try {
      const raw = sessionStorage.getItem(transferKey);
      if (!raw || raw.length > 12000) return;
      const d = JSON.parse(raw);
      if (!d || d.version !== 1 || !Number.isSafeInteger(d.created)) return;
      const age = Date.now() - d.created;
      if (age < 0 || age > 7200000) {
        sessionStorage.removeItem(transferKey);
        return;
      }
      const target = params.get('paket');
      const product = target === 'p23' ? target : target === 'website' && designs.has(design.value) ? design.value : '';
      if (!product || d.package !== product || typeof d.reference !== 'boolean') return;
      // Reusing a history entry must not import a newer draft, even if the
      // visitor chose the same package again. Remember only its timestamp.
      if (history.state?.brDesignTime && history.state.brDesignTime !== d.created) return;
      const line = (s, max) => typeof s === 'string' && s.length <= max &&
        !/[\u0000-\u001f\u007f\u2028\u2029\ud800-\udfff]/u.test(s);
      if (!line(d.company, 120) || !line(d.industry, 80) || !line(d.style, 100) ||
          !line(d.goal, 240) || !line(d.color, 7) || !/^#[0-9a-f]{6}$/i.test(d.color) ||
          !Array.isArray(d.services) || d.services.length > 12 ||
          !d.services.every(s => line(s, 100))) return;
      try { history.replaceState({...history.state, brDesignTime:d.created}, ''); } catch {}
      transferSource = raw;
      return d;
    } catch { return; }
  }
  function forgetBrief() {
    if (!transferSource) return;
    try {
      // Another history entry can already have a different design.
      if (sessionStorage.getItem(transferKey) === transferSource) sessionStorage.removeItem(transferKey);
    } catch {}
    transferSource = null;
    try {
      const url = new URL(location.href);
      url.searchParams.delete('entwurf');
      const state = {...history.state};
      delete state.brDesignTime;
      history.replaceState(state, '', url.href);
    } catch {}
  }
  function importBrief() {
    if (params.get('entwurf') !== '1') return;
    const data = readBrief();
    transfer.hidden = false;
    if (!data) {
      transferStatus.textContent = 'Der Entwurf ist in diesem Tab nicht verfügbar. Du kannst dein Projekt direkt im Formular beschreiben.';
      return;
    }
    const services = data.services.map(s => s.trim()).filter(Boolean);
    const text = [
      'So stelle ich mir meine Website vor.',
      data.goal.trim() && 'Ziel – ' + data.goal.trim(),
      services.length && 'Leistungen – ' + services.join(', '),
      data.style.trim() && 'Stil – ' + data.style.trim(),
      'Akzentfarbe – ' + data.color.toUpperCase()
    ].filter(Boolean).join('\n');
    const values = new Map([
      [byId('betrieb'), data.company.trim()],
      [byId('branche'), data.industry.trim()],
      [message, text]
    ]);
    // Leave restored form fields and manually entered text untouched.
    for (const [field, value] of values) {
      if (!field.value) field.value = value;
    }
    const withReference = data.package === 'p23' && data.reference;
    if (withReference) reference.checked = true;
    if (byId('branche').value) more.open = true;
    message.rows = 7;
    const hint = byId('pref-intro');
    const originalHint = hint.textContent;
    hint.textContent = 'Dein Entwurf steht in der Nachricht. Ergänze hier weitere Wünsche. Stil und Farbe kannst du auch direkt in der Nachricht ändern.';
    form.querySelector('.choice .intro').hidden = true;
    const reload = performance.getEntriesByType?.('navigation')[0]?.type === 'reload';
    transferStatus.textContent = reload
      ? 'Entwurf erneut geladen. Prüfe vor dem Senden, ob deine Änderungen noch da sind.'
      : 'Entwurf übernommen. Prüfe deine Angaben und ergänze deine E-Mail-Adresse. Erst mit „Anfrage senden“ geht dein Entwurf an uns.';
    byId('transfer-actions').hidden = false;
    reviewDesign.addEventListener('click', () => message.focus());
    removeDesign.addEventListener('click', () => {
      if (pending || accepted) return;
      forgetBrief();
      for (const [field, value] of values) {
        if (field.value === value) {
          field.value = '';
          fieldError(field, '');
        }
      }
      if (withReference) reference.checked = false;
      message.rows = 4;
      hint.textContent = originalHint;
      problem.hidden = true;
      draft.value = '';
      byId('email-link').href = 'mailto:' + fallbackAddress;
      byId('transfer-actions').hidden = true;
      transferStatus.textContent = 'Entwurf entfernt. Eigene Änderungen bleiben erhalten.';
      updateTopic();
      byId('betrieb').focus();
    });
  }
  function prefill() {
    const selected = params.get('paket');
    for (const option of topics.querySelectorAll('input')) {
      if (option.value === selected) option.checked = true;
    }
    const chosen = params.get('design');
    design.value = selected === 'website' && designs.has(chosen) ? chosen : '';
    const sector = (params.get('branche') || '').trim();
    if (sector.length <= 80 && !/[\u0000-\u001f\u007f<>]/.test(sector)) byId('branche').value = sector;
    byId('website').value = domainOnly(params.get('website') || '') || '';
    if (byId('website').value || byId('branche').value) more.open = true;
    importBrief();
    updateTopic();
  }

  function fieldError(field, text) {
    const node = byId(field.id + '-error');
    if (!node) return;
    if (text) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    node.textContent = text;
  }
  function collect() {
    const clean = id => byId(id).value.trim();
    const website = domainOnly(clean('website'));
    const email = clean('email');
    const text = clean('nachricht');
    const values = {
      paket: packageId(),
      betrieb: clean('betrieb'),
      email,
      nachricht: text + combinedSuffix(),
      ort: clean('ort'),
      branche: clean('branche'),
      website,
      name: clean('name'),
      company_url: ''
    };
    const issues = {
      betrieb: !values.betrieb || values.betrieb.length > 120 ? 'Gib den Namen deines Betriebs ein.' : '',
      email: !email || email.length > 254 || !byId('email').validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? 'Prüfe deine E-Mail-Adresse, zum Beispiel name@betrieb.de.' : '',
      nachricht: !text ? 'Beschreib kurz dein Vorhaben.' : values.nachricht.length > 2000
        ? (wishLines().length ? 'Bitte kürze deine Nachricht oder Wünsche um ' : 'Bitte kürze deine Nachricht um ') + (values.nachricht.length - 2000) + ' Zeichen.' : '',
      website: website === null ? 'Gib eine Domain wie beispiel.de ein oder lass das Feld leer.' : ''
    };
    for (const [id, error] of Object.entries(issues)) fieldError(byId(id), error);
    const first = Object.keys(issues).find(id => issues[id]);
    if (first) {
      if (first === 'website') more.open = true;
      byId(first).focus();
      return null;
    }
    byId('website').value = website;
    return values;
  }

  function newId() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const chars = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    return [chars.slice(0,8), chars.slice(8,12), chars.slice(12,16), chars.slice(16,20), chars.slice(20)].join('-');
  }
  function busy(value) {
    pending = value;
    form.setAttribute('aria-busy', String(value));
    topics.disabled = value;
    reviewDesign.disabled = value;
    removeDesign.disabled = value;
    byId('contact-fields').disabled = value;
    reference.disabled = value || packageId() !== 'p23';
    design.disabled = value || packageId() !== 'website';
    submit.disabled = value || accepted;
    submitLabel.textContent = value ? 'Anfrage wird gesendet …' : 'Anfrage senden';
    byId('status').textContent = value ? 'Bitte warte auf die Bestätigung.' : '';
  }
  function failed(values, reason) {
    const topic = packages[values.paket];
    const lines = [
      'Hallo BlazeRidge,', '', topic.opening, '',
      'Betrieb und Ort: ' + [values.betrieb, values.ort].filter(Boolean).join(', '),
      values.branche && 'Branche: ' + values.branche,
      values.website && 'Website: ' + values.website,
      'E-Mail: ' + values.email
    ].filter((line, i) => line || i === 1 || i === 3);
    const body = [...lines, '', values.nachricht, '', 'Viele Grüße', values.name].join('\r\n').trim();
    byId('reason').textContent = reason;
    byId('copy-status').textContent = '';
    draft.value = 'Betreff: ' + topic.subject + '\n\n' + body;
    const uri = 'mailto:' + fallbackAddress + '?subject=' + encodeURIComponent(topic.subject);
    const withBody = uri + '&body=' + encodeURIComponent(body);
    byId('email-link').href = withBody.length <= 1950 ? withBody : uri;
    problem.hidden = false;
    byId('problem-head').focus();
  }
  async function send(event) {
    event.preventDefault();
    if (pending || accepted) return;
    problem.hidden = true;
    byId('status').textContent = '';
    if (byId('company_url').value) {
      byId('status').textContent = 'Anfrage nicht gesendet. Schreib uns bitte direkt per E-Mail.';
      return;
    }
    updatePreferences();
    const values = collect();
    if (!values) return;
    busy(true);
    let issue = '';
    try {
      if (typeof window.BlazeSales?.request !== 'function') throw new Error('Das Formular ist gerade nicht erreichbar.');
      const fingerprint = JSON.stringify(values);
      if (!sentKeys.has(fingerprint)) sentKeys.set(fingerprint, newId());
      const id = sentKeys.get(fingerprint);
      const result = await window.BlazeSales.request({id, ...values});
      if (result?.ok !== true || result.id !== id) {
        throw new Error('Die Bestätigung konnte nicht geprüft werden.');
      }
      accepted = true;
    } catch (error) {
      issue = error instanceof Error && !(error instanceof TypeError) && error.message
        ? error.message : 'Wir konnten den Eingang deiner Anfrage nicht bestätigen.';
    } finally {
      busy(false);
    }
    if (!accepted) {
      failed(values, issue);
      return;
    }
    byId('reply').textContent = values.email;
    forgetBrief();
    form.hidden = true;
    byId('success').hidden = false;
    byId('success-title').focus();
    sentKeys.clear();
  }

  form.addEventListener('submit', send);
  form.noValidate = true;
  form.addEventListener('input', event => {
    if (event.target === draft) return;
    problem.hidden = true;
    byId('status').textContent = '';
    if (event.target.hasAttribute('aria-invalid')) fieldError(event.target, '');
  });
  form.addEventListener('input', event => {
    if (event.target === message || preferences.contains(event.target)) updatePreferences();
  });
  preferences.addEventListener('change', updatePreferences);
  byId('pref-clear').addEventListener('click', () => {
    if (pending || accepted) return;
    preferences.querySelectorAll('input, textarea, select').forEach(el => {
      if (el.type === 'checkbox') el.checked = false;
      else el.value = '';
    });
    problem.hidden = true;
    draft.value = '';
    byId('email-link').href = 'mailto:' + fallbackAddress;
    updatePreferences();
    preferences.querySelector('summary').focus();
  });
  addEventListener('pageshow', () => { if (!pending && !accepted) updateTopic(); });
  topics.addEventListener('change', updateTopic);
  reference.addEventListener('change', updateTopic);
  design.addEventListener('change', updateTopic);
  byId('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      byId('copy-status').textContent = 'Text kopiert.';
    } catch {
      draft.focus();
      draft.select();
      draft.setSelectionRange(0, draft.value.length);
      byId('copy-status').textContent = 'Der Text ist markiert. Wähle „Kopieren“.';
    }
  });
  prefill();
  function showPreferences() {
    if (location.hash !== '#preferences' || preferences.hidden) return;
    preferences.open = true;
    requestAnimationFrame(() => preferences.scrollIntoView({block:'start',behavior:'instant'}));
  }
  showPreferences();
  addEventListener('hashchange', showPreferences);
  submit.disabled = false;
})();
