/* Tables and reference texts: Wyrd, Clarity, Experience, Merits, pledges, gear, combat. */

// Wyrd: [highest trait rating, Glamour pool, Glamour per turn]
CTL.WYRD = [null, [5, 10, 1], [5, 11, 2], [5, 12, 3], [5, 13, 4], [5, 14, 5], [6, 15, 6], [7, 20, 7], [8, 30, 8], [9, 50, 10], [10, 100, 15]];

/* Clarity: what counts as a breaking point at each level, and the dice you roll. */
CTL.CLARITY = [
  { n: 10, dice: 5, sins: ['Entering the Hedge or walking in dreams', 'Using magic where mundane means would do', 'Minor unexpected changes in your life'] },
  { n: 9, dice: 5, sins: ['Using tokens or other mystical items', 'A day without human contact', 'Minor selfish acts'] },
  { n: 8, dice: 4, sins: ['Breaking mundane promises or commitments', 'Injuring someone, by accident or not'] },
  { n: 7, dice: 4, sins: ['Taking mind-altering drugs', 'Serious unexpected changes in your life', 'Petty theft'] },
  { n: 6, dice: 3, sins: ['Showing your true form to people who aren’t changelings', 'A week without human contact', 'Grand theft'] },
  { n: 5, dice: 3, sins: ['Killing another changeling', 'Killing a fetch'] },
  { n: 4, dice: 3, sins: ['Breaking formal oaths or pledges', 'Extreme unexpected changes in your life', 'Serious crimes of impulse or passion'] },
  { n: 3, dice: 2, sins: ['Kidnapping', 'Harming mortals through their dreams', 'A month without human contact', 'Gaining a derangement some other way than losing Clarity'] },
  { n: 2, dice: 2, sins: ['Killing a human', 'Casual or callous crimes against other supernatural beings'] },
  { n: 1, dice: 2, sins: ['Visiting Arcadia', 'Close or long contact with the True Fae', 'Torture and other perverse acts'] },
];

/* Experience: cost per new dot, or a flat price. */
CTL.XP = [
  { k: 'attr', name: 'Attribute', per: 5 }, { k: 'skill', name: 'Skill', per: 3 }, { k: 'spec', name: 'Skill specialty', flat: 3 },
  { k: 'affinity', name: 'Contract with affinity', per: 4 }, { k: 'other', name: 'Contract without affinity', per: 6 }, { k: 'goblin', name: 'Goblin Contract', per: 3 },
  { k: 'merit', name: 'Merit', per: 2 }, { k: 'wyrd', name: 'Wyrd', per: 8 }, { k: 'clarity', name: 'Clarity', per: 3 }, { k: 'willpower', name: 'Willpower lost to a sacrifice', flat: 8 },
];

