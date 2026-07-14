import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const motionRoot = path.resolve(here, '..');
const landingRoot = path.resolve(motionRoot, '../..');
const framesDir = path.join(motionRoot, 'out/frames');
const audioWav = path.join(motionRoot, 'out/hawthorne-ambient.wav');
const audioM4a = path.join(motionRoot, 'public/audio/hawthorne-ambient.m4a');
const publicDir = path.join(landingRoot, 'public/hawthorne');
const mp4Output = path.join(publicDir, 'hawthorne-motion-720.mp4');
const webmOutput = path.join(publicDir, 'hawthorne-motion-720.webm');
const posterOutput = path.join(publicDir, 'hawthorne-motion-poster.webp');
const captureReportPath = path.join(motionRoot, 'out/capture-report.json');
const fps = 30;
const captureFps = 15;
const durationSeconds = 30;
const totalCaptureFrames = captureFps * durationSeconds;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', ...options });
  if (result.status !== 0) throw new Error(`${command} failed:\n${result.stderr || result.stdout}`);
  return result.stdout;
}

function hash(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function writeAscii(buffer, offset, value) {
  buffer.write(value, offset, 'ascii');
}

function synthesizeOriginalAudio() {
  const sampleRate = 48_000;
  const channels = 2;
  const samples = sampleRate * durationSeconds;
  const bytesPerSample = 2;
  const headerSize = 44;
  const dataSize = samples * channels * bytesPerSample;
  const wav = Buffer.alloc(headerSize + dataSize);
  writeAscii(wav, 0, 'RIFF');
  wav.writeUInt32LE(36 + dataSize, 4);
  writeAscii(wav, 8, 'WAVE');
  writeAscii(wav, 12, 'fmt ');
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(channels, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * channels * bytesPerSample, 28);
  wav.writeUInt16LE(channels * bytesPerSample, 32);
  wav.writeUInt16LE(16, 34);
  writeAscii(wav, 36, 'data');
  wav.writeUInt32LE(dataSize, 40);

  const chords = [
    [130.81, 164.81, 196.00, 246.94],
    [146.83, 174.61, 220.00, 293.66],
    [110.00, 146.83, 174.61, 220.00],
    [123.47, 155.56, 196.00, 233.08],
  ];
  const cuts = [0.35, 3, 8, 12, 17, 24, 27, 29.45];
  const beatSeconds = 60 / 92;
  let peak = 0;
  const left = new Float32Array(samples);
  const right = new Float32Array(samples);

  for (let index = 0; index < samples; index += 1) {
    const time = index / sampleRate;
    const chordIndex = Math.floor(time / 7.5) % chords.length;
    const chord = chords[chordIndex];
    const localChord = time % 7.5;
    const chordEnvelope = Math.min(1, localChord / 1.4) * Math.min(1, (7.5 - localChord) / 1.2);
    let padL = 0;
    let padR = 0;
    chord.forEach((frequency, noteIndex) => {
      const level = 0.032 / (1 + noteIndex * 0.42);
      padL += level * Math.sin(2 * Math.PI * frequency * time + noteIndex * 0.31);
      padL += level * 0.22 * Math.sin(2 * Math.PI * frequency * 2 * time + noteIndex * 0.12);
      padR += level * Math.sin(2 * Math.PI * frequency * 1.0028 * time + noteIndex * 0.71);
      padR += level * 0.2 * Math.sin(2 * Math.PI * frequency * 1.997 * time + noteIndex * 0.23);
    });
    padL *= chordEnvelope * (0.82 + 0.18 * Math.sin(2 * Math.PI * 0.08 * time));
    padR *= chordEnvelope * (0.82 + 0.18 * Math.sin(2 * Math.PI * 0.071 * time + 1.4));

    const beatPhase = time % beatSeconds;
    const pulseEnvelope = Math.exp(-beatPhase * 8.5);
    const pulse = 0.038 * pulseEnvelope * Math.sin(2 * Math.PI * (72 - beatPhase * 18) * beatPhase);
    const tickEnvelope = Math.exp(-beatPhase * 22);
    const tick = 0.012 * tickEnvelope * (Math.sin(2 * Math.PI * 540 * beatPhase) + 0.35 * Math.sin(2 * Math.PI * 1080 * beatPhase));

    let chimeL = 0;
    let chimeR = 0;
    for (let cutIndex = 0; cutIndex < cuts.length; cutIndex += 1) {
      const elapsed = time - cuts[cutIndex];
      if (elapsed >= 0 && elapsed < 2.1) {
        const envelope = Math.exp(-elapsed * 2.4) * Math.min(1, elapsed * 55);
        const frequency = [659.25, 783.99, 880, 987.77][cutIndex % 4];
        const body = Math.sin(2 * Math.PI * frequency * elapsed)
          + 0.28 * Math.sin(2 * Math.PI * frequency * 2.01 * elapsed)
          + 0.12 * Math.sin(2 * Math.PI * frequency * 3.98 * elapsed);
        chimeL += 0.025 * envelope * body * (cutIndex % 2 ? 0.72 : 1);
        chimeR += 0.025 * envelope * body * (cutIndex % 2 ? 1 : 0.72);
      }
    }

    const globalFade = Math.min(1, time / 0.9, (durationSeconds - time) / 1.1);
    left[index] = globalFade * (padL + pulse + tick * 0.85 + chimeL);
    right[index] = globalFade * (padR + pulse * 0.9 + tick + chimeR);
    peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
  }

  const gain = 0.72 / Math.max(0.001, peak);
  let offset = headerSize;
  for (let index = 0; index < samples; index += 1) {
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[index] * gain)) * 32767), offset);
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[index] * gain)) * 32767), offset + 2);
    offset += 4;
  }
  return wav;
}

