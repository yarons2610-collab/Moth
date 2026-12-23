/* Attributes, Skills, seemings, kiths and courts.
   Everything the app knows about the game hangs off the global CTL object.
   Rule texts are short reminders in our own words, not the book's text. */
globalThis.CTL = globalThis.CTL || {};

CTL.ATTRS = [
  // key, name, group, column on the printed sheet
  { k: 'int', name: 'Intelligence', g: 'mental' }, { k: 'wits', name: 'Wits', g: 'mental' }, { k: 'res', name: 'Resolve', g: 'mental' },
  { k: 'str', name: 'Strength', g: 'physical' }, { k: 'dex', name: 'Dexterity', g: 'physical' }, { k: 'sta', name: 'Stamina', g: 'physical' },
  { k: 'pre', name: 'Presence', g: 'social' }, { k: 'man', name: 'Manipulation', g: 'social' }, { k: 'com', name: 'Composure', g: 'social' },
];

CTL.SKILLS = [
  ...['Academics', 'Computer', 'Crafts', 'Investigation', 'Medicine', 'Occult', 'Politics', 'Science'].map(name => ({ name, g: 'mental' })),
  ...['Athletics', 'Brawl', 'Drive', 'Firearms', 'Larceny', 'Stealth', 'Survival', 'Weaponry'].map(name => ({ name, g: 'physical' })),
  ...['Animal Ken', 'Empathy', 'Expression', 'Intimidation', 'Persuasion', 'Socialize', 'Streetwise', 'Subterfuge'].map(name => ({ name, g: 'social' })),
].map(s => ({ ...s, k: s.name.toLowerCase().replace(' ', '') }));

CTL.GROUPS = [{ k: 'mental', name: 'Mental', un: -3 }, { k: 'physical', name: 'Physical', un: -1 }, { k: 'social', name: 'Social', un: -1 }];

/* An effect tells the dice pool what to do:
     attrs / skills   it applies when one of these is in the pool
     both             it applies only when all of these are in the pool
     contract         it applies to Contract rolls only
     again            9 or 8 for 9-again and 8-again, 0 for "no 10-again"
     dice             extra dice: a number, 'wyrd', 'com' (Composure) or 'dots' (the Merit's rating)
     boost            each point of Glamour adds a die
     ask              it depends on the situation, so the player switches it on
     scene            it works only while the power with that id is running */
