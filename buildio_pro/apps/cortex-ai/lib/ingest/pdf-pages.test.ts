import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildGroundingContext,
  toDocumentSourcePart,
} from "../agents/grounding";
import { chunkReviewedPdf, readPdfPages } from "./pdf-pages";

const oneChunk = (text: string) => [text];

function syntheticPdf() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >>",
    ...[6, 7, 8].map(
      (stream) =>
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 9 0 R >> >> /Contents ${stream} 0 R >>`,
    ),
    ...["First excerpt", "", "Third excerpt"].map((text) => {
      const stream = `BT /F1 12 Tf 20 150 Td (${text}) Tj ET\n`;
      return `<< /Length ${stream.length} >>\nstream\n${stream}endstream`;
    }),
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset.toString().padStart(10, "0");
  });
  return Buffer.from(
    pdf +
      `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
      offsets.map((offset) => `${offset} 00000 n \n`).join("") +
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`,
  );
}

test("physical pages survive ingestion chunking and produce distinct scoped links", async () => {
  const pages = await readPdfPages(syntheticPdf());
  const chunks = chunkReviewedPdf(
    "First excerpt\n\nThird excerpt",
    pages,
    oneChunk,
  );
  assert.deepEqual(chunks, [
    { content: "First excerpt", page: 1 },
    { content: "Third excerpt", page: 3 },
  ]);
  const { sources } = buildGroundingContext(
    chunks.map((chunk) => ({
      ...chunk,
      documentId: "guide",
      filename: "Guide.pdf",
    })),
  );
  const [first, third] = sources.map(toDocumentSourcePart);
  assert.notEqual(first?.sourceId, third?.sourceId);
  assert.equal(first?.url, "/api/documents/guide?page=1#page=1");
  assert.equal(third?.url, "/api/documents/guide?page=3#page=3");
});

test("reviewed edits and ambiguous text keep their content and omit pages", () => {
  const pages = ["Shared text", "Shared text and unique text"];
  for (const content of ["Shared text", "Corrected total", "text Shared"]) {
    assert.deepEqual(chunkReviewedPdf(content, pages, oneChunk), [
      { content, page: null },
    ]);
  }
  assert.deepEqual(chunkReviewedPdf("unique text", pages, oneChunk), [
    { content: "unique text", page: 2 },
  ]);
});
