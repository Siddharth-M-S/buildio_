import assert from "node:assert/strict";
import { register } from "node:module";

// Exercise the hook's recording callbacks without a browser or a microphone.
const reactStub = `data:text/javascript,${encodeURIComponent(`
  export const useRef = (current) => ({ current });
  export const useState = (value) => [value, () => {}];
  export const useEffect = () => {};
`)}`;
const loader = `data:text/javascript,${encodeURIComponent(`
  export function resolve(specifier, context, next) {
    return specifier === "react"
      ? { url: ${JSON.stringify(reactStub)}, shortCircuit: true }
      : next(specifier, context);
  }
`)}`;
register(loader, import.meta.url);
const { useSpeechCommand: createVoiceControls } =
  await import("./use-speech-command.ts");
const { installOnDeviceSpeech } = await import("../lib/browser-speech.ts");

let restart;
class SpeechRecognition {
  static current;
  starts = 0;
  stops = 0;
  processLocally = false;

  static async install(options) {
    assert.deepEqual(options, { langs: ["en-US"] });
    return true;
  }

  constructor() {
    SpeechRecognition.current = this;
  }

  start(track) {
    this.starts++;
    this.track = track;
    this.onstart();
  }

  stop() {
    this.stops++;
  }

  abort() {
    this.onend();
  }
}

globalThis.window = {
  SpeechRecognition,
  setTimeout: (callback) => {
    restart = callback;
  },
  clearTimeout: () => {
    restart = undefined;
  },
};

function hear(...transcripts) {
  SpeechRecognition.current.onresult({
    results: transcripts.map((transcript) => [{ transcript }]),
  });
}

const voice = createVoiceControls();
let draft = "";
const sent = [];
const send = (transcript) => sent.push(transcript);
voice.listen((text) => {
  draft = text;
});
const recognition = SpeechRecognition.current;
assert.equal(recognition.continuous, true);
assert.equal(recognition.interimResults, true);
assert.equal(recognition.processLocally, false);
hear("Show open");
hear("Show open RFQs");
assert.equal(draft, "Show open RFQs");
recognition.onerror({ error: "no-speech" });
recognition.onend();
assert.deepEqual(sent, []);
restart();
assert.equal(recognition.starts, 2);
hear("for Chen");
assert.equal(draft, "Show open RFQs for Chen");

voice.stopAndSend(send);
voice.stopAndSend(send);
assert.equal(recognition.stops, 1);
assert.deepEqual(sent, []);
hear("for Chennai");
recognition.onend();
recognition.onend();
assert.deepEqual(sent, ["Show open RFQs for Chennai"]);
assert.equal(restart, undefined);

voice.listen(() => {});
hear("Show RFQs");
voice.stopAndSend(() => assert.fail("Cancelled recording was sent"));
voice.cancel();
SpeechRecognition.current.onend();

const sharedTrack = {};
voice.listen(() => {}, { getAudioTracks: () => [sharedTrack] });
assert.equal(SpeechRecognition.current.track, sharedTrack);
hear("Show RFQs for Pune");
voice.stopAndSend(send);
SpeechRecognition.current.onend();
assert.deepEqual(sent, ["Show open RFQs for Chennai", "Show RFQs for Pune"]);

const onDeviceVoice = createVoiceControls("on-device");
onDeviceVoice.listen(() => {}, { getAudioTracks: () => [sharedTrack] });
assert.equal(SpeechRecognition.current.processLocally, true);
assert.equal(SpeechRecognition.current.lang, "en-US");
assert.equal(SpeechRecognition.current.track, sharedTrack);
onDeviceVoice.cancel();
assert.equal(await installOnDeviceSpeech(), true);
