/** Consume a compatibility prop without forwarding it to the rendered element. */
export function splitLegacyProp<Props, Key extends keyof Props>(
  props: Props,
  key: Key,
) {
  const { [key]: value, ...rest } = props;
  return [value, rest] as const;
}
