import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";

import {
  draftVoiceClipSeconds,
  isVoiceWav,
  toVoiceWav,
  voiceClipSeconds,
  voiceWavDuration,
} from "./voice-wav.ts";

test("encodes browser audio as capped 16 kHz mono PCM WAV", async () => {
  const sampleRate = 16_000;
  const samples = voiceClipSeconds * sampleRate;
  const channel = new Float32Array(draftVoiceClipSeconds * sampleRate + 1);
  channel.set([-1, 0, 1]);
  globalThis.OfflineAudioContext = class {
    constructor(_channels, _length, rate) {
      assert.equal(rate, sampleRate);
    }
    async decodeAudioData() {
      return {
        numberOfChannels: 1,
        length: channel.length,
        getChannelData: () => channel,
      };
    }
  };

  const wav = await toVoiceWav(new Blob());
  assert.equal(voiceClipSeconds, 5);
  assert.equal(wav.type, "audio/wav");
  const bytes = Buffer.from(await wav.arrayBuffer());
  assert.ok(isVoiceWav(bytes));
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
  assert.equal(bytes.readUInt16LE(20), 1);
  assert.equal(bytes.readUInt16LE(22), 1);
  assert.equal(bytes.readUInt32LE(24), sampleRate);
  assert.equal(bytes.readUInt16LE(34), 16);
  assert.equal(bytes.readUInt32LE(40), samples * 2);
  assert.equal(bytes.length, 44 + samples * 2);
  assert.deepEqual(
    [bytes.readInt16LE(44), bytes.readInt16LE(46), bytes.readInt16LE(48)],
    [-32768, 0, 32767],
  );
  assert.equal(isVoiceWav(bytes.subarray(0, -2)), false);
  const overLimit = Buffer.concat([bytes, Buffer.from([0, 0])]);
  overLimit.writeUInt32LE(overLimit.length - 8, 4);
  overLimit.writeUInt32LE(samples * 2 + 2, 40);
  assert.equal(isVoiceWav(overLimit), false);
  bytes.writeUInt32LE(8_000, 24);
  assert.equal(isVoiceWav(bytes), false);

  const draftWav = await toVoiceWav(new Blob(), draftVoiceClipSeconds);
  const draftBytes = new Uint8Array(await draftWav.arrayBuffer());
  assert.equal(voiceWavDuration(draftBytes), 30);
  assert.ok(isVoiceWav(draftBytes, draftVoiceClipSeconds));
  assert.equal(isVoiceWav(draftBytes), false);
});

test("rejects silence and near-silent background but keeps quiet brief audio", async () => {
  const sampleRate = 16_000;
  let channel = new Float32Array(sampleRate);
  globalThis.OfflineAudioContext = class {
    async decodeAudioData() {
      return {
        numberOfChannels: 1,
        length: channel.length,
        getChannelData: () => channel,
      };
    }
  };

  assert.equal(await toVoiceWav(new Blob()), null);
  channel.fill(0.001);
  assert.equal(await toVoiceWav(new Blob()), null);
  channel.fill(0);
  channel.fill(0.01, 0, sampleRate / 10);
  assert.ok(await toVoiceWav(new Blob()));
});
