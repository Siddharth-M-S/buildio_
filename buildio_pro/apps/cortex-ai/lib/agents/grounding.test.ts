import assert from "node:assert/strict";
import { test } from "node:test";

import { type TextStreamPart, toUIMessageStream, type ToolSet } from "ai";

import {
  addDocumentSources,
  buildGroundingContext,
  getCitedSources,
  toDocumentSourcePart,
} from "./grounding";

test("only cited, authorized document links reach the completed UI stream", async () => {
  const handbook = { documentId: "handbook", filename: "Handbook.pdf" };
  const other = { documentId: "other", filename: "Checklist.md" };
  const { sources, instructions } = buildGroundingContext([
    { ...handbook, content: "First handbook excerpt" },
    { ...handbook, content: "Second handbook excerpt" },
    { ...other, content: "Different document" },
  ]);
  assert.equal(sources.length, 2);
  assert.equal(instructions.match(/"source":1/g)?.length, 2);
  assert.deepEqual(
    getCitedSources("See [1], again [1], and an unknown [9].", sources),
    [{ ...handbook, number: 1 }],
  );

  const modelStream = new ReadableStream<TextStreamPart<ToolSet>>({
    start(controller) {
      controller.enqueue({ type: "start" });
      controller.enqueue({ type: "text-start", id: "answer" });
      controller.enqueue({ type: "text-delta", id: "answer", text: "See [" });
      controller.enqueue({
        type: "text-delta",
        id: "answer",
        text: "1] or [9].",
      });
      controller.enqueue({ type: "text-end", id: "answer" });
      controller.enqueue({
        type: "source",
        sourceType: "url",
        id: "untrusted",
        url: "https://example.com",
      });
      controller.enqueue({
        type: "finish",
        finishReason: "stop",
        rawFinishReason: "stop",
        totalUsage: {
          inputTokens: 1,
          outputTokens: 1,
          totalTokens: 2,
          inputTokenDetails: {
            cacheReadTokens: undefined,
            cacheWriteTokens: undefined,
            noCacheTokens: undefined,
          },
          outputTokenDetails: { textTokens: 1, reasoningTokens: undefined },
        },
      });
      controller.close();
    },
  });

  let completed = false;
  const stream = toUIMessageStream({
    stream: addDocumentSources(modelStream, sources),
    sendSources: true,
    generateMessageId: () => "reply",
    onEnd: ({ outcome, finishReason, responseMessage }) => {
      completed = outcome.status === "completed" && finishReason === "stop";
      assert.deepEqual(
        responseMessage.parts.filter((part) => part.type === "source-url"),
        [
          {
            ...toDocumentSourcePart({ ...handbook, number: 1 }),
            providerMetadata: undefined,
          },
        ],
      );
    },
  });
  await stream.pipeTo(new WritableStream());
  assert.equal(completed, true);
});
