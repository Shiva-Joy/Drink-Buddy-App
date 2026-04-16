/**
 * DrinkBot Knowledge Base
 * 35+ pre-built Q&As for instant, offline, free answers.
 * searchKnowledge() uses keyword matching to find the best answer.
 */

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'what', 'how', 'why', 'when', 'where', 'who', 'which', 'do', 'does',
  'did', 'can', 'could', 'will', 'would', 'should', 'may', 'might',
  'i', 'me', 'my', 'you', 'your', 'we', 'our', 'it', 'its', 'they',
  'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'about',
  'and', 'or', 'but', 'not', 'no', 'if', 'so', 'that', 'this', 'than',
  'very', 'too', 'also', 'just', 'more', 'much', 'many', 'some', 'any',
  'tell', 'know', 'please', 'help', 'give', 'me', 'us', 'want',
]);

export const DRINK_KNOWLEDGE = [
  // ═══ DRINK TYPES ═══
  { category: 'drink_types', keywords: ['wine', 'red', 'white', 'types', 'grape'],
    question: 'What are the main types of wine?',
    answer: 'The main types are Red (Cabernet, Merlot, Pinot Noir), White (Chardonnay, Sauvignon Blanc, Riesling), and Rose. Red wines are fuller-bodied, whites are lighter and crisper. Wine typically has 11-15% ABV.' },

  { category: 'drink_types', keywords: ['beer', 'ale', 'lager', 'types', 'craft'],
    question: 'What are the different types of beer?',
    answer: 'Beer falls into two main families: Ales (fermented warm — IPA, Stout, Porter, Wheat Beer) and Lagers (fermented cold — Pilsner, Helles, Bock). Craft beers often push boundaries with unique ingredients. Beer typically has 4-8% ABV.' },

  { category: 'drink_types', keywords: ['whiskey', 'whisky', 'bourbon', 'scotch', 'rye'],
    question: 'What is the difference between whiskey, bourbon, and scotch?',
    answer: 'All are whiskey! Bourbon must be made in the USA with 51%+ corn. Scotch must be made in Scotland and aged 3+ years. Irish whiskey is triple-distilled (smoother). Japanese whisky follows Scottish methods. Typical ABV: 40-46%.' },

  { category: 'drink_types', keywords: ['vodka', 'clear', 'neutral', 'spirit'],
    question: 'What is vodka made from?',
    answer: 'Vodka can be made from almost anything fermentable — potatoes, wheat, rye, corn, or even grapes. It is distilled to be as pure and neutral as possible. Standard vodka is 40% ABV. Premium vodkas often emphasize smoothness and purity.' },

  { category: 'drink_types', keywords: ['rum', 'caribbean', 'sugarcane', 'dark', 'light'],
    question: 'What are the types of rum?',
    answer: 'Light/White rum is clear and mild (for cocktails). Gold/Amber rum is aged slightly. Dark rum is heavily aged with rich molasses flavor. Spiced rum has added spices. Overproof rum exceeds 50% ABV. Most rums are 37-50% ABV.' },

  { category: 'drink_types', keywords: ['gin', 'juniper', 'botanical', 'tonic'],
    question: 'What makes gin different from vodka?',
    answer: 'Gin is essentially vodka re-distilled with juniper berries and botanicals (citrus, herbs, spices). London Dry is the classic style. The juniper flavor is what defines gin. Pairs famously with tonic water. Usually 37-47% ABV.' },

  { category: 'drink_types', keywords: ['tequila', 'mezcal', 'agave', 'mexico'],
    question: 'What is the difference between tequila and mezcal?',
    answer: 'Both come from agave, but tequila uses only blue agave and is made in specific Mexican regions. Mezcal can use 30+ agave types and has a smoky flavor. Blanco (unaged), Reposado (2-12 months aged), Anejo (1-3 years aged).' },

  { category: 'drink_types', keywords: ['abv', 'alcohol', 'content', 'percentage', 'strong', 'strongest'],
    question: 'Which drink has the highest alcohol content?',
    answer: 'Spirits like Everclear can reach 95% ABV. Regular spirits (vodka, whiskey) are 40%. Wine is 11-15%. Beer is 4-8%. Liqueurs are 15-30%. Remember: higher ABV means you need less volume to feel the effects. Always pace yourself!' },

  // ═══ HEALTH EFFECTS ═══
  { category: 'health', keywords: ['liver', 'damage', 'health', 'harmful', 'organ'],
    question: 'How does alcohol affect the liver?',
    answer: 'Your liver processes ~1 standard drink per hour. Excessive drinking can cause fatty liver (reversible), then alcoholic hepatitis, and eventually cirrhosis (permanent scarring). Giving your liver 2-3 alcohol-free days per week helps it recover.' },

  { category: 'health', keywords: ['calories', 'weight', 'fat', 'diet', 'fattening'],
    question: 'How many calories are in alcoholic drinks?',
    answer: 'Alcohol has 7 calories per gram (almost as much as fat!). A beer: ~150 cal. Glass of wine: ~120 cal. Shot of vodka: ~100 cal. Cocktails with mixers: 200-500 cal. "Skinny" options: vodka soda (~100 cal), light beer (~100 cal).' },

  { category: 'health', keywords: ['dehydration', 'water', 'thirsty', 'dry'],
    question: 'Why does alcohol cause dehydration?',
    answer: 'Alcohol is a diuretic — it makes your kidneys produce more urine. For every drink, you lose about 150-200ml more water than you take in. This causes headaches, fatigue, and dry mouth. Tip: drink one glass of water between each alcoholic drink!' },

  { category: 'health', keywords: ['sleep', 'insomnia', 'tired', 'rest'],
    question: 'Does alcohol help you sleep?',
    answer: 'No! While alcohol makes you fall asleep faster, it disrupts REM sleep (the restorative stage). You wake up feeling tired even after 8 hours. It also causes more bathroom trips at night. Best to stop drinking 3-4 hours before bed.' },

  { category: 'health', keywords: ['medication', 'medicine', 'drugs', 'interaction', 'pills'],
    question: 'Can I drink alcohol with medication?',
    answer: 'Many medications interact dangerously with alcohol — painkillers, antidepressants, blood thinners, antibiotics, and diabetes drugs are common concerns. ALWAYS check with your doctor or pharmacist before mixing alcohol with any medication.' },

  { category: 'health', keywords: ['pregnant', 'pregnancy', 'baby', 'fetal'],
    question: 'Is it safe to drink during pregnancy?',
    answer: 'No amount of alcohol is considered safe during pregnancy. Alcohol crosses the placenta and can cause Fetal Alcohol Spectrum Disorders (FASD), leading to physical, behavioral, and learning problems. It is best to avoid alcohol entirely if pregnant or trying to conceive.' },

  { category: 'health', keywords: ['heart', 'cardiovascular', 'blood', 'pressure'],
    question: 'How does alcohol affect the heart?',
    answer: 'Light drinking (1 drink/day) may have minor cardiovascular benefits, but heavy drinking raises blood pressure, weakens heart muscle, and increases risk of stroke and heart failure. The risks outweigh benefits for most people. Exercise is a much better heart protector!' },

  // ═══ BAC INFO ═══
  { category: 'bac', keywords: ['bac', 'blood', 'alcohol', 'level', 'concentration'],
    question: 'What is BAC (Blood Alcohol Concentration)?',
    answer: 'BAC measures alcohol in your bloodstream as a percentage. 0.02% = slightly relaxed. 0.05% = lowered inhibitions. 0.08% = legally impaired in most countries. 0.15% = significant impairment. 0.30%+ = life-threatening. One standard drink raises BAC by ~0.02% for an average person.' },

  { category: 'bac', keywords: ['legal', 'limit', 'drive', 'driving', 'dui'],
    question: 'What is the legal BAC limit for driving?',
    answer: 'In most of the USA, UK, and India: 0.08%. In Europe (Germany, France): 0.05%. In some countries (Japan, Russia): 0.03% or even zero tolerance. New/young drivers often have lower limits. When in doubt: DO NOT drive after drinking. Use a cab or designated driver.' },

  { category: 'bac', keywords: ['metabolize', 'sober', 'how', 'long', 'hours', 'process'],
    question: 'How long does it take to sober up?',
    answer: 'Your body metabolizes about 1 standard drink per hour (reducing BAC by ~0.015%/hr). There is NO way to speed this up — coffee, cold showers, and food do NOT help. After 5 drinks, you will need at least 5-6 hours to reach 0.00% BAC. Plan accordingly!' },

  { category: 'bac', keywords: ['weight', 'body', 'size', 'gender', 'factors', 'affect'],
    question: 'What factors affect how drunk you get?',
    answer: 'Key factors: 1) Body weight (lighter = higher BAC), 2) Gender (women generally reach higher BAC due to body composition), 3) Food in stomach (eating slows absorption), 4) Drinking speed (faster = higher peak), 5) Tolerance (regular drinkers need more, but liver damage is the same).' },

  // ═══ SAFETY TIPS ═══
  { category: 'safety', keywords: ['safe', 'responsible', 'tips', 'advice', 'moderate'],
    question: 'How can I drink responsibly?',
    answer: 'Top tips: 1) Set a drink limit before starting, 2) Eat before and during drinking, 3) Alternate with water (1:1 ratio), 4) Pace yourself (max 1 drink/hour), 5) Never drink and drive, 6) Use the buddy system, 7) Know when to stop, 8) Have 2-3 alcohol-free days per week.' },

  { category: 'safety', keywords: ['poisoning', 'overdose', 'emergency', 'signs', 'symptoms', 'danger'],
    question: 'What are the signs of alcohol poisoning?',
    answer: 'WARNING SIGNS: confusion, vomiting, seizures, slow/irregular breathing (less than 8 breaths/min), blue-tinged skin, unconsciousness, low body temperature. THIS IS A MEDICAL EMERGENCY. Call emergency services immediately. Place the person on their side (recovery position). Do NOT leave them alone.' },

  { category: 'safety', keywords: ['drive', 'driving', 'drunk', 'car', 'uber', 'cab', 'taxi', 'ride'],
    question: 'I have been drinking. Should I drive?',
    answer: 'NEVER drive after drinking — even one drink impairs your reaction time. Always plan ahead: designate a sober driver, use ride-sharing (Uber, Ola), call a taxi, take public transport, or stay where you are. Your life and others lives are worth more than the convenience.' },

  { category: 'safety', keywords: ['hydrate', 'water', 'between', 'drinks', 'tip'],
    question: 'How much water should I drink while drinking alcohol?',
    answer: 'The golden rule: one glass of water for every alcoholic drink. This slows your intake, reduces dehydration, and helps prevent hangovers. Also drink a large glass of water before bed. Coconut water and electrolyte drinks are even better for rehydration.' },

  { category: 'safety', keywords: ['eat', 'food', 'before', 'empty', 'stomach'],
    question: 'Should I eat before drinking?',
    answer: 'YES! Eating slows alcohol absorption by up to 3x. Best foods: complex carbs (bread, pasta), proteins (chicken, eggs), and healthy fats (avocado, nuts). Avoid drinking on an empty stomach — it hits your bloodstream much faster and increases the risk of getting sick.' },

  // ═══ COCKTAIL RECIPES ═══
  { category: 'recipes', keywords: ['martini', 'recipe', 'make', 'gin', 'vermouth'],
    question: 'How do I make a Martini?',
    answer: 'Classic Martini: 60ml gin + 15ml dry vermouth. Stir with ice for 30 seconds, strain into a chilled martini glass. Garnish with an olive or lemon twist. For a Dirty Martini, add 15ml olive brine. For a Vodka Martini, swap gin for vodka. James Bond likes his shaken, not stirred!' },

  { category: 'recipes', keywords: ['margarita', 'recipe', 'tequila', 'lime', 'make'],
    question: 'How do I make a Margarita?',
    answer: 'Classic Margarita: 50ml tequila + 30ml fresh lime juice + 20ml triple sec (Cointreau). Shake with ice, strain into a salt-rimmed glass over fresh ice. For frozen: blend with ice. Skip the premade mix — fresh lime makes a HUGE difference!' },

  { category: 'recipes', keywords: ['old', 'fashioned', 'recipe', 'bourbon', 'make', 'whiskey'],
    question: 'How do I make an Old Fashioned?',
    answer: 'Old Fashioned: Muddle 1 sugar cube with 2-3 dashes Angostura bitters and a splash of water. Add 60ml bourbon or rye whiskey and a large ice cube. Stir gently for 20 seconds. Garnish with an orange peel (twist it over the drink to release oils). Simple and timeless.' },

  { category: 'recipes', keywords: ['mojito', 'recipe', 'rum', 'mint', 'make'],
    question: 'How do I make a Mojito?',
    answer: 'Mojito: Muddle 6-8 fresh mint leaves with 25ml simple syrup and 30ml lime juice (gently — do not shred the mint). Add 50ml white rum and ice. Top with soda water. Stir gently. Garnish with a mint sprig and lime wheel. Perfect for summer!' },

  { category: 'recipes', keywords: ['cosmopolitan', 'cosmo', 'recipe', 'vodka', 'cranberry'],
    question: 'How do I make a Cosmopolitan?',
    answer: 'Cosmopolitan: 40ml citrus vodka + 20ml Cointreau + 30ml cranberry juice + 15ml fresh lime juice. Shake with ice, strain into a chilled martini glass. Garnish with a lime wheel or orange peel. The cranberry gives it that iconic pink color!' },

  // ═══ HANGOVER REMEDIES ═══
  { category: 'hangover', keywords: ['hangover', 'cure', 'remedy', 'morning', 'after', 'headache'],
    question: 'How do I cure a hangover?',
    answer: 'There is no instant cure, but these help: 1) HYDRATE — water, coconut water, or electrolyte drinks, 2) EAT — bland foods like toast, bananas, eggs, 3) SLEEP more if you can, 4) Pain relief — ibuprofen (avoid acetaminophen, it stresses your liver), 5) Time — your body needs 24 hours to fully recover.' },

  { category: 'hangover', keywords: ['prevent', 'hangover', 'avoid', 'next', 'day'],
    question: 'How can I prevent a hangover?',
    answer: 'Best prevention: 1) Drink slowly (1 per hour max), 2) Eat a substantial meal before, 3) Alternate water 1:1 with drinks, 4) Stick to one type of alcohol, 5) Choose clear spirits over dark (less congeners), 6) Drink a large glass of water + electrolytes before bed, 7) Set a drink limit and stick to it!' },

  { category: 'hangover', keywords: ['hair', 'dog', 'myth', 'morning', 'drink', 'cure'],
    question: 'Does "hair of the dog" cure a hangover?',
    answer: 'NO — this is a myth! Drinking more alcohol the next morning just delays your hangover and can lead to alcohol dependence. Your body needs time and hydration to recover, not more alcohol. Stick to water, electrolytes, and rest.' },

  // ═══ DRINKING LAWS ═══
  { category: 'laws', keywords: ['legal', 'age', 'drinking', 'minimum', 'old'],
    question: 'What is the legal drinking age?',
    answer: 'It varies globally: USA = 21, UK/Australia/Europe = 18, India = 18-25 (varies by state — Maharashtra is 25, Goa is 18), Japan = 20, Canada = 18-19 (by province). Some countries have no minimum age for consumption at home. Always follow local laws!' },

  { category: 'laws', keywords: ['dui', 'dwi', 'penalty', 'punishment', 'caught', 'drunk', 'driving'],
    question: 'What are the penalties for drunk driving?',
    answer: 'Penalties vary but are severe everywhere: fines (often thousands), license suspension, mandatory alcohol education, possible jail time, permanent criminal record. In India: up to 6 months jail and Rs 10,000 fine for first offense. In the USA: varies by state but includes possible felony charges. Not worth the risk.' },

  // ═══ GENERAL ═══
  { category: 'general', keywords: ['standard', 'drink', 'serving', 'size', 'measure'],
    question: 'What is a standard drink?',
    answer: 'A standard drink contains ~14g of pure alcohol: 1 regular beer (350ml at 5%), 1 glass of wine (150ml at 12%), or 1 shot of spirits (45ml at 40%). Cocktails often contain 2-3 standard drinks. Knowing this helps you track your actual intake!' },

  { category: 'general', keywords: ['tolerance', 'high', 'drink', 'lot', 'handle'],
    question: 'Does high tolerance mean alcohol is less harmful?',
    answer: 'NO — this is a dangerous misconception! High tolerance just means your brain has adapted to alcohol effects. Your liver, heart, and other organs still take the same damage regardless of tolerance. In fact, high tolerance often leads to drinking more, causing MORE organ damage over time.' },

  { category: 'general', keywords: ['mix', 'mixing', 'different', 'types', 'beer', 'wine', 'liquor'],
    question: 'Is it bad to mix different types of alcohol?',
    answer: 'The type of alcohol does not matter — what matters is the TOTAL amount consumed. "Beer before liquor" is a myth. However, mixing makes it harder to track your intake and can upset your stomach due to different carbonation levels. Sticking to one type is simpler for pacing.' },

  { category: 'general', keywords: ['blackout', 'memory', 'forget', 'remember', 'loss'],
    question: 'What causes alcohol blackouts?',
    answer: 'Blackouts occur when your BAC rises so quickly that your brain cannot form new memories. This usually happens above 0.15% BAC, especially with rapid drinking on an empty stomach. Blackouts are a serious warning sign of dangerous drinking levels. If you experience them regularly, please seek help.' },
];

/**
 * Search the knowledge base for the best matching answer.
 * Returns the top match if >= 2 meaningful keyword hits, or null.
 */
export function searchKnowledge(userInput) {
  if (!userInput || typeof userInput !== 'string') return null;

  const words = userInput
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOP_WORDS.has(w));

  if (words.length === 0) return null;

  let bestMatch = null;
  let bestScore = 0;

  for (const entry of DRINK_KNOWLEDGE) {
    let score = 0;
    for (const word of words) {
      for (const keyword of entry.keywords) {
        if (keyword.includes(word) || word.includes(keyword)) {
          score++;
          break; // count each user word at most once per entry
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  // Require at least 2 keyword matches to be confident
  return bestScore >= 2 ? bestMatch : null;
}

// Quick-action chips shown on the welcome screen
export const QUICK_QUESTIONS = [
  "What's a Martini?",
  "Is beer healthier than wine?",
  "How to reduce a hangover?",
  "What's a safe BAC level?",
  "Old Fashioned recipe",
  "Signs of alcohol poisoning",
  "How many calories in wine?",
];
