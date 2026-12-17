// Emit only a version hint. The authenticated JSON API remains the data source.
export function streams(pool) {
  const active = new Map();
  let working = false;
  const timer = setInterval(async () => {
    if (working || !active.size) return;
    working = true;
    try {
      const { rows } = await pool.query(
        "SELECT owner,version FROM workspaces WHERE owner = ANY($1::text[])",
        [[...active.keys()]],
      );
      for (const { owner, version } of rows) {
        for (const client of active.get(owner) || []) {
          if (client.version !== version) {
            client.version = version;
            if (!client.res.write("data: " + version + "\n\n"))
              client.res.end();
          }
        }
      }
    } catch {
      for (const set of active.values())
        for (const client of set) client.res.end();
    } finally {
      working = false;
    }
  }, 2000);
  timer.unref();
  return (user, res) => {
    if (!user) {
      res.writeHead(401).end();
      return;
    }
    const clients = active.get(user) || new Set();
    if (clients.size >= 5) {
      res.writeHead(429).end();
      return;
    }
    const client = { res, version: -1 };
    clients.add(client);
    active.set(user, clients);
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    });
    res.write("retry: 4000\n\n");
    const timeout = setTimeout(() => res.end(), 55000);
    res.on("close", () => {
      clearTimeout(timeout);
      clients.delete(client);
      if (!clients.size) active.delete(user);
    });
  };
}
