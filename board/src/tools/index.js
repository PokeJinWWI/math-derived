// The list of courses, topics and teaching tools. Only topics with a finished tool are listed, so no switch is ever dead.
// To add a tool: write its file in this folder, give it an entry in TOOLS, and name it under a topic.
import * as end from './endBehavior.js';
import * as ssa from './ambiguous.js';
import * as unit from './unitCircle.js';
import * as conic from './conics.js';
import * as polar from './polar.js';
import * as graphs from './graphs.js';
import * as flat from './shapes2d.js';
import { line, readLine } from './numberLine.js';
import { readCurve as curve } from './polar.js';

const own = (m, more) => ({ at: (c) => c.t, move: (c, t) => ({ t }), stops: () => [], dims: () => ({}), start: m.start, draw: m.draw, tip: m.tip, swing: m.swing, ...more });
/**
 * graph: works on a graph. Otherwise the tool has a picture of its own.
 * time: seconds for the whole motion. stops(card): moments to pause at for a beat. quiet: it has no answer to show.
 */
export const TOOLS = {
  end: { name: 'End behavior', icon: 'ends', graph: true, time: 5, slide: 'zoom out', at: (c) => c.end.t, move: end.move, stops: () => [], dims: () => ({}) },
  ssa: { name: 'Ambiguous triangle', icon: 'swing', time: 5, slide: 'swing', ...own(ssa, { stops: ssa.landings, dims: () => ssa.DIMS, cases: ssa.cases, caseOf: ssa.caseOf, catches: ssa.catches, follow: ssa.follow }), toggles: { dims: ['dims', 'Measurements', true] } },
  unit: { name: 'Unit circle', icon: 'unit', time: 10, slide: 'angle', ...own(unit), toggles: { sin: ['sine', 'Sine', true], cos: ['cosine', 'Cosine', false] } },
  conic: { name: 'Building conics', icon: 'conic', time: 8, slide: 'point', ...own(conic, { dims: conic.dims, fix: conic.fix }), kinds: conic.KINDS },
  region: { name: 'Spin a region', icon: 'region', graph: true },
  ...Object.fromEntries([...Object.values(polar), ...Object.values(graphs), ...Object.values(flat), line].filter((t) => t?.id).map((t) => [t.id, t])),
};
/** Spinning on a graph. It isn't in any list: its buttons are in the bar of a graph that has something to spin. */
export const SPIN = { name: 'Spin', icon: 'spin', time: 4.5, slide: 'spin', quiet: true, at: (c) => c.rev.t, move: (c, t) => ({ rev: { ...c.rev, t } }), stops: () => [], dims: () => ({}) };
export const COURSES = {
  precalc: { name: 'Precalculus', topics: {
    functions: { name: 'Functions', tools: ['transform', 'inverse', 'numline'] },
    poly: { name: 'Polynomial and rational', tools: ['end', 'zeros', 'rational'] },
    exponential: { name: 'Exponential and log', tools: ['compound', 'loginv'] },
    trig: { name: 'Trigonometry', tools: ['unit', 'waves'] },
    identities: { name: 'Trig identities', tools: ['anglesum'] },
    triangles: { name: 'Triangles', tools: ['ssa', 'cosines'] },
    vectors: { name: 'Vectors and matrices', tools: ['vectors', 'dot', 'matrix'] },
    polar: { name: 'Polar and complex', tools: ['polarpt', 'polar', 'roots'] },
    conics: { name: 'Conics', tools: ['conic'] },
    parametric: { name: 'Parametric', tools: ['param'] },
    limits: { name: 'Sequences and limits', tools: ['series', 'limit', 'tangent'] },
    solids: { name: 'Solids by spinning', tools: ['region'] },
  } },
};
/** The tools that are switched on. picked: { course, topics: [ids] } */
export const active = (picked) => topicsOn(picked).flatMap((t) => t.tools);
/** The topics that are switched on, in the course's order. */
export function topicsOn(picked) { const all = Object.hasOwn(COURSES, picked?.course || '') ? COURSES[picked.course].topics : {}; return Object.keys(all).filter((k) => picked.topics?.includes(k)).map((k) => all[k]); }
/** The tool a card is showing now, if any. */
export const toolOf = (c) => (c?.type === 'tool' ? TOOLS[c.tool] : c?.rev ? SPIN : c?.end ? TOOLS.end : null);
/** Rebuilds a tool's card from a file, or null when it isn't one. num(v, lo, hi, otherwise) checks a number. */
export function cleanTool(c, num) {
  const T = Object.hasOwn(TOOLS, c.tool) ? TOOLS[c.tool] : null; if (!T?.start) return null;
  const own = T.typed && typeof c.eq === 'string' && c.eq.length <= 200, kind = T.kinds ? (Object.hasOwn(T.kinds, c.kind) || (own && c.kind === 'own') ? c.kind : Object.keys(T.kinds)[0]) : undefined;
  const q = kind === 'own' ? { type: 'tool', tool: c.tool, kind, eq: c.eq } : T.start(kind), out = { type: 'tool', tool: c.tool, ...(kind && { kind }), ...(q.eq && { eq: q.eq }) }, dims = T.dims(out);
  out.dims = Object.fromEntries(Object.entries(dims).map(([k, [, d, lo, hi]]) => [k, num(c.dims?.[k], lo, hi, d)])); if ('n' in out.dims) out.dims.n = Math.round(out.dims.n); out.t = num(c.t, 0, 1, 0);
  if (T.fix) out.dims = T.fix(out, Object.keys(out.dims)[0]); return out;
}
/** A typed line that becomes a tool: a polar or parametric curve, or a set on a number line. */
export const readCurve = (text) => readLine(text) || curve(text);
