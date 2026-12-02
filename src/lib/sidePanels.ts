import {PANEL_SHIFT} from './format';

/** Lado del panel en horizontal: `full` = pantalla completa (tapa a la profe; solo si ella no se ve o no importa). */
export type PanelSide = 'left' | 'right' | 'full';
export const PANEL_SIDES: readonly PanelSide[] = ['left', 'right', 'full'];

/** Frames que dura el desplazamiento de la profe al abrir/cerrar un panel (igual que la entrada del panel). */
export const SHIFT_FRAMES = 8;

export type PanelSpan = {from: number; duration: number; side?: PanelSide};

/**
 * Lado de cada panel: el que pide el plan, o alternando derecha/izquierda segun el orden en el tiempo
 * (la profe va de un lado a otro; asi ninguna escena repite lado y el plano respira).
 * Devuelve los lados en el MISMO orden que `spans` (que puede venir desordenado o con nulos).
 */
export const assignSides = (spans: (PanelSpan | null)[]): (PanelSide | null)[] => {
  const order = spans.map((s, i) => ({s, i})).filter((x): x is {s: PanelSpan; i: number} => x.s !== null).sort((a, b) => a.s.from - b.s.from);
  const out: (PanelSide | null)[] = spans.map(() => null);
  let next: 'left' | 'right' = 'right';
  for (const {s, i} of order) {
    if (s.side) {
      out[i] = s.side;
      if (s.side !== 'full') next = s.side === 'right' ? 'left' : 'right';
    } else {
      out[i] = next;
      next = next === 'right' ? 'left' : 'right';
    }
  }
  return out;
};

const ease = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
};

/**
 * Desplazamiento horizontal (px) del video en el frame `frame`: lleva a la profe al lado libre mientras hay un panel.
 * Panel a la derecha -> video a la izquierda (negativo). Entra y sale suave; `full` no mueve nada.
 */
export const videoShift = (frame: number, spans: {from: number; duration: number; side: PanelSide | null}[], shift = PANEL_SHIFT): number => {
  let best = 0;
  for (const s of spans) {
    if (!s.side || s.side === 'full' || s.duration <= 0) continue;
    const inP = ease((frame - s.from) / SHIFT_FRAMES);
    const outP = ease((s.from + s.duration - frame) / SHIFT_FRAMES);
    const k = Math.min(inP, outP);
    const px = (s.side === 'right' ? -shift : shift) * k;
    if (Math.abs(px) > Math.abs(best)) best = px;
  }
  return best;
};
