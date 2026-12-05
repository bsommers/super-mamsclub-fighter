// Tiny DOM helper shared by the shell's screens.
export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else if (k === 'role' || k.startsWith('aria-') || k.startsWith('data-')) n.setAttribute(k, v);
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else n[k] = v;
  }
  n.append(...kids.flat().filter((x) => x != null && x !== false));
  return n;
}
/** Visible focusable buttons inside root, in DOM order. */
export const focusables = (root) => [...root.querySelectorAll('button:not([disabled]), input, [tabindex="0"]')].filter((b) => b.offsetParent !== null || b === document.activeElement);

/** Gamepad / key menu navigation for a plain button list: up/down(left/right) move focus, confirm clicks. */
export function navigateFocus(root, action) {
  const items = focusables(root);
  if (!items.length) return false;
  const i = items.indexOf(document.activeElement);
  if (action === 'confirm') { (items[i] ?? items[0]).click(); return true; }
  const step = action === 'down' || action === 'right' ? 1 : action === 'up' || action === 'left' ? -1 : 0;
  if (!step) return false;
  if (action === 'left' || action === 'right') {
    const cur = items[i];
    if (cur?.type === 'range') { cur.value = Number(cur.value) + step * 5; cur.dispatchEvent(new Event('input', { bubbles: true })); return true; }
  }
  items[i < 0 ? 0 : (i + step + items.length) % items.length].focus();
  return true;
}
