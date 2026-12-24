import * as mods from './units.js';
export const units = Object.values(mods).sort((a, b) => a.n - b.n);
export const all = units.flatMap((u) => u.formulas.map((f) => Object.assign(f, { unit: u })));
// A second proof of the same formula has its own steps and address, and shares everything else.
export const variants = all.filter((f) => f.alt).map((f) => {
  const v = { ...f, ...f.alt, alt: undefined, parent: f };
  f.methods = v.methods = [[f.slug, f.method], [v.slug, v.method]];
  return v;
});
export const bySlug = new Map([...all, ...variants].map((f) => [f.slug, f]));