async function renderFrames() {
  await rm(framesDir, { recursive: true, force: true });
  await mkdir(framesDir, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'pt-BR' });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(pathToFileURL(path.join(motionRoot, 'src/render.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
  if (errors.length) throw new Error(`Motion renderer errors: ${errors.join(' | ')}`);

  for (let captureFrame = 0; captureFrame < totalCaptureFrames; captureFrame += 1) {
    const sourceFrame = captureFrame * (fps / captureFps);
    await page.evaluate((frame) => window.renderFrame(frame), sourceFrame);
    await page.screenshot({
      path: path.join(framesDir, `frame-${String(captureFrame).padStart(4, '0')}.jpg`),
      type: 'jpeg',
      quality: 94,
      animations: 'disabled',
    });
  }
  await browser.close();
}

await mkdir(path.join(motionRoot, 'out'), { recursive: true });
await mkdir(path.dirname(audioM4a), { recursive: true });
await mkdir(publicDir, { recursive: true });
await writeFile(audioWav, synthesizeOriginalAudio());
await renderFrames();

run('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-framerate', String(captureFps), '-i', path.join(framesDir, 'frame-%04d.jpg'),
  '-i', audioWav, '-t', String(durationSeconds),
  '-vf', `fps=${fps},format=yuv420p`,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-profile:v', 'high', '-level', '4.0',
  '-c:a', 'aac', '-b:a', '144k', '-af', 'loudnorm=I=-18:TP=-1.5:LRA=7',
  '-movflags', '+faststart', mp4Output,
]);

run('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-framerate', String(captureFps), '-i', path.join(framesDir, 'frame-%04d.jpg'),
  '-i', audioWav, '-t', String(durationSeconds),
  '-vf', `fps=${fps},format=yuv420p`,
  '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-deadline', 'good', '-cpu-used', '3', '-row-mt', '1', '-tile-columns', '2',
  '-c:a', 'libopus', '-b:a', '96k', '-af', 'loudnorm=I=-18:TP=-1.5:LRA=7', webmOutput,
]);

run('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', audioWav,
  '-c:a', 'aac', '-b:a', '144k', '-af', 'loudnorm=I=-18:TP=-1.5:LRA=7', audioM4a,
]);

const posterSource = path.join(framesDir, 'frame-0434.jpg');
run('cwebp', ['-quiet', '-q', '86', '-m', '6', '-mt', posterSource, '-o', posterOutput]);

const captureReport = JSON.parse(await readFile(captureReportPath, 'utf8'));
const files = {};
for (const [id, file] of Object.entries({
  poster: posterOutput,
  mp4: mp4Output,
  webm: webmOutput,
  audio_master: audioM4a,
  logo_horizontal: path.join(motionRoot, 'public/logos/logo-horizontal-gradient-fundo-claro.png'),
  logo_symbol: path.join(motionRoot, 'public/logos/logo-symbol-gradient-fundo-claro.png'),
})) {
  const bytes = await readFile(file);
  files[id] = { file: path.relative(landingRoot, file), bytes: bytes.length, sha256: hash(bytes) };
}

const manifest = {
  schema_version: 'hawthorne-motion-assets-v1',
  generated_at: new Date().toISOString(),
  source: {
    repository: 'hawthorne-app',
    sha: captureReport.source_sha,
    components: captureReport.components,
    viewport: captureReport.viewport,
    synthetic_data_only: true,
    production_network_requests: 0,
    captures: captureReport.captures,
  },
  render: {
    duration_seconds: durationSeconds,
    fps,
    dimensions: { width: 1280, height: 720 },
    timeline_frames: 900,
    capture_sampling_fps: captureFps,
    note: 'Encoded at 30 fps from a deterministic 15 fps capture sequence; each sampled frame is repeated once.',
  },
  audio: {
    title: 'Hawthorne Ambient — Procedural Original',
    provenance: 'Original deterministic synthesis generated locally by motion/hawthorne/scripts/render.mjs; no samples, commercial music, model output or third-party recordings.',
    generator: 'Additive PCM synthesis (organic pad, 92 BPM pulse, harmonic data ticks and scene chimes)',
    generated_on: new Date().toISOString().slice(0, 10),
    vocals: false,
    target_lufs: -18,
    true_peak_limit_dbtp: -1.5,
    license: 'Original work created for Chamon/Hawthorne; repository project use.',
  },
  claims: {
    cgm_qualifier_burned_in: 'Monitoramento contínuo quando indicado.',
    final_qualifier_burned_in: 'Protocolo Hawthorne · acompanhamento indicado individualmente',
  },
  files,
};
await writeFile(path.join(publicDir, 'asset-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
await rm(framesDir, { recursive: true, force: true });
await rm(audioWav, { force: true });
console.log(`Rendered ${durationSeconds}s Hawthorne motion assets to ${path.relative(landingRoot, publicDir)}.`);
