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

  { category: 'drink_types', keywords: ['beer', 'ale', 'lager', 'craft', 'ipa', 'stout', 'pilsner'],
    question: 'What are the different types of beer?',
    answer: 'Beer falls into two main families: Ales (fermented warm — IPA, Stout, Porter, Wheat Beer) and Lagers (fermented cold — Pilsner, Helles, Bock). Craft beers often push boundaries with unique ingredients. Beer typically has 4-8% ABV.' },

  { category: 'drink_types', keywords: ['whiskey', 'whisky', 'bourbon', 'scotch', 'rye', 'whiskey types'],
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

  // ═══ NORMAL CONVERSATION ═══
  { category: 'conversation', keywords: ['hello', 'hi', 'hey', 'hii', 'hiii', 'sup', 'yo'],
    question: 'Hi / Hello',
    answer: 'Hey there! 👋 I\'m DrinkBot, your friendly drink advisor. Ask me about cocktail recipes, drink types, health tips, or anything about the app. What can I help you with?' },

  { category: 'conversation', keywords: ['how', 'are', 'doing', 'going', 'feeling'],
    question: 'How are you?',
    answer: 'I\'m doing great, thanks for asking! 😊 I\'m always here and ready to help. Whether you want cocktail recipes, safety tips, or app help — just ask!' },

  { category: 'conversation', keywords: ['thanks', 'thank', 'thx', 'appreciate', 'helpful'],
    question: 'Thank you',
    answer: 'You\'re welcome! 🙌 Happy to help. Feel free to ask me anything else anytime. Stay safe and drink responsibly! 🍷' },

  { category: 'conversation', keywords: ['bye', 'goodbye', 'see', 'later', 'cya', 'exit'],
    question: 'Goodbye',
    answer: 'See you later! 👋 Remember to drink responsibly and stay safe. I\'m always here when you need me. Cheers! 🥂' },

  { category: 'conversation', keywords: ['who', 'are', 'you', 'name', 'drinkbot', 'bot', 'about'],
    question: 'Who are you?',
    answer: 'I\'m DrinkBot! 🤖 Your AI-powered drink advisor inside Drink Buddy. I know about 35+ drink topics, cocktail recipes, health effects, and safety tips. For questions I can\'t answer locally, I use AI to help. Ask me anything!' },

  { category: 'conversation', keywords: ['joke', 'funny', 'laugh', 'humor'],
    question: 'Tell me a joke',
    answer: 'Why did the grape stop in the middle of the road? Because it ran out of juice! 🍇😄 Want to hear about cocktails instead?' },

  { category: 'conversation', keywords: ['good', 'morning', 'afternoon', 'evening', 'night'],
    question: 'Good morning/evening',
    answer: 'Good vibes to you! ☀️ Hope you\'re having a great day. Need any drink recommendations, safety tips, or help with the app? Just ask!' },

  { category: 'conversation', keywords: ['love', 'awesome', 'great', 'amazing', 'app', 'cool'],
    question: 'I love this app!',
    answer: 'That means a lot! 🧡 We built Drink Buddy to help you track sessions, connect with friends, and stay safe. If you have any suggestions, feel free to share. Cheers!' },

  { category: 'conversation', keywords: ['ok', 'okay', 'done', 'got', 'understood', 'alright', 'sure', 'fine', 'nice'],
    question: 'Ok / Done / Got it',
    answer: 'Great! 👍 Let me know if you need anything else. I\'m here to help with drinks, recipes, health tips, or anything about the app!' },

  { category: 'conversation', keywords: ['yes', 'yeah', 'yep', 'yup', 'correct', 'right', 'true'],
    question: 'Yes / Agreement',
    answer: 'Awesome! 🎉 Is there anything else you\'d like to know? I can help with cocktail recipes, health info, safety tips, or app features.' },

  { category: 'conversation', keywords: ['no', 'nope', 'nah', 'not', 'nothing', 'nevermind'],
    question: 'No / Nevermind',
    answer: 'No worries at all! 😊 I\'m here whenever you need me. Just type a question anytime about drinks, health, or the app. Cheers! 🍷' },

  { category: 'conversation', keywords: ['help', 'what', 'can', 'do', 'features', 'options'],
    question: 'What can you do?',
    answer: 'I can help with:\n\n🍷 Drink types (wine, beer, whiskey, vodka, etc.)\n🍸 Cocktail recipes (Martini, Mojito, Old Fashioned...)\n💪 Health effects & BAC info\n🛡️ Safety tips & responsible drinking\n📱 App features (sessions, friends, rooms, calls)\n💬 Normal conversation!\n\nJust ask anything!' },

  { category: 'conversation', keywords: ['wow', 'omg', 'damn', 'crazy', 'seriously', 'really'],
    question: 'Wow / Surprise',
    answer: 'Right?! 😄 There\'s a lot to learn about drinks and staying safe. Got a specific question? Fire away!' },

  { category: 'conversation', keywords: ['bored', 'boring', 'nothing', 'entertain'],
    question: 'I\'m bored',
    answer: 'Let me spice things up! 🎉 How about I teach you a cocktail recipe? Try asking "How do I make a Mojito?" or "Old Fashioned recipe" — you might discover your next favorite drink!' },

  { category: 'conversation', keywords: ['sad', 'upset', 'depressed', 'bad', 'feeling', 'down'],
    question: 'Feeling down',
    answer: 'I\'m sorry to hear that 💙 Remember, alcohol isn\'t a healthy way to cope with difficult feelings. Consider talking to a friend, family member, or professional. You matter! If you need immediate help, please reach out to a helpline. Take care of yourself.' },

  { category: 'conversation', keywords: ['drunk', 'wasted', 'tipsy', 'hammered', 'buzzed'],
    question: 'I\'m drunk',
    answer: 'Hey, take it easy! 🛑 Here\'s what to do:\n\n1. Stop drinking alcohol NOW\n2. Drink water or electrolytes\n3. Eat something if you can\n4. DON\'T drive — call a cab or friend\n5. Rest in a safe place\n\nIf you feel really sick, call someone you trust. Stay safe! ❤️' },

  // ═══ PERSONAL / EMOTIONAL — empathetic redirects ═══
  { category: 'conversation', keywords: ['girlfriend', 'boyfriend', 'relationship', 'breakup', 'cheated', 'cheat', 'dating', 'crush', 'love', 'marriage', 'wife', 'husband', 'partner', 'ex'],
    question: 'Relationship talk',
    answer: 'I hear you 💙 Relationships can be tough. I\'m a drink advisor so I can\'t give relationship advice, but I can tell you this: drinking to cope with heartbreak isn\'t healthy. Talk to a friend, family member, or counselor. You deserve real support. Take care of yourself! ❤️' },

  { category: 'conversation', keywords: ['lonely', 'alone', 'nobody', 'nobody', 'friendless', 'isolated'],
    question: 'Feeling lonely',
    answer: 'I\'m sorry you\'re feeling that way 💙 You\'re not alone — and reaching out (even to a bot!) shows strength. Consider connecting with friends on Drink Buddy, joining a room, or reaching out to someone you trust. You matter! ❤️' },

  { category: 'conversation', keywords: ['angry', 'mad', 'furious', 'hate', 'pissed', 'frustrated'],
    question: 'Feeling angry',
    answer: 'I can sense you\'re frustrated 😤 Take a deep breath. Drinking when angry can make things worse — it lowers inhibitions and impairs judgment. Try going for a walk, talking to someone, or doing something you enjoy. I\'m here if you want to talk about drinks later! 💪' },

  { category: 'conversation', keywords: ['stressed', 'stress', 'anxious', 'anxiety', 'worried', 'overwhelmed', 'pressure'],
    question: 'Feeling stressed',
    answer: 'Stress is tough 😮‍💨 While a drink can feel relaxing, alcohol actually increases anxiety in the long run. Better stress relievers: exercise, deep breathing, talking to friends, good sleep, and hobbies. If stress persists, consider talking to a professional. You got this! 💪' },

  { category: 'conversation', keywords: ['weather', 'rain', 'sunny', 'cold', 'hot', 'temperature', 'climate'],
    question: 'Weather talk',
    answer: 'Great weather chat! ☀️ But I\'m more of a drink expert than a weatherman 😄 How about I suggest a drink for the mood? Cold day → hot toddy. Hot day → frozen margarita. Rainy → cozy wine. What sounds good?' },

  { category: 'conversation', keywords: ['food', 'eat', 'hungry', 'dinner', 'lunch', 'breakfast', 'snack', 'meal'],
    question: 'Food talk',
    answer: 'Great topic! 🍕 Food and drinks go hand in hand:\n\n🍷 Wine → cheese, steak, pasta\n🍺 Beer → pizza, burgers, nachos\n🥃 Whiskey → dark chocolate, smoked meat\n🍸 Cocktails → appetizers, seafood\n\nAlways eat before/during drinking — it slows alcohol absorption!' },

  { category: 'conversation', keywords: ['music', 'song', 'playlist', 'listen', 'spotify', 'concert'],
    question: 'Music talk',
    answer: 'Music + drinks = perfect combo! 🎵\n\nGreat drinking playlists:\n🍷 Wine → jazz, soft R&B, classical\n🍺 Beer → rock, indie, country\n🍸 Cocktails → lounge, bossa nova\n🕺 Shots → EDM, hip hop\n\nWhat\'s your vibe tonight?' },

  { category: 'conversation', keywords: ['game', 'play', 'fun', 'activity', 'drinking', 'games'],
    question: 'Drinking games',
    answer: 'Fun drinking games! 🎲\n\n🃏 Kings Cup — card-based rules\n🏓 Beer Pong — classic\n❓ Never Have I Ever — confessions\n🤥 Two Truths & a Lie — guessing\n📱 Heads Up — app-based\n\n⚠️ Remember: pace yourself and drink water between rounds! Safety first.' },

  // ═══ APP-RELATED QUESTIONS ═══
  { category: 'app_help', keywords: ['session', 'start', 'create', 'new', 'begin', 'track'],
    question: 'How do I start a session?',
    answer: 'Tap the + button at the bottom center of the home screen → choose your drink type → pick a brand → you\'ll see the session setup screen where you can set a name, theme, drink limit, and budget. Then tap "Start Session" and swipe right on the orb to add drinks! 🍻' },

  { category: 'app_help', keywords: ['friend', 'add', 'send', 'request', 'find', 'search', 'connect'],
    question: 'How do I add friends?',
    answer: 'Go to Friends (tap the message icon on home) → switch to the "Find" tab → type their name or email → results appear as you type → tap the + button next to their name to send a friend request. They\'ll get a notification! 👥' },

  { category: 'app_help', keywords: ['room', 'create', 'join', 'group', 'together'],
    question: 'How do rooms work?',
    answer: 'Rooms let you drink with friends even from different locations! Go to the Rooms tab → tap "Create Room" → set a name, size, and whether it\'s private → share the 6-digit code with friends so they can join. Everyone tracks their drinks together in real-time! 🍺' },

  { category: 'app_help', keywords: ['call', 'audio', 'video', 'phone', 'ring'],
    question: 'How do I call a friend?',
    answer: 'Open a chat with a friend → tap the phone icon (audio call) or video icon (video call) at the top right. Your friend will get a ringing notification. Make sure you\'ve granted microphone and camera permissions in your phone settings! 📞' },

  { category: 'app_help', keywords: ['story', 'stories', 'post', 'share', 'upload'],
    question: 'How do I share a story?',
    answer: 'Tap "Stories" on the home screen → tap your circle (or the camera icon) → pick a photo or video from your gallery (videos up to 15 seconds). Your friends will see it for 24 hours. You can also view and react to friends\' stories! 📸' },

  { category: 'app_help', keywords: ['profile', 'edit', 'avatar', 'photo', 'picture', 'image'],
    question: 'How do I edit my profile?',
    answer: 'Go to Profile tab → tap "Edit Profile" → you can change your name, bio, location, profile photo, or pick one of our 24 unique emoji avatars. You can also add interest tags (up to 8). Don\'t forget to save! ✏️' },

  { category: 'app_help', keywords: ['notification', 'alert', 'badge', 'count', 'bell'],
    question: 'How do notifications work?',
    answer: 'You\'ll get notifications for friend requests, messages, session completions, and more. Tap the bell icon on the home screen to see all notifications. Unread ones show a count badge. You also get a welcome notification when you first sign up! 🔔' },

  { category: 'app_help', keywords: ['chat', 'message', 'text', 'send', 'voice', 'photo'],
    question: 'How do I send messages?',
    answer: 'Open Friends → tap a friend → the chat screen opens. You can send text messages, photos, videos, and voice messages (hold the mic button to record). Messages update in real-time via WebSocket! 💬' },

  { category: 'app_help', keywords: ['password', 'forgot', 'reset', 'login', 'cant', 'sign'],
    question: 'I forgot my password',
    answer: 'On the login screen → tap "Forgot Password?" → enter your email → you\'ll get a 6-digit reset code (shown on screen if email delivery is unavailable). Enter the code + your new password and you\'re back in! 🔐' },

  { category: 'app_help', keywords: ['delete', 'account', 'remove', 'deactivate'],
    question: 'How do I delete my account?',
    answer: 'Go to Profile → Settings (Privacy & Security) → scroll down to "Delete Account". You\'ll need to enter your password to confirm. Warning: this permanently deletes all your data, sessions, friends, and messages. This cannot be undone! ⚠️' },

  { category: 'app_help', keywords: ['budget', 'money', 'spent', 'cost', 'spending'],
    question: 'How does budget tracking work?',
    answer: 'When starting a session, you can set a budget (e.g., ₹1500). It\'s displayed during your session and saved in history. After the session, you can edit the budget and add "actual spent" from the Session Details screen. Your total spending shows in the history stats! 💰' },

  { category: 'app_help', keywords: ['theme', 'party', 'chill', 'club', 'classic', 'mode'],
    question: 'What are session themes?',
    answer: 'Themes change the look and feel of your active session! Choose from: 🍷 Classic (warm orange), 🎉 Party (neon purple), 😌 Chill (cool cyan), or 🕺 Club (pulsing red). Pick one when starting a session — it changes the background, animations, and overall vibe.' },

  { category: 'app_help', keywords: ['swipe', 'add', 'drink', 'how', 'orb', 'circle'],
    question: 'How do I add drinks in a session?',
    answer: 'During an active session, swipe RIGHT on the big circle (orb) to add a drink. Swipe LEFT to remove one (with confirmation). There\'s a 2-minute cooldown between drinks to encourage pacing. You\'ll see mood text and zone colors change as you add more! 🍺' },
];

