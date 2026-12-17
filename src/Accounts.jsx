import React, { useState as state, useEffect } from "react";
async function auth(action, params = {}) {
  const r = await fetch("/auth/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-swayline": "1" },
    body: JSON.stringify(params),
  });
  const d = await r.json();
  if (!r.ok && !d.mfa) throw Error(d.error || "Authentication failed");
  return d;
}
export function Login({ mfa, Logo }) {
  const [email, set] = state(""),
    [step, next] = state(mfa ? "mfa" : "code"),
    [msg, tell] = state(""),
    [busy, wait] = state(false);
  return (
    <section className="copyPage">
      <Logo />
      <h2>Sign in</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          wait(true);
          try {
            const d = await auth(step, {
              email,
              code: new FormData(f).get("token"),
            });
            if (step === "code") {
              next("verify");
              tell("If your account is eligible, check your email for a code.");
            } else if (d.mfa) {
              next("mfa");
              tell("Use the code in your authenticator app.");
              f.reset();
            } else location.reload();
          } catch (e) {
            tell(e.message);
          } finally {
            wait(false);
          }
        }}
      >
        {step === "code" ? (
          <label>
            Work email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => set(e.target.value)}
              required
            />
          </label>
        ) : (
          <label>
            {step === "mfa" ? "Authenticator code" : "Email code"}
            <input
              key={step}
              name="token"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
          </label>
        )}
        <button className="primary" disabled={busy}>
          {step === "code" ? "Send sign-in code" : "Verify code"}
        </button>
        <p role="status">{msg}</p>
      </form>
      {step !== "code" && (
        <button
          onClick={() => {
            auth("logout").finally(() => location.reload());
          }}
        >
          Start again
        </button>
      )}
    </section>
  );
}
export function Account() {
  const [d, set] = state(null),
    [msg, tell] = state("");
  return (
    <>
      <h2>Account protection</h2>
      <p>
        Set up an authenticator before enabling founder access. Keep a secure
        backup of your authenticator. This flow is for first enrollment.
      </p>
      {!d ? (
        <button
          className="ghost"
          onClick={() =>
            auth("enroll")
              .then(set)
              .catch((e) => tell(e.message))
          }
        >
          Set up authenticator
        </button>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await auth("activate", {
                factor: d.factor,
                code: new FormData(e.target).get("code"),
              });
              location.hash = "workspace";
              location.reload();
            } catch (e) {
              tell(e.message);
            }
          }}
        >
          <p>
            Enter this private setup key in your authenticator. Do not share it.
          </p>
          <code>{d.secret}</code>
          <label>
            Authenticator code
            <input required name="code" inputMode="numeric" />
          </label>
          <button className="primary">Verify and enable</button>
        </form>
      )}
      <p>{msg}</p>
      <button
        className="dark"
        onClick={() =>
          auth("logout")
            .then(() => {
              location.hash = "home";
              location.reload();
            })
            .catch((e) => tell(e.message))
        }
      >
        Sign out
      </button>
    </>
  );
}
export function Founder({ call }) {
  const [v, set] = state();
  useEffect(() => {
    call("founder").then(set);
  }, []);
  if (!v) return <p>Checking access…</p>;
  return (
    <>
      <h2>Founder console</h2>
      <p>
        {v.accounts} saved workspaces · {v.leads.length} recent requests ·{" "}
        {v.leads.filter((i) => i.stage === "Pilot").length} pilots ·{" "}
        {v.leads.filter((i) => i.stage === "Customer").length} customers
      </p>
      {v.leads.map((l) => (
        <article className="line" key={l.id}>
          <b>{l.company}</b>
          <p>
            {l.email} · {l.source} · {l.created.slice(0, 10)}
          </p>
          <select
            aria-label="Lead stage"
            value={l.stage}
            onChange={async (e) => {
              const r = await call("qualify", {
                id: l.id,
                stage: e.target.value,
              });
              if (r) set(r);
            }}
          >
            {["New", "Conversation", "Pilot", "Customer", "Declined"].map(
              (k) => (
                <option key={k}>{k}</option>
              ),
            )}
          </select>
        </article>
      ))}
    </>
  );
}
export function Pipeline({ s, call, open }) {
  const leads = s.records.filter((i) => i.area === "Sales"),
    won = leads.filter((i) => i.stage === "Won").length;
  const stages = [
    "New",
    "Contacted",
    "Discovery",
    "Proposal",
    "Won",
    "Lost",
    "Opted out",
  ];
  return (
    <>
      <h2>Pipeline</h2>
      <p>
        Stages set the next internal reminder. No emails are sent. Opting out
        locks a contact.
      </p>
      <div className="stats">
        {[
          ["Leads", leads.length],
          ["Proposals", leads.filter((i) => i.stage === "Proposal").length],
          ["Won", won],
          [
            "Win share",
            leads.length ? Math.round((won / leads.length) * 100) + "%" : "—",
          ],
        ].map(([k, n]) => (
          <div key={k}>
            {k}
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <button className="primary" onClick={() => open({ area: "Sales" })}>
        Add lead
      </button>
      {leads.map((r) => (
        <article className="line" key={r.id}>
          <button onClick={() => open(r)}>{r.title}</button>
          <p>
            {r.contact} · {r.due ? "Follow up " + r.due : "No reminder"}
          </p>
          <select
            value={r.stage || "New"}
            aria-label={"Stage for " + r.title}
            disabled={r.stage === "Opted out"}
            onChange={(e) => {
              if (
                e.target.value !== "Opted out" ||
                confirm("Stop follow-ups for this contact?")
              )
                call("stage", { id: r.id, stage: e.target.value });
            }}
          >
            {stages.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          {r.stage === "Won" && (
            <button
              className="ghost"
              disabled={s.records.some((t) => t.onboarding === r.id + "-0")}
              onClick={() => call("onboard", { id: r.id })}
            >
              {s.records.some((t) => t.onboarding === r.id + "-0")
                ? "Onboarding started"
                : "Start onboarding"}
            </button>
          )}
        </article>
      ))}
    </>
  );
}
const services = [
  [
    "google",
    "Google Workspace",
    "google-gmail",
    ["gmail", "calendar"],
    ["gmailDraft", "calendarEvent"],
  ],
  ["slack", "Slack", "slack-icon", ["channels"], ["slackPost"]],
  ["hubspot", "HubSpot", "hubspot", ["contacts"], ["hubspotContact"]],
];
const labels = {
  gmailDraft: ["Create Gmail draft", "email", "subject", "text"],
  calendarEvent: ["Reserve 30 minutes", "title", "start"],
  slackPost: ["Post to Slack", "channel", "text"],
  hubspotContact: ["Create HubSpot contact", "company", "email"],
};
export function Direct({ s, call }) {
  const [view, set] = state(null),
    [msg, tell] = state("");
  return (
    <>
      <div className="direct">
        {services.map(([p, label, icon, reads, writes]) => {
          const status = s.services[p];
          return (
            <section key={p}>
              <img width="32" height="32" src={BRANDS[icon]} alt="" />
              <h3>{label}</h3>
              <p>
                {status === "offline"
                  ? "Awaiting setup"
                  : status === "ready"
                    ? "Ready to connect"
                    : "Linked"}
              </p>
              {status === "ready" && (
                <button
                  className="primary"
                  onClick={async () => {
                    const d = await call("linkNative", { provider: p });
                    if (d) location.assign(d.url);
                  }}
                >
                  Connect
                </button>
              )}
              {status === "linked" && (
                <>
                  {reads.map((kind) => (
                    <button
                      key={kind}
                      onClick={async () => {
                        const d = await call("readNative", {
                          provider: p,
                          kind,
                        });
                        if (d) set({ ...d, p, kind });
                      }}
                    >
                      Preview {kind}
                    </button>
                  ))}
                  {writes.map((tool) => (
                    <button key={tool} onClick={() => set({ p, tool })}>
                      {labels[tool][0]}
                    </button>
                  ))}
                  <button
                    className="danger"
                    onClick={async () => {
                      if (
                        confirm(
                          "Remove stored credentials? Revoke the app at the provider as well.",
                        )
                      ) {
                        await call("unlinkNative", { provider: p });
                        set(null);
                      }
                    }}
                  >
                    Disconnect
                  </button>
                </>
              )}
            </section>
          );
        })}
      </div>
      {view?.rows && (
        <section>
          <h3>Review {view.kind}</h3>
          {view.rows.map((r, i) => (
            <p key={i}>
              {r.title} · {r.contact || r.due}
            </p>
          ))}
          {view.rows.length ? (
            <button
              className="primary"
              onClick={() =>
                call("add", { rows: view.rows, source: view.kind })
              }
            >
              Import {view.rows.length} records
            </button>
          ) : (
            <p>Nothing to import.</p>
          )}
        </section>
      )}
      {view?.channels && (
        <section>
          <h3>Public channels</h3>
          {view.channels.map((c) => (
            <button
              key={c.id}
              disabled={!c.member}
              onClick={() =>
                set({ tool: "slackPost", p: "slack", channel: c.id })
              }
            >
              #{c.name} · {c.member ? c.id : "Invite the app first"}
            </button>
          ))}
        </section>
      )}
      {view?.tool && (
        <form
          key={view.tool}
          onSubmit={async (e) => {
            e.preventDefault();
            let args = Object.fromEntries(new FormData(e.target));
            if (args.start) args.start = new Date(args.start).toISOString();
            const d = await call("proposeNative", {
              provider: view.p,
              tool: view.tool,
              args,
            });
            if (d) location.hash = "approvals";
            else tell("Review the error above.");
          }}
        >
          <h3>{labels[view.tool][0]}</h3>
          {labels[view.tool].slice(1).map((k) => (
            <label key={k}>
              {k === "start"
                ? "Start in local time"
                : k === "channel"
                  ? "Slack channel ID"
                  : k}
              {k === "text" ? (
                <textarea name={k} required />
              ) : (
                <input
                  name={k}
                  required
                  defaultValue={view[k] || ""}
                  type={
                    k === "start"
                      ? "datetime-local"
                      : k === "email"
                        ? "email"
                        : "text"
                  }
                />
              )}
            </label>
          ))}
          <button className="primary">Submit for approval</button>
          <p>{msg}</p>
        </form>
      )}
    </>
  );
}