/* Merits: [name, ratings, short reminder, effects]. fx works as in traits.js, mods change derived traits per dot. */
CTL.MERITS = [
  ...[
    ['Court Goodwill', '1-5', 'Standing with a court that isn’t yours. Every two dots add 1 die to Social rolls with it, and it opens that court’s Contracts.'],
    ['Harvest', '1-5', '+1 die per dot when you gather Glamour from one source: emotions, pledges, dreams or Hedge bounty.'],
    ['Hollow', '1-5', 'A refuge in the Hedge. Dots go into its size, comforts, doors and wards.'],
    ['Mantle', '1-5', 'Your court’s season made visible. +1 die per dot on Social rolls with your own court, plus benefits at one, three and five dots.'],
    ['New Identity', '1,2,4', 'Papers for a new life: weak at one dot, sound at two, flawless at four.'],
    ['Token', '1-5', 'A magical object from the Hedge.'],
  ].map(m => ['Changeling', ...m]),
  ...[
    ['Common Sense', '4', 'Once a session the Storyteller can warn you off a bad idea, on a Wits + Composure roll.'],
    ['Danger Sense', '2', '+2 to notice an ambush.', { fx: [{ both: ['wits', 'com'], dice: 2, ask: 'Danger Sense: ambush' }] }],
    ['Eidetic Memory', '2', 'Remember what you have seen without a roll, unless under stress. Then +2 dice.'],
    ['Encyclopedic Knowledge', '4', 'Roll Intelligence + Wits to happen to know something about nearly anything.'],
    ['Holistic Awareness', '3', 'Treat the wounded and halve healing times without a hospital.'],
    ['Language', '1-3', 'One more language, from basic to native.'],
    ['Meditative Mind', '1', 'Noise and discomfort don’t hurt your meditation rolls.'],
    ['Unseen Sense', '3', 'A physical warning when one kind of supernatural thing is near.'],
  ].map(m => ['Mental', ...m]),
  ...[
    ['Ambidextrous', '3', 'No −2 for using the off hand.'],
    ['Brawling Dodge', '1', 'When you dodge, add Brawl to Defense instead of doubling it.', { dodge: 'brawl' }],
    ['Weaponry Dodge', '1', 'When you dodge, add Weaponry to Defense instead of doubling it.', { dodge: 'weaponry' }],
    ['Direction Sense', '1', 'You always know where north is and can retrace your steps.'],
    ['Disarm', '2', 'Knock a weapon away when your attack beats the target’s Dexterity.'],
    ['Fast Reflexes', '1-2', '+1 Initiative per dot.', { mods: [{ s: 'init', op: '+', n: 'dots' }] }],
    ['Fighting Finesse', '2', 'Use Dexterity in place of Strength with one light melee weapon.'],
    ['Fighting Style: Boxing', '1-5', 'A ladder of punching maneuvers.'],
    ['Fighting Style: Kung Fu', '1-5', 'A ladder of unarmed maneuvers.'],
    ['Fighting Style: Two Weapons', '1-4', 'A ladder of maneuvers for a weapon in each hand.'],
    ['Fleet of Foot', '1-3', '+1 Speed per dot.', { mods: [{ s: 'speed', op: '+', n: 'dots' }] }],
    ['Fresh Start', '1', 'Spend an action to move to the top of the Initiative order from the next turn.'],
    ['Giant', '4', 'Size 6, and one more Health with it.', { mods: [{ s: 'size', op: '+', n: 1 }, { s: 'health', op: '+', n: 1 }] }],
    ['Gunslinger', '3', 'Fire two pistols in one action.'],
    ['Iron Stamina', '1-3', 'Each dot cancels 1 of the penalty from wounds or fatigue.', { wounds: 'dots' }],
    ['Iron Stomach', '2', 'Eat almost anything, and last longer without food.'],
    ['Natural Immunity', '1', '+2 on Stamina rolls against disease.', { fx: [{ attrs: ['sta'], dice: 2, ask: 'Against disease' }] }],
    ['Quick Draw', '1', 'Draw and attack in the same action.'],
    ['Quick Healer', '4', 'Wounds heal in half the time.'],
    ['Strong Back', '1', '+1 to lift or carry.', { fx: [{ attrs: ['str'], dice: 1, ask: 'Lifting or carrying' }] }],
    ['Strong Lungs', '3', 'Hold your breath as if you had 2 more Stamina.'],
    ['Stunt Driver', '1-4', 'One maneuver per dot. Defensive Driving: attacks on your moving vehicle lose dice equal to your Drive. Speed Demon: each acceleration success adds 10, not 5. Drift: no roll for sharp turns at speed. Clipping: ignore ramming damage to your own vehicle equal to Wits. (In the first-edition book it is a single three-dot Merit: drive and act in the same turn.)'],
    ['Crack Driver', '2-3', 'If driving is all you do this turn, add Composure to Drive rolls, and anyone trying to disable your vehicle loses that many dice. At three dots, one Drive action a turn is reflexive.', { fx: [{ skills: ['drive'], dice: 'com', ask: 'Crack Driver: only driving' }] }],
    ['Automotive Genius', '1', 'Your vehicles hold three times your Crafts in modifications, plus one for each fitting Crafts specialty.'],
    ['Toxin Resistance', '2', '+2 on Stamina rolls against poison and drugs.', { fx: [{ attrs: ['sta'], dice: 2, ask: 'Against poison or drugs' }] }],
  ].map(m => ['Physical', ...m]),
  ...[
    ['Allies', '1-5', 'Friends in one group who do you favors.'],
    ['Barfly', '1', 'You fit in at any bar, wherever you are.'],
    ['Contacts', '1-5', 'One field of people who tell you things, per dot.'],
    ['Fame', '1-3', '+1 per dot on Socialize or Persuasion when someone recognizes you.', { fx: [{ skills: ['socialize', 'persuasion'], dice: 'dots', ask: 'Recognized: Fame' }] }],
    ['Inspiring', '4', 'Once a session, rouse others to regain a point of Willpower.'],
    ['Mentor', '1-5', 'Someone older who advises you.'],
    ['Resources', '1-5', 'Money you can spend each month.'],
    ['Retainer', '1-5', 'A loyal helper.'],
    ['Status', '1-5', 'Rank in an organization.'],
    ['Striking Looks', '2,4', '+1 at two dots, +2 at four, on Social rolls where looks count.', { fx: [{ attrs: ['pre', 'man'], dice: 'halfdots', ask: 'Striking Looks' }] }],
  ].map(m => ['Social', ...m]),
].map(([g, name, dots, text, x = {}]) => {
  const all = dots.includes('-') ? Array.from({ length: +dots[2] - +dots[0] + 1 }, (_, i) => +dots[0] + i) : dots.split(',').map(Number);
  return { k: name.toLowerCase().replace(/[^a-z]+/g, '-'), g, name, dots: all, text, ...x };
});

