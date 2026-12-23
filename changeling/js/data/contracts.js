/* Contracts. One clause per dot:
     [name, Glamour, Willpower, pool, action, catch, effect, extras]
   pool: trait keys; 'wyrd' and 'mantle' work too; '' means no roll.
   extras: ext  = successes an extended roll needs (true = as many as it takes)
           less = target's trait taken off your pool
           vs   = what the target rolls against you
           alt  = another price the clause can be used at
           check = the sources disagree or leave something out */
{
const clause = ([name, g, wp, pool, act, katch, text, x = {}], i) =>
  ({ n: i + 1, name, g, wp, pool: pool ? pool.split(' ') : [], act, catch: katch, text, ...x });
const list = (k, name, group, about, clauses, x = {}) => ({ k, name, group, about, clauses: clauses.map(clause), ...x });

CTL.CONTRACTS = [
  // Open to everyone, always at the affinity price
  list('dream', 'Dream', 'universal', 'The Hedge, dreams and the roads between them.', [
    ['Pathfinder', 1, 0, 'int wyrd', 'Instant', 'You plucked a thorn from this part of the Hedge and bled on it within the last day.', 'Learn facts about the Hedge around you: paths, dangers, Hollows, gates.'],
    ['Forging the Dream', 1, 0, 'wits wyrd', 'Instant', 'You are beside the sleeper, touching both temples.', 'Enter and shape a sleeper’s dream.'],
    ['Phantasmal Bastion', 1, 0, '', 'Reflexive', 'You hold a token freely given by a living enemy, or by someone an enemy loves.', 'Harden yourself in dream combat, in attack or in defense.'],
    ['Cobblethought', 1, 0, 'int wyrd', 'Instant', 'You hold a fibre of the dreamer’s bedclothes.', 'Pull an object out of a dream. It lasts one turn per success.'],
    ['Dreamsteps', 1, 0, 'int wyrd', 'Instant', 'You leave something you made yourself in both dreams.', 'Step from one sleeper’s dream to another’s, up to ten miles per success.'],
  ]),
  list('hearth', 'Hearth', 'universal', 'Blessings and jinxes by touch. No roll and no catch. Used on the same person twice within an hour, it backfires.', [
    ['Fickle Fate', 1, 0, '', 'Instant', '', 'The target’s next instant action loses 2 dice.'],
    ['Favored Fate', 1, 0, '', 'Instant', '', 'The target’s next instant action gains 4 dice.'],
    ['Beneficent Fate', 1, 0, '', 'Instant', '', 'The target’s next instant action succeeds with exactly one success, no roll.'],
    ['Fortuna’s Cornucopia', 1, 0, '', 'Instant', '', 'The target gets 8-again on the next action.'],
    ['Triumphal Fate', 1, 1, '', 'Instant', '', 'An extended action finishes in one interval as an exceptional success, with one visible flaw.'],
  ]),
  list('mirror', 'Mirror', 'universal', 'Your own shape, changed.', [
    ['Riddle-Kith', 1, 0, 'man wyrd', 'Instant', 'You recently shared a meal with a changeling of the kith you copy.', 'Look like another seeming or kith.'],
    ['Skinmask', 1, 0, 'sta wyrd', 'Instant', 'You hold something that belongs to the person you copy.', 'Reshape a feature of face or body for a scene.'],
    ['Transfigure the Flesh', 1, 0, 'sta wyrd', 'Instant', 'You stole and wear clothing far too large or too small for you.', 'Raise or lower your Size by half your successes for a scene.'],
    ['Oddbody', 1, 0, 'str wyrd', 'Instant', 'You eat threads from a caterpillar’s cocoon.', 'Grow a useful feature, such as claws, gills or an extra limb, for a scene.'],
    ['Chrysalis', 1, 0, 'str wyrd', 'Instant', 'You commissioned the object you turn into.', 'Become an object for a scene.'],
  ]),
  list('smoke', 'Smoke', 'universal', 'Going unseen, untracked and unnoticed.', [
    ['The Wrong Foot', 1, 0, '', 'Instant', 'You smudge a mirror with a licked thumb.', 'Your footprints look like someone else’s.'],
    ['Nevertread', 1, 0, 'int wyrd', 'Instant', 'You went barefoot for an hour within the last day.', 'Leave no tracks at all.'],
    ['Shadowpatch', 1, 0, 'wits wyrd', 'Instant', 'You spent an hour away from natural light within the last day.', '+3 on Stealth for the scene, +5 on an exceptional success.'],
    ['Murkblur', 1, 0, 'int wyrd', 'Instant', 'You swallow the eye of an animal or insect.', 'Blind one target for the scene.', { vs: 'Resolve + Wyrd' }],
    ['Light-Shy', 1, 1, 'int wyrd', 'Instant', 'You told someone important to you a meaningful lie within the last day.', 'Vanish from sight for one minute per success, from cameras too.'],
  ]),

  // Seeming Contracts
  list('fangandtalon', 'Fang and Talon', 'seeming', 'Speech, senses and shapes of animals. Bought separately for each kind of animal.', [
    ['Tongues of Birds and Words of Wolves', 1, 0, 'wyrd animalken', 'Instant', 'You give the animal a new name.', 'Talk with animals of your chosen kind.'],
    ['Beast’s Keen Senses', 2, 0, 'wits wyrd', 'Instant', 'You see or touch an animal of that kind.', '+2 on perception, plus that animal’s special sense.'],
    ['Pipes of the Beastcaller', 2, 0, 'wyrd animalken', 'Instant', 'You ask it to guard your home.', 'Give an animal or a swarm an order it follows for up to a day.'],
    ['Tread of the Swift Hooves', 2, 0, 'dex wyrd', 'Instant', 'You are touching an animal of that kind.', 'Move the way that animal moves.'],
    ['Cloak of the Bear’s Massive Form', 4, 0, 'man wyrd', 'Instant', 'You touch such an animal in the place where it lives.', 'Become the animal for a scene.'],
  ], { for: 'beast', each: 'kind of animal' }),
  list('darkness', 'Darkness', 'seeming', 'Fear, sleep and what waits in the dark.', [
    ['Creeping Dread', 1, 0, 'man wyrd', 'Instant', 'You are scaring intruders out of your own home.', 'Fill a target with dread, so that they are easier to frighten.', { less: 'Resolve', alt: '2 Glamour and 1 Willpower: everyone in the area' }],
    ['Night’s Subtle Distractions', 1, 0, 'wyrd stealth', 'Instant', 'You are outdoors at night.', 'Within 50 yards, penalties to notice things are doubled, or −1 where there were none.'],
    ['Balm of Unwakeable Slumber', 1, 0, 'man wyrd', 'Instant', 'The target sleeps at home, in their own bed, at night.', 'The sleeper can’t be woken.', { vs: 'Resolve + Wyrd' }],
    ['Boon of the Scuttling Spider', 3, 0, 'wyrd athletics', 'Instant', 'You climb a stone or wooden wall, outdoors, at night.', 'Walk on walls and ceilings.'],
    ['Touch of the Paralyzing Shudder', 2, 1, 'pre wyrd', 'Reflexive', 'The target is alone and already afraid.', 'Your touch paralyzes.', { vs: 'Resolve + Wyrd' }],
  ], { for: 'darkling' }),
  list('elements', 'Elements', 'seeming', 'Bought separately for each element.', [
    ['Cloak of the Elements', 2, 0, '', 'Instant', 'You carry a symbol of the element.', 'Ignore harsh weather, and take 1 less damage from the element per dot of Wyrd, for a scene.'],
    ['Armor of the Elements’ Fury', 2, 0, 'dex wyrd', 'Instant', 'You are touching the element.', '1 armor. Your touch, and anyone who strikes you hand to hand, takes lethal damage equal to half your Wyrd.'],
    ['Control Elements', 3, 0, 'man wyrd', 'Instant', 'The element dominates the area.', 'Shape and move the element for a scene.'],
    ['Calling the Element', 4, 0, 'wits wyrd', 'Extended, one roll a turn', 'You do it only to impress those who watch.', 'Call the element to you from up to ten yards per dot of Wyrd.', { ext: 5 }],
    ['Become the Primal Foundation', 4, 0, 'man wyrd', 'Instant', 'You contemplated the element for half an hour.', 'Turn into the element.'],
  ], { for: 'elemental', each: 'element' }),
  list('vainglory', 'Vainglory', 'seeming', 'Majesty that bends whoever looks at you.', [
    ['Mask of Superiority', 2, 0, 'wyrd intimidation', 'Instant', 'You pose as a socialite or a celebrity.', 'Be taken for someone with authority.', { less: 'Resolve' }],
    ['Songs of Distant Arcadia', 2, 0, 'pre expression', 'Instant', 'You perform for a rich and powerful audience.', 'Enthrall everyone listening.'],
    ['Splendor of the Envoy’s Protection', 3, 0, 'pre wyrd', 'Instant', 'You are at a formal party of a dozen or more.', 'Striking Looks at four dots. Mortals can’t attack you, others must first win a Resolve + Composure roll.'],
    ['Mantle of Terrible Beauty', 2, 1, 'intimidation wyrd', 'Instant', 'You fight a duel agreed in advance.', 'Foes flee or lose 2 dice. You gain +2 on Intimidation.', { vs: 'Composure + Wyrd' }],
    ['Words of Memories Never Lived', 3, 1, 'wyrd expression', 'Extended, one roll a minute', 'Your audience already believes the tale.', 'Your listener accepts your story as their own memory.', { ext: 5, vs: 'Composure + Wyrd' }],
  ], { for: 'fairest' }),
  list('stone', 'Stone', 'seeming', 'Strength, appetite and rage.', [
    ['Might of the Terrible Brute', 1, 0, 'str wyrd', 'Reflexive', 'You fight several opponents bare-handed.', 'A burst of extra Strength.'],
    ['Ogre’s Rending Grasp', 2, 0, 'str wyrd', 'Instant', 'You are removing a barrier.', 'Tear through solid objects.'],
    ['Display Grandiose Might', 2, 0, 'athletics wyrd', 'Instant', 'You are purely showing off.', 'Perform an enormous feat of strength.'],
    ['Gluttonous Feast of Health', 3, 0, 'sta wyrd', 'Instant', 'A stranger offers you plenty of food.', 'Heal by eating.'],
    ['Red Rage of Terrible Revenge', 3, 1, 'res wyrd', 'Instant', 'You are avenging someone you love.', 'Fall into a battle fury.'],
  ], { for: 'ogre' }),
  list('artifice', 'Artifice', 'seeming', 'Mending, breaking and building.', [
    ['Brief Glamour of Repair', 1, 0, 'wyrd crafts', 'Instant or extended', 'The item is owned and used by someone else, and you have never used it.', 'Mend a broken thing without tools, if more than half of it is there. It holds through the next full day.'],
    ['Touch of the Workman’s Wrath', 2, 0, 'larceny wyrd', 'Instant', 'The owner stole from you or cheated you, or tried to.', 'Break a device with a touch. Fixing it takes an extended repair.'],
    ['Blessing of Perfection', 3, 0, 'wits wyrd', 'Extended, one roll a turn', 'The item belongs to someone you don’t know well.', 'Give an item a bonus.', { ext: 8, alt: '3 Glamour and 1 Willpower: it lasts until the next sunrise or sunset' }],
    ['Unmaker’s Destructive Gaze', 2, 0, 'pre wyrd', 'Instant', '', 'A device within about 20 yards stops working. Repair rolls, Intelligence + Crafts, lose dice equal to your successes.', { check: 'The catch was missing from the sources.' }],
    ['Tatterdemalion’s Workshop', 4, 0, 'wyrd crafts', 'Extended', 'You build it in your own regular workshop, with your own tools.', 'Build a working device out of junk.', { ext: true, alt: '4 Glamour and 2 Willpower: a stronger version' }],
  ], { for: 'wizened' }),

  // Court Contracts
  list('fleetingspring', 'Fleeting Spring', 'court', 'Desire: finding it, moving it, waking it.', [
    ['Cupid’s Eye', 1, 0, 'wits wyrd', 'Instant', 'You recently kissed the target, or you are what they desire.', 'Learn one of the target’s desires.', { vs: 'Composure + Wyrd' }],
    ['Growth of the Ivy', 2, 0, 'man persuasion mantle', 'Instant', '', 'Shift what someone wants, for days.', { less: 'Resolve', alt: '1 Willpower more against a supernatural target', check: 'The catch was missing from the sources.' }],
    ['Wyrd-Faced Stranger', 2, 0, 'pre subterfuge mantle', 'Instant', 'You and the target recently shared food.', 'The target sees you as the companion they long for.', { vs: 'Composure + Wyrd' }],
    ['Pandora’s Gift', 2, 0, 'wits crafts mantle', 'Extended', 'The target gave you a gift within the last week.', 'Make an object the target desires. It lasts a scene.', { ext: true }],
    ['Waking the Inner Faerie', 3, 1, 'int expression mantle', 'Extended', 'The target confided a desire to you.', 'The target must chase a desire.', { ext: true, vs: 'Composure + Wyrd' }],
  ], { for: 'spring' }),
  list('eternalspring', 'Eternal Spring', 'court', 'Growth, rain and mending.', [
    ['Gift of Warm Breath', 1, 0, 'res wyrd', 'Instant', 'The target freely offered you food since sunrise.', 'Lift fatigue or deprivation from someone.', { alt: 'Resolve + Survival + Mantle in one source', check: 'The sources give two different pools.' }],
    ['New Lover’s Kiss', 1, 0, 'int survival mantle', 'Extended', 'A mortal told you within the hour that it looks like rain.', 'Bring rain.', { ext: true }],
    ['Warmth of the Blood', 1, 1, 'wits medicine mantle', 'Instant', 'The target honestly told you they love you deeply.', 'Heal or lessen wounds.'],
    ['Yesterday’s Birth', 1, 0, 'wits medicine mantle', 'Instant', '', 'Age a living thing by a season.', { alt: '3 Glamour and a permanent Willpower dot on humans', check: 'The sources disagree on the pool, and none gives the catch.' }],
    ['Mother of All Deaths', 3, 1, 'pre empathy mantle', 'Instant', 'Someone bled to death on this soil within the last year.', 'The plants around you attack.'],
  ], { for: 'spring' }),
  list('fleetingsummer', 'Fleeting Summer', 'court', 'Wrath: sensing it, turning it, wearing it.', [
    ['Baleful Sense', 1, 0, 'wits wyrd', 'Instant', 'You are angry.', 'Sense anger in the people around you.'],
    ['Goblin’s Malignance', 1, 0, 'man persuasion mantle', 'Instant', 'The victim owes you a favor, or the target has red hair.', 'Turn someone’s anger toward another person.', { vs: 'Composure + Wyrd' }],
    ['Friendless Tongue', 2, 0, 'man subterfuge mantle', 'Extended', 'The target wears a ring on the left hand.', 'Everything the target says provokes people.', { ext: true, vs: 'Composure + Wyrd' }],
    ['Sundown Eyes', 3, 0, 'pre socialize mantle', 'Instant', '', 'Quell anger in a crowd.', { less: 'highest Composure', check: 'Effect and catch are not confirmed.' }],
    ['The Flames of Summer', 2, 1, 'sta animalken mantle', 'Instant', '', 'Wrath makes you stronger in combat.', { check: 'Effect and catch are not confirmed.' }],
  ], { for: 'summer' }),
  list('eternalsummer', 'Eternal Summer', 'court', 'Sun, heat and noon.', [
    ['Son of the Hearth', 1, 0, 'wyrd survival', 'Instant', 'You spit on an ember or a spark.', 'Be comfortable in any temperature.', { alt: '1 Glamour and 1 Willpower: a whole room' }],
    ['Ulf’s Heart', 1, 0, 'str occult mantle', 'Instant', 'It is within five minutes of midnight.', 'Shed summer sunlight.', { alt: 'up to 2 Glamour' }],
    ['Noonday Grasp', 2, 0, 'sta brawl mantle', 'Instant', 'You eat ice that formed naturally.', '+1 Strength, and +1 more for every three further successes, up to +3.'],
    ['Solstice Revelation', 3, 0, 'pre occult mantle', 'Instant', 'It is within five minutes of noon.', 'A light that shows what is hidden.'],
    ['The Lord’s Dread Gaze', 3, 0, 'dex athletics mantle', 'Instant', 'The target wears or touches gold.', 'Strike with a searing beam of sunlight.', { less: 'Defense' }],
  ], { for: 'summer' }),
  list('fleetingautumn', 'Fleeting Autumn', 'court', 'Fear: reading it, planting it, becoming it.', [
    ['Witches’ Intuition', 1, 0, 'wits wyrd', 'Instant', 'The target doesn’t know your name.', 'Learn one of the target’s fears.', { less: 'Composure' }],
    ['Tale of the Baba Yaga', 1, 0, 'man intimidation mantle', 'Extended, 5 minutes a roll', 'Your story builds on one that everyone there knows.', 'Plant a fear in your listeners, one per success.', { ext: true, less: 'highest Composure' }],
    ['Heart of the Antlion', 1, 0, 'res investigation mantle', 'Instant', 'You eat vermin that was scared to death.', 'Be immune to mundane fear for a scene.'],
    ['Scent of the Harvest', 2, 0, 'pre expression mantle', 'Extended, one minute a roll', 'One of the allies you protect is afraid of you.', 'Your allies resist fear, one per success.', { ext: true, less: 'Resolve' }],
    ['Mien of the Baba Yaga', 3, 1, 'wits empathy mantle', 'Instant', 'You are one of the target’s great fears.', 'Take on a terrifying shape.'],
  ], { for: 'autumn' }),
  list('eternalautumn', 'Eternal Autumn', 'court', 'Harvest, withering and falling leaves.', [
    ['Last Breath of Isaac', 1, 0, 'man wyrd', 'Instant', 'The plant belongs to no one, or its owner agreed.', 'Bring a plant to a ripe harvest.'],
    ['Withering Glare', 1, 0, 'pre science mantle', 'Instant', 'The plant bears your name.', 'Wither plants, or deal 1 bashing per success to a creature.'],
    ['Brother to the Ague', 2, 0, 'dex medicine mantle', 'Instant', 'You name two illnesses the target has had and one they fear.', 'Make the target sick, with bashing damage.', { less: 'Stamina' }],
    ['Riding the Falling Leaves', 2, 0, 'dex survival mantle', 'Instant', 'You catch a falling leaf as you call on it.', 'Turn into leaves and ride the wind.'],
    ['Tears of Autumn', 3, 0, 'man occult mantle', 'Extended', 'A key frozen in ice finishes thawing.', 'Call down a hailstorm.', { ext: true }],
  ], { for: 'autumn' }),
  list('fleetingwinter', 'Fleeting Winter', 'court', 'Sorrow: finding it, hiding it, sharing it.', [
    ['The Dragon Knows', 1, 0, 'wyrd empathy', 'Instant', 'You look the target in the eyes.', 'Learn what makes the target sad.', { less: 'Composure' }],
    ['Slipknot Dreams', 1, 0, 'man subterfuge mantle', 'Instant', 'The target accepted something from you within a day.', 'The target forgets a sorrow, one minute per success.', { less: 'Resolve' }],
    ['Faces in the Water', 1, 0, 'int investigation mantle', 'Instant', 'The target carries a picture of an older relative.', 'Bring up a painful memory, with a penalty on Social rolls.', { less: 'Composure' }],
    ['Fallow Fields, Empty Harvest', 2, 0, 'man intimidation mantle', 'Instant', 'You made the target happy within the last ten minutes.', 'No joy for the target, and no Willpower back from Virtue or Vice.', { vs: 'Composure + Wyrd' }],
    ['Every Sorrow a Jewel', 3, 1, 'man persuasion mantle', 'Instant', 'The target has tasted your tear.', 'The target can’t act for one turn per success, but keeps Defense.', { vs: 'Composure + Wyrd' }],
  ], { for: 'winter' }),
  list('eternalwinter', 'Eternal Winter', 'court', 'Cold, ice and snow.', [
    ['Jack’s Breath', 1, 0, 'wyrd survival', 'Instant', '', 'Chill a room, one die less for every 20°F.', { check: 'The catch was missing from the sources.' }],
    ['Touch of Winter', 1, 0, 'int science mantle', 'Instant', 'You write the name of someone you hate in the liquid.', 'Freeze a liquid.'],
    ['Riding the Devil’s Jawbone', 2, 0, 'dex stealth mantle', 'Instant', 'A bell rings within 20 feet.', 'Wrap yourself in freezing air.'],
    ['Fallen from the Timbers', 3, 0, 'dex athletics mantle', 'Instant', 'The target wears religious jewelry of silver.', 'A shard of ice deals 1 lethal per success.', { less: 'Defense' }],
    ['Witch’s Paradise', 3, 1, 'pre occult mantle', 'Extended', '', 'Bring a snowstorm.', { ext: true, check: 'The catch was missing from the sources.' }],
  ], { for: 'winter' }),
];

/* Goblin Contracts are bought one clause at a time, and every one has a drawback. */
CTL.GOBLIN = {
  k: 'goblin', name: 'Goblin Contracts', group: 'goblin', about: 'Cheap, open to anyone, and each one bites back.',
  clauses: [
    [1, 'Trading Luck for Fate', 1, 0, 'wits wyrd', 'Instant', '', 'Know how a random event will turn out.', { back: 'A small misfortune within the next day.' }],
    [1, 'Shooter’s Bargain', 1, 0, 'dex wyrd', 'Instant', 'You fight a duel agreed in advance.', 'Two of your next three shots are easier.', { back: 'One of the three becomes a chance roll.' }],
    [1, 'Sight of Truth and Lies', 1, 0, 'wyrd subterfuge', 'Instant', 'It is an official occasion.', 'Tell truth from lies for a scene.', { back: 'It ends the moment you lie.' }],
    [2, 'Diviner’s Madness', 1, 0, 'wits wyrd', 'Instant', 'You read someone you love.', 'Glimpse a target’s past or future.', { back: 'A derangement for a day.' }],
    [2, 'Fair Entrance', 1, 0, 'wyrd larceny', 'Instant', 'The door belongs to a declared enemy.', 'A locked door opens for you.', { back: 'One of your own doors will open for someone else.' }],
    [2, 'Fool’s Gold', 1, 0, 'man wyrd', 'Instant', 'The victim recently broke their word.', 'Disguise an object as another for a scene.', { back: 'They will know it was you.' }],
    [3, 'Burden of Life', 2, 0, 'empathy wyrd', 'Instant', 'They were hurt while you were saving them.', 'Heal 2 points of damage per success.', { back: 'Their damage passes to you for a day.' }],
    [3, 'Delayed Harm', 2, 0, 'dex wyrd', 'Reflexive', 'You are unarmed and defenseless.', 'Reduce lethal or aggravated damage from an attack.', { back: 'It is added to the next attack that hits you.' }],
    [4, 'Good and Bad Luck', 2, 0, 'wits wyrd', 'Instant', 'You do it to beat one known rival.', 'Win a one-in-ten-thousand guess.', { back: 'Your next failure under stress is a dramatic one.' }],
    [4, 'Call the Hunt', 1, 1, 'pre wyrd', 'Instant', 'You really are in the Hedge.', 'The Wild Hunt arrives within ten minutes.', { back: 'The Wild Hunt arrives within ten minutes.' }],
    [4, 'Goblin Oath', 2, 1, 'wyrd intimidation', 'Instant', '', 'Bind someone to an oath.', { check: 'Only partly covered by the sources.' }],
    [5, 'Lost and Found', 2, 0, 'pre wyrd', 'Instant', 'You flee an enemy who has hunted you for a year or more.', 'Escape from almost anything.', { back: 'Another enemy learns where you are.', check: 'One source adds 1 Willpower.' }],
    [5, 'Goblin Ward', 2, 1, 'wyrd occult', 'Extended', '', 'Ward a place.', { ext: 5, check: 'Only partly covered by the sources.' }],
    [5, 'Blood-Binding', 0, 1, 'pre wyrd', 'Instant', '', 'Bind a target by blood.', { alt: 'All your Glamour and 1 Willpower', check: 'Only partly covered by the sources.' }],
  ].map(([n, ...rest]) => ({ ...clause(rest, 0), n, k: rest[0].toLowerCase().replace(/[^a-z]+/g, '-') })),
};
}
