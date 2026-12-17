import cluster from "node:cluster";
import { availableParallelism } from "node:os";
if (cluster.isPrimary) {
  cluster.schedulingPolicy = cluster.SCHED_RR;
  const count = Math.min(
    availableParallelism(),
    4,
    Math.max(1, parseInt(process.env.WEB_CONCURRENCY, 10) || 2),
  );
  let shuttingDown = false;
  const attempts = [];
  for (let i = 0; i < count; i++) cluster.fork();
  cluster.on("exit", () => {
    if (shuttingDown) return;
    const now = Date.now();
    while (attempts.length && attempts[0] < now - 60000) attempts.shift();
    if (attempts.length >= 5) {
      console.error("Worker crash budget exceeded");
      stop(1);
      return;
    }
    attempts.push(now);
    setTimeout(() => {
      if (!shuttingDown) cluster.fork();
    }, 1000);
  });
  function stop(code = 0) {
    shuttingDown = true;
    for (const w of Object.values(cluster.workers)) w.process.kill("SIGTERM");
    process.exitCode = code;
    setTimeout(() => process.exit(code), 60000).unref();
  }
  process.on("SIGTERM", () => stop());
  process.on("SIGINT", () => stop());
} else await import("./start.mjs");
