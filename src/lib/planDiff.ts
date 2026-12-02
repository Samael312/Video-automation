import type {EditPlan, Overlay, Scene} from './plan';
import type {Block} from './motion';

/** Un cambio entre dos versiones del plan. `span`: tramo (segundos del video ORIGINAL) donde se nota; sin el, afecta a todo el video. */
export type PlanChange = {area: string; text: string; span?: {start: number; end: number}};
export type PlanDiff = {changes: PlanChange[]; /** true si algun cambio afecta a todo el video (estilo, zoom, musica...): el preview debe ser completo */ global: boolean};

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const t1 = (n: number) => (Math.round(n * 10) / 10).toString();
const rng = (s: number, e: number) => `${t1(s)}–${t1(e)} s`;
const q = (s: unknown) => `«${String(s)}»`;

// ---------- descripcion legible de cada elemento ----------
const dOverlay = (o: Overlay): string => {
  const w = rng(o.start, o.end);
  switch (o.kind) {
    case 'label': return `label ${q(o.text)} (${w})`;
    case 'emoji': return `emoji ${o.file} (${w})`;
    case 'item': return `ítem ${o.n} ${q(o.text)} (${w})`;
    case 'chat': return `chat de ${o.messages.length} mensajes (${w})`;
    case 'fx': return `animación ${o.component} (${w})`;
  }
};
const dScene = (s: Scene): string => {
  const key = ['word', 'a', 'wrong', 'sentence', 'question', 'before', 'left', 'phrase', 'component'].map((k) => s.data?.[k]).find((v) => typeof v === 'string');
  return `escena ${s.type}${key ? ` ${q(key)}` : ''} (${rng(s.start, s.end)})`;
};
const dBlock = (b: Block): string => `bloque de motion (${rng(b.start, b.end)}, ${b.beats.length} beats: ${b.beats.map((x) => x.layout).join(' ')})`;
const dSfx = (s: {at: number; name: string}): string => `sonido ${s.name} en ${t1(s.at)} s`;

type Item<T> = {x: T; kind: string; start: number; end: number; desc: string};

/**
 * Compara dos listas de elementos con tiempo. Lo igual se ignora; lo que sobra a cada lado se empareja (mismo tipo y
 * empiezan a menos de 2 s) como "modificado", y el resto queda como "añadido" o "quitado".
 */
const diffList = <T>(area: string, a: Item<T>[], b: Item<T>[]): PlanChange[] => {
  const out: PlanChange[] = [];
  const left = [...a];
  const right: Item<T>[] = [];
  for (const y of b) {
    const i = left.findIndex((x) => same(x.x, y.x));
    if (i >= 0) left.splice(i, 1);
    else right.push(y);
  }
  for (const y of right) {
    const i = left.findIndex((x) => x.kind === y.kind && Math.abs(x.start - y.start) < 2);
    if (i >= 0) {
      const x = left.splice(i, 1)[0];
      out.push({area, text: `${area} modificado: ${x.desc} → ${y.desc}`, span: {start: Math.min(x.start, y.start), end: Math.max(x.end, y.end)}});
    } else out.push({area, text: `${area} añadido: ${y.desc}`, span: {start: y.start, end: y.end}});
  }
  for (const x of left) out.push({area, text: `${area} quitado: ${x.desc}`, span: {start: x.start, end: x.end}});
  return out;
};

const GLOBAL_KEYS: (keyof EditPlan)[] = ['style', 'strategy', 'cutFx', 'autoSfx', 'music'];

