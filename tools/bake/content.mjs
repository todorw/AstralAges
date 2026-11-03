// Story, dialogue, items, enemies, bosses and platforming courses. Written to assets/world/content.json
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(import.meta.dirname, '../../assets/world/content.json');

export const NPCS = {
  reader: { name: 'The Reader', title: 'Keeper of the Atlas', quest: 'main_atlas', lines: [
    'You slept through breakfast, the apocalypse and most of the Third Age. Sit. No, not there, that chair is mine.',
    'Somebody tore this Atlas apart. A hundred and nineteen pages. Every one of them a place, and every place fell somewhere on this island.',
    'Find the Visions. Touch them. They come back to the book, and then the book remembers you.',
    'Oh, and can someone put me onto a game like this? I have been asking for years.',
    'The Gourd Horror squats in the hollow south of here. Start there. Everything starts with a pumpkin.'],
    after: ['Still reading. It turns out the ending changes depending on how many pages you bring back.'] },
  wizard_blue: { name: 'Orveth the Cyan', title: 'Star Handler', lines: ['Careful. This one bites.', 'I caught it over Hatmount. They are very easy to catch when they are young and very hard to put back.'] },
  spiked_knight: { name: 'Ser Halvard', title: 'Spiked Sentinel', lines: ['I am not sleeping. I am guarding this tree from a seated position.', 'A pale thing walks the violet wood. It has never once attacked me. That is what worries me.'] },
  bard: { name: 'Mortimer', title: 'Bard of Graves', lines: ['Requests? I know one song.', 'It is about you. It has a sad ending, but the chorus is very catchy.'] },
  blood_knight: { name: 'The Washed Knight', title: 'Sworn to the Pool', lines: ['I have almost got the stain out.', 'Nine hundred years. You would think the sword would be clean by now.'] },
  crook_elder: { name: 'Mother Wick', title: 'Crookchimney Elder', lines: ['Keep your voice down in Crookchimney.', 'The Hag Moon sleeps most of the time. When she opens her eyes, go indoors. Any indoors.', 'The chimneys lean toward her. Nobody builds them that way. They just learn.'] },
  gnome_elder: { name: 'Grandfather Pipe', title: 'Rocking Chair Sage', lines: ['A game like this would be absolute peak.', 'I told them, you want an open world, a pumpkin with hands and some very good soup. That is all a person needs.', 'Sit a while. Smell that? Woodsmoke and dead leaves. Peak.'] },
  ember_elf: { name: 'Sael', title: 'of the Ember Dock', lines: ['The sky has been on fire for as long as I can remember. It is quite relaxing.', 'That tower across the water is older than the lake. Do not ask how.'] },
  ashen_sword: { name: 'The Ashen Sword', title: 'Keeper of the Rise', lines: ['Long swords are a commitment.', 'I have been watching that castle burn since dinner. It has not got any smaller.'] },
  cagehead: { name: 'The Caged Saint', title: 'Bird Keeper', lines: ['*chirp*', 'He keeps a blue bird where his head should be. It speaks for him, and it has opinions.', '*chirp chirp*', 'The bird says you should check the top of Hatmount. The bird is usually right.'] },
  ferryman: { name: 'The Ferryman', title: 'Exact Change Only', lines: ['Fast travel is free. I am only here for the atmosphere.', 'Open the map and pick any waystone you have touched. I will not be involved.'] },
  eye_merchant: { name: 'Nib', title: 'The Eye Merchant', shop: 'merchant', lines: ['Eyes! Fresh eyes! I have an eye for quality and quality for your eye.', 'These two just came in. They have seen things.'] },
  dreamer: { name: 'The Dreamer', title: 'Do Not Wake', lines: ['...zzz...', '...and then the moon said... no, the other moon...', '...one hundred and nineteen pages... such a good number...'] },
  bat_knight: { name: 'The Kneeling Shadow', title: 'Old Dark Fantasy', lines: ['You walk the moor as if it were a road.', 'It was never a road. It only holds still because you are looking at it.'] },
  lilac_lady: { name: 'Ysolde', title: 'of the Lilac Moor', lines: ['Dark fantasy, or...?', 'I have been running toward that castle for a very long time. It is much further than it looks.'] },
  veiled: { name: 'The Veiled One', title: 'Name Unknown', lines: ['...', 'Nobody remembers it arriving.'] },
  lich: { name: 'Librarian Vex', title: 'Lich of the Dead Library', lines: ['SHH.', 'This book is nine hundred years overdue. I have been reading it myself, to check the damage.', 'The fine is your immortal soul, but we accept gold.'] },
  toad: { name: 'Father Ribbald', title: 'Toad Priest', lines: ['Ribbit, and also with you.', 'I wear the skulls of everyone who laughed at the hat.', 'Brother. Sister. The fen provides. Mostly mud.'] },
  tavern_goblin: { name: 'Gritch', title: 'Barkeep of the Gilded Gullet', lines: ['Welcome to the Gilded Gullet! Loudest tavern in six realities!', 'Drinks are free if you can identify them.', 'If you see the Chef, tell him the soup is walking again.'] },
  dj: { name: 'DJ Grubnuk', title: 'Master of the Astral Decks', quest: 'side_dj', lines: ['YOOOO. Can you feel the BASS, moonlight?', 'The decks run on stolen starlight. Chef owes me a shipment. He has been cooking my subwoofers.'] },
  mallet: { name: 'Thwack', title: 'The Mallet', lines: ['You want tenderising?', 'Everything is meat if you hit it enough.'] },
  gnome_king: { name: 'King Bumble XIV', title: 'Long May He Lounge', lines: ['Ho ho! Another adventurer! Mind the mushrooms, they are my cabinet ministers.', 'I rule from this beanbag by divine right and also because I cannot get out of it.', 'The Gentleman by the gate has the sun for a head. Nobody asks. It is very rude to stare.'] },
  sun_suit: { name: 'The Sunlit Gentleman', title: 'Excellent Suit', lines: ['Good evening.', 'Yes, it is real. No, you may not look directly at it.', 'One hears the Rage Sun is my cousin. We do not speak.'] },
  astral_wizard: { name: 'Morvax', title: 'Astral Affinity', lines: ['Fresh pair of eyes on the road, huh. Literally. Look up.', 'Rich in stars, chains and refreshments. That is the whole lifestyle.', 'Bring the four Sigils and the road opens. Then you meet the big guy. He is not chill.'] },
  gold_paladin: { name: 'Ser Aurelian', title: 'Keeper of the Rotunda', quest: 'side_rotunda', lines: ['Light fantasy, friend. We have flowers and everything.', 'Please wipe your feet. The Thorn Warden has been tracking petals everywhere.'] },
  pale_pilgrim: { name: 'The Pale Pilgrim', title: 'of the Salt Mirror', lines: ['The lake is pink and has no opinion on the matter.', 'I walked here to think. That was thirty years ago.'] },
  pilgrim: { name: 'Sister Ahn', title: 'Pilgrim of the Crystal', lines: ['A generation of walking and it is still that far away.', 'Perhaps the Citadel is not distant. Perhaps it is just very large and very shy.'] },
  elf_queen: { name: 'Queen Liorael', title: 'of the Pillar Court', lines: ['Hush. We are listening to the stone sing.', 'It is mostly in the key of C, but it has been working on something new.'] },
  opal_sage: { name: 'Elaras', title: 'The Opal Sage', quest: 'side_glide', lines: ['The clouds over Cloudspire are soft if you land correctly.', 'Climb the city. Bring back the Featherweight Mantle and you need never fall quickly again.'] },
  valkyrie: { name: 'Hildr', title: 'Valkyrie of Winter', lines: ['I have come to collect the first snow. It is late. I am waiting.', 'Winter is the only guest who never leaves a mess.'] },
  blue_mantle: { name: 'Ser Oriane', title: 'The Blue Mantle', lines: ['Every widow of the valley stitched one flower on this cloak.', 'It gets heavier each year. I wear it anyway.'] },
  titan: { name: 'Aldric of the Comet', title: 'The Silver Titan', lines: ['Space fantasy, little one. The stars come to you, if you stand still long enough.', 'Make a wish on that one. Quickly. Quicker.'] },
  star_robed: { name: 'The Star-Robed', title: 'Dancer of the Wastes', lines: ['Every sequin is a sun someone forgot about.', 'I dance so that they remember to keep burning.'] },
  greywatch: { name: 'Captain Brenna', title: 'Warden of Greywatch', lines: ['Horses are at the stable behind the keep. Whistle with H and one will come. They are very well trained and slightly afraid of me.'], gift: 'horse' },
  river_watcher: { name: 'Rook', title: 'River Watcher', lines: ['The river comes all this way just to look at it.', 'I understand the river completely.'] },
  innkeep: { name: 'Marta', title: 'Innkeeper of Hearthcross', rest: true, lines: ['Sit, eat, rest a while. You look like someone who has been hit by a pumpkin.', 'The bed upstairs is free for anyone who promises not to get up at six in the morning.'] },
  smith: { name: 'Bolgar', title: 'Blacksmith', shop: 'smith', lines: ['Steel and more steel. What else is there?', 'Bring me gold and I will make you something that hurts somebody else.'] },
  trainer: { name: 'Coach Wren', title: 'Sword Trainer', lines: ['Left click swings. Keep clicking for a three-hit combo. Right click blocks. Space twice, once you have earned it, jumps twice.', 'Press Q for a moonbolt, C to roll through anything that wants to kill you. Spend your skill points from the menu.'] },
  hearth_scribe: { name: 'Tobin', title: 'Scribe', lines: ['Heard you have got the Atlas. One hundred and nineteen pages, they say. I counted one hundred and thirty once, but eleven were copies.'] },
  // the ten eras: each mayor sends you up a platform course for the relic of the age
  greek_mayor: { name: 'Archon Thales', title: 'of Ancient Greece', quest: 'age_greece', lines: ['Philosophy tells us the Relic is everywhere. Practical experience tells us it is at the top of those floating columns.'] },
  roman_mayor: { name: 'Consul Varro', title: 'of Ancient Rome', quest: 'age_rome', lines: ['Bread, circuses and very nice columns. But the Eagle has flown, citizen. It perches high above the Forum. Bring it down.'] },
  florence_mayor: { name: 'Maestro Lucia', title: 'of Renaissance Florence', quest: 'age_florence', lines: ['The Duomo needs its golden Ball back. Do not ask how it got up there. Art is complicated.'] },
  medieval_mayor: { name: 'Lord Aldermere', title: 'of Medieval Europe', quest: 'age_medieval', lines: ['Our banner flew from the high bridge until the wind stole it. Fetch it from the sky, good sir, and earn a modest title.'] },
  viking_mayor: { name: 'Jarl Sigrid', title: 'of the Viking Age', quest: 'age_viking', lines: ['The ice stole my grandfather\'s horn. Climb the sea stacks. Do not fall in, it is extremely bracing.'] },
  harbor_mayor: { name: 'Admiral Costa', title: 'of the Age of Exploration', quest: 'age_harbor', lines: ['The map ends here, the ship does not. But the Golden Astrolabe is up in the rigging of the sky itself.'] },
  victorian_mayor: { name: 'Mr. Pemberton', title: 'of the Victorian Era', quest: 'age_victorian', lines: ['The 4:15 cannot depart without the Stationmaster\'s Watch. It is, regrettably, floating over the roof. We have written a strongly worded letter.'] },
  industrial_mayor: { name: 'Foreman Hale', title: 'of the Industrial Revolution', quest: 'age_industrial', lines: ['Cog fell off the Great Wheel. Went up instead of down, which is against several regulations. Go and get it.'] },
  deco_mayor: { name: 'Ms. Valentine', title: 'of Art Deco City', quest: 'age_deco', lines: ['Darling, my Diamond is on top of the tallest building in the city. Do be a dear.'] },
  southasia_mayor: { name: 'Rani Padmavati', title: 'of Medieval South Asia', quest: 'age_southasia', lines: ['The Star of the Fort rose on the night of the festival and has not come down. The ramparts will take you partway. The rest is courage.'] },
};