// ── Common typo corrections ──
const TYPO_MAP = {
  // Drink names
  'whskey': 'whiskey', 'whisky': 'whiskey', 'wiskey': 'whiskey', 'whiskie': 'whiskey',
  'vodca': 'vodka', 'votka': 'vodka', 'vokda': 'vodka',
  'tequlia': 'tequila', 'tekila': 'tequila', 'tequla': 'tequila',
  'cocktial': 'cocktail', 'coctail': 'cocktail', 'cockatil': 'cocktail',
  'martni': 'martini', 'martnii': 'martini',
  'mojto': 'mojito', 'mohito': 'mojito',
  'margarita': 'margarita', 'margerita': 'margarita', 'margrita': 'margarita',
  'bier': 'beer', 'ber': 'beer', 'bere': 'beer',
  'wne': 'wine', 'wyne': 'wine', 'vine': 'wine',
  'ginn': 'gin', 'jinn': 'gin',
  'rumm': 'rum',
  // Health
  'hangver': 'hangover', 'hanover': 'hangover', 'hangvr': 'hangover',
  'calorie': 'calories', 'calori': 'calories', 'caloris': 'calories',
  'livr': 'liver', 'lver': 'liver',
  'helth': 'health', 'healt': 'health', 'helath': 'health',
  'dehydraton': 'dehydration', 'dehyration': 'dehydration',
  // App
  'sesion': 'session', 'sesson': 'session', 'sessoin': 'session',
  'frend': 'friend', 'freind': 'friend', 'frind': 'friend',
  'profle': 'profile', 'profiel': 'profile',
  'notfication': 'notification', 'notificaton': 'notification',
  'pasword': 'password', 'passwrd': 'password', 'passowrd': 'password',
  // Conversation
  'helo': 'hello', 'hllo': 'hello', 'helllo': 'hello',
  'thanx': 'thanks', 'thnx': 'thanks', 'thnks': 'thanks',
  'goodby': 'goodbye', 'gudbye': 'goodbye',
  'reicpe': 'recipe', 'recepie': 'recipe', 'recipie': 'recipe',
};