/* Pledges. Tasks and sanctions weigh negative, boons and duration positive, and the whole must come to zero. */
CTL.PLEDGE = {
  tasks: [
    { k: 'alliance', name: 'Alliance', v: [-1, -2, -3], text: 'Stand by each other, from sharing what you have to fighting side by side.' },
    { k: 'dreaming', name: 'Dreaming', v: [-1, -2, -3], text: 'Let the other visit your dreams and harvest there.' },
    { k: 'endeavor', name: 'Endeavor', v: [-1, -2, -3], text: 'Do a set thing, from an errand to a quest that puts your life at risk.' },
    { k: 'ensorcellment-task', name: 'Ensorcellment', v: [-2], text: 'The changeling’s side of an ensorcellment with a mortal.' },
    { k: 'fealty', name: 'Fealty', v: [-3], text: 'Serve a lord. Always comes with Vassalage and Banishment.', needs: ['vassalage', 'banishment'] },
    { k: 'forbiddance', name: 'Forbiddance', v: [-1, -2, -3], text: 'Never do a set thing, from an inconvenience to something that rules your life.' },
  ],
  boons: [
    { k: 'adroitness', name: 'Adroitness', v: [1], text: 'One more dot in a Skill.' },
    { k: 'blessing', name: 'Blessing', v: [1, 2, 3], text: 'Dots in a Merit, more of them at each level.' },
    { k: 'ensorcellment', name: 'Ensorcellment', v: [2], text: 'A mortal sees through the Mask.' },
    { k: 'favor', name: 'Favor', v: [1, 2, 3], text: 'The other owes you a service as great as an Endeavor of the same level.' },
    { k: 'glamour', name: 'Glamour', v: [2], text: 'Glamour flows to a changeling who keeps the pledge.' },
    { k: 'vassalage', name: 'Vassalage', v: [3], text: 'What a lord gives in return for Fealty.', needs: ['fealty'] },
  ],
  sanctions: [
    { k: 'banishment', name: 'Banishment', v: [-3], text: 'The oathbreaker is cast out.' },
    { k: 'curse', name: 'Curse', v: [-1, -2, -3], text: 'Bad luck: no 10-again, then only 9s and 10s succeed, then only 10s.' },
    { k: 'death', name: 'Death', v: [-3], text: 'Breaking the pledge can kill.' },
    { k: 'flaw', name: 'Flaw', v: [-1, -2], text: 'The oathbreaker gains a flaw or a derangement.' },
    { k: 'pishogue', name: 'Pishogue', v: [-1, -2, -3], text: 'A Contract strikes the oathbreaker: up to two dots, up to four, or five.' },
    { k: 'poison', name: 'Poisoning of Boon', v: [-1, -2, -3], text: 'The boon turns on whoever broke the pledge. Vassalage can’t be poisoned.' },
    { k: 'vulnerability', name: 'Vulnerability', v: [-2], text: 'Something harmless becomes harmful to the oathbreaker.' },
  ],
  durations: [
    { k: 'day', name: 'A day', v: 1 }, { k: 'week', name: 'A week', v: 1 }, { k: 'moon', name: 'A month', v: 2 }, { k: 'season', name: 'A season', v: 2 },
    { k: 'year', name: 'A year and a day', v: 3 }, { k: 'decade', name: 'A decade', v: 3 }, { k: 'life', name: 'A lifetime', v: 3, text: 'Costs one party a permanent dot of Willpower.' },
    { k: 'line', name: 'Generations', v: 3, text: 'Costs one party a permanent dot of Willpower.' },
  ],
  levels: ['Lesser', 'Medial', 'Greater'],
};

