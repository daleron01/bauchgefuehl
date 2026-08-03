// Kleine, handgepflegte Lebensmittel-Liste, Werte pro 100 g.
// Quelle: Bundeslebensmittelschlüssel (BLS 4.0, blsdb.de, seit 2025 frei
// verfügbar) für Makronährstoffe, Folsäure, Jod, Eisen, B12, Magnesium, DHA -
// offizielle deutsche Nährwertdatenbank. Cholin führt der BLS grundsätzlich
// nicht (kein deutscher Standard-Nährstoff dort) - dafür die USDA-Datenbank
// "Database for the Choline Content of Common Foods" (Release Two, 2008),
// ebenfalls echte Labordaten. Wo keine der beiden Quellen einen passenden
// Eintrag hatte, bleibt eine grobe, gekennzeichnete Schätzung.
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
    // Fisch, Fleisch, Eier
    { id: 'lachs', name: 'Lachs (roh)', cholin: 79, folsaeure: 54, protein: 19.9, dha: 1115, jod: 5, eisen: 0.2, b12: 3.9, magnesium: 23, kcal: 180, carbs: 0, fett: 11.2, portions: [{ label: 'Filet', grams: 125 }] },
    { id: 'kabeljau', name: 'Kabeljau (roh)', cholin: 84, folsaeure: 6, protein: 17.8, dha: 239, jod: 224, eisen: 0.2, b12: 1.2, magnesium: 21, kcal: 79, carbs: 0, fett: 0.8, portions: [{ label: 'Filet', grams: 150 }] },
    { id: 'seelachs', name: 'Alaska-Seelachs (roh)', cholin: 35, folsaeure: 4, protein: 12.3, dha: 160, jod: 64, eisen: 0.2, b12: 1.8, magnesium: 40, kcal: 57, carbs: 0, fett: 0.8, portions: [{ label: 'Filet', grams: 150 }] },
    { id: 'ei', name: 'Hühnerei', cholin: 250, folsaeure: 76, protein: 13.2, dha: 59, jod: 44, eisen: 1.8, b12: 2.7, magnesium: 13, kcal: 135, carbs: 0.3, fett: 9, portions: [{ label: 'Stück', grams: 60 }] },
    { id: 'thunfisch', name: 'Thunfisch (Dose, im Wasser)', cholin: 29, folsaeure: 8, protein: 22.9, dha: 109, jod: 15, eisen: 1.3, b12: 2.2, magnesium: 27, kcal: 95, carbs: 0, fett: 0.4, portions: [{ label: 'Dose', grams: 140 }] },
    { id: 'garnelen', name: 'Garnelen (gekocht)', cholin: 81, folsaeure: 12, protein: 19.1, dha: 219, jod: 81, eisen: 0.7, b12: 1.6, magnesium: 26, kcal: 94, carbs: 0, fett: 2, portions: [{ label: 'Portion', grams: 100 }] },

    // Milchprodukte
    { id: 'vollmilch', name: 'Vollmilch (3,5 %)', cholin: 14, folsaeure: 4.5, protein: 3.6, dha: 0, jod: 14, eisen: 0.02, b12: 0.4, magnesium: 11.2, kcal: 62, carbs: 4, fett: 3.5, portions: [{ label: 'Glas', grams: 200 }] },
    { id: 'joghurt', name: 'Joghurt natur', cholin: 15, folsaeure: 6.4, protein: 4, dha: 0, jod: 3.5, eisen: 0.02, b12: 0.2, magnesium: 11.2, kcal: 67, carbs: 4.1, fett: 3.5, portions: [{ label: 'Becher', grams: 150 }] },
    // kcal/protein/fett/carbs von der Herstellerverpackung (Gläserne Molkerei);
    // Folsäure/Jod/Eisen/B12/Magnesium vom nächstliegenden BLS-Eintrag
    // (Joghurt aus entrahmter Milch, max. 0,5 % Fett), Cholin von USDA
    // "Yogurt, plain, low fat, 12g protein/8oz" - kein exakter Produkt-Match,
    // aber die realistisch nächste Quelle für diese Mikronährstoffe.
    { id: 'joghurt_griechisch_fettarm', name: 'Joghurt griechischer Art, 0,2 % Fett (Gläserne Molkerei)', cholin: 15, folsaeure: 12, protein: 5.8, dha: 0, jod: 3.8, eisen: 0.055, b12: 0.43, magnesium: 14, kcal: 43, carbs: 4.4, fett: 0.2, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'quark', name: 'Speisequark (mager)', cholin: 18, folsaeure: 21.9, protein: 11.9, dha: 0, jod: 17, eisen: 0.04, b12: 0.6, magnesium: 11.6, kcal: 66, carbs: 3.7, fett: 0.2 },
    { id: 'gouda', name: 'Gouda (Käse)', cholin: 15, folsaeure: 43.6, protein: 22.5, dha: 0, jod: 11.8, eisen: 0.2, b12: 1.8, magnesium: 31.1, kcal: 379, carbs: 0, fett: 31.6, portions: [{ label: 'Scheibe', grams: 30 }] },
    { id: 'butter', name: 'Butter', cholin: 19, folsaeure: 0, protein: 0.6, dha: 0, jod: 7, eisen: 0.1, b12: 0, magnesium: 2, kcal: 747, carbs: 0.6, fett: 82.5, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'sahne', name: 'Sahne (30 %)', cholin: 19, folsaeure: 4, protein: 2.3, dha: 0, jod: 2.4, eisen: 0.03, b12: 0.4, magnesium: 10, kcal: 308, carbs: 3.3, fett: 31.7, portions: [{ label: 'EL', grams: 15 }] },
    { id: 'frischkaese', name: 'Frischkäse', cholin: 27, folsaeure: 2.7, protein: 6.6, dha: 0, jod: 20, eisen: 0.05, b12: 0, magnesium: 7.9, kcal: 252, carbs: 3.7, fett: 23.3, portions: [{ label: 'EL', grams: 30 }] },
    { id: 'mozzarella', name: 'Mozzarella', cholin: 14, folsaeure: 9.3, protein: 17.1, dha: 0, jod: 15, eisen: 0.14, b12: 1.3, magnesium: 12.6, kcal: 259, carbs: 0, fett: 21, portions: [{ label: 'Kugel', grams: 125 }] },
    { id: 'parmesan', name: 'Parmesan', cholin: 16, folsaeure: 20, protein: 35.6, dha: 0, jod: 80.6, eisen: 0.37, b12: 2, magnesium: 43.5, kcal: 391, carbs: 0.1, fett: 27.4, portions: [{ label: 'EL gerieben', grams: 10 }] },
    { id: 'kefir', name: 'Kefir', cholin: 15, folsaeure: 7, protein: 3.2, dha: 0, jod: 7.5, eisen: 0.02, b12: 0.5, magnesium: 14, kcal: 63, carbs: 4.1, fett: 3.5, portions: [{ label: 'Glas', grams: 200 }] },
    { id: 'skyr', name: 'Skyr', cholin: 18, folsaeure: 12.5, protein: 10.4, dha: 0, jod: 20.4, eisen: 0.04, b12: 0, magnesium: 11.3, kcal: 64, carbs: 3.2, fett: 0.8, portions: [{ label: 'Becher', grams: 150 }] },
    { id: 'feta', name: 'Feta', cholin: 15, folsaeure: 21, protein: 15.7, dha: 0, jod: 78, eisen: 0.14, b12: 0.4, magnesium: 16.8, kcal: 284, carbs: 0, fett: 24.1, portions: [{ label: 'Portion', grams: 50 }] },
    { id: 'huettenkaese', name: 'Hüttenkäse', cholin: 16, folsaeure: 26, protein: 11.8, dha: 0, jod: 14, eisen: 0.1, b12: 0.7, magnesium: 10, kcal: 73, carbs: 3, fett: 1.2, portions: [{ label: 'Portion', grams: 100 }] },

    // Obst
    { id: 'apfel', name: 'Apfel', cholin: 3, folsaeure: 5, protein: 0.4, dha: 0, jod: 2, eisen: 0.1, b12: 0, magnesium: 5, kcal: 58, carbs: 11.7, fett: 0.5, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'birne', name: 'Birne', cholin: 5, folsaeure: 4, protein: 0.3, dha: 0, jod: 1, eisen: 0.1, b12: 0, magnesium: 6, kcal: 58, carbs: 13.2, fett: 0.3, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'orange', name: 'Orange', cholin: 8, folsaeure: 34, protein: 1, dha: 0, jod: 1, eisen: 0.2, b12: 0, magnesium: 11, kcal: 49, carbs: 8.9, fett: 0.2, portions: [{ label: 'Stück', grams: 130 }] },
    { id: 'erdbeeren', name: 'Erdbeeren', cholin: 6, folsaeure: 68, protein: 0.8, dha: 0, jod: 1, eisen: 0.5, b12: 0, magnesium: 13, kcal: 38, carbs: 5.9, fett: 0.4, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'blaubeeren', name: 'Blaubeeren', cholin: 6, folsaeure: 12, protein: 0.5, dha: 0, jod: 2, eisen: 0.7, b12: 0, magnesium: 6, kcal: 61, carbs: 9.7, fett: 0.6, portions: [{ label: 'Portion', grams: 125 }] },
    { id: 'trauben', name: 'Trauben', cholin: 6, folsaeure: 6, protein: 0.7, dha: 0, jod: 1, eisen: 0.2, b12: 0, magnesium: 7, kcal: 72, carbs: 15.5, fett: 0.2, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'kiwi', name: 'Kiwi', cholin: 8, folsaeure: 35, protein: 0.9, dha: 0, jod: 0.8, eisen: 0.2, b12: 0, magnesium: 14, kcal: 61, carbs: 10.1, fett: 0.5, portions: [{ label: 'Stück', grams: 75 }] },
    { id: 'mango', name: 'Mango', cholin: 8, folsaeure: 24, protein: 0.7, dha: 0, jod: 2.8, eisen: 0.7, b12: 0, magnesium: 15, kcal: 60, carbs: 12, fett: 0.5, portions: [{ label: 'Stück', grams: 200 }] },
    { id: 'ananas', name: 'Ananas', cholin: 5, folsaeure: 12, protein: 0.5, dha: 0, jod: 2.4, eisen: 0.3, b12: 0, magnesium: 13, kcal: 46, carbs: 9.4, fett: 0.1, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'avocado', name: 'Avocado', cholin: 14, folsaeure: 20.2, protein: 1.4, dha: 0, jod: 3, eisen: 0.4, b12: 0, magnesium: 24.6, kcal: 132, carbs: 1.4, fett: 12.5, portions: [{ label: 'Halbe', grams: 100 }] },
    { id: 'zitrone', name: 'Zitrone', cholin: 5, folsaeure: 6.3, protein: 0.7, dha: 0, jod: 1.6, eisen: 0.2, b12: 0, magnesium: 9, kcal: 40, carbs: 3.2, fett: 0.4 },
    { id: 'banane', name: 'Banane', cholin: 10, folsaeure: 14, protein: 1.3, dha: 0, jod: 3, eisen: 0.4, b12: 0, magnesium: 28, kcal: 79, carbs: 15.9, fett: 0.4, portions: [{ label: 'Stück', grams: 120 }] },

    // Gemüse
    { id: 'tomate', name: 'Tomate', cholin: 7, folsaeure: 26, protein: 1, dha: 0, jod: 2, eisen: 0.2, b12: 0, magnesium: 12, kcal: 22, carbs: 3.3, fett: 0.1, portions: [{ label: 'Stück', grams: 120 }] },
    { id: 'gurke', name: 'Gurke', cholin: 6, folsaeure: 13, protein: 1.1, dha: 0, jod: 2, eisen: 0.2, b12: 0, magnesium: 12, kcal: 16, carbs: 2, fett: 0.2, portions: [{ label: 'Halbe', grams: 150 }] },
    { id: 'paprika', name: 'Paprika (roh)', cholin: 6, folsaeure: 54, protein: 1, dha: 0, jod: 3, eisen: 0.4, b12: 0, magnesium: 14.1, kcal: 36, carbs: 6.2, fett: 0.2, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'karotte', name: 'Karotte', cholin: 9, folsaeure: 22, protein: 0.8, dha: 0, jod: 3.1, eisen: 0.4, b12: 0, magnesium: 12, kcal: 40, carbs: 6.5, fett: 0.4, portions: [{ label: 'Stück', grams: 80 }] },
    { id: 'zucchini', name: 'Zucchini (gekocht)', cholin: 9, folsaeure: 21, protein: 1.3, dha: 0, jod: 4.9, eisen: 0.4, b12: 0, magnesium: 16, kcal: 22, carbs: 3, fett: 0.3, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'kartoffel', name: 'Kartoffel (gekocht)', cholin: 14, folsaeure: 9, protein: 1.8, dha: 0, jod: 3, eisen: 0.8, b12: 0, magnesium: 19.9, kcal: 75, carbs: 16.1, fett: 0.1, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'suesskartoffel', name: 'Süßkartoffel (gekocht)', cholin: 13, folsaeure: 41, protein: 1.7, dha: 0, jod: 2, eisen: 0.6, b12: 0, magnesium: 17.2, kcal: 65, carbs: 12.8, fett: 0.2, portions: [{ label: 'Stück', grams: 150 }] },
    { id: 'zwiebel', name: 'Zwiebel', cholin: 6, folsaeure: 15, protein: 1.2, dha: 0, jod: 2, eisen: 0.7, b12: 0, magnesium: 10, kcal: 34, carbs: 6, fett: 0.2, portions: [{ label: 'Stück', grams: 80 }] },
    { id: 'knoblauch', name: 'Knoblauch', cholin: 24, folsaeure: 81, protein: 6.1, dha: 0, jod: 2.5, eisen: 0.7, b12: 0, magnesium: 16.4, kcal: 97, carbs: 3, fett: 0.4, portions: [{ label: 'Zehe', grams: 5 }] },
    { id: 'blumenkohl', name: 'Blumenkohl (gekocht)', cholin: 39, folsaeure: 52, protein: 1.9, dha: 0, jod: 1, eisen: 0.5, b12: 0, magnesium: 12, kcal: 37, carbs: 5.1, fett: 0.9, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'rosenkohl', name: 'Rosenkohl (gekocht)', cholin: 41, folsaeure: 124, protein: 3.8, dha: 0, jod: 0.5, eisen: 0.6, b12: 0, magnesium: 17, kcal: 47, carbs: 5, fett: 0.4, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'rotebete', name: 'Rote Bete (gekocht)', cholin: 6, folsaeure: 90, protein: 1.6, dha: 0, jod: 1.8, eisen: 0.4, b12: 0, magnesium: 15, kcal: 58, carbs: 11, fett: 0.3, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'champignons', name: 'Champignons (roh)', cholin: 17, folsaeure: 27, protein: 3.7, dha: 0, jod: 6.8, eisen: 1.3, b12: 0, magnesium: 13, kcal: 28, carbs: 2.9, fett: 0.3, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'kopfsalat', name: 'Kopfsalat', cholin: 9, folsaeure: 69, protein: 1.5, dha: 0, jod: 1.8, eisen: 0.7, b12: 0, magnesium: 20, kcal: 18, carbs: 1.7, fett: 0.2, portions: [{ label: 'Portion', grams: 60 }] },
    { id: 'erbsen', name: 'Erbsen (gekocht)', cholin: 28, folsaeure: 56, protein: 4.9, dha: 0, jod: 4.2, eisen: 1.8, b12: 0, magnesium: 28, kcal: 77, carbs: 10, fett: 0.7, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'mais', name: 'Mais (Dose)', cholin: 24, folsaeure: 55.1, protein: 2.7, dha: 0, jod: 0, eisen: 0.3, b12: 0, magnesium: 18, kcal: 79, carbs: 10.8, fett: 1.9, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'spinat', name: 'Spinat (gekocht)', cholin: 25, folsaeure: 107, protein: 2.4, dha: 0, jod: 2, eisen: 2.9, b12: 0, magnesium: 75, kcal: 18, carbs: 0.5, fett: 0.3, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'brokkoli', name: 'Brokkoli (gekocht)', cholin: 40, folsaeure: 41, protein: 3.3, dha: 0, jod: 2, eisen: 0.6, b12: 0, magnesium: 14, kcal: 33, carbs: 2.5, fett: 0.5, portions: [{ label: 'Portion', grams: 150 }] },

    // Getreide, Brot, Beilagen
    { id: 'vollkornbrot', name: 'Vollkornbrot', cholin: 27, folsaeure: 16.7, protein: 6, dha: 0, jod: 0, eisen: 1.6, b12: 0, magnesium: 55.7, kcal: 193, carbs: 32.5, fett: 1.8, portions: [{ label: 'Scheibe', grams: 45 }] },
    { id: 'haferflocken', name: 'Haferflocken', cholin: 30, folsaeure: 92.8, protein: 13.2, dha: 0, jod: 0.8, eisen: 4.4, b12: 0, magnesium: 121.3, kcal: 348, carbs: 53.3, fett: 6.7, portions: [{ label: 'Portion', grams: 50 }] },
    { id: 'weizenkleie', name: 'Weizenkleie', cholin: 35, folsaeure: 129.6, protein: 17.2, dha: 0, jod: 2.4, eisen: 12.7, b12: 0, magnesium: 445.7, kcal: 266, carbs: 18.9, fett: 4, portions: [{ label: 'EL', grams: 8 }] },
    { id: 'weizenkeime', name: 'Weizenkeime', cholin: 180, folsaeure: 211, protein: 28.5, dha: 0, jod: 0, eisen: 7.8, b12: 0, magnesium: 228.3, kcal: 324, carbs: 24.5, fett: 8.3, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'walnuesse', name: 'Walnüsse', cholin: 39, folsaeure: 72.8, protein: 16.1, dha: 0, jod: 3, eisen: 2.8, b12: 0, magnesium: 140, kcal: 721, carbs: 3, fett: 70.6, portions: [{ label: 'Handvoll', grams: 25 }] },
    { id: 'nudeln', name: 'Nudeln (gekocht)', cholin: 6, folsaeure: 7, protein: 4.8, dha: 0, jod: 0, eisen: 1.0, b12: 0, magnesium: 20, kcal: 131, carbs: 26, fett: 0.6, portions: [{ label: 'Portion', grams: 200 }] },
    { id: 'nudeln_roh', name: 'Nudeln (roh, vor dem Kochen)', cholin: 15, folsaeure: 19, protein: 12.4, dha: 0, jod: 0, eisen: 2.7, b12: 0, magnesium: 53, kcal: 346, carbs: 68.8, fett: 1.6, portions: [{ label: 'Portion', grams: 80 }] },
    { id: 'vollkornnudeln', name: 'Vollkornnudeln (gekocht)', cholin: 10, folsaeure: 19, protein: 5.5, dha: 0, jod: 0, eisen: 1.3, b12: 0, magnesium: 45, kcal: 137, carbs: 24, fett: 1.1, portions: [{ label: 'Portion', grams: 200 }] },
    { id: 'vollkornnudeln_roh', name: 'Vollkornnudeln (roh, vor dem Kochen)', cholin: 15, folsaeure: 50, protein: 14.3, dha: 0, jod: 0, eisen: 3.4, b12: 0, magnesium: 116, kcal: 356, carbs: 62.9, fett: 2.9, portions: [{ label: 'Portion', grams: 80 }] },
    { id: 'reis', name: 'Reis (gekocht)', cholin: 2, folsaeure: 4.5, protein: 3.2, dha: 0, jod: 2.5, eisen: 0.1, b12: 0, magnesium: 16, kcal: 130, carbs: 30, fett: 0.3, portions: [{ label: 'Portion', grams: 180 }] },
    { id: 'reis_roh', name: 'Reis (roh, vor dem Kochen)', cholin: 5, folsaeure: 11.3, protein: 7.9, dha: 0, jod: 6.2, eisen: 0.3, b12: 0, magnesium: 40.5, kcal: 351, carbs: 77.1, fett: 0.6, portions: [{ label: 'Portion', grams: 60 }] },
    { id: 'quinoa', name: 'Quinoa (gekocht)', cholin: 23, folsaeure: 29.4, protein: 3.5, dha: 0, jod: 4.9, eisen: 0.9, b12: 0, magnesium: 58.2, kcal: 104, carbs: 16.9, fett: 1.8, portions: [{ label: 'Portion', grams: 180 }] },
    { id: 'quinoa_roh', name: 'Quinoa (roh, vor dem Kochen)', cholin: 70, folsaeure: 140.6, protein: 12.6, dha: 0, jod: 1.6, eisen: 3.6, b12: 0, magnesium: 195, kcal: 361, carbs: 59.7, fett: 6.3, portions: [{ label: 'Portion', grams: 60 }] },
    { id: 'broetchen', name: 'Brötchen', cholin: 15, folsaeure: 44.4, protein: 10.1, dha: 0, jod: 10, eisen: 1.0, b12: 0, magnesium: 22.2, kcal: 280, carbs: 54, fett: 1.8, portions: [{ label: 'Stück', grams: 50 }] },
    { id: 'toastbrot', name: 'Toastbrot', cholin: 15, folsaeure: 19.3, protein: 8.3, dha: 0, jod: 3, eisen: 0.9, b12: 0, magnesium: 18.6, kcal: 261, carbs: 46.8, fett: 3.6, portions: [{ label: 'Scheibe', grams: 25 }] },
    { id: 'muesli', name: 'Müsli', cholin: 40, folsaeure: 61, protein: 9, dha: 0, jod: 3, eisen: 3.1, b12: 0, magnesium: 81, kcal: 421, carbs: 56.4, fett: 16, portions: [{ label: 'Portion', grams: 60 }] },

    // Hülsenfrüchte, Nüsse, Samen
    { id: 'linsen', name: 'Linsen (gekocht)', cholin: 20, folsaeure: 60, protein: 9.1, dha: 0, jod: 1, eisen: 2.1, b12: 0, magnesium: 22, kcal: 119, carbs: 15.5, fett: 0.7, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'linsen_roh', name: 'Linsen (roh, vor dem Kochen)', cholin: 35, folsaeure: 116, protein: 23.4, dha: 0, jod: 6.7, eisen: 8, b12: 0, magnesium: 129, kcal: 323, carbs: 44.8, fett: 1.7, portions: [{ label: 'Portion', grams: 50 }] },
    { id: 'kichererbsen', name: 'Kichererbsen (gekocht)', cholin: 35, folsaeure: 35, protein: 8.4, dha: 0, jod: 1.3, eisen: 1.9, b12: 0, magnesium: 44, kcal: 151, carbs: 17.4, fett: 3, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'weissebohnen', name: 'Weiße Bohnen (gekocht)', cholin: 45, folsaeure: 14, protein: 4.4, dha: 0, jod: 0, eisen: 1.1, b12: 0, magnesium: 24, kcal: 70, carbs: 6, fett: 1, portions: [{ label: 'Portion', grams: 150 }] },
    { id: 'tofu', name: 'Tofu', cholin: 28, folsaeure: 21.8, protein: 15.5, dha: 0, jod: 6, eisen: 2.8, b12: 0, magnesium: 77.7, kcal: 115, carbs: 0, fett: 5.6, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'erdnuesse', name: 'Erdnüsse', cholin: 53, folsaeure: 240, protein: 26, dha: 0, jod: 0, eisen: 2.3, b12: 0, magnesium: 168, kcal: 567, carbs: 16, fett: 49, portions: [{ label: 'Handvoll', grams: 30 }] },
    { id: 'mandeln', name: 'Mandeln', cholin: 52, folsaeure: 44, protein: 21, dha: 0, jod: 0, eisen: 3.7, b12: 0, magnesium: 270, kcal: 579, carbs: 22, fett: 50, portions: [{ label: 'Handvoll', grams: 25 }] },
    { id: 'cashewkerne', name: 'Cashewkerne', cholin: 61, folsaeure: 25, protein: 18, dha: 0, jod: 0, eisen: 6.7, b12: 0, magnesium: 292, kcal: 553, carbs: 30, fett: 44, portions: [{ label: 'Handvoll', grams: 25 }] },
    { id: 'sonnenblumenkerne', name: 'Sonnenblumenkerne', cholin: 55, folsaeure: 227, protein: 21, dha: 0, jod: 0, eisen: 5.0, b12: 0, magnesium: 325, kcal: 584, carbs: 20, fett: 51, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'kuerbiskerne', name: 'Kürbiskerne', cholin: 63, folsaeure: 58, protein: 30, dha: 0, jod: 0, eisen: 8.8, b12: 0, magnesium: 262, kcal: 559, carbs: 11, fett: 49, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'chiasamen', name: 'Chiasamen', cholin: 10, folsaeure: 49, protein: 17, dha: 0, jod: 0, eisen: 7.7, b12: 0, magnesium: 335, kcal: 486, carbs: 42, fett: 31, portions: [{ label: 'EL', grams: 12 }] },
    { id: 'leinsamen', name: 'Leinsamen', cholin: 79, folsaeure: 87, protein: 18, dha: 0, jod: 0, eisen: 5.7, b12: 0, magnesium: 392, kcal: 534, carbs: 29, fett: 42, portions: [{ label: 'EL', grams: 10 }] },
    // BLS "Sesam" (H420100, ohne weitere Kennzeichnung - entspricht der
    // ungeschälten/naturbelassenen Standardware). Jod dort ohne Messwert
    // (kein relevanter Jodlieferant zu erwarten, daher 0 statt Schätzung).
    // Cholin von USDA "Seeds, sesame seed kernels, dried (decorticated)" -
    // das ist die geschälte Variante, da kein Match für ungeschält existiert.
    { id: 'sesam_ungeschaelt', name: 'Sesam (ungeschält)', cholin: 26, folsaeure: 119, protein: 20.9, dha: 0, jod: 0, eisen: 10, b12: 0, magnesium: 347, kcal: 565, carbs: 1.4, fett: 50.4, portions: [{ label: 'EL', grams: 10 }] },

    // Fette, Aufstriche
    { id: 'olivenoel', name: 'Olivenöl', cholin: 0, folsaeure: 0, protein: 0, dha: 0, jod: 0, eisen: 0.6, b12: 0, magnesium: 0, kcal: 884, carbs: 0, fett: 100, portions: [{ label: 'EL', grams: 10 }] },
    { id: 'honig', name: 'Honig', cholin: 2, folsaeure: 2, protein: 0.3, dha: 0, jod: 1, eisen: 0.4, b12: 0, magnesium: 2, kcal: 304, carbs: 82, fett: 0, portions: [{ label: 'TL', grams: 10 }] },
    { id: 'erdnussbutter', name: 'Erdnussbutter', cholin: 66, folsaeure: 53.7, protein: 24.1, dha: 0, jod: 0, eisen: 2.6, b12: 0, magnesium: 163, kcal: 606, carbs: 16.1, fett: 47.8, portions: [{ label: 'EL', grams: 20 }] },
    { id: 'hummus', name: 'Hummus', cholin: 20, folsaeure: 60, protein: 8, dha: 0, jod: 0, eisen: 1.6, b12: 0, magnesium: 30, kcal: 166, carbs: 14, fett: 9.6, portions: [{ label: 'Portion', grams: 50 }] },

    // Vegane/vegetarische Fleischalternativen und Pflanzendrinks
    { id: 'tempeh', name: 'Tempeh', cholin: 30, folsaeure: 24, protein: 20.3, dha: 0, jod: 0, eisen: 2.7, b12: 0, magnesium: 81, kcal: 192, carbs: 7.6, fett: 10.8, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'sojaschnetzel', name: 'Sojaschnetzel (angeweicht, gebraten)', cholin: 20, folsaeure: 34.7, protein: 14.2, dha: 0, jod: 0.4, eisen: 2.2, b12: 0.1, magnesium: 76, kcal: 99, carbs: 4, fett: 1.8, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'sojamedaillons', name: 'Sojamedaillons', cholin: 20, folsaeure: 30, protein: 20, dha: 0, jod: 0.5, eisen: 2, b12: 0, magnesium: 60, kcal: 180, carbs: 8, fett: 5, portions: [{ label: 'Stück', grams: 60 }] },
    { id: 'seitan', name: 'Seitan', cholin: 10, folsaeure: 14.9, protein: 28.4, dha: 0, jod: 10, eisen: 1.7, b12: 0, magnesium: 25.3, kcal: 199, carbs: 4, fett: 7.2, portions: [{ label: 'Portion', grams: 100 }] },
    { id: 'sojamilch', name: 'Sojamilch (angereichert)', cholin: 24, folsaeure: 10.1, protein: 3.2, dha: 0, jod: 0.7, eisen: 0.4, b12: 0.38, magnesium: 16.4, kcal: 30, carbs: 0.4, fett: 1.3, portions: [{ label: 'Glas', grams: 200 }] },
    { id: 'hafermilch', name: 'Hafermilch (angereichert)', cholin: 10, folsaeure: 0.7, protein: 0.7, dha: 0, jod: 22.5, eisen: 0.1, b12: 0.85, magnesium: 3.7, kcal: 29, carbs: 4, fett: 1, portions: [{ label: 'Glas', grams: 200 }] },
    { id: 'sojajoghurt', name: 'Sojajoghurt (angereichert)', cholin: 20, folsaeure: 50.1, protein: 4.2, dha: 0, jod: 0, eisen: 0.4, b12: 0.38, magnesium: 19, kcal: 44, carbs: 0.3, fett: 2.7, portions: [{ label: 'Becher', grams: 130 }] },
    { id: 'zartbitterschokolade', name: 'Zartbitterschokolade', cholin: 40, folsaeure: 15.5, protein: 6.6, dha: 0, jod: 4, eisen: 10.1, b12: 0, magnesium: 140, kcal: 534, carbs: 49.6, fett: 32.3, portions: [{ label: 'Riegel/Stück', grams: 10 }] },
    // BLS "Kokoswasser (Fruchtwasser)". Jod dort ohne Messwert (kein
    // relevanter Jodlieferant zu erwarten, daher 0 statt Schätzung); Cholin
    // hat weder BLS noch USDA einen Eintrag für Kokoswasser - grobe,
    // gekennzeichnete Schätzung.
    { id: 'kokoswasser', name: 'Kokoswasser', cholin: 2, folsaeure: 0, protein: 0.25, dha: 0, jod: 0, eisen: 0.1, b12: 0, magnesium: 30, kcal: 10, carbs: 1.28, fett: 0.4, portions: [{ label: 'Glas', grams: 250 }] },
    // Kakaonibs: kcal/Fett/Kohlenhydrate/Protein/Magnesium/Eisen von der
    // Herstellerverpackung (Clasen Organic Foods, Bio-Kakaonibs). Folsäure/
    // Jod/B12 hat der Hersteller nicht angegeben - dafür weiter der
    // nächstliegende BLS-Eintrag "Kakaomasse" (S790000, ungesüßt, gleiche
    // Zusammensetzung wie geröstete/gemahlene Nibs). Cholin von USDA
    // "Baking chocolate, unsweetened, squares" - nächster Match zu purer,
    // ungesüßter Kakaomasse.
    { id: 'kakaonibs', name: 'Kakaonibs (Clasen Organic Foods)', cholin: 46, folsaeure: 19, protein: 13.5, dha: 0, jod: 2, eisen: 2.6, b12: 0.5, magnesium: 281, kcal: 584, carbs: 5.7, fett: 51.4, portions: [{ label: 'Portion', grams: 25 }] }
  ];

  ns.foods = { FOOD_DB };
})(window.PT);