const age = (id, region, title, relic, gold, xp) => ({ id, title, kind: 'relic', relic, region, gold, xp, desc: `Climb the course in ${title} and recover the ${relic}.` });
export const QUESTS = {
  main_atlas: { title: 'The Torn Atlas', kind: 'boss', boss: 'gourd', xp: 300, gold: 100, reward_ability: 'double_jump', next: 'main_sigils', desc: 'The Reader has sent you south to Gourd Hollow. Defeat the Gourd Horror.' },
  main_sigils: { title: 'The Four Fantasies', kind: 'sigils', xp: 2500, gold: 1000, next: 'main_sun', desc: 'Take a Sigil from each Fantasy. Dark: the Black Regent. Light: the Thorn Warden. Space: the Starwyrm. Adventure: the Ash Wyvern.' },
  main_sun: { title: 'The Star Road', kind: 'boss', boss: 'ragesun', xp: 6000, gold: 5000, desc: 'The four Sigils open the road. Walk it to the end and put out the Rage Sun.' },
  side_dj: { title: 'Sound System', kind: 'boss', boss: 'chef', xp: 900, gold: 400, reward_ability: 'air_dash', desc: 'Defeat the Demon Chef and take back the starlight he stole from DJ Grubnuk.' },
  side_rotunda: { title: 'Petals on the Floor', kind: 'boss', boss: 'crusader', xp: 1100, gold: 500, desc: 'Find what burns at the edge of the Crimson Star Valley. The Paladin says it is the source of all this ash.' },
  side_glide: { title: 'The Featherweight Mantle', kind: 'relic', relic: 'Featherweight Mantle', region: 'cloudspire', reward_ability: 'glide', xp: 1200, gold: 300, desc: 'Climb the skies above Cloudspire and take the Mantle.' },
  age_greece: age('age_greece', 'greece', 'Ancient Greece', 'Owl of Wisdom', 300, 400),
  age_rome: age('age_rome', 'rome', 'Ancient Rome', 'Golden Eagle', 300, 420),
  age_florence: age('age_florence', 'florence', 'Renaissance Florence', 'Ball of the Duomo', 300, 420),
  age_medieval: age('age_medieval', 'medieval', 'Medieval Europe', 'High Banner', 340, 480),
  age_viking: age('age_viking', 'viking', 'the Viking Age', "Grandfather's Horn", 420, 600),
  age_harbor: age('age_harbor', 'harbor', 'the Age of Exploration', 'Golden Astrolabe', 300, 420),
  age_victorian: age('age_victorian', 'victorian', 'the Victorian Era', "Stationmaster's Watch", 360, 520),
  age_industrial: age('age_industrial', 'industrial', 'the Industrial Revolution', 'Great Cog', 380, 540),
  age_deco: age('age_deco', 'artdeco', 'Art Deco City', 'Valentine Diamond', 400, 560),
  age_southasia: age('age_southasia', 'southasia', 'Medieval South Asia', 'Star of the Fort', 420, 600),
};