/* Gear presets. Damage is the number of dice a weapon adds, L lethal or B bashing. */
CTL.WEAPONS = [
  ['Light pistol', 2, 'L', '20/40/80', '17+1', 'dex firearms'], ['Heavy pistol', 3, 'L', '30/60/120', '7+1', 'dex firearms'],
  ['Submachine gun', 2, 'L', '25/50/100', '30+1', 'dex firearms'], ['Rifle', 5, 'L', '200/400/800', '5+1', 'dex firearms'],
  ['Assault rifle', 4, 'L', '150/300/600', '42+1', 'dex firearms'], ['Shotgun', 4, 'L', '20/40/80', '5+1', 'dex firearms', 9],
  ['Knife', 1, 'L', '', '', 'str weaponry'], ['Sword', 3, 'L', '', '', 'str weaponry'], ['Greatsword', 4, 'L', '', '', 'str weaponry'], ['War axe', 5, 'L', '', '', 'str weaponry'],
  ['Unarmed', 0, 'B', '', '', 'str brawl'],
].map(([name, dmg, type, range, clip, pool, again]) => ({ name, dmg, type, range, clip, pool: pool.split(' '), again: again || 10 }));

// name, Durability, Size, Acceleration, safe Speed, top Speed, Handling. Speeds are yards per turn. null = not in the sources
CTL.VEHICLES = [
  ['Compact car', 3, 9, 15, 103, 161, 3], ['Mid-size car', 3, 12, 19, 110, null, null], ['Sports car', 2, 10, 28, 117, 249, 4],
  ['Light pickup', 3, 14, null, null, null, 1], ['Commuter SUV', 3, 15, null, null, null, 0], ['Performance SUV', 3, 15, 24, null, null, 3],
  ['Street bike', 2, 7, 20, null, null, 5], ['Sport bike', 1, 6, 44, null, null, 5],
].map(([name, dur, size, accel, safe, top, handling]) => ({ name, dur, size, accel, safe, top, handling, structure: dur + size }));

CTL.FRUITS = [
  ['Amaranthine', 'Heals one point of aggravated damage, once a scene.'], ['Amberjack', 'Restores 2 Glamour.'],
  ['Purple Haze', 'Restores 1 Glamour, with −1 on every Attribute for four hours.'], ['Wyrmthumb', '+5 to slip bonds, and restores 1 Glamour.'],
  ['Slumberberries', 'Sleep, or nightmares, depending on how they are prepared.'], ['Scarthistle', 'Its barbs ink a tattoo: 1 Glamour gives +1 on one Social Skill for a scene.'],
  ['Stabapple', 'The fruit is harmless. The thorns work as knives.'],
];

