// Uso: npm run inspect -- <video>
// Imprime la transcripcion con tiempos ORIGINALES por tramo conservado y las zonas cortadas.
// Los tiempos de edit.json se eligen de aqui.
import {formatInspect} from '../src/lib/inspect';
import {formatOf, layoutFor} from '../src/lib/format';
import {loadTranscriptAndKeeps, resolveVideo, videoFrame} from './common';

const {name, video} = resolveVideo(process.argv[2], 'npm run inspect -- <video>');
const {transcript, keeps} = loadTranscriptAndKeeps(name);
console.log(`# ${name} (tiempos del video original; usalos tal cual en edit.json)\n`);
// Formato del video normalizado: decide las posiciones (label, emoji) y el estilo de la edicion
const frame = videoFrame(video);
if (frame) {
  const L = layoutFor(frame.width, frame.height);
  const g = L.guide;
  console.log(
    formatOf(frame.width, frame.height) === 'landscape'
      ? `# FORMATO: 16:9 HORIZONTAL ${frame.width}x${frame.height} (ver "Video horizontal 16:9" en video-base). Guia: label y=${g.labelY} x=${g.labelXs.join('|')}; emoji y=${g.emojiY} x=${g.emojiXs.join('|')} size=${g.emojiSize}; subtitulos abajo, titulo arriba.`
      : `# FORMATO: 9:16 VERTICAL ${frame.width}x${frame.height}. Guia: label y=${g.labelY} x=${g.labelXs.join('|')}; emoji y=${g.emojiY} x=${g.emojiXs.join('|')} size=${g.emojiSize}.`,
  );
}
console.log();
console.log(formatInspect(transcript, keeps));