CTL.SEEMINGS = {
  beast: {
    name: 'Beast', contract: 'fangandtalon', of: 'Changelings shaped by animals and the wild places.',
    bless: 'A free Animal Ken specialty and 8-again on Animal Ken. Each Glamour spent adds a die to a Presence or Composure pool.',
    curse: 'Untrained Mental Skills roll at −4 instead of −3, and Intelligence pools never get 10-again.',
    un: { mental: -4 },
    fx: [{ skills: ['animalken'], again: 8 }, { attrs: ['pre', 'com'], boost: true }, { attrs: ['int'], again: 0 }],
  },
  darkling: {
    name: 'Darkling', contract: 'darkness', of: 'Changelings of night, silence and the things that hide in it.',
    bless: '9-again on Stealth. Each Glamour spent adds a die to a Wits, Subterfuge or Stealth pool.',
    curse: 'Contracts are harder by day: −1 in daylight hours, −2 when the sun is directly visible.',
    fx: [{ skills: ['stealth'], again: 9 }, { attrs: ['wits'], skills: ['subterfuge', 'stealth'], boost: true },
      { contract: true, dice: -1, ask: 'Daylight hours' }, { contract: true, dice: -2, ask: 'Sun in sight' }],
  },
  elemental: {
    name: 'Elemental', contract: 'elements', of: 'Changelings made of something that was never alive.',
    bless: 'Once a day, 1 Glamour adds dots equal to Wyrd to Health for the rest of the scene.',
    curse: 'No 10-again on pools with Manipulation, Empathy, Expression, Persuasion or Socialize.',
    fx: [{ attrs: ['man'], skills: ['empathy', 'expression', 'persuasion', 'socialize'], again: 0 }],
    powers: [{ id: 'elemental-body', name: 'Elemental body', g: 1, limit: 'once a day', mods: [{ s: 'health', op: '+', n: 'wyrd' }], text: 'Extra Health equal to Wyrd until the scene ends.' }],
  },
  fairest: {
    name: 'Fairest', contract: 'vainglory', of: 'Changelings kept for their beauty, talent or command.',
    bless: 'No penalty for untrained Social Skills. Each Glamour spent adds a die to a Presence, Manipulation or Persuasion pool.',
    curse: '−1 to rolls made to avoid losing Clarity.',
    un: { social: 0 }, clarity: -1,
    fx: [{ attrs: ['pre', 'man'], skills: ['persuasion'], boost: true }],
  },
  ogre: {
    name: 'Ogre', contract: 'stone', of: 'Changelings hardened by brutality, theirs or their Keeper’s.',
    bless: 'Each Glamour spent adds a die to a Strength, Brawl or Intimidation pool.',
    curse: 'No 10-again on Composure pools, except Wits + Composure to notice things. −1 when Composure is used to resist.',
    fx: [{ attrs: ['str'], skills: ['brawl', 'intimidation'], boost: true }, { attrs: ['com'], again: 0, unless: ['wits'] }],
  },
  wizened: {
    name: 'Wizened', contract: 'artifice', of: 'Changelings diminished by toil, and very good at it.',
    bless: '1 Glamour gives 9-again on Dexterity pools for the scene. 1 Glamour adds Wyrd to Dodge for the scene.',
    curse: 'No 10-again on Presence pools, and untrained Social Skills roll at −2 instead of −1.',
    un: { social: -2 },
    fx: [{ attrs: ['dex'], again: 9, scene: 'wizened-hands' }, { attrs: ['pre'], again: 0 }],
    powers: [
      { id: 'wizened-hands', name: 'Deft hands', g: 1, text: '9-again on every Dexterity pool until the scene ends.' },
      { id: 'wizened-dodge', name: 'Hard to hit', g: 1, mods: [{ s: 'dodge', op: '+', n: 'wyrd' }], text: 'Adds Wyrd to Dodge until the scene ends.' },
    ],
  },
};

