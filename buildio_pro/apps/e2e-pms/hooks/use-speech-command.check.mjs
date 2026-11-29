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

let restart;
class SpeechRecognition {
  static current;
  starts = 0;
  stops = 0;

  constructor() {
    SpeechRecognition.current = this;
  }

  start() {
    this.starts++;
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
hear("Show completed");
hear("Show completed tasks");
assert.equal(draft, "Show completed tasks");
recognition.onerror({ error: "no-speech" });
recognition.onend();
assert.deepEqual(sent, []);
restart();
assert.equal(recognition.starts, 2);
hear("for Product");
assert.equal(draft, "Show completed tasks for Product");

voice.stopAndSend(send);
voice.stopAndSend(send);
assert.equal(recognition.stops, 1);
assert.deepEqual(sent, []);
hear("for Product launch");
recognition.onend();
recognition.onend();
assert.deepEqual(sent, ["Show completed tasks for Product launch"]);
assert.equal(restart, undefined);

voice.listen(() => {});
hear("Show tasks");
voice.stopAndSend(() => assert.fail("Cancelled recording was sent"));
voice.cancel();
SpeechRecognition.current.onend();
