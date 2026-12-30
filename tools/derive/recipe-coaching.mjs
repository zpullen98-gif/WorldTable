// Ingredient and method evidence only. The cook's note can describe an entirely different dish.
const eggSauces = new Set((
 'tiramisu sauce-hollandaise caesar-salad-table-side-rules spaghetti-alla-carbonara castroville-artichokes-with-aioli ' +
 'hollandaise-and-the-two-ways-it-splits sauce-bearnaise warm-aioli-garlic-in-olive-oil mayonnaise-by-hand-and-the-rescue ' +
 'le-grand-aioli gazpachuelo-malagueno the-broken-emulsion-three-rescues soupe-de-poissons-de-roche dansk-remoulade'
).split(' '));

/** @param {string[]} ingredients @param {string[]} steps */
export function checkBeans(ingredients, steps) {
 const dry = ingredients.some(line => /\b(kidney beans?|cannellini|rajma|dried (?:red|white) beans?)\b/i.test(line) &&
    (!/\b(cooked|tinned|canned|cans?|tins?)\b/i.test(line) || /\b(dry|dried|soak\w*)\b/i.test(line)));
 if (!dry) return;
 const method = steps.join(' ');
 if (!/\bsoak\w*/i.test(ingredients.join(' ')+' '+method) || !/fresh water/i.test(method) ||
     !/\b(?:boil(?:ing)?\b[^.]{0,48}\bhard|rolling boil)\b[^.]{0,48}\b30 min/i.test(method))
   throw Error('Dried kidney beans need soaking, fresh water and a hard boil for 30 minutes in the method.');
}

/** @param {string} slug @param {string[]} steps @param {string[]} techniques */
export function coaching(slug, steps, techniques) {
 const cues = [];
 if (eggSauces.has(slug)) cues.push('Use pasteurised eggs or pasteurised egg products where the egg stays raw or lightly cooked. Keep them refrigerated until needed.');
 if (techniques.includes('Deep frying') || /deep[ -]fr[yio]|fry in batches|oil (?:to|at) 1[6789]|cm (?:of )?oil|fry at 1[6789]/i.test(steps.join(' ')))
    cues.push('Stay with the pan. Lower small batches gently and keep water away from hot oil. Never pour water on an oil fire.');
 return cues;
}

/** @param {string[]} ingredients @param {string[]} steps */
export function tempersCustard(ingredients, steps) {
 return ingredients.some(i=>/\b(?:eggs?|yolks?)\b/i.test(i)) &&
   steps.some(s=>/\btemper(?:ing)?\b|(?:hot|warm|scalded) (?:milk|cream).{0,65}(?:yolk|egg)|(?:egg|yolk).{0,65}(?:hot|warm|scalded) (?:milk|cream)/i.test(s)) &&
   /milk|cream|custard|crème|half.and.half/i.test(ingredients.join(' ')) &&
   !/temper(?:ing)? (?:in )?(?:the )?(?:spices|mustard seeds|chocolate|flour|sour(?:ed)? cream|yolk off heat)|hot (?:soup|broth|mushroom liquid)/i.test(steps.join(' '));
}