/* Kiths by seeming. `powers` are things a player pays for and switches on; `roll` loads a dice pool. */
CTL.KITHS = {
  // Beast
  broadback: { of: 'beast', name: 'Broadback', gift: 'Stoic Forbearance', text: '1 Glamour adds 2 dice to Stamina pools for a scene.',
    fx: [{ attrs: ['sta'], dice: 2, scene: 'broadback' }], powers: [{ id: 'broadback', name: 'Stoic Forbearance', g: 1, text: '+2 on Stamina pools until the scene ends.' }] },
  hunterheart: { of: 'beast', name: 'Hunterheart', gift: 'Tooth and Claw', text: 'Unarmed attacks deal lethal damage.' },
  runnerswift: { of: 'beast', name: 'Runnerswift', gift: 'Runs Like the Wind', text: '+2 Speed.', mods: [{ s: 'speed', op: '+', n: 2 }] },
  skitterskulk: { of: 'beast', name: 'Skitterskulk', gift: 'Impossible Counterpoise', text: 'Dodging triples Defense instead of doubling it.', dodge: 3 },
  steepscrambler: { of: 'beast', name: 'Steepscrambler', gift: 'Gifted Climber', text: '+3 on climbing rolls, on any surface that can hold the weight.',
    fx: [{ skills: ['athletics'], dice: 3, ask: 'Climbing' }] },
  swimmerskin: { of: 'beast', name: 'Swimmerskin', gift: 'Natural Swimmer', text: 'Swims at full Speed and holds breath for half an hour.' },
  venombite: { of: 'beast', name: 'Venombite', gift: 'Poisonous Bite', text: 'Once a scene, 1 Glamour: a Brawl attack that carries poison with Toxicity equal to Wyrd instead of dealing damage.', check: true },
  windwing: { of: 'beast', name: 'Windwing', gift: 'Gift of the Sky', text: '1 Glamour: glide for one minute per dot of Wyrd, without gaining height unless there is an updraft.' },
  // Darkling
  antiquarian: { of: 'darkling', name: 'Antiquarian', gift: 'Keys to Knowledge', text: '9-again on Academics and Investigation. 1 Glamour answers one question as if with Encyclopedic Knowledge, or adds 3 dice if you own that Merit.',
    fx: [{ skills: ['academics', 'investigation'], again: 9 }] },
  gravewight: { of: 'darkling', name: 'Gravewight', gift: 'Charnel Sight', text: '1 Glamour: see ghosts for a scene.', powers: [{ id: 'gravewight', name: 'Charnel Sight', g: 1, text: 'You see ghosts until the scene ends.' }] },
  leechfinger: { of: 'darkling', name: 'Leechfinger', gift: 'Sap the Vital Spark', text: '1 Glamour and a touch: the target takes 1 lethal and you heal 1 bashing or lethal, or ease 1 aggravated. Once a scene per dot of Wyrd.' },
  mirrorskin: { of: 'darkling', name: 'Mirrorskin', gift: 'The Mercurial Visage', text: 'Reshape your features. +3 on Wits + Subterfuge to pass as someone else.',
    fx: [{ both: ['wits', 'subterfuge'], dice: 3, ask: 'Disguise' }] },
  tunnelgrub: { of: 'darkling', name: 'Tunnelgrub', gift: 'Slither and Squirm', text: '1 Glamour: squeeze through a gap that should be too small, or roll Dexterity + Athletics to slip any bonds.' },
  // Elemental
  airtouched: { of: 'elemental', name: 'Airtouched', gift: 'Velocity of the Zephyr', text: '1 Glamour adds Wyrd to Speed or to Initiative for a scene.',
    powers: [{ id: 'air-speed', name: 'Zephyr: Speed', g: 1, mods: [{ s: 'speed', op: '+', n: 'wyrd' }], text: 'Wyrd added to Speed until the scene ends.' },
      { id: 'air-init', name: 'Zephyr: Initiative', g: 1, mods: [{ s: 'init', op: '+', n: 'wyrd' }], text: 'Wyrd added to Initiative until the scene ends.' }] },
  earthbones: { of: 'elemental', name: 'Earthbones', gift: 'Terrestrial Might', text: 'Each Glamour adds a die to a Strength pool outside combat.', fx: [{ attrs: ['str'], boost: true, note: 'not in combat' }] },
  fireheart: { of: 'elemental', name: 'Fireheart', gift: 'Flickering Acumen', text: 'Each Glamour adds a die to a Wits pool.', fx: [{ attrs: ['wits'], boost: true }] },
  manikin: { of: 'elemental', name: 'Manikin', gift: 'Artificer’s Enchantment', text: 'Buys Contracts of Artifice at new dots × 5, and rolls untrained Crafts at −1.', un: { crafts: -1 }, price: { artifice: 5 } },
  snowskin: { of: 'elemental', name: 'Snowskin', gift: 'Voice of Ice', text: '9-again on Intimidation and Subterfuge. 1 Glamour rerolls a failed Intimidation roll.', fx: [{ skills: ['intimidation', 'subterfuge'], again: 9 }] },
  waterborn: { of: 'elemental', name: 'Waterborn', gift: 'Gift of Water', text: '1 Glamour: breathe water and swim at double Speed. You can’t breathe air until you end it.',
    powers: [{ id: 'waterborn', name: 'Gift of Water', g: 1, text: 'Breathing water, swimming at double Speed. No breathing air until it ends.' }] },
  woodblood: { of: 'elemental', name: 'Woodblood', gift: 'Fade into the Foliage', text: '9-again on Stealth and Survival among plants. 1 Glamour hides you there even where hiding should be impossible.',
    fx: [{ skills: ['stealth', 'survival'], again: 9, ask: 'Among plants' }] },
  // Fairest
  brightone: { of: 'fairest', name: 'Bright One', gift: 'Goblin Illumination', text: 'Shed soft light around you. 1 Glamour makes it glaring, and attackers take −2 to hit you.',
    powers: [{ id: 'brightone', name: 'Glaring light', g: 1, text: 'Attackers take −2 to hit you while the light lasts.' }] },
  dancer: { of: 'fairest', name: 'Dancer', gift: 'Fae Grace', text: '9-again on Expression and Socialize when grace matters, and +1 Defense when dodging.',
    mods: [{ s: 'dodge', op: '+', n: 1 }], fx: [{ skills: ['expression', 'socialize'], again: 9, ask: 'Grace matters' }] },
  draconic: { of: 'fairest', name: 'Draconic', gift: 'Dragon’s Talon', text: '+1 on Brawl pools. Once a scene, 1 Glamour rerolls a failed Brawl roll.', fx: [{ skills: ['brawl'], dice: 1 }] },
  flowering: { of: 'fairest', name: 'Flowering', gift: 'Seductive Fragrance', text: '9-again on Persuasion, Socialize and Subterfuge.', fx: [{ skills: ['persuasion', 'socialize', 'subterfuge'], again: 9 }] },
  muse: { of: 'fairest', name: 'Muse', gift: 'Tyranny of Ideas', text: 'Spend Glamour to inspire a human: +2 dice per point on Expression, Persuasion, Socialize or Subterfuge.' },
  // Ogre
  cyclopean: { of: 'ogre', name: 'Cyclopean', gift: 'Smell the Blood', text: '8-again on Wits pools to notice things.', fx: [{ both: ['wits', 'com'], again: 8 }] },
  farwalker: { of: 'ogre', name: 'Farwalker', gift: 'The Elusive Gift', text: '9-again on Stealth and Survival. 1 Glamour rerolls a failure.', fx: [{ skills: ['stealth', 'survival'], again: 9 }] },
  gargantuan: { of: 'ogre', name: 'Gargantuan', gift: 'Spurious Stature', text: '1 Glamour adds Wyrd to Size, and so to Health, for a scene. Shrinking back deals 1 lethal.',
    powers: [{ id: 'gargantuan', name: 'Spurious Stature', g: 1, mods: [{ s: 'size', op: '+', n: 'wyrd' }, { s: 'health', op: '+', n: 'wyrd' }], text: 'Size and Health raised by Wyrd. Take 1 lethal when it ends.' }] },
  gristlegrinder: { of: 'ogre', name: 'Gristlegrinder', gift: 'Terrible Teeth', text: 'In a grapple, bite as a 2 lethal weapon.' },
  stonebones: { of: 'ogre', name: 'Stonebones', gift: 'Obdurate Skin', text: 'Once a day, 1 Glamour adds Wyrd to armor for a scene, with −1 on Dexterity rolls. Above Wyrd 1, Defense drops by 1 for every two dots.',
    fx: [{ attrs: ['dex'], dice: -1, scene: 'stonebones' }],
    powers: [{ id: 'stonebones', name: 'Obdurate Skin', g: 1, limit: 'once a day', mods: [{ s: 'armor', op: '+', n: 'wyrd' }, { s: 'defense', op: '-', n: 'halfwyrd' }], text: 'Wyrd added to armor, −1 on Dexterity rolls.' }] },
  waterdweller: { of: 'ogre', name: 'Water-Dweller', gift: 'Lie Under the Waves', text: 'Holds breath for half an hour and sees clearly underwater.' },
  // Wizened
  artist: { of: 'wizened', name: 'Artist', gift: 'Impeccable Craftsmanship', text: '8-again on Crafts. 1 Glamour lets you reroll every failed die of a Crafts roll once.', fx: [{ skills: ['crafts'], again: 8 }] },
  brewer: { of: 'wizened', name: 'Brewer', gift: 'Inebriating Elixir', text: 'Once a scene, 1 Glamour and Wits + Crafts turns a pint of liquid into strong drink. Potency is successes + Wyrd.',
    powers: [{ id: 'brewer', name: 'Inebriating Elixir', g: 1, limit: 'once a scene', roll: ['wits', 'crafts'], text: 'Potency is successes + Wyrd.' }] },
  chatelaine: { of: 'wizened', name: 'Chatelaine', gift: 'Perfect Protocol', text: '9-again on Social rolls of etiquette. 1 Glamour adds 2 dice to Presence and Manipulation pools for a scene.',
    fx: [{ group: 'social', again: 9, ask: 'Etiquette' }, { attrs: ['pre', 'man'], dice: 2, scene: 'chatelaine' }],
    powers: [{ id: 'chatelaine', name: 'Perfect Protocol', g: 1, text: '+2 on Presence and Manipulation pools until the scene ends.' }] },
  chirurgeon: { of: 'wizened', name: 'Chirurgeon', gift: 'Analeptic Charm', text: '9-again on Medicine, no penalty for improvised tools, and your patients heal as if in intensive care.', fx: [{ skills: ['medicine'], again: 9 }] },
  oracle: { of: 'wizened', name: 'Oracle', gift: 'Panomancy', text: 'Once a chapter, tell a fortune: it works like the Common Sense Merit.' },
  smith: { of: 'wizened', name: 'Smith', gift: 'Steel Mastery', text: '1 Glamour and an extended Dexterity + Crafts roll, 4 successes: a tool gains +1 to its equipment bonus for a day. A tool takes this three times at most. The fourth ruins it.',
    powers: [{ id: 'smith', name: 'Steel Mastery', g: 1, roll: ['dex', 'crafts'], ext: 4, text: 'Reach 4 successes to give a tool +1 for a day.' }] },
  soldier: { of: 'wizened', name: 'Soldier', gift: 'Blade Lore', text: 'A free Weaponry specialty with edged weapons.' },
  woodwalker: { of: 'wizened', name: 'Woodwalker', gift: 'Wildcraft', text: '8-again on Survival, and any plant is safe to eat.', fx: [{ skills: ['survival'], again: 8 }] },
};
for (const k in CTL.KITHS) CTL.KITHS[k].k = k;

