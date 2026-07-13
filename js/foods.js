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
    { id: 'banane', name: 'Banane', cholin: 10, folsaeure: 20, protein: 1.1, dha: 0, jod: 1, eisen: 0.3, b12: 0, magnesium: 27, kcal: 89, carbs: 23, fett: 0.3, portions: [{ label: 'Stück', grams: 120 }] },

    // Obst
    { id: 'apfel', name: 'Apfel', cholin: 3, folsaeure: 3, protein: 0.3, dha: 0, jod: 1, eisen: 0.1, b12: 0, magnesium: 5, kcal: 52, carbs: 14, fett: 0.2, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'birne', name: 'Birne', cholin: 5, folsaeure: 7, protein: 0.4, dha: 0, jod: 1, eisen: 0.2, b12: 0, magnesium: 7, kcal: 57, carbs: 15, fett: 0.1, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'orange', name: 'Orange', cholin: 8, folsaeure: 30, protein: 0.9, dha: 0, jod: 2, eisen: 0.1, b12: 0, magnesium: 10, kcal: 47, carbs: 12, fett: 0.1, portions: [{ label: 'Stück', grams: 130 }] },
    { id: 'erdbeeren', name: 'Erdbeeren', cholin: 6, folsaeure: 24, protein: 0.7, dha: 0, jod: 1, eisen: 0.4, b12: 0, magnesium: 13, kcal: 32, carbs: 7.7, fett: 0.3, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'blaubeeren', name: 'Blaubeeren', cholin: 6, folsaeure: 6, protein: 0.7, dha: 0, jod: 1, eisen: 0.3, b12: 0, magnesium: 6, kcal: 57, carbs: 14, fett: 0.3, portions: [{ label: 'Portion', grams: 125 }] },
    { id: 'trauben', name: 'Trauben', cholin: 6, folsaeure: 2, protein: 0.6, dha: 0, jod: 1, eisen: 0.4, b12: 0, magnesium: 7, kcal: 69, carbs: 18, fett: 0.2, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'kiwi', name: 'Kiwi', cholin: 8, folsaeure: 25, protein: 1.1, dha: 0, jod: 1, eisen: 0.3, b12: 0, magnesium: 17, kcal: 61, carbs: 15, fett: 0.5, portions: [{ label: 'Stück', grams: 75 }] },
    { id: 'mango', name: 'Mango', cholin: 8, folsaeure: 43, protein: 0.8, dha: 0, jod: 1, eisen: 0.2, b12: 0, magnesium: 10, kcal: 60, carbs: 15, fett: 0.4, portions: [{ label: 'Stück', grams: 200 }] },
    { id: 'ananas', name: 'Ananas', cholin: 6, folsaeure: 18, protein: 0.5, dha: 0, jod: 1, eisen: 0.3, b12: 0, magnesium: 12, kcal: 50, carbs: 13, fett: 0.1, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'avocado', name: 'Avocado', cholin: 14, folsaeure: 81, protein: 2, dha: 0, jod: 1, eisen: 0.6, b12: 0, magnesium: 29, kcal: 160, carbs: 8.5, fett: 15, portions: [{ label: 'Halbe', grams: 100 }] },
    { id: 'zitrone', name: 'Zitrone', cholin: 5, folsaeure: 11, protein: 1.1, dha: 0, jod: 1, eisen: 0.6, b12: 0, magnesium: 8, kcal: 29, carbs: 9, fett: 0.3 },

    // Gemüse
    { id: 'tomate', name: 'Tomate', cholin: 7, folsaeure: 15, protein: 0.9, dha: 0, jod: 2, eisen: 0.3, b12: 0, magnesium: 11, kcal: 18, carbs: 2.6, fett: 0.2, portions: [{ label: 'Stück', grams: 120 }] },
    { id: 'gurke', name: 'Gurke', cholin: 6, folsaeure: 14, protein: 0.7, dha: 0, jod: 1, eisen: 0.3, b12: 0, magnesium: 13, kcal: 15, carbs: 1.9, fett: 0.1, portions: [{ label: 'Halbe', grams: 150 }] },
    { id: 'paprika', name: 'Paprika (roh)', cholin: 5, folsaeure: 46, protein: 1, dha: 0, jod: 1, eisen: 0.4, b12: 0, magnesium: 12, kcal: 31, carbs: 4.6, fett: 0.3, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'karotte', name: 'Karotte', cholin: 9, folsaeure: 19, protein: 0.9, dha: 0, jod: 3, eisen: 0.3, b12: 0, magnesium: 12, kcal: 41, carbs: 6, fett: 0.2, portions: [{ label: 'Stück', grams: 80 }] },
    { id: 'zucchini', name: 'Zucchini (gekocht)', cholin: 9, folsaeure: 24, protein: 1.2, dha: 0, jod: 1, eisen: 0.4, b12: 0, magnesium: 17, kcal: 17, carbs: 2.1, fett: 0.3, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'kartoffel', name: 'Kartoffel (gekocht)', cholin: 12, folsaeure: 8, protein: 1.9, dha: 0, jod: 2, eisen: 0.3, b12: 0, magnesium: 22, kcal: 87, carbs: 20, fett: 0.1, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'suesskartoffel', name: 'Süßkartoffel (gekocht)', cholin: 12, folsaeure: 6, protein: 2, dha: 0, jod: 1, eisen: 0.6, b12: 0, magnesium: 25, kcal: 90, carbs: 21, fett: 0.1, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'zwiebel', name: 'Zwiebel', cholin: 6, folsaeure: 19, protein: 1.1, dha: 0, jod: 1, eisen: 0.2, b12: 0, magnesium: 10, kcal: 40, carbs: 9, fett: 0.1, portions: [{ label: 'Stück', grams: 80 }] },
    { id: 'knoblauch', name: 'Knoblauch', cholin: 24, folsaeure: 3, protein: 6.4, dha: 0, jod: 1, eisen: 1.7, b12: 0, magnesium: 25, kcal: 149, carbs: 33, fett: 0.5, portions: [{ label: 'Zehe', grams: 5 }] },
    { id: 'blumenkohl', name: 'Blumenkohl (gekocht)', cholin: 22, folsaeure: 44, protein: 1.8, dha: 0, jod: 2, eisen: 0.4, b12: 0, magnesium: 11, kcal: 23, carbs: 2.6, fett: 0.4, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'rosenkohl', name: 'Rosenkohl (gekocht)', cholin: 19, folsaeure: 68, protein: 2.6, dha: 0, jod: 1, eisen: 0.9, b12: 0, magnesium: 20, kcal: 36, carbs: 4.3, fett: 0.4, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'rotebete', name: 'Rote Bete (gekocht)', cholin: 6, folsaeure: 80, protein: 1.7, dha: 0, jod: 2, eisen: 0.8, b12: 0, magnesium: 23, kcal: 44, carbs: 8.8, fett: 0.2, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'champignons', name: 'Champignons (roh)', cholin: 10, folsaeure: 17, protein: 3.1, dha: 0, jod: 2, eisen: 0.4, b12: 0, magnesium: 9, kcal: 22, carbs: 2.3, fett: 0.3, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'kopfsalat', name: 'Kopfsalat', cholin: 8, folsaeure: 38, protein: 1.4, dha: 0, jod: 1, eisen: 0.9, b12: 0, magnesium: 8, kcal: 15, carbs: 1.5, fett: 0.2, portions: [{ label: 'Portion', grams: 60 }] },
    { id: 'erbsen', name: 'Erbsen (gekocht)', cholin: 24, folsaeure: 65, protein: 5.4, dha: 0, jod: 1, eisen: 1.5, b12: 0, magnesium: 33, kcal: 84, carbs: 14, fett: 0.4, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'mais', name: 'Mais (Dose)', cholin: 24, folsaeure: 24, protein: 3.2, dha: 0, jod: 1, eisen: 0.5, b12: 0, magnesium: 26, kcal: 96, carbs: 19, fett: 1.4, portions: [{ label: 'Portion', grams: 100 }] },

    // Milchprodukte
    { id: 'butter', name: 'Butter', cholin: 19, folsaeure: 0, protein: 0.9, dha: 0, jod: 6, eisen: 0.02, b12: 0.17, magnesium: 2, kcal: 717, carbs: 0.1, fett: 78, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'sahne', name: 'Sahne (30 %)', cholin: 20, folsaeure: 3, protein: 2.1, dha: 0, jod: 8, eisen: 0.1, b12: 0.3, magnesium: 8, kcal: 292, carbs: 3.4, fett: 30, portions: [{ label: 'EL', grams: 15 }] },
    { id: 'frischkaese', name: 'Frischkäse', cholin: 20, folsaeure: 15, protein: 6, dha: 0, jod: 15, eisen: 0.2, b12: 0.4, magnesium: 8, kcal: 253, carbs: 3.5, fett: 24, portions: [{ label: 'EL', grams: 30 }] },
    { id: 'mozzarella', name: 'Mozzarella', cholin: 15, folsaeure: 8, protein: 22, dha: 0, jod: 15, eisen: 0.3, b12: 1.2, magnesium: 20, kcal: 280, carbs: 2.2, fett: 21, portions: [{ label: 'Kugel', grams: 125 }] },
    { id: 'parmesan', name: 'Parmesan', cholin: 15, folsaeure: 7, protein: 35, dha: 0, jod: 15, eisen: 0.8, b12: 1.6, magnesium: 44, kcal: 392, carbs: 3.2, fett: 26, portions: [{ label: 'EL gerieben', grams: 10 }] },
    { id: 'kefir', name: 'Kefir', cholin: 15, folsaeure: 6, protein: 3.3, dha: 0, jod: 14, eisen: 0.1, b12: 0.4, magnesium: 12, kcal: 60, carbs: 4.5, fett: 3, portions: [{ label: 'Glas', grams: 200 }] },
    { id: 'skyr', name: 'Skyr', cholin: 18, folsaeure: 8, protein: 11, dha: 0, jod: 15, eisen: 0.1, b12: 0.5, magnesium: 11, kcal: 63, carbs: 4, fett: 0.2, portions: [{ label: 'Becher', grams: 150 }] },
    { id: 'feta', name: 'Feta', cholin: 15, folsaeure: 23, protein: 14, dha: 0, jod: 15, eisen: 0.7, b12: 0.5, magnesium: 19, kcal: 264, carbs: 4, fett: 21, portions: [{ label: 'Portion', grams: 50 }] },
    { id: 'huettenkaese', name: 'Hüttenkäse', cholin: 20, folsaeure: 12, protein: 11, dha: 0, jod: 15, eisen: 0.1, b12: 0.4, magnesium: 8, kcal: 98, carbs: 3.4, fett: 4.3, portions: [{ label: 'Portion', grams: 100 }] },

    // Fleisch, Fisch, Meeresfrüchte
    { id: 'putenbrust', name: 'Putenbrust', cholin: 65, folsaeure: 6, protein: 24, dha: 0, jod: 3, eisen: 0.6, b12: 0.3, magnesium: 26, kcal: 105, carbs: 0, fett: 1, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'schweineschnitzel', name: 'Schweineschnitzel', cholin: 80, folsaeure: 2, protein: 22, dha: 0, jod: 2, eisen: 0.8, b12: 0.8, magnesium: 22, kcal: 143, carbs: 0, fett: 6, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'hackfleisch', name: 'Hackfleisch (gemischt)', cholin: 75, folsaeure: 5, protein: 18, dha: 0, jod: 3, eisen: 1.8, b12: 2, magnesium: 18, kcal: 216, carbs: 0, fett: 16, portions: [{ label: 'Portion', grams: 125 }] },
    { id: 'thunfisch', name: 'Thunfisch (Dose, im Wasser)', cholin: 65, folsaeure: 3, protein: 26, dha: 200, jod: 17, eisen: 0.8, b12: 2.9, magnesium: 30, kcal: 116, carbs: 0, fett: 1, portions: [{ label: 'Dose', grams: 140 }] },
    { id: 'garnelen', name: 'Garnelen (gekocht)', cholin: 65, folsaeure: 3, protein: 21, dha: 170, jod: 35, eisen: 0.5, b12: 1.1, magnesium: 40, kcal: 99, carbs: 0.2, fett: 1, portions: [{ label: 'Portion', grams: 100 }] },

    // Getreide, Brot, Beilagen
    { id: 'nudeln', name: 'Nudeln (gekocht)', cholin: 8, folsaeure: 7, protein: 5, dha: 0, jod: 0, eisen: 0.5, b12: 0, magnesium: 18, kcal: 131, carbs: 25, fett: 1.1, portions: [{ label: 'Portion', grams: 200 }] },
    { id: 'vollkornnudeln', name: 'Vollkornnudeln (gekocht)', cholin: 10, folsaeure: 10, protein: 5.3, dha: 0, jod: 0, eisen: 1.0, b12: 0, magnesium: 35, kcal: 124, carbs: 23, fett: 1.4, portions: [{ label: 'Portion', grams: 200 }] },
    { id: 'reis', name: 'Reis (gekocht)', cholin: 2, folsaeure: 3, protein: 2.7, dha: 0, jod: 0, eisen: 0.2, b12: 0, magnesium: 12, kcal: 130, carbs: 28, fett: 0.3, portions: [{ label: 'Portion', grams: 180 }] },
    { id: 'quinoa', name: 'Quinoa (gekocht)', cholin: 23, folsaeure: 42, protein: 4.4, dha: 0, jod: 0, eisen: 1.5, b12: 0, magnesium: 64, kcal: 120, carbs: 21, fett: 1.9, portions: [{ label: 'Portion', grams: 180 }] },
    { id: 'broetchen', name: 'Brötchen', cholin: 15, folsaeure: 25, protein: 9, dha: 0, jod: 0, eisen: 1.5, b12: 0, magnesium: 25, kcal: 275, carbs: 53, fett: 1.5, portions: [{ label: 'Stück', grams: 50 }] },
    { id: 'toastbrot', name: 'Toastbrot', cholin: 15, folsaeure: 20, protein: 8, dha: 0, jod: 0, eisen: 1.4, b12: 0, magnesium: 20, kcal: 250, carbs: 48, fett: 3, portions: [{ label: 'Scheibe', grams: 25 }] },
    { id: 'muesli', name: 'Müsli', cholin: 40, folsaeure: 45, protein: 9, dha: 0, jod: 0, eisen: 4, b12: 0, magnesium: 100, kcal: 360, carbs: 65, fett: 6, portions: [{ label: 'Portion', grams: 60 }] },

    // Hülsenfrüchte, Nüsse, Samen
    { id: 'weissebohnen', name: 'Weiße Bohnen (gekocht)', cholin: 24, folsaeure: 130, protein: 8.7, dha: 0, jod: 0, eisen: 2.5, b12: 0, magnesium: 42, kcal: 127, carbs: 21, fett: 0.5, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'erdnuesse', name: 'Erdnüsse', cholin: 53, folsaeure: 240, protein: 26, dha: 0, jod: 0, eisen: 2.3, b12: 0, magnesium: 168, kcal: 567, carbs: 16, fett: 49, portions: [{ label: 'Handvoll', grams: 30 }] },
    { id: 'mandeln', name: 'Mandeln', cholin: 52, folsaeure: 44, protein: 21, dha: 0, jod: 0, eisen: 3.7, b12: 0, magnesium: 270, kcal: 579, carbs: 22, fett: 50, portions: [{ label: 'Handvoll', grams: 25 }] },
    { id: 'cashewkerne', name: 'Cashewkerne', cholin: 62, folsaeure: 25, protein: 18, dha: 0, jod: 0, eisen: 6.7, b12: 0, magnesium: 292, kcal: 553, carbs: 30, fett: 44, portions: [{ label: 'Handvoll', grams: 25 }] },
    { id: 'sonnenblumenkerne', name: 'Sonnenblumenkerne', cholin: 55, folsaeure: 227, protein: 21, dha: 0, jod: 0, eisen: 5.0, b12: 0, magnesium: 325, kcal: 584, carbs: 20, fett: 51, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'kuerbiskerne', name: 'Kürbiskerne', cholin: 63, folsaeure: 58, protein: 30, dha: 0, jod: 0, eisen: 8.8, b12: 0, magnesium: 262, kcal: 559, carbs: 11, fett: 49, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'chiasamen', name: 'Chiasamen', cholin: 0, folsaeure: 49, protein: 17, dha: 0, jod: 0, eisen: 7.7, b12: 0, magnesium: 335, kcal: 486, carbs: 42, fett: 31, portions: [{ label: 'EL', grams: 12 }] },
    { id: 'leinsamen', name: 'Leinsamen', cholin: 0, folsaeure: 87, protein: 18, dha: 0, jod: 0, eisen: 5.7, b12: 0, magnesium: 392, kcal: 534, carbs: 29, fett: 42, portions: [{ label: 'EL', grams: 10 }] },

    // Fette, Aufstriche
    { id: 'olivenoel', name: 'Olivenöl', cholin: 0, folsaeure: 0, protein: 0, dha: 0, jod: 0, eisen: 0.6, b12: 0, magnesium: 0, kcal: 884, carbs: 0, fett: 100, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'honig', name: 'Honig', cholin: 0, folsaeure: 2, protein: 0.3, dha: 0, jod: 1, eisen: 0.4, b12: 0, magnesium: 2, kcal: 304, carbs: 82, fett: 0, portions: [{ label: 'TL', grams: 10 }] },
    { id: 'erdnussbutter', name: 'Erdnussbutter', cholin: 20, folsaeure: 87, protein: 25, dha: 0, jod: 0, eisen: 2, b12: 0, magnesium: 168, kcal: 588, carbs: 20, fett: 50, portions: [{ label: 'EL', grams: 20 }] },
    { id: 'hummus', name: 'Hummus', cholin: 20, folsaeure: 60, protein: 8, dha: 0, jod: 0, eisen: 1.6, b12: 0, magnesium: 30, kcal: 166, carbs: 14, fett: 9.6, portions: [{ label: 'Portion', grams: 50 }] }
  ];

  ns.foods = { FOOD_DB };
})(window.PT);
