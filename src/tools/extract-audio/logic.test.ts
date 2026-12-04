import { describe, expect, it } from 'vitest';
import { audioName, channelLabel, checkSize, decodeRate, encodeWav, mapChannels, wavSize } from './logic';

describe('wavSize', () => {
  it('matches the header + PCM data size', () => {
    expect(wavSize(1, 44100, 2, '16')).toBe(44 + 176_400);
    expect(wavSize(2, 48000, 1, '24')).toBe(44 + 288_000);
    expect(wavSize(0.5, 22050, 2, '32f')).toBe(44 + 11025 * 8);
    expect(wavSize(0, 48000, 2, '16')).toBe(44);
  });
  it('agrees with the real encoder', () => {
    const a = { rate: 8000, channels: [new Float32Array(800), new Float32Array(800)] };
    expect(encodeWav(a, '16').length).toBe(wavSize(0.1, 8000, 2, '16'));
    expect(encodeWav(mapChannels(a, 'mix'), '24').length).toBe(wavSize(0.1, 8000, 1, '24'));
  });
});

describe('decodeRate', () => {
  it('prefers the choice, then the file rate, then 48 kHz', () => {
    expect(decodeRate('44100', 48000)).toBe(44100);
    expect(decodeRate('original', 22050)).toBe(22050);
    expect(decodeRate('original', undefined)).toBe(48000);
    expect(decodeRate('original', 4)).toBe(48000);
    expect(decodeRate('999999', 32000)).toBe(32000);
  });
});

describe('checkSize', () => {
  it('passes normal files', () => {
    expect(checkSize(50e6, 600, 48000, 2, '16')).toBeNull();
    expect(checkSize(50e6)).toBeNull();
  });
  it('refuses huge inputs and outputs', () => {
    expect(checkSize(1.5e9)).toMatch(/1 GB/);
    expect(checkSize(1e6, 31 * 60, 48000, 2)).toMatch(/30 minutes/);
    expect(checkSize(1e6, 29 * 60, 192000, 8, '32f')).toMatch(/4 GB/);
  });
});

describe('names', () => {
  it('replaces the extension', () => {
    expect(audioName('holiday.final.mp4')).toBe('holiday.final.wav');
    expect(audioName('.webm')).toBe('audio.wav');
  });
  it('labels channels', () => {
    expect(channelLabel(1)).toBe('mono');
    expect(channelLabel(2)).toBe('stereo');
    expect(channelLabel(6)).toBe('6 channels');
  });
});
