const enc = new TextEncoder(),
  dec = new TextDecoder();
const to64 = (b) =>
  btoa(Array.from(new Uint8Array(b), (c) => String.fromCharCode(c)).join(""));
const from64 = (s) => Uint8Array.from(atob(s), (v) => v.charCodeAt(0));
export async function seal(key, context, data, read = false) {
  const k = await crypto.subtle.importKey(
    "raw",
    from64(key),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const iv = read
    ? from64(data.split(".")[0])
    : crypto.getRandomValues(new Uint8Array(12));
  const alg = { name: "AES-GCM", iv, additionalData: enc.encode(context) };
  if (read)
    return JSON.parse(
      dec.decode(
        await crypto.subtle.decrypt(alg, k, from64(data.split(".")[1])),
      ),
    );
  return (
    to64(iv) +
    "." +
    to64(await crypto.subtle.encrypt(alg, k, enc.encode(JSON.stringify(data))))
  );
}
const google = "https://www.googleapis.com/auth/";
export const config = {
  google: [
    "https://accounts.google.com/o/oauth2/v2/auth",
    "https://oauth2.googleapis.com/token",
    ["gmail.compose", "gmail.readonly", "calendar.events.owned"]
      .map((s) => google + s)
      .join(" "),
  ],
  slack: [
    "https://slack.com/oauth/v2/authorize",
    "https://slack.com/api/oauth.v2.access",
    "channels:read,chat:write",
  ],
  hubspot: [
    "https://app.hubspot.com/oauth/authorize",
    "https://api.hubapi.com/oauth/2026-03/token",
    "oauth crm.objects.contacts.read crm.objects.contacts.write",
  ],
};
const assert = (v, msg, status = 400) => {
  if (!v) throw Object.assign(Error(msg), { status });
};
const ready = (env, p) =>
  Object.hasOwn(config, p) &&
  !!(
    env[p.toUpperCase() + "_CLIENT_ID"] &&
    env[p.toUpperCase() + "_CLIENT_SECRET"] &&
    env.TOKEN_KEY &&
    env.APP_ORIGIN
  );
export const providers = async (env, owner) =>
  Object.fromEntries(
    await Promise.all(
      Object.keys(config).map(async (p) => [
        p,
        !ready(env, p)
          ? "offline"
          : (await env.DB.prepare(
                "SELECT revision FROM vault WHERE owner=? AND service=?",
              )
                .bind(owner, p)
                .first())
            ? "linked"
            : "ready",
      ]),
    ),
  );
async function request(url, opts) {
  const r = await fetch(url, {
    ...opts,
    signal: AbortSignal.timeout(18000),
    redirect: "error",
  });
  assert(
    r.ok,
    "Provider request failed (" +
      r.status +
      "). Check your connection and permissions.",
    502,
  );
  const v = await r.json();
  assert(
    v.ok !== false && !v.error,
    "Provider declined the request. Check scopes and account access.",
    502,
  );
  return v;
}
const redirect = (env, p) => env.APP_ORIGIN + "/oauth/" + p;
async function exchange(env, p, params) {
  const body = new URLSearchParams({
    client_id: env[p.toUpperCase() + "_CLIENT_ID"],
    client_secret: env[p.toUpperCase() + "_CLIENT_SECRET"],
    ...params,
  });
  const d = await request(config[p][1], { method: "POST", body });
  assert(d.access_token, "Missing provider token", 502);
  return {
    token: d.access_token,
    refresh: d.refresh_token || params.refresh_token || "",
    expires: d.expires_in ? Date.now() + d.expires_in * 1000 : null,
  };
}
export async function callback(req, env) {
  const url = new URL(req.url),
    p = url.pathname.split("/")[2],
    owner = req.headers.get("oai-authenticated-user-id");
  assert(
    owner &&
      ready(env, p) &&
      url.origin === env.APP_ORIGIN &&
      req.method === "GET",
    "Access denied",
    403,
  );
  const code = url.searchParams.get("code"),
    nonce = url.searchParams.get("state");
  assert(code && nonce, "Sign-in canceled or incomplete");
  const used = await env.DB.prepare(
    "DELETE FROM handshakes WHERE nonce=? AND owner=? AND service=? AND expires>?",
  )
    .bind(nonce, owner, p, Date.now())
    .run();
  assert(
    used.meta.changes === 1,
    "Expired authorization. Start again from Connections.",
    403,
  );
  const tokens = await exchange(env, p, {
    grant_type: "authorization_code",
    code,
    redirect_uri: redirect(env, p),
  });
  const secret = await seal(env.TOKEN_KEY, owner + ":" + p, tokens);
  await env.DB.prepare(
    "INSERT INTO vault(owner,service,secret,revision) VALUES(?,?,?,?) ON CONFLICT(owner,service) DO UPDATE SET secret=excluded.secret,revision=excluded.revision",
  )
    .bind(owner, p, secret, crypto.randomUUID())
    .run();
  return new Response(null, {
    status: 303,
    headers: {
      location: env.APP_ORIGIN + "/#connections",
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
    },
  });
}
async function credentials(env, owner, p, revision) {
  const v = await env.DB.prepare(
    "SELECT secret,revision FROM vault WHERE owner=? AND service=?",
  )
    .bind(owner, p)
    .first();
  assert(
    v && (!revision || revision === v.revision),
    "Connection changed. Reconnect and review again.",
    409,
  );
  const ctx = owner + ":" + p;
  let d = await seal(env.TOKEN_KEY, ctx, v.secret, true);
  if (d.expires && d.expires < Date.now() + 90000) {
    assert(d.refresh, "Sign in again", 401);
    d = await exchange(env, p, {
      grant_type: "refresh_token",
      refresh_token: d.refresh,
    });
    const result = await env.DB.prepare(
      "UPDATE vault SET secret=? WHERE owner=? AND service=? AND revision=? AND secret=?",
    )
      .bind(await seal(env.TOKEN_KEY, ctx, d), owner, p, v.revision, v.secret)
      .run();
    assert(result.meta.changes === 1, "Connection changed. Refresh.", 409);
  }
  return d.token;
}
const actions = {
  gmailDraft: "google",
  calendarEvent: "google",
  slackPost: "slack",
  hubspotContact: "hubspot",
};
export const isNative = (j) => j?.native === true;
const mail = "https://gmail.googleapis.com/gmail/v1/users/me",
  calendar = "https://www.googleapis.com/calendar/v3/calendars/primary/events",
  crm = "https://api.hubapi.com/crm/v3/objects/contacts";
function client(token) {
  return (url, body, method = "POST") =>
    request(url, {
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      ...(body ? { method, body: JSON.stringify(body) } : {}),
    });
}
export async function native({ env, owner, s, save, x, data }) {
  let p = x.provider;
  const result = (v) =>
    Response.json(v, { headers: { "Cache-Control": "no-store" } });
  if (x.op === "execute") {
    const j = s.jobs.find((j) => j.id === x.id);
    assert(
      isNative(j) &&
        j.status === "Pending" &&
        x.confirm === j.tool &&
        Date.now() - Date.parse(j.created) < 900000,
      "Proposal expired or already used",
      409,
    );
    if (j.recordId) {
      const record = s.records.find((i) => i.id === j.recordId);
      assert(
        record &&
          record.status === "Open" &&
          record.stage !== "Opted out" &&
          JSON.stringify(record) === j.snapshot,
        "Source changed. Review again.",
        409,
      );
    }
    p = actions[j.tool];
    assert(ready(env, p), "Provider unavailable", 503);
    const api = client(await credentials(env, owner, p, j.revision)),
      a = j.args;
    if (j.tool === "calendarEvent") {
      assert(Date.parse(a.start) > Date.now(), "Choose a future time");
      const slots = await api(
        calendar +
          "?singleEvents=true&timeMin=" +
          encodeURIComponent(a.start) +
          "&timeMax=" +
          encodeURIComponent(a.end),
      );
      assert(
        !slots.nextPageToken &&
          !slots.items?.some(
            (t) => t.transparency !== "transparent" && t.status !== "cancelled",
          ),
        "Calendar conflict. Choose another time.",
        409,
      );
    }
    j.status = "Started";
    await save("Approved " + j.tool);
    try {
      let out;
      if (j.tool === "gmailDraft") {
        const mime =
          "To: " +
          a.email +
          "\r\nSubject: =?UTF-8?B?" +
          to64(enc.encode(a.subject)) +
          "?=\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n" +
          a.text;
        out = await api(mail + "/drafts", {
          message: {
            raw: to64(enc.encode(mime))
              .replaceAll("+", "-")
              .replaceAll("/", "_")
              .replace(/=+$/, ""),
          },
        });
      } else if (j.tool === "calendarEvent")
        out = await api(calendar + "?sendUpdates=none", {
          id: j.id.replaceAll("-", ""),
          summary: a.title,
          start: { dateTime: a.start },
          end: { dateTime: a.end },
        });
      else if (j.tool === "slackPost")
        out = await api("https://slack.com/api/chat.postMessage", {
          channel: a.channel,
          text: a.text,
          unfurl_links: false,
          unfurl_media: false,
          mrkdwn: false,
          client_msg_id: j.id,
        });
      else
        out = await api(crm, {
          properties: { email: a.email, company: a.company },
        });
      j.receipt = String(out.id || out.ts || "Verify at provider");
      j.status = out.id || out.ts ? "Confirmed" : "Verify";
    } catch {
      j.status = "Verify";
      j.receipt =
        "No confirmed receipt. Check the destination before retrying.";
    }
    await save(j.status + " · " + j.tool);
    return data();
  }
  assert(ready(env, p), "Provider not configured", 503);
  if (x.op === "linkNative") {
    const nonce = crypto.randomUUID();
    await env.DB.prepare("DELETE FROM handshakes WHERE expires<?")
      .bind(Date.now())
      .run();
    await env.DB.prepare(
      "INSERT INTO handshakes(nonce,owner,service,expires) VALUES(?,?,?,?)",
    )
      .bind(nonce, owner, p, Date.now() + 600000)
      .run();
    const query = new URLSearchParams({
      response_type: "code",
      client_id: env[p.toUpperCase() + "_CLIENT_ID"],
      redirect_uri: redirect(env, p),
      scope: config[p][2],
      state: nonce,
      ...(p === "google" ? { access_type: "offline", prompt: "consent" } : {}),
    });
    return result({ url: config[p][0] + "?" + query });
  }
  if (x.op === "unlinkNative") {
    await env.DB.prepare("DELETE FROM vault WHERE owner=? AND service=?")
      .bind(owner, p)
      .run();
    await env.DB.prepare("DELETE FROM handshakes WHERE owner=? AND service=?")
      .bind(owner, p)
      .run();
    await save("Disconnected " + p);
    return data();
  }
  if (x.op === "readNative") {
    const api = client(await credentials(env, owner, p));
    let rows = [];
    if (p === "slack")
      return result({
        channels: (
          await api(
            "https://slack.com/api/conversations.list?types=public_channel&exclude_archived=true&limit=100",
          )
        ).channels.map((c) => ({
          name: c.name,
          id: c.id,
          member: c.is_member,
        })),
      });
    if (p === "hubspot")
      rows = (
        await api(crm + "?limit=25&properties=firstname,lastname,email,company")
      ).results.map(({ id, properties: i }) => ({
        area: "Sales",
        title: i.company || i.email || "Contact " + id,
        contact: [i.firstname, i.lastname].filter(Boolean).join(" "),
        email: i.email || "",
        notes: "HubSpot contact " + id,
      }));
    else if (x.kind === "calendar")
      rows = (
        await api(
          calendar +
            "?singleEvents=true&orderBy=startTime&maxResults=15&timeMin=" +
            encodeURIComponent(new Date().toISOString()),
        )
      ).items
        .filter((i) => i.status !== "cancelled")
        .map((i) => ({
          area: "Operations",
          title: i.summary || "Meeting",
          due: (i.start.date || i.start.dateTime).slice(0, 10),
          notes: (i.start.dateTime || i.start.date) + " · " + i.htmlLink,
        }));
    else {
      const inbox = await api(mail + "/messages?labelIds=INBOX&maxResults=5");
      rows = await Promise.all(
        (inbox.messages || []).map(async (m) => {
          const d = await api(
            mail +
              "/messages/" +
              encodeURIComponent(m.id) +
              "?format=metadata&metadataHeaders=Subject&metadataHeaders=From",
          );
          const field = (n) =>
            d.payload.headers.find((h) => h.name.toLowerCase() === n)?.value;
          return {
            area: "Customer success",
            title: field("subject") || "Email " + m.id,
            contact: field("from") || "",
            notes: "Gmail thread " + d.threadId,
          };
        }),
      );
    }
    return result({ rows });
  }
  assert(
    x.op === "proposeNative" &&
      Object.hasOwn(actions, x.tool) &&
      actions[x.tool] === p,
    "Invalid action",
  );
  const conn = await env.DB.prepare(
    "SELECT revision FROM vault WHERE owner=? AND service=?",
  )
    .bind(owner, p)
    .first();
  assert(conn, "Connect first");
  const a = x.args || {};
  const field = (k, n = 200) => {
    const v = String(a[k] || "").trim();
    assert(v && v.length <= n, "Check " + k);
    return v;
  };
  const email = () => {
    const v = field("email");
    assert(
      /^[a-zA-Z0-9._+%-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v),
      "Enter one valid address",
    );
    return v;
  };
  let args;
  if (x.tool === "gmailDraft")
    args = {
      email: email(),
      subject: field("subject", 140),
      text: field("text", 8000),
    };
  if (x.tool === "hubspotContact")
    args = { email: email(), company: field("company") };
  if (x.tool === "calendarEvent") {
    const t = Date.parse(a.start);
    assert(t > Date.now() && Number.isFinite(t), "Choose a future time");
    args = {
      title: field("title"),
      start: new Date(t).toISOString(),
      end: new Date(t + 1800000).toISOString(),
    };
  }
  if (x.tool === "slackPost") {
    args = { text: field("text", 3000), channel: field("channel") };
    assert(
      /^C[A-Z0-9]+$/.test(args.channel) &&
        !/<[!@]|@(channel|here|everyone)/i.test(args.text),
      "Check the channel and remove mentions",
    );
  }
  if (args.email)
    assert(
      !s.records.some(
        (r) =>
          r.stage === "Opted out" &&
          r.email.toLowerCase() === args.email.toLowerCase(),
      ),
      "Contact opted out",
    );
  const row = x.recordId ? s.records.find((i) => i.id === x.recordId) : null;
  if (x.recordId)
    assert(
      row && row.status === "Open" && row.stage !== "Opted out",
      "Record unavailable",
    );
  s.jobs.unshift({
    ...(row ? { recordId: row.id, snapshot: JSON.stringify(row) } : {}),
    id: crypto.randomUUID(),
    created: new Date().toISOString(),
    status: "Pending",
    native: true,
    revision: conn.revision,
    tool: x.tool,
    args,
  });
  await save("Proposed " + x.tool);
  return data();
}
