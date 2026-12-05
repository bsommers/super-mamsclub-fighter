// Stages (ARCHITECTURE.md §4.7). The sim only needs halfWidth (walls at x = ±halfWidth, cm) and maxGap; the view builds the
// scenery from the id (src/render/stages/<id>.js).
export const DEFAULT_MAX_GAP = 520;
export const STAGES = Object.freeze([
  { id: 'pharmacy-counter', name: 'The Pharmacy Counter', halfWidth: 640, blurb: 'Take a number. Then take a punch.' },
  { id: 'loading-docks', name: 'Loading Docks', halfWidth: 760, blurb: 'Mind the forklifts and the rat who owns them.' },
  { id: 'tire-shop', name: 'Tire Center', halfWidth: 700, blurb: 'Free rotation with every beatdown.' },
  { id: 'food-court', name: 'Food Court', halfWidth: 720, blurb: 'Hot dog and a soda, one dollar fifty, one round three.' },
  { id: 'christmas-trees', name: 'Christmas Tree Aisle', halfWidth: 680, blurb: 'Seasonal from August. Haunted since forever.' },
  { id: 'rafters-rooftop', name: 'The Rafters', halfWidth: 700, blurb: 'Forty feet above the bulk paper towels.' },
].map((s) => Object.freeze({ maxGap: DEFAULT_MAX_GAP, ...s })));
export const STAGE_IDS = Object.freeze(STAGES.map((s) => s.id));
export function getStage(id) {
  const s = STAGES.find((x) => x.id === id);
  if (!s) throw new Error(`unknown stage "${id}" (have: ${STAGE_IDS.join(', ')})`);
  return s;
}
