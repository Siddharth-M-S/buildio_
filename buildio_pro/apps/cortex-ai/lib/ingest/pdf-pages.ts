import { execFile } from "node:child_process";

export async function readPdfPages(bytes: Uint8Array): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      "pdftotext",
      ["-enc", "UTF-8", "-", "-"],
      { maxBuffer: 16 * 1024 * 1024, timeout: 30_000 },
      (error, output) => {
        if (error) reject(error);
        else resolve(output.split("\f").slice(0, -1));
      },
    );
    // A failed parser may close stdin before reading the full file.
    child.stdin?.on("error", reject);
    child.stdin?.end(bytes);
  });
}

function normalizeText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Preserve reviewed text unless the PDF's physical page text accounts for
 * the whole extraction. Otherwise verify each complete chunk independently.
 */
export function chunkReviewedPdf(
  content: string,
  pages: string[],
  chunk: (text: string) => string[],
) {
  const normalizedPages = pages.map(normalizeText);
  if (normalizedPages.filter(Boolean).join(" ") === normalizeText(content)) {
    return pages.flatMap((page, index) =>
      page.trim()
        ? chunk(page.trim()).map((content) => ({ content, page: index + 1 }))
        : [],
    );
  }

  return chunk(content).map((content) => {
    const normalized = normalizeText(content);
    const matches = normalizedPages.flatMap((page, index) =>
      normalized && ` ${page} `.includes(` ${normalized} `) ? [index + 1] : [],
    );
    return { content, page: matches.length === 1 ? matches[0]! : null };
  });
}