// model, hp, dmg, speed, xp, behaviour, scale
export const ENEMIES = {
  goblin: { name: 'Goblin', model: 'goblin', hp: 34, dmg: 7, speed: 4.6, xp: 14, ai: 'melee', scale: .86 },
  skeleton: { name: 'Skeleton', model: 'skeleton', hp: 42, dmg: 9, speed: 3.8, xp: 18, ai: 'melee', scale: 1 },
  beast: { name: 'Moor Beast', model: 'beast', hp: 70, dmg: 13, speed: 6.4, xp: 26, ai: 'charge', scale: 1.05, quad: true },
  wraith: { name: 'Wraith', model: 'hood_black', hp: 44, dmg: 10, speed: 3.2, xp: 24, ai: 'caster', scale: 1 },
  ghost: { name: 'Pale Thing', model: 'ghost_white', hp: 38, dmg: 9, speed: 3.4, xp: 22, ai: 'floater', scale: 1 },
  darkknight: { name: 'Blackguard', model: 'knight_black', hp: 130, dmg: 18, speed: 3.6, xp: 60, ai: 'melee', scale: 1.1 },
  eyeball: { name: 'Watcher', model: 'eyeball', hp: 30, dmg: 8, speed: 3.6, xp: 20, ai: 'caster', scale: 1.1, flying: true, rigless: true },
  golem: { name: 'Stone Warden', model: 'golem', hp: 170, dmg: 20, speed: 2.6, xp: 80, ai: 'melee', scale: 1.5 },
  astral: { name: 'Astral Knight', model: 'knight_sentinel', hp: 120, dmg: 17, speed: 3.9, xp: 62, ai: 'melee', scale: 1.05 },
  crusader: { name: 'Ember Crusader', model: 'knight_cross', hp: 150, dmg: 20, speed: 3.4, xp: 70, ai: 'melee', scale: 1.1 },
};