/* Seasonal courts. Mantle benefits come at one, three and five dots. */
CTL.COURTS = {
  spring: { name: 'Spring', of: 'Desire', contracts: ['fleetingspring', 'eternalspring'],
    mantle: ['+1 die on Socialize rolls.', 'Allies and Contacts cost half the usual Experience.', 'Reroll Social dice once when dealing with strangers.'],
    fx: [{ at: 1, skills: ['socialize'], dice: 1 }] },
  summer: { name: 'Summer', of: 'Wrath', contracts: ['fleetingsummer', 'eternalsummer'],
    mantle: ['Willpower spent on a Strength roll adds 4 dice, not 3.', '1 point of armor.', 'One extra Health dot.'],
    mods: [{ at: 3, s: 'armor', op: '+', n: 1 }, { at: 5, s: 'health', op: '+', n: 1 }] },
  autumn: { name: 'Autumn', of: 'Fear', contracts: ['fleetingautumn', 'eternalautumn'],
    mantle: ['+2 dice on Contracts that use Occult.', '+1 on Empathy and Investigation rolls about the True Fae.', 'Not confirmed by the sources used here. Check the book.'],
    fx: [{ at: 1, contract: true, skills: ['occult'], dice: 2 }, { at: 3, skills: ['empathy', 'investigation'], dice: 1, ask: 'About the True Fae' }] },
  winter: { name: 'Winter', of: 'Sorrow', contracts: ['fleetingwinter', 'eternalwinter'],
    mantle: ['Others take −1 to notice you.', '+1 die on Subterfuge rolls.', 'Others take −3 to notice you.'],
    fx: [{ at: 3, skills: ['subterfuge'], dice: 1 }] },
};
