export const voiceClipSeconds = 5;
export const draftVoiceClipSeconds = 30;
export const voiceSampleRate = 16_000;
const wavHeaderBytes = 44;
const silenceFrameSamples = voiceSampleRate / 50;
const silenceRmsThreshold = 0.002;

export async function toVoiceWav(
  recording: Blob,
  clipSeconds = voiceClipSeconds,
) {
  const decoder = new OfflineAudioContext(1, 1, voiceSampleRate);
  const audio = await decoder.decodeAudioData(await recording.arrayBuffer());
  const channels = Array.from({ length: audio.numberOfChannels }, (_, index) =>
    audio.getChannelData(index),
  );
  const samples = Math.min(audio.length, voiceSampleRate * clipSeconds);
  const pcmBytes = samples * 2;
  const wav = new DataView(new ArrayBuffer(wavHeaderBytes + pcmBytes));

  // RIFF header for mono 16-bit PCM.
  const encoder = new TextEncoder();
  const header = new Uint8Array(wav.buffer);
  header.set(encoder.encode("RIFF"), 0);
  wav.setUint32(4, 36 + pcmBytes, true);
  header.set(encoder.encode("WAVEfmt "), 8);
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, voiceSampleRate, true);
  wav.setUint32(28, voiceSampleRate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  header.set(encoder.encode("data"), 36);
  wav.setUint32(40, pcmBytes, true);

  let frameEnergy = 0;
  let frameSamples = 0;
  let hasAudibleFrame = false;
  for (let index = 0; index < samples; index++) {
    let total = 0;
    for (const channel of channels) total += channel[index] ?? 0;
    const sample = Math.max(-1, Math.min(1, total / channels.length));
    frameEnergy += sample * sample;
    frameSamples++;
    if (frameSamples === silenceFrameSamples || index === samples - 1) {
      hasAudibleFrame ||=
        Math.sqrt(frameEnergy / frameSamples) >= silenceRmsThreshold;
      frameEnergy = 0;
      frameSamples = 0;
    }
    wav.setInt16(
      wavHeaderBytes + index * 2,
      sample * (sample < 0 ? 32768 : 32767),
      true,
    );
  }

  if (!hasAudibleFrame) return null;
  return new Blob([wav.buffer], { type: "audio/wav" });
}

export function isVoiceWav(bytes: Uint8Array, clipSeconds = voiceClipSeconds) {
  const pcmBytes = bytes.byteLength - wavHeaderBytes;
  if (
    pcmBytes <= 0 ||
    pcmBytes % 2 ||
    pcmBytes > voiceSampleRate * clipSeconds * 2
  )
    return false;

  const wav = new DataView(bytes.buffer, bytes.byteOffset, wavHeaderBytes);
  const decoder = new TextDecoder();
  return (
    decoder.decode(bytes.subarray(0, 4)) === "RIFF" &&
    wav.getUint32(4, true) === 36 + pcmBytes &&
    decoder.decode(bytes.subarray(8, 16)) === "WAVEfmt " &&
    wav.getUint32(16, true) === 16 &&
    wav.getUint16(20, true) === 1 &&
    wav.getUint16(22, true) === 1 &&
    wav.getUint32(24, true) === voiceSampleRate &&
    wav.getUint32(28, true) === voiceSampleRate * 2 &&
    wav.getUint16(32, true) === 2 &&
    wav.getUint16(34, true) === 16 &&
    decoder.decode(bytes.subarray(36, 40)) === "data" &&
    wav.getUint32(40, true) === pcmBytes
  );
}

export function voiceWavDuration(bytes: Uint8Array) {
  return (bytes.byteLength - wavHeaderBytes) / (voiceSampleRate * 2);
}
