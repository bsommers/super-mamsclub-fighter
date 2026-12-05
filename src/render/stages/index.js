// Stage registry: id -> builder module (ARCHITECTURE §4.7). Each builder returns
// { group, background, fog:{color, near, far}, rig (lights: setDim), crowd (cheer/update), update(dt, t) }.
export const STAGE_IDS = Object.freeze(['pharmacy-counter', 'loading-docks', 'tire-shop', 'food-court', 'christmas-trees', 'rafters-rooftop']);

const LOADERS = {
  'pharmacy-counter': () => import('./pharmacy-counter.js'),
  'loading-docks': () => import('./loading-docks.js'),
  'tire-shop': () => import('./tire-shop.js'),
  'food-court': () => import('./food-court.js'),
  'christmas-trees': () => import('./christmas-trees.js'),
  'rafters-rooftop': () => import('./rafters-rooftop.js'),
};

/** Build a stage by id (unknown -> pharmacy-counter). opts: { quality, halfWidth }. */
export async function buildStage(id, opts = {}) {
  const mod = await (LOADERS[id] || LOADERS['pharmacy-counter'])();
  const st = mod.build(opts);
  st.id = LOADERS[id] ? id : 'pharmacy-counter';
  return st;
}