export const BOSSES = {
  gourd: { name: 'THE GOURD HORROR', model: 'pumpkin', hp: 460, dmg: 14, speed: 4.2, xp: 300, scale: 1, attacks: ['stomp', 'roll', 'seeds'], tier: 1, vision: 'File_037' },
  chef: { name: 'THE DEMON CHEF', model: 'demon_chef', hp: 1200, dmg: 26, speed: 3.6, xp: 900, scale: 1.7, attacks: ['ladle', 'ladle', 'stew'], tier: 7, vision: 'IMG_9445' },
  regent: { name: 'THE BLACK REGENT', model: 'black_regent', hp: 2200, dmg: 40, speed: 4.6, xp: 1800, scale: 1.9, attacks: ['slash', 'leap', 'nova'], tier: 11, sigil: 'dark', vision: 'File_058' },
  thorn: { name: 'THE THORN WARDEN', model: 'knight_thorn', hp: 1700, dmg: 34, speed: 3.8, xp: 1400, scale: 1.9, attacks: ['slash', 'thorns', 'leap'], tier: 8, sigil: 'light', vision: 'IMG_9523' },
  crusader: { name: 'THE BURNING VOW', model: 'knight_cross', hp: 2400, dmg: 42, speed: 4, xp: 1900, scale: 1.8, attacks: ['slash', 'nova', 'leap'], tier: 13, vision: 'IMG_9536' },
  wyvern: { name: 'THE ASH WYVERN', model: 'wyvern', hp: 1500, dmg: 30, speed: 7, xp: 1200, scale: .9, attacks: ['dive', 'breath'], tier: 6, flying: true, sigil: 'adventure', vision: 'IMG_9553' },
  starwyrm: { name: 'THE STARWYRM', model: 'starwyrm', hp: 3200, dmg: 48, speed: 9, xp: 2600, scale: 1.5, attacks: ['dive', 'breath', 'meteor'], tier: 15, flying: true, sigil: 'space', vision: 'IMG_9534' },
  ragesun: { name: 'THE RAGE SUN', model: 'sun', hp: 6500, dmg: 60, speed: 0, xp: 8000, scale: 1, attacks: ['meteor', 'breath', 'meteor'], tier: 19, sky: true, vision: 'IMG_9469' },
};

