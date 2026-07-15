// Queue and PostgreSQL repository wiring is deliberately deferred until phase 1.
// This process must never expose public HTTP routes or receive generic AI jobs.
process.stdout.write("finpilot-workers: repository wiring required before execution\n");
