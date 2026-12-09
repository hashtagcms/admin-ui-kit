/**
 * "How should the copy run?" (Site Cloner, Language copier). The server (PHP) passes its queue state as
 * data-run-mode: { chosen, connection, real_queue, worker_running, worker_last_seen }. Without it the
 * choice is not shown and nothing extra is sent.
 */
export const RUN_MODES = [
  { value: "auto", label: "Automatic (recommended)", help: (what) => `In the background when a queue worker is running, otherwise right now.` },
  { value: "queue", label: "In the background", help: (what) => `On the queue, so a large ${what} never times out. Falls back to right now when no worker is running.` },
  { value: "now", label: "Right now", help: (what) => `In this request: this page waits until the ${what} is done.` },
];

/** "queue" or "now": what the server will do for this choice. */
export function resolveRunMode(info, choice) {
  if (!info || choice === "now" || !info.real_queue || !info.worker_running) return "now";
  return "queue";
}

/** One line about the queue, and its tone (ok | warn | info). */
export function queueStatus(info, what) {
  if (!info) return { text: "", tone: "info" };
  if (!info.real_queue) {
    return { text: `QUEUE_CONNECTION is "${info.connection}" (no queue), so the ${what} always runs right now and this page waits until it is done.`, tone: "info" };
  }
  if (info.worker_running) {
    return { text: `Queue "${info.connection}": a queue worker is running (seen ${info.worker_last_seen}s ago).`, tone: "ok" };
  }
  return { text: `Queue "${info.connection}": no queue worker is running, so the ${what} runs right now. Start one with "php artisan queue:work" to run it in the background.`, tone: "warn" };
}