export const ITEMS = {
  potion: { name: 'Moonwater Flask', type: 'potion', heal: 60, price: 25, desc: 'Restores 60 health. Tastes faintly of Tuesday.' },
  ether: { name: 'Astral Ether', type: 'potion', mana: 50, price: 30, desc: 'Restores 50 mana.' },
  sword_iron: { name: 'Iron Sword', type: 'weapon', atk: 8, price: 0, desc: 'Sharp at one end.' },
  sword_silver: { name: 'Silver Longsword', type: 'weapon', atk: 15, price: 220, desc: 'Excellent against things that should not be here.' },
  sword_astral: { name: 'Astral Edge', type: 'weapon', atk: 26, price: 900, desc: 'Forged in a kitchen by someone with a grudge.' },
  sword_moon: { name: 'Moonreaver', type: 'weapon', atk: 40, price: 2600, desc: 'The moon wants it back.' },
  sword_rage: { name: 'Sunsplitter', type: 'weapon', atk: 60, price: 7000, desc: 'Warm to the touch. It has heard everything you said.' },
  armor_leather: { name: 'Travel Leathers', type: 'armor', def: 2, price: 0, desc: 'Better than nothing.' },
  armor_steel: { name: 'Steel Harness', type: 'armor', def: 6, price: 260, desc: 'Sold as seen.' },
  armor_night: { name: 'Nightplate', type: 'armor', def: 12, price: 1100, desc: 'Absorbs light and the occasional opinion.' },
  armor_opal: { name: 'Opal Mail', type: 'armor', def: 19, price: 3000, desc: 'A slow rainbow, worn on the shoulders.' },
  ring_mana: { name: 'Ring of the Moon', type: 'ring', mana: 40, price: 400, desc: '+40 maximum mana.' },
  ring_life: { name: 'Ring of Hearth', type: 'ring', hp: 50, price: 400, desc: '+50 maximum health.' },
  ring_eye: { name: 'Second Sight', type: 'ring', atk: 6, price: 600, desc: 'Somebody else\'s eye, set in gold.' },
};
export const SHOPS = {
  smith: ['sword_silver', 'sword_astral', 'sword_moon', 'sword_rage', 'armor_steel', 'armor_night', 'armor_opal'],
  merchant: ['potion', 'ether', 'ring_mana', 'ring_life', 'ring_eye'],
};

