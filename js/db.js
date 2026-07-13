// Speicher-Ebene: kümmert sich NUR ums Lesen/Schreiben in localStorage.
// Die eigentlichen App-Daten (Mahlzeiten, Tagebuch, Ziele) leben komplett hier drin,
// nie im Code selbst - so überlebt alles ein Update der App.
window.PT = window.PT || {};
(function (ns) {
  const STORAGE_KEY = 'pt_data_v1';
  const SCHEMA_VERSION = 1;

  // Svenjas übliches Frühstück, als Vorauswahl vorbelegt - kann jederzeit
  // gelöscht/geändert werden, ist nur ein Startpunkt.
  const DEFAULT_BREAKFAST_PRESET = {
    id: 'preset-fruehstueck',
    name: 'Frühstück',
    items: [
      { foodId: 'sojajoghurt', grams: 130, amount: 130, unitLabel: 'g' },
      { foodId: 'apfel', grams: 150, amount: 1, unitLabel: 'Stück' },
      { foodId: 'weizenkleie', grams: 10, amount: 10, unitLabel: 'g' },
      { foodId: 'weizenkeime', grams: 15, amount: 15, unitLabel: 'g' },
      { foodId: 'sonnenblumenkerne', grams: 10, amount: 10, unitLabel: 'g' },
      { foodId: 'leinsamen', grams: 10, amount: 10, unitLabel: 'g' }
    ]
  };

  function todayISO() {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 10);
  }

  function createDefaultData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      weightEntries: [],
      goalSets: [
        {
          id: 'goalset-1',
          label: '1. Trimester',
          startDate: todayISO(),
          goals: {
            cholin: { zoneMin: 450 },
            folsaeure: { zoneMin: 550 },
            protein: { perKg: 1.22 },
            dha: { zoneMin: 500, zoneMax: 1000 },
            jod: { zoneMin: 230, warnAbove: 500 },
            eisen: { zoneMin: 27 },
            b12: { zoneMin: 4.5 },
            magnesium: { zoneMin: 360 }
          }
        }
      ],
      meals: [],
      diary: [],
      supplements: [],
      presets: [DEFAULT_BREAKFAST_PRESET],
      // Nur eine grobe Schätzung, jederzeit in den Einstellungen änderbar.
      // Ändert sie sich (z. B. nach der ersten Untersuchung beim Frauenarzt),
      // verschiebt sich nur die angezeigte SSW - Mahlzeiten/Tagebuch hängen
      // am echten Kalenderdatum und bleiben unangetastet.
      ovulationDate: null,
      // Absichtlich kein Zeitstempel: "noch nie etwas eingetragen" muss beim
      // Sync-Vergleich immer als das Älteste gelten, sonst würde ein frisches,
      // leeres Gerät echte Einträge vom anderen Gerät überschreiben.
      updatedAt: null
    };
  }

  // Platz für künftige Migrationen, wenn sich die Datenstruktur mal ändert.
  // Beispiel für später: if (data.schemaVersion === 1) { ...Felder ergänzen...; data.schemaVersion = 2; }
  function migrate(data) {
    if (!data.schemaVersion) data.schemaVersion = 1;
    if (!data.weightEntries) data.weightEntries = [];
    if (!data.goalSets) data.goalSets = [];
    if (!data.meals) data.meals = [];
    if (!data.diary) data.diary = [];
    if (!data.supplements) data.supplements = [];
    // Bestehende Geräte ohne dieses Feld bekommen die Frühstücks-Vorauswahl
    // einmalig dazu. Ist das Feld schon da (auch als leeres Array, weil
    // bewusst alles gelöscht wurde), wird es nicht angefasst.
    if (data.presets === undefined) data.presets = [DEFAULT_BREAKFAST_PRESET];
    if (!Array.isArray(data.presets)) data.presets = [];
    if (data.ovulationDate === undefined) data.ovulationDate = null;
    if (data.updatedAt === undefined) data.updatedAt = null;
    // Neuer Nährstoff Folsäure: bestehenden Ziel-Sätzen ergänzen, ohne
    // vorhandene Werte anzufassen.
    data.goalSets.forEach((gs) => {
      if (!gs.goals.folsaeure) gs.goals.folsaeure = { zoneMin: 550 };
    });
    return data;
  }

  function load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultData();
      // preserveTimestamp: neu angelegte, leere Daten sollen NICHT wie "gerade eben geändert" aussehen.
      save(fresh, { preserveTimestamp: true, silent: true });
      return fresh;
    }
    try {
      return migrate(JSON.parse(raw));
    } catch (e) {
      console.error('Gespeicherte Daten waren beschädigt, starte mit leeren Daten.', e);
      const fresh = createDefaultData();
      save(fresh, { preserveTimestamp: true, silent: true });
      return fresh;
    }
  }

  // opts.preserveTimestamp: beim Übernehmen einer Cloud-Version nicht so tun,
  // als wäre gerade etwas geändert worden - der Zeitstempel kommt dann von "drüben".
  // opts.silent: keinen Cloud-Push auslösen (z. B. weil die Daten gerade erst von dort kamen).
  function save(data, opts) {
    opts = opts || {};
    if (!opts.preserveTimestamp) {
      data.updatedAt = new Date().toISOString();
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (!opts.silent && ns.sync && ns.sync.schedulePush) {
      ns.sync.schedulePush(data);
    }
  }

  function uid(prefix) {
    return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  }

  ns.db = { load, save, uid, todayISO, STORAGE_KEY, SCHEMA_VERSION };
})(window.PT);
