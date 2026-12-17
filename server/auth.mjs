import { createClient } from "@supabase/supabase-js";
import { digest, throttle } from "../worker/security.js";
import { seal } from "../worker/providers.js";
const json = (v, status = 200, headers = {}) =>
  Response.json(v, {
    status,
    headers: { "cache-control": "no-store", ...headers },
  });
function clientFor(cfg) {
  return createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  }).auth;
}
const cookie = "__Host-swayline";
const set = (value, ttl) => ({
  "Set-Cookie":
    cookie +
    "=" +
    value +
    "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" +
    ttl,
});
export async function auth(req, env, ip, client = clientFor) {
  const url = new URL(req.url),
    path = url.pathname,
    db = env.DB;
  const sid = req.headers
    .get("cookie")
    ?.split(/; */)
    .find((i) => i.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  const hash = sid ? await digest(sid) : null;
  const stored = hash
    ? await db
        .prepare("SELECT payload FROM sessions WHERE id=? AND expires>?")
        .bind(hash, Date.now())
        .first()
    : null;
  const current = stored
    ? await seal(env.TOKEN_KEY, hash, stored.payload, true)
    : null;
  let x;
  const login = path.startsWith("/auth/");
  const denied = () => json({ error: "Sign in again or check the code." }, 401);
  const expire = async () => {
    if (hash)
      await db.prepare("DELETE FROM sessions WHERE id=?").bind(hash).run();
  };
  const establish = async (session) => {
    const id = crypto.randomUUID() + crypto.randomUUID(),
      key = await digest(id);
    const ttl = Math.min(
      3600,
      Math.floor(session.expires_at - Date.now() / 1000),
    );
    if (!Number.isFinite(ttl) || ttl <= 0) return denied();
    const claims = JSON.parse(
      Buffer.from(session.access_token.split(".")[1], "base64url"),
    );
    const payload = {
      token: session.access_token,
      uid: session.user.id,
      aal: claims.aal,
    };
    await expire();
    await db
      .prepare("DELETE FROM sessions WHERE expires<?")
      .bind(Date.now())
      .run();
    await db
      .prepare("INSERT INTO sessions(id,payload,expires) VALUES(?,?,?)")
      .bind(
        key,
        await seal(env.TOKEN_KEY, key, payload),
        Date.now() + ttl * 1000,
      )
      .run();
    return json({ ok: true }, 200, set(id, ttl));
  };
  if (login) {
    if (
      req.method !== "POST" ||
      req.headers.get("origin") !== env.APP_ORIGIN ||
      req.headers.get("x-swayline") !== "1"
    )
      return json({}, 403);
    await throttle(db, "login", ip, 18, 600000);
    x = await req.json();
    if (path === "/auth/logout") {
      await expire();
      return json({ ok: true }, 200, set("", 0));
    }
    if (path === "/auth/code" || path === "/auth/verify") {
      const email = String(x.email || "")
        .trim()
        .toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
        return denied();
      const sdk = client(env);
      if (path === "/auth/code") {
        await throttle(db, "email", email, 3, 600000);
        const { error } = await sdk.signInWithOtp({
          email,
          options: { shouldCreateUser: env.ALLOW_SIGNUPS === "true" },
        });
        if (error && error.status >= 500)
          return json({ error: "Email delivery is unavailable." }, 503);
        return json({ ok: true });
      }
      const { data, error } = await sdk.verifyOtp({
        email,
        token: String(x.code),
        type: "email",
      });
      return error || !data.session?.user.email_confirmed_at
        ? denied()
        : establish(data.session);
    }
  }
  if (!current) return login ? denied() : {};
  const { data, error } = await client(env).getUser(current.token);
  if (error || data.user?.id !== current.uid) {
    await expire();
    return login ? denied() : {};
  }
  const factor = data.user.factors?.find(
    (f) => f.factor_type === "totp" && f.status === "verified",
  );
  const founder = !!env.FOUNDER_USER_ID && current.uid === env.FOUNDER_USER_ID;
  if (path === "/auth/enroll" && !factor && !founder) {
    const v = await fetch(env.SUPABASE_URL + "/auth/v1/factors", {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + current.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        factor_type: "totp",
        friendly_name: "Swayline " + Date.now(),
      }),
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    if (!v.ok) return denied();
    const f = await v.json();
    return json({ factor: f.id, secret: f.totp.secret });
  }
  if (founder && !factor)
    return json({ error: "A verified authenticator is required." }, 403);
  if (
    current.aal !== "aal2" &&
    (factor || founder || path === "/auth/activate")
  ) {
    const target =
      factor ||
      (path === "/auth/activate" &&
        !founder &&
        data.user.factors?.find(
          (f) =>
            f.id === x.factor &&
            f.status === "unverified" &&
            f.factor_type === "totp",
        ));

    if (!target)
      return json(
        {
          error:
            "Founder access requires a verified Supabase TOTP factor before sign-in.",
        },
        403,
      );
    if (path !== "/auth/mfa" && path !== "/auth/activate")
      return json({ error: "Authenticator code required", mfa: true }, 401);
    const post = async (endpoint, body) => {
      const r = await fetch(
        env.SUPABASE_URL +
          "/auth/v1/factors/" +
          encodeURIComponent(target.id) +
          "/" +
          endpoint,
        {
          method: "POST",
          headers: {
            apikey: env.SUPABASE_PUBLISHABLE_KEY,
            Authorization: "Bearer " + current.token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
          redirect: "error",
          signal: AbortSignal.timeout(12000),
        },
      );
      return r.ok ? r.json() : null;
    };
    const challenge = await post("challenge", {});
    if (!challenge) return denied();
    const session = await post("verify", {
      challenge_id: challenge.id,
      code: String(x.code),
    });
    if (!session?.access_token) return denied();
    session.user = data.user;
    session.expires_at ??= Math.floor(Date.now() / 1000) + session.expires_in;
    return establish(session);
  }
  if (login) return json({}, 404);
  return { owner: current.uid, founder: founder && current.aal === "aal2" };
}