// ── Fuzzy match: strict for short words, lenient for long ──
function isFuzzyMatch(word, keyword) {
  // Exact match
  if (word === keyword) return true;
  // Substring match (only if the shorter one is 3+ chars to avoid false positives)
  if (word.length >= 3 && keyword.includes(word)) return true;
  if (keyword.length >= 3 && word.includes(keyword)) return true;
  // NO fuzzy for words 4 chars or less — too risky (chet≠chat, fine≠wine, etc.)
  if (word.length <= 4 || keyword.length <= 4) return false;
  // For 5+ char words: allow 1 char difference only
  if (Math.abs(word.length - keyword.length) > 1) return false;
  return levenshtein(word, keyword) <= 1;
}

function levenshtein(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      const cost = b[i - 1] === a[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[b.length][a.length];
}

/**
 * Search the knowledge base for the best matching answer.
 * Handles typos, fuzzy matching, and smart thresholds.
 */
export function searchKnowledge(userInput) {
  if (!userInput || typeof userInput !== 'string') return null;

  // Step 1: normalize + auto-correct known typos
  let correctedAny = false;
  let words = userInput
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOP_WORDS.has(w))
    .map(w => {
      if (TYPO_MAP[w]) { correctedAny = true; return TYPO_MAP[w]; }
      return w;
    });

  if (words.length === 0) return null;

  let bestMatch = null;
  let bestScore = 0;

  // Step 2: score each entry with fuzzy matching
  for (const entry of DRINK_KNOWLEDGE) {
    let score = 0;
    for (const word of words) {
      for (const keyword of entry.keywords) {
        if (isFuzzyMatch(word, keyword)) {
          score++;
          break;
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  // Step 3: apply smart threshold
  // - Conversation/app_help: 1 keyword (greetings are single words)
  // - Typo corrected: 1 keyword (user clearly intended the topic)
  // - Single-word queries that directly name a drink/topic: 1 keyword
  // - Everything else: 2+ keywords for confidence
  if (!bestMatch) return null;
  const isConversational = bestMatch.category === 'conversation' || bestMatch.category === 'app_help';
  const isSingleWord = words.length === 1;
  const threshold = (isConversational || correctedAny || isSingleWord) ? 1 : 2;
  return bestScore >= threshold ? bestMatch : null;
}

// Quick-action chips shown on the welcome screen
export const QUICK_QUESTIONS = [
  "What's a Martini?",
  "How to reduce a hangover?",
  "Old Fashioned recipe",
  "How do I start a session?",
  "How do I add friends?",
  "What's a safe BAC level?",
  "Tell me a joke",
  "Signs of alcohol poisoning",
];
