export function resolve(specifier, context, nextResolve) {
  if (
    specifier === "server-only" &&
    context.parentURL?.endsWith("/lib/storage/s3.ts")
  ) {
    return { url: "data:text/javascript,export {}", shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