// platform courses: anchored to a landmark, spiralling into the sky with a prize at the top
const C = (id, landmark, style, height, n, prize, o = {}) => ({ id, landmark, style, height, n, prize, ox: 0, oz: 0, radius: 18, ...o });
export const COURSES = [
  C('age_greece', 'parthenon', 'marble', 70, 16, 'relic', { ox: -46, oz: 30 }),
  C('age_rome', 'colosseum', 'marble', 60, 14, 'relic', { ox: 60, oz: 90 }),
  C('age_florence', 'florence', 'brick', 96, 20, 'relic', { ox: 10, oz: -66, radius: 30 }),
  C('age_medieval', 'medieval_castle', 'stone', 70, 15, 'relic', { ox: 66, oz: 40 }),
  C('age_viking', 'viking_port', 'ice', 64, 15, 'relic', { ox: -50, oz: -60 }),
  C('age_harbor', 'explore_port', 'wood', 52, 13, 'relic', { ox: -50, oz: 40 }),
  C('age_victorian', 'victorian_station', 'iron', 58, 14, 'relic', { ox: -40, oz: 30 }),
  C('age_industrial', 'mill_city', 'gear', 84, 18, 'relic', { ox: 30, oz: 44 }),
  C('age_deco', 'deco_city', 'gold', 210, 34, 'relic', { ox: -26, oz: -60, radius: 30 }),
  C('age_southasia', 'south_fort', 'red', 70, 16, 'relic', { ox: 60, oz: 50 }),
  C('side_glide', 'cloud_city', 'cloud', 100, 20, 'relic', { ox: 50, oz: 60, radius: 26 }),
  C('hatmount_top', 'hat_mountain', 'star', 110, 18, 'moon_step', { ox: 0, oz: 90, radius: 30 }),
  C('open_hand', 'hand_tree', 'stone', 60, 12, 'chest', { ox: 0, oz: 44 }),
  C('portal_rise', 'portal_ruin', 'star', 58, 13, 'chest', { ox: 0, oz: -6 }),
  C('monolith', 'monolith', 'crystal', 50, 12, 'chest', { ox: 18, oz: 18 }),
  C('crystal_stair', 'crystal_citadel', 'crystal', 90, 16, 'chest', { ox: -40, oz: 40 }),
  C('halo_ascent', 'halo_mount', 'gold', 80, 15, 'chest', { ox: 0, oz: 30 }),
  C('star_steps', 'meteor_field', 'star', 44, 11, 'chest', { ox: 30, oz: -20 }),
  C('ember_tower', 'ember_tower', 'wood', 48, 11, 'chest', { ox: -30, oz: 10 }),
  C('gourd_pit', 'alley_tower', 'stone', 36, 9, 'chest', { ox: 24, oz: 40 }),
];

fs.writeFileSync(OUT, JSON.stringify({ npcs: NPCS, quests: QUESTS, enemies: ENEMIES, bosses: BOSSES, items: ITEMS, shops: SHOPS, courses: COURSES }));
console.log('content written:', Object.keys(NPCS).length, 'npcs,', Object.keys(QUESTS).length, 'quests,', COURSES.length, 'courses');
