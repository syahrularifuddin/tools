// Re-encode in the browser: play the video into a canvas (crop, rotate, mirror, scale), take its sound
// through Web Audio (never to the speakers), and record both with MediaRecorder. Runs in real time ÷ speed.
// Loaded with import() when the user presses the button.
import { makeCanvas } from '../../lib/files';
import { openVideo, release, seek } from '../video-inspector/video';
import { drawMatrix, type Plan, type Rotation } from './logic';

type FrameCb = (now: number, m: { mediaTime: number }) => void;
type V = HTMLVideoElement & { requestVideoFrameCallback?: (cb: FrameCb) => number; preservesPitch?: boolean };

export interface Job { plan: Plan; rotate: Rotation; flipH: boolean; flipV: boolean; mime: string; withAudio: boolean }

export async function reencode(file: Blob, job: Job, onProgress: (fraction: number) => void, signal: AbortSignal): Promise<Blob> {
  const { plan: p } = job;
  const v = (await openVideo(file)) as V;
  const { canvas, ctx } = makeCanvas(p.outW, p.outH);
  const { m, dw, dh } = drawMatrix(p.outW, p.outH, job.rotate, job.flipH, job.flipV);
  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, p.outW, p.outH);
    ctx.setTransform(...m);
    ctx.drawImage(v, p.crop.x, p.crop.y, p.crop.w, p.crop.h, -dw / 2, -dh / 2, dw, dh);
  };
  const stream = canvas.captureStream();
  let ac: AudioContext | null = null;
  let timer = 0;
  try {
    // Cancelling (or opening another file) during setup must stop here, before anything records.
    signal.throwIfAborted();
    if (job.withAudio && !p.mute) {
      ac = new AudioContext();
      const dest = ac.createMediaStreamDestination();
      ac.createMediaElementSource(v).connect(dest); // the graph never reaches the speakers
      v.muted = false;
      await ac.resume();
      signal.throwIfAborted();
      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    }
    v.playbackRate = p.speed;
    v.preservesPitch = true;
    await seek(v, p.start);
    signal.throwIfAborted();
    draw();

    const rec = new MediaRecorder(stream, { mimeType: job.mime, videoBitsPerSecond: p.video, ...(p.audio ? { audioBitsPerSecond: p.audio } : {}) });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>((res) => (rec.onstop = () => res()));

    await new Promise<void>((resolve, reject) => {
      let finished = false, last = performance.now(), lastT = -1;
      const finish = (err?: Error) => {
        if (finished) return;
        finished = true;
        clearInterval(timer);
        v.pause();
        signal.removeEventListener('abort', onAbort);
        if (rec.state !== 'inactive') rec.stop();
        if (err) reject(err); else resolve();
      };
      const onAbort = () => finish(new DOMException('Cancelled', 'AbortError'));
      signal.addEventListener('abort', onAbort);
      const tick = (t: number) => {
        if (finished) return;
        if (t >= p.end - 1e-3 || v.ended) { onProgress(1); finish(); return; }
        draw();
        onProgress(Math.max(0, Math.min(1, (t - p.start) / (p.end - p.start))));
      };
      if (v.requestVideoFrameCallback) {
        const cb: FrameCb = (_n, meta) => { tick(meta.mediaTime); if (!finished) v.requestVideoFrameCallback!(cb); };
        v.requestVideoFrameCallback(cb);
      }
      // Watchdog (and fallback drawing for browsers without requestVideoFrameCallback).
      timer = window.setInterval(() => {
        const t = v.currentTime;
        if (!v.requestVideoFrameCallback || t >= p.end - 1e-3 || v.ended) tick(t);
        if (t !== lastT) { lastT = t; last = performance.now(); }
        else if (performance.now() - last > 15_000) finish(new Error('Playback stalled. Keep this tab in front while it works, or try a smaller file.'));
      }, 1000 / 30);
      v.addEventListener('ended', () => tick(p.end), { once: true });
      rec.start(1000);
      v.play().catch(() => finish(new Error('The video could not be played for re-encoding.')));
    });
    await stopped;
    return new Blob(chunks, { type: job.mime.split(';')[0] });
  } finally {
    clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    ac?.close().catch(() => {});
    release(v);
    canvas.width = 0;
  }
}
