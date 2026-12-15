// Verbindet Daten (db.js), Lebensmittel (foods.js) und Nährstoff-Logik
// (nutrients.js) mit der sichtbaren Oberfläche.
window.PT = window.PT || {};
(function (ns) {
  const db = ns.db;
  const foods = ns.foods;
  const N = ns.nutrients;

  let data = db.load();
  let currentDate = db.todayISO();

  const el = (id) => document.getElementById(id);

  function init() {
    renderPregnancyAnchor();
    populateFoodList();
    populateSupplementSelect();
    populateGoalSetSelect();
    bindEvents();
    renderAll();
    renderSyncUI();
    syncOnStartup();
  }

  // Läuft im Hintergrund: prüft, ob in der Cloud eine neuere Version liegt
  // (z. B. weil auf dem anderen Gerät zuletzt etwas eingetragen wurde) und
  // übernimmt sie dann. Blockiert die Anzeige nicht - die Seite zeigt sofort
  // die lokalen Daten, aktualisiert sich aber, sobald der Abgleich fertig ist.
  async function syncOnStartup() {
    const result = await ns.sync.reconcile(data);
    if (result.source === 'cloud') {
      data = result.data;
      db.save(data, { preserveTimestamp: true, silent: true });
      populateGoalSetSelect();
      renderPregnancyAnchor();
      renderAll();
      renderDiaryHistory();
    }
  }

  function populateFoodList() {
    const list = el('foodList');
    list.innerHTML = '';
    foods.FOOD_DB.forEach((f) => {
      const opt = document.createElement('option');
      opt.value = f.name;
      list.appendChild(opt);
    });
    populateUnitSelect();
  }

  function findFoodByName(name) {
    return foods.FOOD_DB.find((f) => f.name.toLowerCase() === (name || '').trim().toLowerCase());
  }

  // Baut die Einheiten-Auswahl passend zum gewählten Lebensmittel: erst seine
  // natürlichen Portionen (Stück, Scheibe ...), dann immer Gramm.
  function populateUnitSelect() {
    const food = findFoodByName(el('foodInput').value);
    const sel = el('unitSelect');
    sel.innerHTML = '';
    if (food && food.portions) {
      food.portions.forEach((p, i) => {
        const opt = document.createElement('option');
        opt.value = 'portion:' + i;
        opt.textContent = `${p.label} (${p.grams} g)`;
        sel.appendChild(opt);
      });
    }
    const gramOpt = document.createElement('option');
    gramOpt.value = 'g';
    gramOpt.textContent = 'Gramm';
    sel.appendChild(gramOpt);
  }

  function formatNum(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  // Nahrungsergänzungsmittel: Nährstoff + Dosis auswählen, zählt zu den
  // Tageswerten wie Essen dazu (siehe computeTotals).
  function populateSupplementSelect() {
    const sel = el('supplementNutrientSelect');
    sel.innerHTML = '';
    N.NUTRIENTS.forEach((n) => {
      const opt = document.createElement('option');
      opt.value = n.key;
      opt.textContent = `${n.label} (${n.unit})`;
      sel.appendChild(opt);
    });
  }

  function addSupplement() {
    const nutrientKey = el('supplementNutrientSelect').value;
    const amount = parseFloat(el('supplementAmountInput').value);
    if (!nutrientKey || !amount || amount <= 0) {
      alert('Bitte Nährstoff und Dosis angeben.');
      return;
    }
    data.supplements.push({
      id: db.uid('supplement'),
      date: currentDate,
      nutrientKey,
      amount,
      createdAt: new Date().toISOString()
    });
    db.save(data);
    el('supplementAmountInput').value = '';
    renderAll();
  }

  function deleteSupplement(id) {
    data.supplements = data.supplements.filter((s) => s.id !== id);
    db.save(data);
    renderAll();
  }

  function renderSupplementList() {
    const list = el('supplementList');
    list.innerHTML = '';
    const todays = data.supplements.filter((s) => s.date === currentDate);
    if (todays.length === 0) {
      list.innerHTML = '<li class="empty">Noch nichts eingetragen.</li>';
      return;
    }
    todays.forEach((s) => {
      const n = N.NUTRIENTS.find((x) => x.key === s.nutrientKey);
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = `${n ? n.label : s.nutrientKey} – ${formatNum(s.amount)} ${n ? n.unit : ''}`;
      const del = document.createElement('button');
      del.textContent = '✕';
      del.className = 'del-btn';
      del.setAttribute('aria-label', 'Eintrag löschen');
      del.addEventListener('click', () => deleteSupplement(s.id));
      li.appendChild(span);
      li.appendChild(del);
      list.appendChild(li);
    });
  }

  function bindEvents() {
    el('prevWeek').addEventListener('click', () => changeWeek(-1));
    el('nextWeek').addEventListener('click', () => changeWeek(1));
    el('jumpTodayBtn').addEventListener('click', jumpToday);
    el('saveOvulationBtn').addEventListener('click', saveOvulation);
    el('pregnancyAnchorType').addEventListener('change', onPregnancyAnchorTypeChange);
    el('ovulationInput').addEventListener('input', updatePregnancyAnchorHints);
    el('foodInput').addEventListener('input', populateUnitSelect);
    el('addMealBtn').addEventListener('click', addMeal);
    el('addSupplementBtn').addEventListener('click', addSupplement);
    el('newPresetToggleBtn').addEventListener('click', togglePresetBuilder);
    el('presetFoodInput').addEventListener('input', populatePresetUnitSelect);
    el('presetAddItemBtn').addEventListener('click', addItemToPresetBuilder);
    el('presetSaveBtn').addEventListener('click', savePresetFromBuilder);
    el('presetCancelBtn').addEventListener('click', cancelPresetBuilder);
    el('saveDiaryBtn').addEventListener('click', saveDiary);
    el('saveWeightBtn').addEventListener('click', saveWeight);
    el('goalSetSelect').addEventListener('change', renderGoalFields);
    el('newGoalSetBtn').addEventListener('click', addGoalSet);
    el('exportBtn').addEventListener('click', () => ns.backup.exportData(data));
    el('importFile').addEventListener('change', handleImport);
    el('resetBtn').addEventListener('click', resetAllData);
    el('saveSyncCodeBtn').addEventListener('click', connectSync);
    el('clearSyncCodeBtn').addEventListener('click', disconnectSync);

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
  }

  function switchView(view) {
    document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
    el('view-' + view).classList.remove('hidden');
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    if (view === 'diary') renderDiaryHistory();
    if (view === 'settings') renderGoalFields();
  }

  function isoFromDate(date) {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
  }

  function changeWeek(deltaWeeks) {
    const d = new Date(currentDate + 'T00:00:00');
    d.setDate(d.getDate() + deltaWeeks * 7);
    currentDate = isoFromDate(d);
    renderAll();
  }

  function jumpToday() {
    currentDate = db.todayISO();
    renderAll();
  }

  // SSW-Grundlage: entweder erster Tag der letzten Periode oder geschätzter
  // Eisprung. Gerechnet wird intern immer mit ovulationDate; bei Periode wird
  // es daraus abgeleitet (+14 Tage) und das eingegebene Datum zusätzlich als
  // lmpDate gemerkt, damit das Feld beim nächsten Öffnen wieder dasselbe zeigt.
  function currentAnchorType() {
    if (data.pregnancyAnchorType) return data.pregnancyAnchorType;
    return data.ovulationDate && !data.lmpDate ? 'ovulation' : 'lmp';
  }

  function renderPregnancyAnchor() {
    const type = currentAnchorType();
    el('pregnancyAnchorType').value = type;
    el('ovulationInput').value = (type === 'lmp' ? data.lmpDate : data.ovulationDate) || '';
    updatePregnancyAnchorHints();
  }

  function formatDateDE(dateISO) {
    return new Date(dateISO + 'T00:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function updatePregnancyAnchorHints() {
    const type = el('pregnancyAnchorType').value;
    const value = el('ovulationInput').value;
    el('pregnancyAnchorLabel').textContent = type === 'lmp' ? 'Erster Tag der letzten Periode' : 'Geschätzter Eisprung';
    const derived = el('pregnancyAnchorDerived');
    if (!value) {
      derived.textContent = '';
    } else if (type === 'lmp') {
      derived.textContent = `Daraus ergibt sich ein Eisprung um den ${formatDateDE(ns.pregnancy.ovulationFromLMP(value))} (SSW 2+0).`;
    } else {
      const lmp = new Date(new Date(value + 'T00:00:00').getTime() - 14 * 86400000);
      derived.textContent = `Das entspricht einem ersten Periodentag um den ${lmp.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })} (SSW 0+0).`;
    }
  }

  function onPregnancyAnchorTypeChange() {
    // Beim Umschalten das bereits bekannte Datum in der jeweils anderen Form zeigen.
    const type = el('pregnancyAnchorType').value;
    const value = el('ovulationInput').value;
    if (value) {
      const ms = new Date(value + 'T00:00:00').getTime();
      const shifted = new Date(type === 'ovulation' ? ms + 14 * 86400000 : ms - 14 * 86400000);
      const offset = shifted.getTimezoneOffset() * 60000;
      el('ovulationInput').value = new Date(shifted.getTime() - offset).toISOString().slice(0, 10);
    }
    updatePregnancyAnchorHints();
  }

  function saveOvulation() {
    const type = el('pregnancyAnchorType').value;
    const value = el('ovulationInput').value || null;
    data.pregnancyAnchorType = type;
    if (type === 'lmp') {
      data.lmpDate = value;
      data.ovulationDate = ns.pregnancy.ovulationFromLMP(value);
    } else {
      data.lmpDate = null;
      data.ovulationDate = value;
    }
    db.save(data);
    renderAll();
    alert('Gespeichert. Die Schwangerschaftswoche wird jetzt entsprechend angezeigt.');
  }

  // Montag-Sonntag der Kalenderwoche - Fallback, solange kein Eisprungdatum gesetzt ist.
  function calendarWeekDays(dateISO) {
    const d = new Date(dateISO + 'T00:00:00');
    const dow = (d.getDay() + 6) % 7;
    const monday = new Date(d.getTime() - dow * 86400000);
    const days = [];
    for (let i = 0; i < 7; i++) {
      days.push(isoFromDate(new Date(monday.getTime() + i * 86400000)));
    }
    return days;
  }

  const WEEKDAYS_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const MONTHS_LONG = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];

  function weekdayShort(dateISO) {
    return WEEKDAYS_SHORT[new Date(dateISO + 'T00:00:00').getDay()];
  }

  // "Juli 2026" oder bei Monatswechsel "Juli – August 2026".
  function formatMonthLabel(days) {
    const first = new Date(days[0] + 'T00:00:00');
    const last = new Date(days[days.length - 1] + 'T00:00:00');
    const firstLabel = MONTHS_LONG[first.getMonth()];
    const lastLabel = MONTHS_LONG[last.getMonth()];
    if (first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear()) {
      return `${firstLabel} ${first.getFullYear()}`;
    }
    if (first.getFullYear() === last.getFullYear()) {
      return `${firstLabel} – ${lastLabel} ${last.getFullYear()}`;
    }
    return `${firstLabel} ${first.getFullYear()} – ${lastLabel} ${last.getFullYear()}`;
  }

  function renderSswDashboard() {
    const ovulationDate = data.ovulationDate;
    const ssw = ovulationDate ? ns.pregnancy.calcSSW(ovulationDate, currentDate) : null;
    const week = ssw ? ssw.week : null;
    const days = week != null ? ns.pregnancy.daysOfWeek(ovulationDate, week) : calendarWeekDays(currentDate);

    const sizeEl = el('sswSize');
    if (week != null) {
      const info = ns.pregnancy.getWeekInfo(week);
      el('sswNumber').textContent = `SSW ${week}`;
      if (info) {
        sizeEl.textContent = `Etwa so groß wie ${info.size}.`;
        sizeEl.hidden = false;
      } else {
        sizeEl.hidden = true;
      }
      el('sswBody').textContent = info ? info.body : '';
    } else {
      el('sswNumber').textContent = 'SSW –';
      sizeEl.hidden = true;
      el('sswBody').textContent =
        'Trag in den Einstellungen den ersten Tag deiner letzten Periode oder dein geschätztes Eisprungdatum ein, um hier deine Schwangerschaftswoche und Infos dazu zu sehen.';
    }

    el('monthLabel').textContent = formatMonthLabel(days);

    // Kontextzeile über dem Ring: welcher Tag ist gerade ausgewählt?
    const wd = WEEKDAYS_LONG[new Date(currentDate + 'T00:00:00').getDay()];
    const dateLabel = currentDate.slice(8, 10) + '.' + currentDate.slice(5, 7) + '.';
    el('dayContext').textContent = `${wd}, ${dateLabel}`;
    el('dayContextSsw').textContent = ssw ? `SSW ${ssw.week}+${ssw.day}` : '';
    el('dayContextSsw').hidden = !ssw;

    renderDayStrip(days, week);
    renderOverview();
  }

  function renderDayStrip(days, week) {
    const stripEl = el('dayStrip');
    stripEl.innerHTML = '';
    days.forEach((dateISO) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'day-card' + (dateISO === currentDate ? ' active' : '');
      card.innerHTML = `
        <span class="dc-wd">${weekdayShort(dateISO)}</span>
        <span class="dc-day">${parseInt(dateISO.slice(8, 10), 10)}</span>
      `;
      card.addEventListener('click', () => {
        currentDate = dateISO;
        renderAll();
      });
      stripEl.appendChild(card);
    });
  }

  // Großer Übersichtsring: Durchschnitt aller Nährstoff-Ziele des Tages.
  function renderOverview() {
    const pct = computeDayCompletionPct(currentDate);
    const ringEl = el('overviewRing');
    const labelEl = el('overviewLabel');

    if (pct == null) {
      ringEl.innerHTML = renderBigRing(0, true);
      labelEl.innerHTML = 'Trag Gewicht &amp; Ziele ein, um deinen Tagesfortschritt zu sehen.';
      return;
    }
    ringEl.innerHTML = renderBigRing(pct, false);

    const totals = computeTotals(currentDate);
    const goalSet = N.activeGoalSet(data.goalSets, currentDate);
    let good = 0;
    let total = 0;
    N.NUTRIENTS.forEach((n) => {
      const goal = N.resolveGoal(n.key, goalSet, data.weightEntries, currentDate);
      if (!goal || goal.zoneMin == null) return;
      total++;
      if (N.classify(+totals[n.key].toFixed(1), goal) === 'good') good++;
    });
    labelEl.innerHTML = `<b>${good} von ${total}</b> Nährstoffen im grünen Bereich`;
  }

  function renderBigRing(pct, empty) {
    const r = 62;
    const circumference = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, pct));
    const offset = circumference * (1 - clamped / 100);
    const progress = empty
      ? ''
      : `<circle cx="75" cy="75" r="${r}" fill="none" stroke="url(#ringGrad)" stroke-width="13" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" transform="rotate(-90 75 75)"/>`;
    return `<svg width="150" height="150" viewBox="0 0 150 150">
      <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="var(--accent-grad-1)"/>
        <stop offset="100%" stop-color="var(--accent-grad-2)"/>
      </linearGradient></defs>
      <circle cx="75" cy="75" r="${r}" fill="none" stroke="var(--ring-track)" stroke-width="13"/>
      ${progress}
      <text x="75" y="82" text-anchor="middle" font-size="34" font-weight="600" fill="var(--text)" style="font-family: var(--font-head)">${empty ? '–' : Math.round(clamped) + '%'}</text>
      <text x="75" y="101" text-anchor="middle" font-size="11" fill="var(--muted)" style="font-family: var(--font-body)">Tagesziel</text>
    </svg>`;
  }

  function computeDayCompletionPct(dateISO) {
    const totals = computeTotals(dateISO);
    const goalSet = N.activeGoalSet(data.goalSets, dateISO);
    let sum = 0;
    let count = 0;
    N.NUTRIENTS.forEach((n) => {
      const goal = N.resolveGoal(n.key, goalSet, data.weightEntries, dateISO);
      if (!goal || goal.zoneMin == null) return;
      sum += Math.min(100, (totals[n.key] / goal.zoneMin) * 100);
      count++;
    });
    if (count === 0) return null;
    return Math.round(sum / count);
  }

  function addMeal() {
    const name = el('foodInput').value.trim();
    const amount = parseFloat(el('amountInput').value);
    if (!name || !amount || amount <= 0) {
      alert('Bitte Lebensmittel und Menge angeben.');
      return;
    }
    const food = findFoodByName(name);
    if (!food) {
      alert('Dieses Lebensmittel kenne ich noch nicht. Bitte aus der Liste auswählen.');
      return;
    }
    const unitValue = el('unitSelect').value;
    let grams, unitLabel;
    if (unitValue.startsWith('portion:')) {
      const portion = food.portions[parseInt(unitValue.split(':')[1], 10)];
      grams = amount * portion.grams;
      unitLabel = portion.label;
    } else {
      grams = amount;
      unitLabel = 'g';
    }
    data.meals.push({
      id: db.uid('meal'),
      date: currentDate,
      foodId: food.id,
      grams: grams,
      // Für die Anzeige: wie es eingegeben wurde (z. B. "2 Stück"). Gramm bleibt
      // die maßgebliche Größe für alle Berechnungen.
      amount: amount,
      unitLabel: unitLabel,
      createdAt: new Date().toISOString()
    });
    db.save(data);
    el('foodInput').value = '';
    el('amountInput').value = '';
    populateUnitSelect();
    renderAll();
  }

  function deleteMeal(id) {
    data.meals = data.meals.filter((m) => m.id !== id);
    db.save(data);
    renderAll();
  }

  // Häufige Mahlzeiten: eine benannte Gruppe von Lebensmitteln, die man mit
  // einem Klick komplett für den aktuellen Tag einträgt. Zum Anlegen sammelt
  // presetBuilderItems Zutaten, bevor sie gemeinsam benannt und gespeichert werden.
  let presetBuilderItems = [];

  function togglePresetBuilder() {
    const builder = el('presetBuilder');
    if (builder.hidden) {
      builder.hidden = false;
      populatePresetUnitSelect();
    } else {
      cancelPresetBuilder();
    }
  }

  function populatePresetUnitSelect() {
    const food = findFoodByName(el('presetFoodInput').value);
    const sel = el('presetUnitSelect');
    sel.innerHTML = '';
    if (food && food.portions) {
      food.portions.forEach((p, i) => {
        const opt = document.createElement('option');
        opt.value = 'portion:' + i;
        opt.textContent = `${p.label} (${p.grams} g)`;
        sel.appendChild(opt);
      });
    }
    const gramOpt = document.createElement('option');
    gramOpt.value = 'g';
    gramOpt.textContent = 'Gramm';
    sel.appendChild(gramOpt);
  }

  function addItemToPresetBuilder() {
    const name = el('presetFoodInput').value.trim();
    const amount = parseFloat(el('presetAmountInput').value);
    if (!name || !amount || amount <= 0) {
      alert('Bitte Lebensmittel und Menge angeben.');
      return;
    }
    const food = findFoodByName(name);
    if (!food) {
      alert('Dieses Lebensmittel kenne ich noch nicht. Bitte aus der Liste auswählen.');
      return;
    }
    const unitValue = el('presetUnitSelect').value;
    let grams, unitLabel;
    if (unitValue.startsWith('portion:')) {
      const portion = food.portions[parseInt(unitValue.split(':')[1], 10)];
      grams = amount * portion.grams;
      unitLabel = portion.label;
    } else {
      grams = amount;
      unitLabel = 'g';
    }
    presetBuilderItems.push({ foodId: food.id, grams, amount, unitLabel });
    el('presetFoodInput').value = '';
    el('presetAmountInput').value = '';
    populatePresetUnitSelect();
    renderPresetBuilderList();
  }

  function renderPresetBuilderList() {
    const list = el('presetBuilderList');
    list.innerHTML = '';
    if (presetBuilderItems.length === 0) {
      list.innerHTML = '<li class="empty">Noch keine Zutaten hinzugefügt.</li>';
      return;
    }
    presetBuilderItems.forEach((item, i) => {
      const food = foods.FOOD_DB.find((f) => f.id === item.foodId);
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = `${food ? food.name : '?'} – ${formatMealAmount(item)}`;
      const del = document.createElement('button');
      del.textContent = '✕';
      del.className = 'del-btn';
      del.setAttribute('aria-label', 'Zutat entfernen');
      del.addEventListener('click', () => {
        presetBuilderItems.splice(i, 1);
        renderPresetBuilderList();
      });
      li.appendChild(span);
      li.appendChild(del);
      list.appendChild(li);
    });
  }

  function savePresetFromBuilder() {
    const name = el('presetNameInput').value.trim();
    if (!name) {
      alert('Bitte einen Namen für die Vorauswahl eingeben.');
      return;
    }
    if (presetBuilderItems.length === 0) {
      alert('Bitte mindestens ein Lebensmittel hinzufügen.');
      return;
    }
    data.presets.push({ id: db.uid('preset'), name, items: presetBuilderItems.slice() });
    db.save(data);
    cancelPresetBuilder();
    renderPresetAccordion();
    alert('Vorauswahl gespeichert.');
  }

  function cancelPresetBuilder() {
    presetBuilderItems = [];
    el('presetNameInput').value = '';
    el('presetFoodInput').value = '';
    el('presetAmountInput').value = '';
    el('presetBuilder').hidden = true;
    renderPresetBuilderList();
  }

  function applyPreset(presetId) {
    const preset = data.presets.find((p) => p.id === presetId);
    if (!preset) return;
    preset.items.forEach((item) => {
      data.meals.push({
        id: db.uid('meal'),
        date: currentDate,
        foodId: item.foodId,
        grams: item.grams,
        amount: item.amount,
        unitLabel: item.unitLabel,
        createdAt: new Date().toISOString()
      });
    });
    db.save(data);
    renderAll();
  }

  function deletePreset(id) {
    if (!confirm('Diese Vorauswahl wirklich löschen?')) return;
    data.presets = data.presets.filter((p) => p.id !== id);
    db.save(data);
    renderPresetAccordion();
  }

  // Zeigt jede Vorauswahl als aufklappbaren Eintrag: zu, mit Namen; auf,
  // mit Zutatenliste und den Aktionen "hinzufügen" / "löschen".
  function renderPresetAccordion() {
    const container = el('presetAccordion');
    container.innerHTML = '';
    if (data.presets.length === 0) {
      container.innerHTML = '<p class="hint">Noch keine Vorauswahl gespeichert.</p>';
      return;
    }
    data.presets.forEach((p) => {
      const wrap = document.createElement('div');
      wrap.className = 'preset-item';

      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'preset-header';
      header.innerHTML = `<span>${p.name}</span><span class="preset-chevron">›</span>`;

      const body = document.createElement('div');
      body.className = 'preset-body';
      body.hidden = true;

      const ul = document.createElement('ul');
      ul.className = 'item-list';
      p.items.forEach((item) => {
        const food = foods.FOOD_DB.find((f) => f.id === item.foodId);
        const li = document.createElement('li');
        const span = document.createElement('span');
        span.textContent = `${food ? food.name : '?'} – ${formatMealAmount(item)}`;
        li.appendChild(span);
        ul.appendChild(li);
      });

      const addBtn = document.createElement('button');
      addBtn.className = 'btn-primary';
      addBtn.textContent = 'Zu Mahlzeiten hinzufügen';
      addBtn.addEventListener('click', () => applyPreset(p.id));

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-secondary';
      delBtn.textContent = 'Vorauswahl löschen';
      delBtn.addEventListener('click', () => deletePreset(p.id));

      body.appendChild(ul);
      body.appendChild(addBtn);
      body.appendChild(delBtn);

      header.addEventListener('click', () => {
        body.hidden = !body.hidden;
        header.classList.toggle('open', !body.hidden);
      });

      wrap.appendChild(header);
      wrap.appendChild(body);
      container.appendChild(wrap);
    });
  }

  function applySupplementPreset(presetId) {
    const preset = data.supplementPresets.find((p) => p.id === presetId);
    if (!preset) return;
    preset.items.forEach((item) => {
      data.supplements.push({
        id: db.uid('supplement'),
        date: currentDate,
        nutrientKey: item.nutrientKey,
        amount: item.amount,
        createdAt: new Date().toISOString()
      });
    });
    db.save(data);
    renderAll();
  }

  function deleteSupplementPreset(id) {
    if (!confirm('Diese Vorauswahl wirklich löschen?')) return;
    data.supplementPresets = data.supplementPresets.filter((p) => p.id !== id);
    db.save(data);
    renderSupplementPresetAccordion();
  }

  // Gleiches Aufklapp-Muster wie bei den Mahlzeiten-Vorauswahlen: zu, mit
  // Namen; auf, mit den enthaltenen Nährstoffen und den Aktionen
  // "hinzufügen" / "löschen".
  function renderSupplementPresetAccordion() {
    const container = el('supplementPresetAccordion');
    container.innerHTML = '';
    if (data.supplementPresets.length === 0) {
      container.innerHTML = '<p class="hint">Noch keine Vorauswahl gespeichert.</p>';
      return;
    }
    data.supplementPresets.forEach((p) => {
      const wrap = document.createElement('div');
      wrap.className = 'preset-item';

      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'preset-header';
      header.innerHTML = `<span>${p.name}</span><span class="preset-chevron">›</span>`;

      const body = document.createElement('div');
      body.className = 'preset-body';
      body.hidden = true;

      const ul = document.createElement('ul');
      ul.className = 'item-list';
      p.items.forEach((item) => {
        const n = N.NUTRIENTS.find((x) => x.key === item.nutrientKey);
        const li = document.createElement('li');
        const span = document.createElement('span');
        span.textContent = `${n ? n.label : item.nutrientKey} – ${formatNum(item.amount)} ${n ? n.unit : ''}`;
        li.appendChild(span);
        ul.appendChild(li);
      });

      const addBtn = document.createElement('button');
      addBtn.className = 'btn-primary';
      addBtn.textContent = 'Hinzufügen';
      addBtn.addEventListener('click', () => applySupplementPreset(p.id));

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-secondary';
      delBtn.textContent = 'Vorauswahl löschen';
      delBtn.addEventListener('click', () => deleteSupplementPreset(p.id));

      body.appendChild(ul);
      body.appendChild(addBtn);
      body.appendChild(delBtn);

      header.addEventListener('click', () => {
        body.hidden = !body.hidden;
        header.classList.toggle('open', !body.hidden);
      });

      wrap.appendChild(header);
      wrap.appendChild(body);
      container.appendChild(wrap);
    });
  }

  function renderAll() {
    renderSswDashboard();
    renderPresetAccordion();
    renderSupplementPresetAccordion();
    renderMealList();
    renderSupplementList();
    renderNutrientBars();
    renderMacroSummary();
  }

  function renderMealList() {
    const list = el('mealList');
    list.innerHTML = '';
    const todaysMeals = data.meals.filter((m) => m.date === currentDate);
    if (todaysMeals.length === 0) {
      list.innerHTML = '<li class="empty">Noch nichts eingetragen.</li>';
      return;
    }
    todaysMeals.forEach((m) => {
      const food = foods.FOOD_DB.find((f) => f.id === m.foodId);
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = `${food ? food.name : '?'} – ${formatMealAmount(m)}`;
      const del = document.createElement('button');
      del.textContent = '✕';
      del.className = 'del-btn';
      del.setAttribute('aria-label', 'Eintrag löschen');
      del.addEventListener('click', () => deleteMeal(m.id));
      li.appendChild(span);
      li.appendChild(del);
      list.appendChild(li);
    });
  }

  // Zeigt Mahlzeiten so an, wie sie eingegeben wurden ("2 Stück (120 g)").
  // Ältere Einträge ohne diese Felder fallen sauber auf reine Gramm zurück.
  function formatMealAmount(m) {
    const grams = Math.round(m.grams);
    if (m.unitLabel && m.unitLabel !== 'g') {
      return `${formatNum(m.amount)} ${m.unitLabel} (${grams} g)`;
    }
    return `${grams} g`;
  }

  function computeTotals(dateISO) {
    const totals = {};
    N.NUTRIENTS.forEach((n) => (totals[n.key] = 0));
    data.meals
      .filter((m) => m.date === dateISO)
      .forEach((m) => {
        const food = foods.FOOD_DB.find((f) => f.id === m.foodId);
        if (!food) return;
        const factor = m.grams / 100;
        N.NUTRIENTS.forEach((n) => {
          totals[n.key] += (food[n.key] || 0) * factor;
        });
      });
    // Nahrungsergänzungsmittel zählen zusätzlich zu den Tageswerten.
    data.supplements
      .filter((s) => s.date === dateISO)
      .forEach((s) => {
        if (totals[s.nutrientKey] != null) totals[s.nutrientKey] += s.amount;
      });
    return totals;
  }

  // Reine Makronährstoff-Infowerte (Kalorien, Kohlenhydrate, Eiweiß, Fett) -
  // fließen nur informativ, nicht als Ziel/Ring in die App ein.
  function computeMacroTotals(dateISO) {
    const macros = { kcal: 0, carbs: 0, protein: 0, fett: 0 };
    data.meals
      .filter((m) => m.date === dateISO)
      .forEach((m) => {
        const food = foods.FOOD_DB.find((f) => f.id === m.foodId);
        if (!food) return;
        const factor = m.grams / 100;
        macros.kcal += (food.kcal || 0) * factor;
        macros.carbs += (food.carbs || 0) * factor;
        macros.protein += (food.protein || 0) * factor;
        macros.fett += (food.fett || 0) * factor;
      });
    return macros;
  }

  function renderMacroSummary() {
    const m = computeMacroTotals(currentDate);
    el('macroSummary').innerHTML = `
      <div class="macro-item"><span class="macro-value">${Math.round(m.kcal)}</span><span class="macro-label">kcal</span></div>
      <div class="macro-item"><span class="macro-value">${m.carbs.toFixed(1)}</span><span class="macro-label">Kohlenhydrate (g)</span></div>
      <div class="macro-item"><span class="macro-value">${m.protein.toFixed(1)}</span><span class="macro-label">Eiweiß (g)</span></div>
      <div class="macro-item"><span class="macro-value">${m.fett.toFixed(1)}</span><span class="macro-label">Fett (g)</span></div>
    `;
  }

  function renderNutrientBars() {
    const container = el('nutrientBars');
    container.innerHTML = '';
    const totals = computeTotals(currentDate);
    const goalSet = N.activeGoalSet(data.goalSets, currentDate);

    N.NUTRIENTS.forEach((n) => {
      const goal = N.resolveGoal(n.key, goalSet, data.weightEntries, currentDate);
      const actual = +totals[n.key].toFixed(1);
      const row = document.createElement('div');
      row.className = 'nutrient-row';

      if (goal && goal.needsWeight) {
        row.innerHTML = `<div class="nutrient-info"><div class="nutrient-label">${n.label}</div><div class="hint">Bitte Gewicht in den Einstellungen eintragen, um das Ziel zu berechnen.</div></div>`;
        container.appendChild(row);
        return;
      }

      const status = N.classify(actual, goal);
      const notable = N.isNotable(actual, goal);
      const pct = goal && goal.zoneMin != null ? Math.min(100, (actual / goal.zoneMin) * 100) : 0;

      const targetText =
        goal && goal.zoneMin != null
          ? `${actual} / ${goal.zoneMin} ${n.unit}` + (goal.zoneMax != null ? ` (Ziel bis ${goal.zoneMax})` : '')
          : `${actual} ${n.unit} (kein Ziel gesetzt)`;

      row.innerHTML = `
        ${renderNutrientRing(pct, status, notable)}
        <div class="nutrient-info">
          <div class="nutrient-label">${n.label}</div>
          <div class="nutrient-value">${targetText}</div>
        </div>
      `;
      container.appendChild(row);
    });
  }

  function renderNutrientRing(pct, status, notable) {
    const circumference = 125.6;
    const clamped = Math.max(0, Math.min(100, pct));
    const offset = circumference * (1 - clamped / 100);
    const badge = notable
      ? `<span class="nutrient-ring-notice" title="Deutlich über dem Zielwert – schau, ob das für dich okay ist.">!</span>`
      : '';
    return `<span class="nutrient-ring-wrap">
      <svg width="48" height="48" viewBox="0 0 48 48" class="nutrient-ring">
        <circle cx="24" cy="24" r="20" fill="none" stroke="var(--ring-track)" stroke-width="5"/>
        <circle cx="24" cy="24" r="20" fill="none" stroke="var(--ring-${status})" stroke-width="5" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" stroke-linecap="round" transform="rotate(-90 24 24)"/>
      </svg>
      ${badge}
    </span>`;
  }

  // Tagebuch
  function saveDiary() {
    const text = el('diaryText').value.trim();
    if (!text) return;
    data.diary.push({
      id: db.uid('diary'),
      date: currentDate,
      text: text,
      mood: el('diaryMood').value,
      createdAt: new Date().toISOString()
    });
    db.save(data);
    el('diaryText').value = '';
    el('diaryMood').value = '';
    renderDiaryHistory();
  }

  function renderDiaryHistory() {
    const list = el('diaryHistory');
    list.innerHTML = '';
    const entries = [...data.diary].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
    );
    if (entries.length === 0) {
      list.innerHTML = '<li class="empty">Noch keine Einträge.</li>';
      return;
    }
    entries.forEach((entry) => {
      const li = document.createElement('li');
      const header = document.createElement('strong');
      header.textContent = `${entry.date} ${entry.mood ? moodEmoji(entry.mood) : ''}`;
      const body = document.createElement('p');
      body.textContent = entry.text;
      li.appendChild(header);
      li.appendChild(body);
      list.appendChild(li);
    });
  }

  function moodEmoji(mood) {
    const map = { super: '😄', gut: '🙂', mittel: '😐', muede: '😴', schlecht: '😞' };
    return map[mood] || '';
  }

  // Gewicht
  function saveWeight() {
    const kg = parseFloat(el('weightInput').value);
    if (!kg || kg <= 0) return;
    data.weightEntries.push({ date: currentDate, kg: kg });
    db.save(data);
    renderAll();
    alert('Gewicht gespeichert.');
  }

  // Zielwerte / Ziel-Sätze
  function populateGoalSetSelect() {
    const sel = el('goalSetSelect');
    sel.innerHTML = '';
    data.goalSets.forEach((gs) => {
      const opt = document.createElement('option');
      opt.value = gs.id;
      opt.textContent = `${gs.label} (ab ${gs.startDate})`;
      sel.appendChild(opt);
    });
    if (data.goalSets.length) sel.value = data.goalSets[data.goalSets.length - 1].id;
    renderGoalFields();
  }

  function renderGoalFields() {
    const sel = el('goalSetSelect');
    const goalSet = data.goalSets.find((g) => g.id === sel.value) || data.goalSets[0];
    const container = el('goalFields');
    container.innerHTML = '';
    N.NUTRIENTS.forEach((n) => {
      const g = goalSet.goals[n.key] || {};
      const row = document.createElement('div');
      row.className = 'goal-field';
      if (n.key === 'protein') {
        row.innerHTML = `<label>${n.label} (g pro kg Körpergewicht)
          <input type="number" step="0.01" data-key="${n.key}" data-field="perKg" value="${g.perKg ?? ''}">
        </label>`;
      } else {
        row.innerHTML = `
          <label>${n.label} – Ziel (${n.unit})
            <input type="number" step="0.1" data-key="${n.key}" data-field="zoneMin" value="${g.zoneMin ?? ''}">
          </label>
          ${
            n.key === 'dha'
              ? `<label>bis
            <input type="number" step="0.1" data-key="${n.key}" data-field="zoneMax" value="${g.zoneMax ?? ''}">
          </label>`
              : ''
          }
          ${
            n.key === 'jod'
              ? `<label>Obergrenze (Warnung ab)
            <input type="number" step="0.1" data-key="${n.key}" data-field="warnAbove" value="${g.warnAbove ?? ''}">
          </label>`
              : ''
          }
        `;
      }
      container.appendChild(row);
    });

    const saveBtn = document.createElement('button');
    saveBtn.textContent = 'Ziele speichern';
    saveBtn.className = 'btn-primary';
    saveBtn.addEventListener('click', () => saveGoalFields(goalSet.id));
    container.appendChild(saveBtn);
  }

  function saveGoalFields(goalSetId) {
    const goalSet = data.goalSets.find((g) => g.id === goalSetId);
    const inputs = document.querySelectorAll('#goalFields input[data-key]');
    inputs.forEach((input) => {
      const key = input.dataset.key;
      const field = input.dataset.field;
      const val = parseFloat(input.value);
      if (!goalSet.goals[key]) goalSet.goals[key] = {};
      if (!isNaN(val)) goalSet.goals[key][field] = val;
      else delete goalSet.goals[key][field];
    });
    db.save(data);
    renderAll();
    alert('Ziele gespeichert.');
  }

  function addGoalSet() {
    const label = prompt('Name für das neue Ziel-Set (z. B. "2. Trimester"):', '2. Trimester');
    if (!label) return;
    const startDate = prompt('Ab welchem Datum gilt dieses Ziel-Set? (JJJJ-MM-TT)', db.todayISO());
    if (!startDate) return;
    const lastGoalSet = data.goalSets[data.goalSets.length - 1];
    data.goalSets.push({
      id: db.uid('goalset'),
      label,
      startDate,
      goals: JSON.parse(JSON.stringify(lastGoalSet.goals))
    });
    db.save(data);
    populateGoalSetSelect();
  }

  // Import
  function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!confirm('Import überschreibt die aktuell im Browser gespeicherten Daten. Fortfahren?')) {
      e.target.value = '';
      return;
    }
    ns.backup.importData(
      file,
      (imported) => {
        data = migrateAndUse(imported);
        e.target.value = '';
        alert('Daten erfolgreich importiert.');
      },
      (err) => {
        alert('Import fehlgeschlagen: ' + err.message);
        e.target.value = '';
      }
    );
  }

  function resetAllData() {
    if (!confirm('Wirklich alle Einträge löschen und neu starten? Mahlzeiten, Nahrungsergänzung, Tagebuch, Gewicht und Periode/Eisprung werden gelöscht. Ziele und Vorauswahlen bleiben. Das lässt sich nicht rückgängig machen (außer mit einem vorher exportierten Backup).')) return;
    data = db.reset(data);
    currentDate = db.todayISO();
    renderPregnancyAnchor();
    el('weightInput').value = '';
    populateGoalSetSelect();
    renderAll();
    alert('Alles zurückgesetzt. Trag in den Einstellungen die letzte Periode (oder den Eisprung) und dein Gewicht neu ein.');
  }

  function migrateAndUse(imported) {
    db.save(imported);
    const fresh = db.load();
    data = fresh;
    renderPregnancyAnchor();
    populateGoalSetSelect();
    renderAll();
    return fresh;
  }

  // Cloud-Synchronisierung
  function renderSyncUI() {
    el('syncCodeInput').value = ns.sync.getSyncCode();
    updateSyncStatusText(ns.sync.getStatus());
    ns.sync.onStatusChange(updateSyncStatusText);
  }

  function updateSyncStatusText(status) {
    el('syncStatus').textContent = status.message || '';
  }

  async function connectSync() {
    const code = el('syncCodeInput').value.trim();
    if (!code) {
      alert('Bitte einen Sync-Code eingeben.');
      return;
    }
    ns.sync.setSyncCode(code);
    const result = await ns.sync.reconcile(data);
    data = result.data;
    db.save(data, { preserveTimestamp: true, silent: true });
    populateGoalSetSelect();
    renderAll();
    renderDiaryHistory();
    alert(
      result.source === 'cloud'
        ? 'Verbunden. Die Daten vom anderen Gerät wurden übernommen.'
        : 'Verbunden. Deine Daten werden ab jetzt automatisch abgeglichen.'
    );
  }

  function disconnectSync() {
    if (
      !confirm(
        'Sync trennen? Deine Daten bleiben lokal auf diesem Gerät gespeichert, werden aber nicht mehr mit anderen Geräten abgeglichen.'
      )
    ) {
      return;
    }
    ns.sync.setSyncCode('');
    el('syncCodeInput').value = '';
    updateSyncStatusText(ns.sync.getStatus());
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.PT);
