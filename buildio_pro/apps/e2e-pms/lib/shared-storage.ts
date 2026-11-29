import { getStore } from "@netlify/blobs";

export function getSharedStore(name: string) {
  if (
    // Netlify injects this at request time, after the Turbo build.
    // eslint-disable-next-line turbo/no-undeclared-env-vars
    process.env.NETLIFY_BLOBS_CONTEXT ||
    globalThis.netlifyBlobsContext
  ) {
    return getStore(name, { consistency: "strong" });
  }
}
