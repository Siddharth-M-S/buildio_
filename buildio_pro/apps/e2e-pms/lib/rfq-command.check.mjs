import assert from "node:assert/strict";

import { exampleRfqCommand, parseRfqCommand } from "./rfq-command.ts";

const parse = (command) =>
  parseRfqCommand(command, {
    plants: ["Chennai", "Pune", "New Delhi"],
    statuses: ["Awarded", "Cancelled", "Closed", "Draft", "Open"],
  });

assert.deepEqual(parse("Show RFQs"), { href: "/rfqs" });
assert.deepEqual(parse(exampleRfqCommand), {
  href: "/rfqs?plant=Chennai&status=Open",
});
assert.deepEqual(parse("  sHoW   OPEN R F Qs in\nnew delhi! "), {
  href: "/rfqs?plant=New+Delhi&status=Open",
});
assert.deepEqual(
  parse("I would like to see the RFQs that are awarded for Pune"),
  {
    href: "/rfqs?plant=Pune&status=Awarded",
  },
);
assert.deepEqual(parse("Show me the closed RFQs"), {
  href: "/rfqs?status=Closed",
});
assert.deepEqual(parse("Show RFQs in Chennai"), {
  href: "/rfqs?plant=Chennai",
});
assert.match(parse("Show open RFQs that are Closed").error, /one RFQ status/);
assert.match(parse("Show RFQs for London").error, /Unknown plant London/);
assert.match(parse("Show completed RFQs").error, /Unknown status completed/);
assert.match(parse("Delete RFQs").error, /Try the example/);
