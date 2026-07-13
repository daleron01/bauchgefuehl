// Kleine, handgepflegte Lebensmittel-Liste. Werte sind Richtwerte pro 100 g
// aus allgemeinen Nährwerttabellen (keine Labor-Analyse einzelner Produkte).
// Später soll hier eine größere Datenbank (z. B. USDA FoodData Central)
// nachgeladen werden - deshalb hat jedes Lebensmittel dieselbe feste Struktur.
//
// Optionales Feld "portions": natürliche Mengen (z. B. 1 Ei = 60 g). Damit kann
// man "Stück" statt Gramm eingeben. Intern wird immer in Gramm gerechnet, damit
// Nährwertberechnung und Historie unverändert bleiben. Gramm geht bei allem.
//
// kcal/carbs/fett sind reine Makronährstoff-Infowerte (siehe Tages-Übersicht),
// fließen nicht in die Nährstoff-Ziele/Ringe ein - nur protein tut das auch dort.
window.PT = window.PT || {};
(function (ns) {
  const FOOD_DB = [
    { id: 'lachs', name: 'Lachs (roh)', cholin: 65, folsaeure: 25, protein: 20, dha: 1200, jod: 30, eisen: 0.3, b12: 3.2, magnesium: 30, kcal: 208, carbs: 0, fett: 13, portions: [{ label: 'Filet', grams: 125 }] },
    { id: 'kabeljau', name: 'Kabeljau (roh)', cholin: 65, folsaeure: 10, protein: 18, dha: 150, jod: 110, eisen: 0.4, b12: 1.0, magnesium: 25, kcal: 82, carbs: 0, fett: 0.7, portions: [{ label: 'Filet', grams: 150 }] },
    { id: 'seelachs', name: 'Alaska-Seelachs (roh)', cholin: 60, folsaeure: 8, protein: 19, dha: 200, jod: 200, eisen: 0.3, b12: 2.0, magnesium: 25, kcal: 90, carbs: 0, fett: 1, portions: [{ label: 'Filet', grams: 150 }] },
    { id: 'ei', name: 'Hühnerei', cholin: 294, folsaeure: 47, protein: 12.6, dha: 18, jod: 25, eisen: 1.8, b12: 1.1, magnesium: 12, kcal: 155, carbs: 1.1, fett: 11, portions: [{ label: 'Stück', grams: 60 }] },
    { id: 'vollmilch', name: 'Vollmilch (3,5 %)', cholin: 15, folsaeure: 5, protein: 3.3, dha: 0, jod: 15, eisen: 0.05, b12: 0.4, magnesium: 11, kcal: 64, carbs: 4.8, fett: 3.5, portions: [{ label: 'Glas', grams: 200 }] },
    { id: 'joghurt', name: 'Joghurt natur', cholin: 15, folsaeure: 7, protein: 3.5, dha: 0, jod: 15, eisen: 0.1, b12: 0.4, magnesium: 12, kcal: 61, carbs: 4.7, fett: 3.5, portions: [{ label: 'Becher', grams: 150 }] },
    { id: 'quark', name: 'Speisequark (mager)', cholin: 20, folsaeure: 10, protein: 12, dha: 0, jod: 15, eisen: 0.1, b12: 0.6, magnesium: 10, kcal: 67, carbs: 4, fett: 0.2 },
    { id: 'gouda', name: 'Gouda (Käse)', cholin: 15, folsaeure: 18, protein: 25, dha: 0, jod: 15, eisen: 0.3, b12: 1.9, magnesium: 30, kcal: 356, carbs: 2.2, fett: 27, portions: [{ label: 'Scheibe', grams: 30 }] },
    { id: 'rindfleisch', name: 'Rindfleisch (mager)', cholin: 80, folsaeure: 6, protein: 21, dha: 0, jod: 3, eisen: 2.5, b12: 2.6, magnesium: 21, kcal: 158, carbs: 0, fett: 6, portions: [{ label: 'Portion', grams: 125 }] },
    { id: 'haehnchen', name: 'Hähnchenbrust', cholin: 70, folsaeure: 4, protein: 23, dha: 0, jod: 5, eisen: 0.7, b12: 0.3, magnesium: 28, kcal: 165, carbs: 0, fett: 3.6, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'linsen', name: 'Linsen (gekocht)', cholin: 20, folsaeure: 181, protein: 9, dha: 0, jod: 0, eisen: 3.3, b12: 0, magnesium: 36, kcal: 116, carbs: 20, fett: 0.4, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'kichererbsen', name: 'Kichererbsen (gekocht)', cholin: 35, folsaeure: 172, protein: 9, dha: 0, jod: 0, eisen: 2.9, b12: 0, magnesium: 48, kcal: 164, carbs: 27, fett: 2.6, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'tofu', name: 'Tofu', cholin: 30, folsaeure: 15, protein: 12, dha: 0, jod: 0, eisen: 2.0, b12: 0, magnesium: 30, kcal: 144, carbs: 2, fett: 8, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'vollkornbrot', name: 'Vollkornbrot', cholin: 15, folsaeure: 30, protein: 8, dha: 0, jod: 0, eisen: 2.5, b12: 0, magnesium: 60, kcal: 216, carbs: 40, fett: 2, portions: [{ label: 'Scheibe', grams: 45 }] },
    { id: 'haferflocken', name: 'Haferflocken', cholin: 45, folsaeure: 56, protein: 13, dha: 0, jod: 0, eisen: 4.6, b12: 0, magnesium: 130, kcal: 372, carbs: 60, fett: 7, portions: [{ label: 'Portion', grams: 50 }] },
    { id: 'walnuesse', name: 'Walnüsse', cholin: 40, folsaeure: 98, protein: 15, dha: 0, jod: 0, eisen: 2.9, b12: 0, magnesium: 160, kcal: 654, carbs: 14, fett: 65, portions: [{ label: 'Handvoll', grams: 25 }] },
    { id: 'spinat', name: 'Spinat (gekocht)', cholin: 20, folsaeure: 146, protein: 3, dha: 0, jod: 3, eisen: 3.5, b12: 0, magnesium: 58, kcal: 23, carbs: 3.6, fett: 0.3, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'brokkoli', name: 'Brokkoli (gekocht)', cholin: 40, folsaeure: 108, protein: 3, dha: 0, jod: 1, eisen: 0.7, b12: 0, magnesium: 21, kcal: 35, carbs: 7, fett: 0.4, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'banane', name: 'Banane', cholin: 10, folsaeure: 20, protein: 1.1, dha: 0, jod: 1, eisen: 0.3, b12: 0, magnesium: 27, kcal: 89, carbs: 23, fett: 0.3, portions: [{ label: 'Stück', grams: 120 }] }
  ];

  ns.foods = { FOOD_DB };
})(window.PT);
