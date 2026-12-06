#!/usr/bin/env node
/**
 * VisioCortex Original Asset Generator (Apache-2.0)
 * Deterministically generates:
 * 1. public/icons/icon-192.png & icon-512.png via Playwright Chromium SVG rendering
 * 2. public/audio/letters/{C,H,K,L,Q,R,S,T}.wav via pure mathematical PCM synthesis
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repoRoot = process.cwd();

function buildIconSvg(size) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    <rect width="512" height="512" rx="108" fill="#1E3A5F"/>
    <circle cx="256" cy="256" r="176" fill="none" stroke="#43655A" stroke-width="24" opacity="0.85"/>
    <circle cx="256" cy="256" r="118" fill="none" stroke="#D59754" stroke-width="20"/>
    <circle cx="176" cy="176" r="14" fill="#F7F9FC" opacity="0.85"/>
    <circle cx="256" cy="176" r="14" fill="#F7F9FC" opacity="0.85"/>
    <circle cx="336" cy="176" r="14" fill="#F7F9FC" opacity="0.85"/>
    <circle cx="176" cy="256" r="14" fill="#F7F9FC" opacity="0.85"/>
    <circle cx="256" cy="256" r="26" fill="#D59754"/>
    <circle cx="336" cy="256" r="14" fill="#F7F9FC" opacity="0.85"/>
    <circle cx="176" cy="336" r="14" fill="#F7F9FC" opacity="0.85"/>
    <circle cx="256" cy="336" r="14" fill="#F7F9FC" opacity="0.85"/>
    <circle cx="336" cy="336" r="14" fill="#F7F9FC" opacity="0.85"/>
  </svg>`;
}

async function generateIcons() {
  const iconsDir = path.join(repoRoot, 'public', 'icons');
  fs.mkdirSync(iconsDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    for (const size of [192, 512]) {
      const page = await browser.newPage({ viewport: { width: size, height: size } });
      await page.setContent(
        `<!doctype html><html><body style="margin:0;padding:0;background:transparent;">${buildIconSvg(size)}</body></html>`,
      );
      await page.screenshot({
        path: path.join(iconsDir, `icon-${size}.png`),
        omitBackground: true,
      });
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

function writeWav16kMono(filePath, samplesFloat) {
  const sampleRate = 16000;
  const numSamples = samplesFloat.length;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28); // byte rate
  buf.writeUInt16LE(2, 32); // block align
  buf.writeUInt16LE(16, 34); // bits per sample
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samplesFloat[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function generateLettersAudio() {
  const audioDir = path.join(repoRoot, 'public', 'audio', 'letters');
  fs.mkdirSync(audioDir, { recursive: true });
  const sampleRate = 16000;
  const durationSec = 0.42;
  const numSamples = Math.floor(sampleRate * durationSec);

  // Distinct two-tone harmonic cues for the 8 anti-confusable letters
  const letterProfiles = {
    C: [261.63, 329.63],
    H: [293.66, 440.0],
    K: [329.63, 493.88],
    L: [349.23, 523.25],
    Q: [392.0, 587.33],
    R: [440.0, 659.25],
    S: [493.88, 739.99],
    T: [523.25, 783.99],
  };

  for (const [letter, [f1, f2]] of Object.entries(letterProfiles)) {
    const samples = new Float32Array(numSamples);
    const mid = Math.floor(numSamples * 0.45);
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const attack = Math.min(1, i / (sampleRate * 0.02));
      const release = Math.min(1, (numSamples - i) / (sampleRate * 0.06));
      const env = attack * release;
      const freq = i < mid ? f1 : f2;
      const tone = 0.55 * Math.sin(2 * Math.PI * freq * t) + 0.2 * Math.sin(2 * Math.PI * freq * 2 * t);
      samples[i] = tone * env * 0.65;
    }
    writeWav16kMono(path.join(audioDir, `${letter}.wav`), samples);
  }
}

await generateIcons();
generateLettersAudio();
console.log('Generated original VisioCortex icons and 8 letter WAV files.');
