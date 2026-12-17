import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown, X } from "lucide-react";
export function Mark({ big = false }) {
  const id = React.useId()
    .replaceAll(":", "")
    .replaceAll("«", "")
    .replaceAll("»", "");
  return (
    <svg
      width={big ? 94 : 40}
      height={big ? 94 : 40}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2=".65" y2="0">
          <stop stopColor="#3520cb" />
          <stop offset=".48" stopColor="#285ef4" />
          <stop offset="1" stopColor="#35d4fe" />
        </linearGradient>
      </defs>
      <g fill={"url(#" + id + ")"} transform="rotate(-14 32 32)">
        <path d="M5 33C5 15 16 6 33 6H57C56 14 51 20 43 20H27C17 20 12 25 5 33ZM59 31C59 49 48 58 31 58H7C8 50 13 44 21 44H37C47 44 52 39 59 31Z" />
        <path d="M6 46C10 31 20 26 30 26H41C48 26 54 22 58 18C54 33 44 38 34 38H23C16 38 10 42 6 46Z" />
      </g>
    </svg>
  );
}
const tools = [
  [
    "google-gmail",
    "Gmail",
    "Turn the latest inbox subjects into work and prepare an editable Gmail draft.",
  ],
  [
    "slack-icon",
    "Slack",
    "Pick a public channel and review the exact message before posting.",
  ],
  [
    "google-calendar",
    "Calendar",
    "Check your upcoming schedule and reserve a conflict-free half hour.",
  ],
  [
    "hubspot",
    "HubSpot",
    "Bring contacts into the sales pipeline or propose a new contact.",
  ],
  [
    "github-icon",
    "GitHub",
    "Preview public issues and choose whether to import them.",
  ],
  [
    "google-gemini-icon",
    "Gemini",
    "Ask questions about open records after configuring Gemini.",
  ],
];
export function OrbitTools({ paused }) {
  const [item, pick] = useState(null);
  return (
    <div className="orbital" aria-label="Integration capabilities">
      <svg className="paths" viewBox="0 0 500 500" aria-hidden="true">
        <circle cx="250" cy="250" r="211" />
        <circle cx="250" cy="250" r="175" strokeDasharray="2 7" />
        {tools.map(([, name], i) => (
          <path
            key={name}
            d="M250 250Q300 155 250 39"
            transform={"rotate(" + i * 60 + " 250 250)"}
          />
        ))}
      </svg>
      <div className="core">
        <Mark big />
      </div>
      {tools.map(([slug, name], i) => {
        let a = (i * Math.PI) / 3;
        return (
          <motion.button
            key={name}
            className="floattool"
            aria-label={name}
            aria-pressed={item === i}
            style={{
              left: 50 + 42.2 * Math.sin(a) + "%",
              top: 50 - 42.2 * Math.cos(a) + "%",
            }}
            onClick={() => pick(item === i ? null : i)}
            animate={
              paused
                ? { y: 0, rotate: 0 }
                : { y: [-6, 7, -6], rotate: [-3, 3, -3] }
            }
            transition={{
              repeat: paused ? 0 : Infinity,
              duration: 4 + i * 0.3,
              delay: paused ? 0 : i * 0.18,
              ease: "easeInOut",
            }}
          >
            <img src={BRANDS[slug]} alt="" />
          </motion.button>
        );
      })}
      <AnimatePresence>
        {item !== null && (
          <motion.div
            className="hint"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            key={item}
          >
            <button
              className="icon"
              aria-label="Close tip"
              onClick={() => pick(null)}
            >
              <X />
            </button>
            <b>{tools[item][1]}</b>
            <p>{tools[item][2]}</p>
            <a href="#connections">View connections</a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
const faq = [
  [
    "Who is Swayline for?",
    "Small design and development agencies that manage retainers, project handoffs and payment reminders across several tools.",
  ],
  [
    "Can I try it without connecting my inbox?",
    "Yes. Start with a CSV export or enter a single record. You can also preview issues from a public GitHub repository.",
  ],
  [
    "Will it send a message on its own?",
    "No. The direct Gmail action saves a draft. Slack messages require an explicit review and confirmation. Moving a sales card schedules an internal follow-up only.",
  ],
  [
    "What can I connect?",
    "Google, Slack and HubSpot require provider credentials and individual sign-in. The Connections screen shows which services are configured. A logo describes a supported workflow, not a connected account.",
  ],
  [
    "What does AI see?",
    "The configured model receives the question, saved business notes and relevant record data when you ask it for help. Use non-sensitive data for testing. You can use rule-based checks without a model.",
  ],
  [
    "How do I leave?",
    "Export the workspace in Activity and disconnect external providers in Connections. Revoke the apps with each provider as well. Use the support form to request account deletion.",
  ],
];
export const pages = {
  about: [
    "About Swayline",
    "We are building Swayline for agency owners who still carry client commitments in their heads. We start with overdue invoices, follow-ups and handoffs.",
    "The product is in private testing. Our current goal is to measure how many follow-ups teams catch and how often they need to edit a draft.",
  ],
  careers: [
    "Careers",
    "There are no open roles today. We will publish openings here when hiring begins.",
  ],
  privacy: [
    "Privacy overview",
    "The workspace stores records, notes, action inputs and an activity history. Access requests store your email, company and acquisition source. The founder can review access requests and workspace counts.",
    "AI requests share selected context with the configured provider. Connector actions send inputs to their destination. Disconnecting clears locally stored OAuth tokens. Revoke permissions with the provider too.",
    "Export data from Activity. For access or deletion requests use Support. Avoid confidential, medical and regulated data during the pilot.",
  ],
  terms: [
    "Pilot terms",
    "Use only records and accounts you are authorized to manage. Verify recipients, amounts and dates before every external action.",
    "The pilot is for evaluating workflows. No guaranteed savings, automated legal decisions or payment collection. No payment is taken through this site.",
  ],
  security: [
    "Security overview",
    "Accounts are isolated by server-verified identity. Direct provider tokens are encrypted before storage. External writes go through review.",
    "Use an authenticator for your account where available, keep shared devices locked and disconnect unused services. Report suspected issues through Support without including passwords, tokens or customer data.",
  ],
  help: [
    "Getting started",
    "Open the workspace and choose Import. Download the empty template. Enter a title and a function such as Finance. Add Total, Paid, Currency, Invoice ID and a due date in YYYY-MM-DD format.",
    "Review the preview and import. Open an overdue item, check the draft against the original invoice, and save it. No funds move.",
    "Use Pipeline to schedule a follow-up, Connections to authorize tools, Approvals to review writes and Activity to export your records.",
  ],
  support: [
    "Support",
    "Request help with access, data removal or a workflow. We use your address to follow up. Do not send passwords or customer data.",
  ],
  pilot: [
    "Request a pilot",
    "Test one client workflow with your own team. Request a place below. There is no charge to join the list.",
  ],
};
export function Request({ support }) {
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = e.currentTarget;
        wait(true);
        try {
          const r = await fetch("/api", {
            method: "POST",
            headers: { "content-type": "application/json", "x-swayline": "1" },
            body: JSON.stringify({
              op: "request",
              support: !!support,
              ...Object.fromEntries(new FormData(f)),
              source: support
                ? "Support"
                : sessionStorage.getItem("ref") || "Direct",
              consent: true,
            }),
          });
          if (!r.ok) throw Error();
          set("Request received.");
          f.reset();
        } catch {
          set("Unable to save. Please check your details and try again later.");
        } finally {
          wait(false);
        }
      }}
    >
      <label>
        Work email
        <input type="email" name="email" required maxLength={240} />
      </label>
      <label>
        {support ? "Topic and company" : "Company"}
        <input name="company" maxLength={100} required />
      </label>
      <label className="consent">
        <input type="checkbox" required />
        Contact me about this request.
      </label>
      <button className="primary" disabled={busy}>
        {busy ? "Saving…" : "Submit request"}
      </button>
      <p role="status">{msg}</p>
    </form>
  );
}
export function Page({ name, Logo }) {
  const [title, ...body] = pages[name];
  useEffect(() => window.scrollTo(0, 0), [name]);
  return (
    <motion.main
      className="copyPage"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <Logo />
      <h2>{title}</h2>
      {body.map((t) => (
        <p key={t}>{t}</p>
      ))}
      {["pilot", "support"].includes(name) ? (
        <Request support={name === "support"} />
      ) : (
        <a className="btn primary" href="#workspace">
          Open workspace
        </a>
      )}
      <div className="row flex">
        <a href="#home">Home</a>
        <a href="#support">Support</a>
        <a href="#privacy">Privacy</a>
      </div>
    </motion.main>
  );
}
export function Bottom({ Logo }) {
  const [open, set] = useState(0);
  return (
    <>
      <section id="pricing" className="wrap price">
        <div>
          <small>Founding pilot</small>
          <h2>
            Start with one
            <br />
            client workflow.
          </h2>
          <p>
            Bring a small set of invoices and client follow-ups. Review your
            first queue with the founder and track what changes over 30 days.
          </p>
        </div>
        <div>
          <h3>
            $99 <span>/ 30 days</span>
          </h3>
          <p>Proposed pilot price in USD. No automatic renewal.</p>
          {[
            "One operator workspace",
            "Guided setup and import",
            "Weekly workflow review",
          ].map((v) => (
            <div key={v} className="row">
              <Check size={18} />
              {v}
            </div>
          ))}
          <a href="#pilot" className="btn primary">
            Request a pilot
          </a>
        </div>
      </section>
      <section id="faq" className="wrap faq">
        <small>FAQ</small>
        <h2>Before you start</h2>
        {faq.map(([q, a], i) => (
          <article key={q}>
            <button
              aria-expanded={open === i}
              onClick={() => set(open === i ? -1 : i)}
            >
              {q}
              <ChevronDown />
            </button>
            <AnimatePresence>
              {open === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                >
                  <p>{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </article>
        ))}
      </section>
      <footer>
        <div className="wrap">
          <div className="foot">
            <div>
              <Logo />
              <p>Client operations for independent agencies.</p>
            </div>
            {[
              ["Product", "workflows", "integrations", "pricing", "workspace"],
              ["Company", "about", "careers", "pilot", "support"],
              ["Resources", "help", "privacy", "security", "terms"],
            ].map(([title, ...links]) => (
              <div key={title}>
                <b>{title}</b>
                {links.map((k) => (
                  <a key={k} href={"#" + k}>
                    {{
                      help: "Getting started",
                      pilot: "Request access",
                      workspace: "Open workspace",
                    }[k] || k}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div className="row between base">
            <span>© {new Date().getFullYear()} Swayline</span>
            <a href="#home">Back to top</a>
          </div>
        </div>
      </footer>
    </>
  );
}
