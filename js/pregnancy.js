// Berechnet die Schwangerschaftswoche live aus dem Eisprungdatum - wird nie
// gespeichert. Ändert sich das Eisprungdatum später (z. B. nach der ersten
// Untersuchung beim Frauenarzt), verschiebt sich nur diese Anzeige, weil sie
// jedes Mal neu gerechnet wird. Mahlzeiten/Tagebuch hängen am echten
// Kalenderdatum und bleiben davon komplett unberührt.
//
// Zählweise wie im Mutterpass üblich: die SSW wird ab dem ersten Tag der
// letzten Periode gezählt, der Eisprung selbst gilt dabei als SSW 2+0.
window.PT = window.PT || {};
(function (ns) {
  const MS_PER_DAY = 86400000;

  function parseISO(dateISO) {
    return new Date(dateISO + 'T00:00:00');
  }

  function formatISO(date) {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
  }

  // Erster Tag der letzten Periode -> Eisprung (SSW 0+0 -> SSW 2+0, also +14 Tage).
  function ovulationFromLMP(lmpDateISO) {
    if (!lmpDateISO) return null;
    return formatISO(new Date(parseISO(lmpDateISO).getTime() + 14 * MS_PER_DAY));
  }

  // Liefert { week, day } für ein Datum, oder null ohne Eisprungdatum.
  function calcSSW(ovulationDateISO, targetDateISO) {
    if (!ovulationDateISO) return null;
    const diffDays = Math.round((parseISO(targetDateISO) - parseISO(ovulationDateISO)) / MS_PER_DAY);
    const totalDaysFromLMP = diffDays + 14;
    if (totalDaysFromLMP < 0) return null;
    return {
      week: Math.floor(totalDaysFromLMP / 7),
      day: totalDaysFromLMP % 7
    };
  }

  // Kalenderdatum, an dem eine gegebene SSW+0 beginnt.
  function weekStartDate(ovulationDateISO, week) {
    const diffDaysFromOvulation = week * 7 - 14;
    const ovulation = parseISO(ovulationDateISO);
    return formatISO(new Date(ovulation.getTime() + diffDaysFromOvulation * MS_PER_DAY));
  }

  // Die 7 Kalendertage einer SSW als ISO-Daten, in Reihenfolge +0 bis +6.
  function daysOfWeek(ovulationDateISO, week) {
    const start = parseISO(weekStartDate(ovulationDateISO, week));
    const days = [];
    for (let i = 0; i < 7; i++) {
      days.push(formatISO(new Date(start.getTime() + i * MS_PER_DAY)));
    }
    return days;
  }

  function getWeekInfo(week) {
    const clamped = Math.max(WEEK_INFO[0].week, Math.min(week, WEEK_INFO[WEEK_INFO.length - 1].week));
    return WEEK_INFO.find((w) => w.week === clamped) || null;
  }

  // Kurze, selbst verfasste Infotexte je SSW: Größenvergleich, was bei der
  // Mutter passiert, was sich beim Baby entwickelt. Allgemeine Richtwerte,
  // kein medizinischer Rat - im Zweifel zählt, was Hebamme/Frauenarzt sagen.
  const WEEK_INFO = [
    { week: 4, size: 'ein Mohnsamen', body: 'Bei dir: Die Periode bleibt aus, ein Test zeigt jetzt oft schon ein positives Ergebnis. Beim Baby: Die befruchtete Eizelle hat sich gerade in der Gebärmutter eingenistet, die Grundlagen für Plazenta und Fruchtblase entstehen.' },
    { week: 5, size: 'ein Sesamkorn', body: 'Bei dir: Die Hormonumstellung beginnt, erste Müdigkeit oder leichte Übelkeit können auftreten. Beim Baby: Herz, Gehirn und Rückenmark legen sich an, die ersten Herzzellen beginnen sich rhythmisch zusammenzuziehen.' },
    { week: 6, size: 'eine Linse', body: 'Bei dir: Übelkeit und Erschöpfung nehmen bei vielen zu, der Geruchssinn wird empfindlicher. Beim Baby: Das Herz schlägt inzwischen messbar, erste Arm- und Beinansätze werden sichtbar.' },
    { week: 7, size: 'eine Heidelbeere', body: 'Bei dir: Brustspannen, häufigerer Harndrang und Stimmungsschwankungen sind typisch. Beim Baby: Das Gehirn wächst rasant, kleine Handplatten entstehen, Nase und Augenlider bilden sich an.' },
    { week: 8, size: 'eine Himbeere', body: 'Bei dir: Die Übelkeit ist bei vielen jetzt am stärksten, äußerlich sieht man meist noch nichts. Beim Baby: Finger und Zehen trennen sich langsam, alle wichtigen Organe sind angelegt.' },
    { week: 9, size: 'eine Kirsche', body: 'Bei dir: Der Kreislauf kann instabil sein, das Blutvolumen steigt spürbar an. Beim Baby: Der kleine Schwanzansatz bildet sich zurück, die Ellenbogen können sich schon leicht beugen.' },
    { week: 10, size: 'eine Erdbeere', body: 'Bei dir: Bei manchen lässt die Übelkeit erstmals nach, die Gebärmutter wächst spürbar. Beim Baby: Die lebenswichtigen Organe nehmen ihre Arbeit auf, die Fingernägel beginnen zu wachsen.' },
    { week: 11, size: 'eine Feige', body: 'Bei dir: Eine erste leichte Wölbung des Bauches kann sichtbar werden. Beim Baby: Der Kopf macht noch die Hälfte der Körperlänge aus, erste Reflexe wie Schlucken beginnen.' },
    { week: 12, size: 'eine Pflaume', body: 'Bei dir: Die Übelkeit lässt bei vielen jetzt spürbar nach, der Kreislauf kann noch labil sein. Beim Baby: Alle Organe sind angelegt und beginnen zu arbeiten, die Nieren produzieren erste Mengen Urin.' },
    { week: 13, size: 'ein Pfirsich', body: 'Bei dir: Das erste Trimester endet, viele fühlen sich jetzt energiegeladener. Beim Baby: Stimmbänder bilden sich, Fingerabdrücke entstehen, erste Strampelbewegungen beginnen.' },
    { week: 14, size: 'eine Zitrone', body: 'Bei dir: Der Bauch wird sichtbarer, die Haut kann durch die Hormone strahlender wirken. Beim Baby: Der Nacken streckt sich, erste Mimik wie Stirnrunzeln wird möglich.' },
    { week: 15, size: 'ein Apfel', body: 'Bei dir: Der Appetit kehrt oft zurück, die Bänder rund um den wachsenden Bauch können ziehen. Beim Baby: Das Skelett verknöchert weiter, Licht kann durch die Bauchdecke wahrgenommen werden.' },
    { week: 16, size: 'eine Avocado', body: 'Bei dir: Manche spüren jetzt erste, noch ganz zarte Kindsbewegungen. Beim Baby: Das Herz pumpt täglich viel Blut, die Augen können sich langsam bewegen.' },
    { week: 17, size: 'ein Granatapfel', body: 'Bei dir: Der Schwerpunkt verschiebt sich, erste Rückenschmerzen können beginnen. Beim Baby: Fettpolster legen sich an, die Nabelschnur wird kräftiger und länger.' },
    { week: 18, size: 'eine Paprika', body: 'Bei dir: Kindsbewegungen werden deutlicher spürbar. Beim Baby: Die Ohren sind an ihrer endgültigen Position, das Gehör entwickelt sich weiter.' },
    { week: 19, size: 'eine Tomate', body: 'Bei dir: Der wachsende Bauch kann spannen und ziehen. Beim Baby: Eine schützende Käseschmiere bildet sich auf der Haut, die Sinnesregionen im Gehirn differenzieren sich weiter.' },
    { week: 20, size: 'eine Banane', body: 'Bei dir: Halbzeit der Schwangerschaft, der große Organ-Ultraschall steht oft an. Beim Baby: Es schluckt regelmäßig Fruchtwasser, Haare und Nägel wachsen weiter.' },
    { week: 21, size: 'eine Möhre', body: 'Bei dir: Der Bauch ist jetzt deutlich sichtbar, Wassereinlagerungen in den Beinen sind möglich. Beim Baby: Die Bewegungen werden kräftiger und regelmäßiger spürbar.' },
    { week: 22, size: 'eine Papaya', body: 'Bei dir: Die Haut am Bauch kann jucken und spannen. Beim Baby: Lippen und Augenlider sind klar geformt, der Tastsinn entwickelt sich.' },
    { week: 23, size: 'eine Mango', body: 'Bei dir: Der Schlaf kann durch die Bauchgröße unruhiger werden. Beim Baby: Die Lunge bildet wichtige Stoffe für die spätere Atmung, laute Geräusche von außen werden wahrgenommen.' },
    { week: 24, size: 'ein Maiskolben', body: 'Bei dir: Der Zuckertest auf Schwangerschaftsdiabetes steht oft an. Beim Baby: Die Lunge reift weiter, Schlaf-Wach-Rhythmen werden erkennbar.' },
    { week: 25, size: 'eine Rübe', body: 'Bei dir: Rückenschmerzen und Sodbrennen können zunehmen. Beim Baby: Die Haut wird durch Fettpolster glatter, erste Atemübungen im Fruchtwasser beginnen.' },
    { week: 26, size: 'eine Aubergine', body: 'Bei dir: Erste Übungswehen können spürbar sein. Beim Baby: Die Augen öffnen sich zum ersten Mal und reagieren auf Licht von außen.' },
    { week: 27, size: 'ein Blumenkohl', body: 'Bei dir: Das dritte Trimester beginnt, Kurzatmigkeit kann zunehmen. Beim Baby: Das Gehirn wächst besonders schnell, Schlaf- und Wachphasen wechseln sich regelmäßig ab.' },
    { week: 28, size: 'eine große Aubergine', body: 'Bei dir: Die Vorsorgetermine werden jetzt enger getaktet. Beim Baby: Es kann blinzeln, die Wimpern sind vollständig ausgebildet.' },
    { week: 29, size: 'ein kleiner Kürbis', body: 'Bei dir: Kurzatmigkeit und Sodbrennen durch die wachsende Gebärmutter. Beim Baby: Muskeln und Lunge reifen weiter, der Kopf wächst für das Gehirn mit.' },
    { week: 30, size: 'eine Honigmelone', body: 'Bei dir: Häufigeres Wasserlassen, weil das Baby auf die Blase drückt. Beim Baby: Das Knochenmark übernimmt jetzt vollständig die Blutbildung.' },
    { week: 31, size: 'eine Kokosnuss', body: 'Bei dir: Schlafpositionen werden unbequemer, der Beckenboden ist spürbar belastet. Beim Baby: Die Fruchtwassermenge nimmt zu, Bewegungen werden gezielter.' },
    { week: 32, size: 'ein Chinakohl', body: 'Bei dir: Die Vorsorgeuntersuchungen werden häufiger. Beim Baby: Die Fingernägel erreichen die Fingerspitzen, es übt regelmäßig zu atmen.' },
    { week: 33, size: 'eine Ananas', body: 'Bei dir: Beckenschmerzen und Wassereinlagerungen können zunehmen. Beim Baby: Die Schädelknochen bleiben bewusst weich und beweglich für die Geburt.' },
    { week: 34, size: 'ein Butternut-Kürbis', body: 'Bei dir: Vorbereitungswehen werden häufiger wahrgenommen. Beim Baby: Die feinen Lanugohaare bilden sich zurück, die Haut wird glatter.' },
    { week: 35, size: 'eine große Honigmelone', body: 'Bei dir: Druck auf Rippen und Zwerchfell kann das Atmen erschweren. Beim Baby: Die Nieren sind vollständig entwickelt, deutliche Gewichtszunahme diese Woche.' },
    { week: 36, size: 'ein Römersalat', body: 'Bei dir: Senkwehen können einsetzen, das Baby rutscht tiefer ins Becken. Beim Baby: Fettpolster runden das Gesicht ab, es gilt bald als reif.' },
    { week: 37, size: 'ein Bund Mangold', body: 'Bei dir: Ab jetzt gilt die Schwangerschaft als früh termingerecht. Beim Baby: Der Greifreflex ist ausgereift, die Lunge produziert ausreichend Reifestoffe.' },
    { week: 38, size: 'eine Stange Lauch', body: 'Bei dir: Der Muttermund kann sich langsam auf die Geburt vorbereiten. Beim Baby: Käseschmiere und Lanugohaare sind größtenteils abgebaut.' },
    { week: 39, size: 'eine Mini-Wassermelone', body: 'Bei dir: Der Geburtstermin rückt näher, Vorwehen können intensiver werden. Beim Baby: Es gilt als termingerecht und legt noch Fettpolster für die Temperaturregulation an.' },
    { week: 40, size: 'ein Kürbis', body: 'Bei dir: Errechneter Geburtstermin, die Geburt kann jetzt jederzeit losgehen. Beim Baby: Vollständig entwickelt und bereit, es wartet nur noch auf den passenden Moment.' },
    { week: 41, size: 'weiterhin kürbisgroß', body: 'Bei dir: Der Termin ist überschritten, engmaschigere Kontrollen beim Frauenarzt sind jetzt üblich. Beim Baby: Es wächst weiter, auch wenn der errechnete Termin schon vorbei ist.' },
    { week: 42, size: 'weiterhin kürbisgroß', body: 'Bei dir: Eine Geburtseinleitung wird ab jetzt häufig besprochen. Beim Baby: Die Plazenta arbeitet mit nachlassender Leistung, eine engmaschige Überwachung ist jetzt Standard.' }
  ];

  ns.pregnancy = { calcSSW, weekStartDate, daysOfWeek, getWeekInfo, ovulationFromLMP };
})(window.PT);
