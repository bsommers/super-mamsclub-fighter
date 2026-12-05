// Arcade ending cards (original text), one per roster id, shown after beating Kujo. Unknown ids get the generic card.
export const ENDINGS = {
  ned: ['The Executive Membership card is laminated, embossed and slightly warm from the printer.',
    'Ned pins it above the pharmacy counter, right next to the sign that says PLEASE WAIT TO BE CALLED. Then he goes back to counting pills, five at a time, forever.'],
  pete: ['Pete is now an Executive Member. He celebrates by riding Perring Parkway end to end with the card in his teeth.',
    'Security asks him to leave the bulk-cheese aisle. He considers this a second victory.'],
  'super-colby': ['Super Colby spends the prize money on a new cape, then a second cape in case the first one gets jealous.',
    'He lands on the Mams Club sign every night at closing, just to make sure the letters are all still there.'],
  'lady-melanie': ['Lady Melanie reorganises the Executive Lounge by vitamin, then by colour, then by vibe.',
    'Her purse now holds a membership card, a sewing kit and roughly forty pill bottles. Nobody asks.'],
  'dumb-bunny': ['Dumb Bunny does not fully understand that the tournament is over and keeps fighting the free-sample table.',
    'The table loses. The membership card is later found inside a family-size box of crackers.'],
  fatniss: ['Fatniss hangs her bow over the tire-shop door and declares the parking lot a protected hunting ground.',
    'The shopping carts have never been better organised. They are afraid of her, and they should be.'],
  'toilet-hat': ['Toilet Hat accepts the trophy with a deep bow, which is a risky move for someone with his hat.',
    'He uses the Executive Membership exclusively for the restroom key. He says it is about the principle.'],
  'fencing-ferret': ['The Fencing Ferret salutes every opponent, then every cashier, then every display of folding chairs.',
    'He opens a fencing school in the food court. Classes are free with any hot-dog combo.'],
  cujo: ['Cujo drags his brother out of the rafters by the cape and sits on him until he apologises to the regional manager.',
    'The brothers now share the Executive Membership. Mostly they share it by arguing over it.'],
  'tripper-dipper': ['Tripper Dipper charges up, dashes across the warehouse floor and gets the last free sample of the night.',
    'The ring on his chest glows a little brighter. He says that means the store is safe. It might just mean he ate the sample.'],
  jesse: ['Jesse drifts through the empty warehouse after closing, purring loudly enough to rattle the freezer doors.',
    'The night crew leaves a saucer of milk by the loading docks. In the morning it is gone, and so are three rotisserie chickens.'],
  kujo: ['Kujo tears up the bracket he rigged and declares himself Executive Member of Everything.',
    'The regional manager quietly revokes it the next morning. Kujo is already planning next year.'],
};
export const GENERIC_ENDING = ['A new champion of the Mams Club Members\' Tournament!', 'The Executive Membership card shines under the warehouse lights. See you next season.'];
export const endingFor = (id) => ENDINGS[id] ?? GENERIC_ENDING;

export const CREDITS = [
  ['SUPER MAMS CLUB FIGHTER', ''],
  ['A Mams Club production', ''],
  ['Game design & code', 'the game-factory swarm'],
  ['Simulation', 'sim'],
  ['3D view, poses & stages', 'view'],
  ['Models', 'assets (from the Mams Club character library)'],
  ['Shell, UI, input & audio', 'shell'],
  ['Engine', 'three.js r187'],
  ['Music & sound', '100% procedural WebAudio'],
  ['Special thanks', 'every Mams Club member who waited at the pharmacy counter'],
  ['', 'Mams Club is a fictional store. No warehouse was harmed.'],
];
