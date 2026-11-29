import { projects, statuses } from "./task-filters.ts";

type ParseResult = { href: string } | { error: string };

export function parseTaskCommand(command: string): ParseResult {
  const normalized = command
    .trim()
    .replace(/[.!?]+$/, "")
    .trim()
    .replace(/\s+/g, " ");
  const match =
    /^(?:show(?: me)?|i (?:would like|want) to see) (?:the )?(?:(.+?) )??tasks(?: that are (.+?))?(?: (?:for|in) (.+))?$/i.exec(
      normalized,
    );
  if (!match)
    return {
      error:
        "I couldn’t match this command. Try the example or edit your request.",
    };

  const [, statusBeforeTasks, statusAfterTasks, requestedProject] = match;
  if (statusBeforeTasks && statusAfterTasks)
    return { error: "Use one task status per command." };

  const statusText = statusBeforeTasks ?? statusAfterTasks;
  const requestedStatus = statusText?.toLowerCase();
  const project =
    requestedProject &&
    projects.find(
      (value) => value.toLowerCase() === requestedProject.trim().toLowerCase(),
    );
  const status =
    requestedStatus === "completed" || requestedStatus === "finished"
      ? "Done"
      : statuses.find((value) => value.toLowerCase() === requestedStatus);

  if (requestedProject && !project)
    return {
      error: `Unknown project: ${requestedProject.trim()}. Check the project name or try the example.`,
    };
  if (requestedStatus && !status)
    return {
      error: `Unknown status: ${statusText}. Choose ${statuses.join(", ")}.`,
    };

  const params = [
    ...(project ? [`project=${encodeURIComponent(project)}`] : []),
    ...(status ? [`status=${encodeURIComponent(status)}`] : []),
  ];
  return { href: `/tasks${params.length ? `?${params.join("&")}` : ""}` };
}
