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

  // Svenjas regelmäßige Nahrungsergänzung, als Vorauswahl vorbelegt - kann
  // jederzeit gelöscht/geändert werden, ist nur ein Startpunkt.
  const DEFAULT_SUPPLEMENT_PRESETS = [
    {
      id: 'suppreset-cholin',
      name: 'Cholin (1 Tablette)',
      items: [{ nutrientKey: 'cholin', amount: 700 }]
    },
    {
      id: 'suppreset-norsan',
      name: 'Norsan Omega 3 (1 Tablette)',
      items: [{ nutrientKey: 'dha', amount: 246 }]
    },
    {
      id: 'suppreset-b12',
      name: 'Nature Love Vitamin B12 (1 Tablette)',
      items: [{ nutrientKey: 'b12', amount: 500 }]
    },
    {
      id: 'suppreset-dm-schwangerschaft',
      name: 'DM Schwangerschaftsvitamine (1 Tablette)',
      items: [
        { nutrientKey: 'eisen', amount: 15 },
        { nutrientKey: 'jod', amount: 150 },
        { nutrientKey: 'folsaeure', amount: 800 },
        { nutrientKey: 'b12', amount: 3.5 }
      ]
    },
    {
      id: 'suppreset-natureLove-folsaeure',
      name: 'Nature Love Folsäure (1 Tablette)',
      items: [{ nutrientKey: 'folsaeure', amount: 400 }]
    },
    {
      // Hey Mama Multivitamin enthält u. a. auch B1/B2/B3/B5/B6/B7/C/D/E,
      // Selen, Zink und Calcium - die trackt die App aktuell nicht, daher
      // fehlen sie hier bewusst (kein Datenverlust, nur nicht abgebildet).
      id: 'suppreset-heymama-multivitamin',
      name: 'Hey Mama Multivitamin (1 Kapsel)',
      items: [
        { nutrientKey: 'folsaeure', amount: 400 },
        { nutrientKey: 'b12', amount: 4.5 },
        { nutrientKey: 'eisen', amount: 11 },
        { nutrientKey: 'jod', amount: 150 }
      ]
    },
    {
      // Werte vom Etikett (Produktseite nature-love.de, Stand 12/2026), je
      // 1 Kapsel = Tagesdosis. Selen, L-Tyrosin, B1/B2/B3/B5/B6/B7 und D3
      // trackt die App nicht.
      id: 'suppreset-natureLove-jod',
      name: 'Nature Love Jod Komplex (1 Kapsel)',
      items: [
        { nutrientKey: 'jod', amount: 150 },
        { nutrientKey: 'folsaeure', amount: 68.8 },
        { nutrientKey: 'b12', amount: 0.72 }
      ]
    },
    {
      // Etikett: 400 mg elementares Magnesium je Tagesdosis (2 Kapseln),
      // Einnahme 2x täglich 1 Kapsel - daher pro Kapsel 200 mg.
      id: 'suppreset-natureLove-magnesium',
      name: 'Nature Love Magnesium Komplex (1 Kapsel)',
      items: [{ nutrientKey: 'magnesium', amount: 200 }]
    }
  ];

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
            cholin: { zoneMin: 1000 },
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
      supplementPresets: DEFAULT_SUPPLEMENT_PRESETS.slice(),
      // Nur eine grobe Schätzung, jederzeit in den Einstellungen änderbar.
      // Ändert sie sich (z. B. nach der ersten Untersuchung beim Frauenarzt),
      // verschiebt sich nur die angezeigte SSW - Mahlzeiten/Tagebuch hängen
      // am echten Kalenderdatum und bleiben unangetastet.
      ovulationDate: null,
      // Womit die SSW festgelegt wurde: 'lmp' (erster Tag der letzten Periode,
      // dann steht das Datum zusätzlich in lmpDate) oder 'ovulation'.
      // Gerechnet wird immer mit ovulationDate.
      pregnancyAnchorType: 'lmp',
      lmpDate: null,
      // Frische Daten haben schon den aktuellen Stand - die Migrationen für
      // Bestandsgeräte dürfen hier nicht nochmal laufen (sonst z. B. doppeltes
      // Ziel-Set durch die Cholin-Migration).
      migrations: { cholin1000: true, supplementPresetsV2: true, supplementPresetsV3: true },
      // Absichtlich kein Zeitstempel: "noch nie etwas eingetragen" muss beim
      // Sync-Vergleich immer als das Älteste gelten, sonst würde ein frisches,
      // leeres Gerät echte Einträge vom anderen Gerät überschreiben.
      updatedAt: null
    };
  }

  // Bewusster Neustart (z. B. neue Schwangerschaft): alle Einträge weg
  // (Mahlzeiten, Nahrungsergänzung, Tagebuch, Gewicht, Eisprung). Erhalten
  // bleiben die Tagesziele (aktuelle Werte, als ein Ziel-Satz ab heute) und
  // alle Vorauswahlen. Wird normal mit Zeitstempel gespeichert, damit der
  // Neustart per Sync auch auf dem anderen Gerät ankommt. Der Sync-Code liegt
  // separat und bleibt ebenfalls erhalten.
  function reset(current) {
    const fresh = createDefaultData();
    if (current) {
      const latest = current.goalSets && current.goalSets[current.goalSets.length - 1];
      if (latest) {
        fresh.goalSets = [{
          id: uid('goalset'),
          label: '1. Trimester',
          startDate: todayISO(),
          goals: JSON.parse(JSON.stringify(latest.goals))
        }];
      }
      if (Array.isArray(current.presets)) fresh.presets = current.presets;
      if (Array.isArray(current.supplementPresets)) fresh.supplementPresets = current.supplementPresets;
      if (current.pregnancyAnchorType) fresh.pregnancyAnchorType = current.pregnancyAnchorType;
      if (current.migrations) fresh.migrations = Object.assign({}, current.migrations, fresh.migrations);
    }
    save(fresh);
    return fresh;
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
    // Bestehende Geräte ohne dieses Feld bekommen Svenjas übliche
    // Nahrungsergänzung einmalig als Vorauswahl dazu.
    if (data.supplementPresets === undefined) data.supplementPresets = DEFAULT_SUPPLEMENT_PRESETS.slice();
    if (!Array.isArray(data.supplementPresets)) data.supplementPresets = [];
    if (data.ovulationDate === undefined) data.ovulationDate = null;
    // Bestandsdaten kannten nur das Eisprungdatum.
    if (data.lmpDate === undefined) data.lmpDate = null;
    if (data.pregnancyAnchorType === undefined) data.pregnancyAnchorType = data.ovulationDate ? 'ovulation' : 'lmp';
    if (data.updatedAt === undefined) data.updatedAt = null;
    // Neuer Nährstoff Folsäure: bestehenden Ziel-Sätzen ergänzen, ohne
    // vorhandene Werte anzufassen.
    data.goalSets.forEach((gs) => {
      if (!gs.goals.folsaeure) gs.goals.folsaeure = { zoneMin: 550 };
    });
    // Cholin-Ziel auf 1000mg angehoben. "Tinte, kein Bleistift": bestehende
    // Ziel-Sätze bleiben unangetastet (alte Tage messen weiter gegen 450mg),
    // stattdessen kommt ab heute ein neuer Ziel-Satz mit dem neuen Wert dazu.
    if (!data.migrations) data.migrations = {};
    if (!data.migrations.cholin1000) {
      const latest = data.goalSets[data.goalSets.length - 1];
      if (latest) {
        const newGoals = JSON.parse(JSON.stringify(latest.goals));
        newGoals.cholin = { zoneMin: 1000 };
        data.goalSets.push({
          id: uid('goalset'),
          label: latest.label,
          startDate: todayISO(),
          goals: newGoals
        });
      }
      data.migrations.cholin1000 = true;
    }
    // Zwei neue Nahrungsergänzungs-Vorauswahlen (Nature Love Folsäure, Hey
    // Mama Multivitamin) einmalig ergänzen - ohne bereits gelöschte/
    // angepasste Presets der Bestandsgeräte anzufassen.
    if (!data.migrations.supplementPresetsV2) {
      ['suppreset-natureLove-folsaeure', 'suppreset-heymama-multivitamin'].forEach((id) => {
        if (!data.supplementPresets.some((p) => p.id === id)) {
          const preset = DEFAULT_SUPPLEMENT_PRESETS.find((p) => p.id === id);
          if (preset) data.supplementPresets.push(preset);
        }
      });
      data.migrations.supplementPresetsV2 = true;
    }
    // Nature Love Jod Komplex und Magnesium Komplex (12/2026).
    if (!data.migrations.supplementPresetsV3) {
      ['suppreset-natureLove-jod', 'suppreset-natureLove-magnesium'].forEach((id) => {
        if (!data.supplementPresets.some((p) => p.id === id)) {
          const preset = DEFAULT_SUPPLEMENT_PRESETS.find((p) => p.id === id);
          if (preset) data.supplementPresets.push(preset);
        }
      });
      data.migrations.supplementPresetsV3 = true;
    }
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

  ns.db = { load, save, reset, uid, todayISO, STORAGE_KEY, SCHEMA_VERSION };
})(window.PT);
