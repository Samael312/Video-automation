// Uso: npm run plan-diff -- <video> [--snapshot] [--json]
// Compara public/<N>.edit.json con la copia anterior public/<N>.edit.prev.json y dice QUE cambio (para pedir cambios sin rehacer todo).
// --snapshot: guarda el plan actual como copia anterior (hazlo ANTES de aplicar los cambios que pide el usuario).
import fs from 'node:fs';
import path from 'node:path';
import {diffPlans, formatDiff} from '../src/lib/planDiff';
import type {EditPlan} from '../src/lib/plan';
import {PUBLIC, resolveVideo} from './common';

const args = process.argv.slice(2);
const {name} = resolveVideo(args.find((a) => !a.startsWith('--')), 'npm run plan-diff -- <video> [--snapshot] [--json]');
const cur = path.join(PUBLIC, `${name}.edit.json`);
const prev = path.join(PUBLIC, `${name}.edit.prev.json`);

if (!fs.existsSync(cur)) {
  console.error(`ERROR: no existe public/${name}.edit.json`);
  process.exit(1);
}
if (args.includes('--snapshot')) {
  fs.copyFileSync(cur, prev);
  console.log(`Copia guardada: public/${name}.edit.prev.json (ahora aplica SOLO los cambios pedidos con Edit y corre: npm run plan-diff -- ${name})`);
  process.exit(0);
}
if (!fs.existsSync(prev)) {
  console.error(`No hay copia anterior (public/${name}.edit.prev.json): corre antes npm run plan-diff -- ${name} --snapshot`);
  process.exit(1);
}
try {
  const d = diffPlans(JSON.parse(fs.readFileSync(prev, 'utf8')) as EditPlan, JSON.parse(fs.readFileSync(cur, 'utf8')) as EditPlan);
  console.log(args.includes('--json') ? JSON.stringify(d, null, 2) : `CAMBIOS RESPECTO A LA VERSION ANTERIOR (${d.changes.length}):\n${formatDiff(d)}`);
} catch (e) {
  console.error(`ERROR comparando los planes: ${(e as Error).message}`);
  process.exit(1);
}