/** Diferencias entre el plan anterior y el nuevo, en lenguaje de la profe. Nunca lanza con planes incompletos. */
export const diffPlans = (prev: EditPlan, next: EditPlan): PlanDiff => {
  const changes: PlanChange[] = [];
  const add = (area: string, text: string, span?: {start: number; end: number}) => changes.push({area, text, span});

  for (const k of GLOBAL_KEYS) {
    if (!same(prev[k], next[k])) add(String(k), `${k}: ${JSON.stringify(prev[k] ?? null)} → ${JSON.stringify(next[k] ?? null)}`);
  }
  if (!same(prev.zoom, next.zoom)) add('zoom', `zoom: ${JSON.stringify(prev.zoom)} → ${JSON.stringify(next.zoom)}`);

  // subtitulos: la configuracion afecta a todo; las lineas traducidas, solo a su tramo
  const {lines: pl, ...pc} = prev.captions ?? ({} as EditPlan['captions']);
  const {lines: nl, ...nc} = next.captions ?? ({} as EditPlan['captions']);
  if (!same(pc, nc)) add('subtítulos', `subtítulos: ${JSON.stringify(pc)} → ${JSON.stringify(nc)}`);
  if (!same(pl, nl)) {
    const toItems = (ls?: {start: number; end: number; text: string}[]): Item<unknown>[] => (ls ?? []).map((l) => ({x: l, kind: 'linea', start: l.start, end: l.end, desc: `${q(l.text)} (${rng(l.start, l.end)})`}));
    changes.push(...diffList('línea de subtítulo', toItems(pl), toItems(nl)));
  }

  const span2 = (x?: {start: number; end: number}) => (x ? {start: x.start, end: x.end} : undefined);
  if (!same(prev.title, next.title)) add('título', prev.title && next.title ? `título: ${q(`${prev.title.line1} / ${prev.title.line2}`)} → ${q(`${next.title.line1} / ${next.title.line2}`)}` : next.title ? `título añadido: ${q(`${next.title.line1} / ${next.title.line2}`)}` : 'título quitado', span2(next.title ?? prev.title));
  if (!same(prev.hook, next.hook)) add('gancho', prev.hook && next.hook ? `gancho: ${q(prev.hook.text)} → ${q(next.hook.text)}` : next.hook ? `gancho añadido: ${q(next.hook.text)}` : 'gancho quitado', {start: 0, end: (next.hook ?? prev.hook)?.end ?? 2});
  if (!same(prev.end, next.end)) add('cierre', prev.end && next.end ? `cierre: ${q(`${prev.end.line1} / ${prev.end.line2}`)} → ${q(`${next.end.line1} / ${next.end.line2}`)}` : next.end ? 'cierre añadido' : 'cierre quitado', {start: (next.end ?? prev.end)!.start, end: (next.end ?? prev.end)!.start + 2});

  const ov = (p: EditPlan): Item<Overlay>[] => (p.overlays ?? []).map((o) => ({x: o, kind: o.kind, start: o.start, end: o.end, desc: dOverlay(o)}));
  const sc = (p: EditPlan): Item<Scene>[] => (p.scenes ?? []).map((s) => ({x: s, kind: s.type, start: s.start, end: s.end, desc: dScene(s)}));
  const bl = (p: EditPlan): Item<Block>[] => (p.motion?.blocks ?? []).map((b) => ({x: b, kind: 'bloque', start: b.start, end: b.end, desc: dBlock(b)}));
  const sf = (p: EditPlan): Item<{at: number; name: string}>[] => (p.sfx ?? []).map((s) => ({x: s, kind: 'sonido', start: s.at, end: s.at + 0.5, desc: dSfx(s)}));
  changes.push(...diffList('overlay', ov(prev), ov(next)), ...diffList('escena', sc(prev), sc(next)), ...diffList('bloque', bl(prev), bl(next)), ...diffList('sonido', sf(prev), sf(next)));

  return {changes, global: changes.some((c) => !c.span)};
};

/** Resumen en lineas para mostrar a la profe / a Claude. */
export const formatDiff = (d: PlanDiff): string =>
  d.changes.length ? d.changes.map((c) => `- ${c.text}${c.span ? '' : '  [afecta a todo el video]'}`).join('\n') : 'Sin cambios en el plan.';
