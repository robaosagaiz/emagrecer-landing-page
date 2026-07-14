import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const motionRoot = path.join(root, 'motion/hawthorne');
const publicRoot = path.join(root, 'public/hawthorne');
const expectedSha = '5709f8fbb79b01f57f91a9351eb3c45320dd52b9';
const failures = [];

function assert(condition, message) {
  if (!condition) failures.push(message);
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`${command} failed: ${result.stderr || result.stdout}`);
  return `${result.stdout || ''}${result.stderr || ''}`;
}

function probe(file) {
  return JSON.parse(run('ffprobe', [
    '-v', 'error', '-show_entries',
    'format=duration,size:stream=index,codec_name,codec_type,width,height,r_frame_rate,sample_rate,channels',
    '-of', 'json', file,
  ]));
}

function hash(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

const required = {
  manifest: path.join(publicRoot, 'asset-manifest.json'),
  poster: path.join(publicRoot, 'hawthorne-motion-poster.webp'),
  mp4: path.join(publicRoot, 'hawthorne-motion-720.mp4'),
  webm: path.join(publicRoot, 'hawthorne-motion-720.webm'),
  audio: path.join(motionRoot, 'public/audio/hawthorne-ambient.m4a'),
};
for (const [id, file] of Object.entries(required)) assert(existsSync(file), `${id} is missing: ${path.relative(root, file)}`);
for (const id of ['today', 'progress', 'plan', 'linha-reta']) {
  assert(existsSync(path.join(motionRoot, `public/screens/${id}.webp`)), `capture ${id} is missing`);
}
if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exit(1);
}

const sizes = Object.fromEntries(await Promise.all(Object.entries(required).map(async ([id, file]) => [id, (await stat(file)).size])));
assert(sizes.poster <= 200 * 1024, `poster exceeds 200 KB: ${sizes.poster}`);
assert(sizes.webm <= 5.5 * 1024 * 1024, `WebM exceeds 5.5 MB: ${sizes.webm}`);
assert(sizes.mp4 <= 7.5 * 1024 * 1024, `MP4 exceeds 7.5 MB: ${sizes.mp4}`);

const mp4 = probe(required.mp4);
const webm = probe(required.webm);
const poster = probe(required.poster);
const mp4Video = mp4.streams.find((stream) => stream.codec_type === 'video');
const mp4Audio = mp4.streams.find((stream) => stream.codec_type === 'audio');
const webmVideo = webm.streams.find((stream) => stream.codec_type === 'video');
const webmAudio = webm.streams.find((stream) => stream.codec_type === 'audio');
const posterVideo = poster.streams.find((stream) => stream.codec_type === 'video');

assert(mp4Video?.codec_name === 'h264', `MP4 video codec must be h264, got ${mp4Video?.codec_name}`);
assert(mp4Audio?.codec_name === 'aac', `MP4 audio codec must be aac, got ${mp4Audio?.codec_name}`);
assert(webmVideo?.codec_name === 'vp9', `WebM video codec must be vp9, got ${webmVideo?.codec_name}`);
assert(webmAudio?.codec_name === 'opus', `WebM audio codec must be opus, got ${webmAudio?.codec_name}`);
for (const [id, info] of [['MP4', mp4Video], ['WebM', webmVideo]]) {
  assert(info?.width === 1280 && info?.height === 720, `${id} must be 1280x720`);
  assert(info?.r_frame_rate === '30/1', `${id} must be 30 fps, got ${info?.r_frame_rate}`);
}
for (const [id, media] of [['MP4', mp4], ['WebM', webm]]) {
  const duration = Number(media.format.duration);
  assert(duration >= 29 && duration <= 31, `${id} duration must be 29–31s, got ${duration}`);
}
assert(posterVideo?.width === 1280 && posterVideo?.height === 720, 'Poster must be 1280x720');

const volumeLog = run('ffmpeg', ['-hide_banner', '-i', required.mp4, '-af', 'volumedetect', '-f', 'null', '-']);
const meanVolume = Number(volumeLog.match(/mean_volume:\s*(-?[\d.]+) dB/)?.[1]);
const maxVolume = Number(volumeLog.match(/max_volume:\s*(-?[\d.]+) dB/)?.[1]);
assert(Number.isFinite(meanVolume) && meanVolume > -45, `Audio appears silent (mean ${meanVolume} dB)`);
assert(Number.isFinite(maxVolume) && maxVolume <= -1, `Audio true/sample peak exceeds safety target (${maxVolume} dB)`);

const blackLog = run('ffmpeg', ['-hide_banner', '-i', required.mp4, '-vf', 'blackdetect=d=0.12:pix_th=0.02', '-an', '-f', 'null', '-']);
assert(!/black_start:/.test(blackLog), 'Video contains a black interval longer than 120 ms');

const manifest = JSON.parse(await readFile(required.manifest, 'utf8'));
assert(manifest.source?.sha === expectedSha, `Manifest source SHA must be ${expectedSha}`);
assert(manifest.source?.synthetic_data_only === true, 'Manifest must declare synthetic_data_only=true');
assert(manifest.source?.production_network_requests === 0, 'Manifest must declare zero production network requests');
assert(manifest.source?.captures?.length >= 4, 'Manifest must include at least four captures');
assert(manifest.render?.fps === 30 && manifest.render?.timeline_frames === 900, 'Manifest must declare 30 fps / 900 frames');
assert(manifest.claims?.cgm_qualifier_burned_in === 'Monitoramento contínuo quando indicado.', 'CGM qualifier is missing from manifest');
assert(/Original deterministic synthesis/.test(manifest.audio?.provenance || ''), 'Original audio provenance is missing');

for (const capture of manifest.source?.captures || []) {
  const file = path.join(motionRoot, 'public', capture.file);
  assert(existsSync(file), `Manifest capture missing: ${capture.file}`);
  if (existsSync(file)) {
    const bytes = await readFile(file);
    assert(hash(bytes) === capture.sha256, `Capture hash mismatch: ${capture.file}`);
  }
}
for (const [id, entry] of Object.entries(manifest.files || {})) {
  const file = path.join(root, entry.file);
  assert(existsSync(file), `Manifest output missing: ${id}`);
  if (existsSync(file)) {
    const bytes = await readFile(file);
    assert(bytes.length === entry.bytes, `Manifest byte count mismatch: ${id}`);
    assert(hash(bytes) === entry.sha256, `Manifest hash mismatch: ${id}`);
  }
}

const fixtureText = await readFile(path.join(motionRoot, 'fixtures/demo-patient.json'), 'utf8');
const captureSource = await readFile(path.join(motionRoot, 'capture-harness/main.tsx'), 'utf8');
const piiPatterns = [
  /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g,
  /\b\+?55\s?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/g,
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
];
for (const pattern of piiPatterns) {
  assert(!pattern.test(`${fixtureText}\n${captureSource}`), `Fixture/capture source matches forbidden PII pattern ${pattern}`);
}
assert(captureSource.includes("'demo-patient'"), 'Capture harness must use demo-patient identifier');
assert(captureSource.includes('Paciente demonstrativo'), 'Capture harness must display Paciente demonstrativo');

if (failures.length) {
  console.error('Hawthorne media verification failed:');
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exit(1);
}

console.log(`Hawthorne media verified: MP4 ${sizes.mp4} B, WebM ${sizes.webm} B, poster ${sizes.poster} B, audio mean ${meanVolume} dB / peak ${maxVolume} dB.`);
