// Definiert die verfolgten Nährstoffe und die Rechenlogik für Zielwerte.
// Wichtig: Ziel-Sätze werden nie überschrieben, sondern nach Datum ausgewählt -
// so bleibt ein alter Tag an den damals gültigen Zielen gemessen.
window.PT = window.PT || {};
(function (ns) {
  const NUTRIENTS = [
    { key: 'cholin', label: 'Cholin', unit: 'mg' },
    { key: 'folsaeure', label: 'Folsäure', unit: 'µg' },
    { key: 'protein', label: 'Protein', unit: 'g' },
    { key: 'dha', label: 'DHA', unit: 'mg' },
    { key: 'jod', label: 'Jod', unit: 'µg' },
    { key: 'eisen', label: 'Eisen', unit: 'mg' },
    { key: 'b12', label: 'Vitamin B12', unit: 'µg' },
    { key: 'magnesium', label: 'Magnesium', unit: 'mg' }
  ];

  // Welcher Ziel-Satz gilt an einem bestimmten Tag? Der mit dem spätesten
  // startDate, das nicht in der Zukunft liegt (relativ zum übergebenen Datum).
  function activeGoalSet(goalSets, dateISO) {
    const candidates = goalSets.filter((g) => g.startDate <= dateISO);
    if (candidates.length === 0) {
      return goalSets.reduce((earliest, g) => (g.startDate < earliest.startDate ? g : earliest));
    }
    return candidates.reduce((latest, g) => (g.startDate > latest.startDate ? g : latest));
  }

  // Gleiches Prinzip für das Gewicht: das zuletzt bekannte Gewicht am oder vor diesem Tag.
  function weightForDate(weightEntries, dateISO) {
    if (!weightEntries || weightEntries.length === 0) return null;
    const candidates = weightEntries.filter((w) => w.date <= dateISO);
    if (candidates.length === 0) {
      return weightEntries.reduce((earliest, w) => (w.date < earliest.date ? w : earliest)).kg;
    }
    return candidates.reduce((latest, w) => (w.date > latest.date ? w : latest)).kg;
  }

  // Wandelt den rohen Ziel-Eintrag (kann perKg für Protein sein) in eine
  // einheitliche Form { zoneMin, zoneMax, warnAbove } um.
  function resolveGoal(nutrientKey, goalSet, weightEntries, dateISO) {
    const raw = goalSet.goals[nutrientKey];
    if (!raw) return null;
    if (nutrientKey === 'protein' && raw.perKg != null) {
      const kg = weightForDate(weightEntries, dateISO);
      if (kg == null) return { zoneMin: null, zoneMax: null, warnAbove: null, needsWeight: true };
      return { zoneMin: +(raw.perKg * kg).toFixed(1), zoneMax: null, warnAbove: null };
    }
    return {
      zoneMin: raw.zoneMin ?? null,
      zoneMax: raw.zoneMax ?? null,
      warnAbove: raw.warnAbove ?? null
    };
  }

  // Klassifiziert einen Ist-Wert relativ zum Ziel: 'under' | 'good' | 'warn' | 'unknown'
  // 'warn' ist eine echte Gefahrengrenze (z. B. Jod, warnAbove). Ein reines
  // "deutlich über dem Zielwert" ist dagegen kein Warnstatus, sondern nur ein
  // Hinweis (siehe isNotable) - der Ring bleibt grün.
  function classify(actual, goal) {
    if (!goal || goal.zoneMin == null) return 'unknown';
    if (goal.warnAbove != null && actual > goal.warnAbove) return 'warn';
    if (actual < goal.zoneMin) return 'under';
    return 'good';
  }

  // Deutlich über dem Zielwert, aber (noch) keine echte Gefahrengrenze -
  // z. B. Cholin bei 150%+ des Mindestwerts, oder DHA über dem definierten
  // Zielbereich (zoneMax). Löst nur einen dezenten Hinweis aus, keine Warnfarbe.
  function isNotable(actual, goal) {
    if (!goal || goal.zoneMin == null) return false;
    if (goal.warnAbove != null && actual > goal.warnAbove) return false;
    if (goal.zoneMax != null) return actual > goal.zoneMax;
    return actual > goal.zoneMin * 1.5;
  }

  ns.nutrients = { NUTRIENTS, activeGoalSet, weightForDate, resolveGoal, classify, isNotable };
})(window.PT);