/* The rules tab. Lines starting with "- " are list items, and "a | b" lines make a table row. */
CTL.RULES = [
  { k: 'dice', name: 'Rolling dice', of: 'Pools, successes and chance dice', text: [
    ['The roll', ['Add an Attribute and a Skill, then add or remove dice for the situation. Roll that many ten-sided dice.', '- Each 8, 9 or 10 is a success. One is enough.', '- 10-again: roll every 10 one more time and count that die too. Some effects widen this to 9-again or 8-again.', '- Five successes or more are an exceptional success.', '- No successes is a failure.']],
    ['Chance die', ['If the pool drops to zero or less, roll one die. Only a 10 succeeds. A 1 is a dramatic failure.']],
    ['Without training', ['A Skill at zero costs dice: −3 for Mental, −1 for Physical and Social. Some seemings change this.']],
    ['Specialties', ['A fitting specialty adds 1 die.']],
    ['Rote actions', ['Roll every die that didn’t succeed one more time.']],
    ['Extended actions', ['Roll again and again, once per interval, and add up the successes until you reach the target.']],
    ['Contested and resisted', ['Contested: both sides roll, and more successes win. Resisted: take the target’s trait off your pool.']],
  ] },
  { k: 'health', name: 'Health and healing', of: 'Damage, wound penalties, recovery', text: [
    ['Health', ['Stamina + Size.', '- Bashing, lethal and aggravated damage fill the track from the left, worst first.', '- When the track is full, new damage makes the mildest wound one step worse.']],
    ['Wound penalties', ['The third box from the end costs 1 die, the second 2, the last 3. They apply to every roll except staying conscious.']],
    ['When every box is full', ['All bashing: roll Stamina each turn or pass out.', 'All lethal: you are dying, and one box turns aggravated every minute without help.', 'All aggravated: dead.']],
    ['Healing', ['Bashing | 15 minutes a point', 'Lethal | 2 days a point', 'Aggravated | 1 week a point']],
  ] },
  { k: 'willpower', name: 'Willpower', of: 'Spending it and getting it back', text: [
    ['Spend 1 point, once a turn', ['- +3 dice on a roll.', '- +2 to Defense, Resolve, Composure or Stamina against one effect.']],
    ['Get it back', ['- 1 point after a night’s rest.', '- 1 point when your Vice gets you into something, once a scene.', '- All of it when you follow your Virtue at a real cost, once a chapter.']],
    ['Most you can have', ['Resolve + Composure.']],
  ] },
  { k: 'combat', name: 'Combat', of: 'Initiative, attacks, defense', text: [
    ['Order', ['One die + Dexterity + Composure. Highest goes first.']],
    ['Attacks', ['Hand to hand | Strength + Brawl − Defense', 'Melee | Strength + Weaponry + weapon − Defense', 'Thrown | Dexterity + Athletics + weapon − Defense', 'Guns and bows | Dexterity + Firearms + weapon']],
    ['Then', ['Take off the target’s armor too. Each success is one point of damage.']],
    ['Defense', ['The lower of Dexterity and Wits. Many tables use the later rule and add Athletics; set that on each sheet.', '- It drops by 1 for every attack after the first in a turn.', '- Dodge: give up your action to double it until your next turn.', '- It doesn’t help against guns, unless the shooter is right next to you.']],
    ['Modifiers', ['Aiming | +1 a turn, up to +3', 'All-out attack | +2, and you lose Defense', 'Short, medium, long burst | +1, +2, +3', 'Medium, long range | −2, −4', 'Light, solid, heavy cover | −1, −2, −3', 'Prone target | −2 at range, +2 up close', 'Aim for torso, limb, head, hand, eye | −1, −2, −3, −4, −5', 'Off hand | −2', 'Shooting into a melee | −2 per person to avoid']],
    ['Movement', ['Move your Speed and still act, or double it and do nothing else. Charging: double Speed, attack, lose Defense.']],
  ] },
  { k: 'driving', name: 'Driving', of: 'Chases, stunts and vehicles', text: [
    ['The roll', ['Dexterity + Drive + the vehicle’s Handling.']],
    ['Vehicle traits', ['Structure | Durability + Size, the damage it can take', 'Durability | taken off every hit', 'Acceleration | how much Speed it gains in a turn', 'Safe Speed | above it, the vehicle is harder to control']],
    ['Stunt Driver', ['Defensive Driving • | attacks on your moving vehicle lose dice equal to your Drive', 'Speed Demon •• | each acceleration success adds 10, not 5', 'Drift ••• | no roll for sharp turns at speed', 'Clipping •••• | ignore ramming damage to your own vehicle equal to Wits']],
    ['Crack Driver', ['•• | if driving is all you do, add Composure to Drive rolls, and take it off attempts to disable your vehicle', '••• | one Drive action a turn is reflexive']],
    ['Automotive Genius', ['A vehicle you work on holds three times your Crafts in modifications, plus one for each fitting specialty.']],
    ['From', ['These three Merits come from the later God-Machine rules.']],
  ] },
  { k: 'glamour', name: 'Glamour', of: 'Harvesting and spending', text: [
    ['Spending', ['Your Wyrd sets how much you can hold and how much you can spend in a turn.', '- 1 Glamour turns on many blessings and kith gifts.', '- A Contract’s catch makes it free.']],
    ['Harvesting emotion', ['Roll a fitting Social Skill or Attribute + Wyrd, such as Empathy + Wyrd. Each success is 1 Glamour. Faint feelings cost dice, strong ones add them.']],
    ['Other sources', ['- Dreams: Wits + Composure + Wyrd.', '- Goblin fruit, found in the Hedge.', '- Pledges with a Glamour boon.', '- The Harvest Merit adds its dots to one kind of source.']],
    ['Running low', ['From Wyrd 6 on, you need fresh Glamour about every 11 − Wyrd days, or you take lethal damage.']],
  ] },
  { k: 'wyrd', name: 'Wyrd', of: 'What each dot gives you', table: 'wyrd', text: [
    ['The price', ['- Frailties begin at Wyrd 6: small, strange rules your body must follow.', '- Each dot adds about 20 years to your life.', '- The higher it is, the easier you are to track in the Hedge.']],
  ] },
  { k: 'clarity', name: 'Clarity', of: 'Breaking points and what they cost', table: 'clarity', text: [
    ['Breaking point', ['An act at or below your Clarity calls for a roll. Take the dice from the table. If an act fits two levels, use the lower one.', '- Success: you hold on.', '- Failure: lose a dot of Clarity, then roll your new Clarity. If that fails, you gain a derangement.', '- At Clarity 0 the character is lost.']],
    ['Seeing clearly', ['- Clarity 8 or more: +2 dice to notice things.', '- Below 7: −1 to notice things for every two points.', '- Kenning, from Clarity 6: spend 1 Willpower and roll Clarity to sense fae magic nearby.']],
  ] },
  { k: 'seemings', name: 'Seemings and kiths', of: 'Blessings, curses and gifts', table: 'seemings', text: [] },
  { k: 'courts', name: 'Courts and Mantle', of: 'The four seasons', table: 'courts', text: [
    ['Court Contracts', ['•• | Mantle 1, or Court Goodwill 3', '••• | Mantle 2, or Court Goodwill 4', '•••• | Mantle 3, or Court Goodwill 5', '••••• | Mantle 4']],
  ] },
  { k: 'contracts', name: 'Contracts', of: 'Every clause, with cost, pool and catch', table: 'contracts', text: [] },
  { k: 'pledges', name: 'Pledges', of: 'Tasks, boons, sanctions, duration', table: 'pledges', text: [
    ['How they balance', ['Give each part its value. Tasks and sanctions weigh negative, boons and duration positive, and it must all come to zero.', '- A simple way: match the boon to the task, and the sanction to the duration.', '- Usually one party pays 1 Willpower to seal it.', '- A pledge for life costs a permanent dot of Willpower.', '- Someone who joins later pays, and everyone in it must agree.']],
  ] },
  { k: 'hedge', name: 'The Hedge', of: 'Gates, paths, tokens and fruit', table: 'fruits', text: [
    ['Getting in', ['Touch a suitable doorway, ask to enter, and spend 1 Glamour. It stays open for turns equal to your Wyrd. An old gate opens for a Wyrd roll or 1 Glamour.']],
    ['Finding your way', ['Short trips | roll Clarity, −3 off the path', 'Long trips on a trod | Intelligence + Survival', 'Lost | Intelligence + Investigation + Wyrd, extended, to find a gate']],
    ['Mind this', ['- The Mask is gone in here. Everyone sees your mien.', '- Off the path you lose about 1 Glamour an hour.', '- The Hedge answers your Wyrd and your mood.']],
    ['Tokens', ['Spend 1 Glamour or make a Wyrd roll to wake a token. Its catch works without either, at a price. Every token has a drawback.', 'The sources used here disagree on details. Check the book.']],
  ] },
  { k: 'merits', name: 'Merits', of: 'Short reminders', table: 'merits', text: [] },
  { k: 'creation', name: 'Making a character', of: 'Dots to spend, step by step', text: [
    ['Dots', ['Attributes | 5, 4 and 3, on top of one free dot in each', 'Skills | 11, 7 and 4', 'Specialties | 3, plus one free in Athletics, Brawl or Stealth', 'Contracts | 5, at least 2 of them in your seeming’s or court’s Contracts', 'Merits | 7', 'The fifth dot | costs two, in Attributes, Skills and Merits']],
    ['Start with', ['Clarity 7, Wyrd 1, and half your Glamour. Three Merit dots buy a dot of Wyrd. Each dot of Clarity you give up, two at most, is worth 5 Experience.', 'Goblin Contracts: only the one-dot ones, at this point.']],
  ] },
  { k: 'xp', name: 'Experience', of: 'What each new dot costs', table: 'xp', text: [] },
  { k: 'about', name: 'About these rules', of: 'Where they come from', text: [
    ['Sources', ['This is an unofficial helper for Changeling: The Lost, first edition. The rules are short reminders in our own words, put together from fan-made references, not from the book itself.', 'Lines marked “check the book” are ones the sources left out or disagreed on. Where your book or your Storyteller says otherwise, they are right.']],
    ['Not here', ['You still need the book for the full text of Contracts, tokens, Entitlements and the setting.']],
  ] },
];
