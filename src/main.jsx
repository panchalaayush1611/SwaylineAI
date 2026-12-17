import { Mark, Bottom, Page, pages, OrbitTools } from "./Launch.jsx";
import { Login, Account, Pipeline, Direct, Founder } from "./Accounts.jsx";
const referral = new URLSearchParams(location.search).get("utm_source");
if (referral && /^[a-z0-9_-]{1,48}$/i.test(referral))
  sessionStorage.setItem("ref", referral);
import { floatBrief, localDraft } from "./companion.js";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  Pause,
  Play,
  Menu,
  X,
  Plus,
  Check,
  ChevronDown,
  Orbit,
  ChartNoAxesCombined,
  CalendarClock,
  UserRound,
  Wallet,
  Scale,
  Headphones,
  ShoppingBag,
  Database,
  Layers,
  ShieldCheck,
  Workflow,
  BookOpen,
  History,
  Unplug,
  Inbox,
  Search,
  FileUp,
  RefreshCw,
  Download,
  Copy,
  Trash2,
  Pencil,
  Mail,
  Mic,
  Volume2,
  CalendarPlus,
  SendHorizontal,
  PanelLeft,
  Globe,
  LoaderCircle,
  CheckCircle2,
  FileText,
  Activity,
  ChevronRight,
} from "lucide-react";
import Papa from "papaparse";
import Flow from "./Flow.jsx";
import { areas, workflows, fields, analyze, brief, toolkits } from "./logic.js";
const icons = [
  Orbit,
  ChartNoAxesCombined,
  CalendarClock,
  UserRound,
  Wallet,
  Scale,
  Headphones,
  ShoppingBag,
  Database,
];
const today = () => {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const date = (s) =>
  new Date(s).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
function saveFile(filename, data, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Logo() {
  return (
    <a className="logo" href="#home">
      <Mark /> Swayline
    </a>
  );
}
function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} data-lenis-prevent>
      <div className="row between">
        <h3>{title}</h3>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
const reduce = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
function Landing() {
  const [paused, pause] = state(reduce),
    [tab, set] = state(4),
    [info, show] = state(""),
    [menu, toggle] = state(false),
    [hours, change] = state(10),
    [minutes, mins] = state(12);
  useEffect(() => {
    if (paused) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ autoRaf: true, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".intro>*",
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.075,
          duration: 0.62,
          ease: "power2.out",
        },
      );
      gsap.utils.toArray(".reveal").forEach((el) =>
        gsap.fromTo(
          el,
          { opacity: 0.1, y: 46 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            scrollTrigger: { trigger: el, start: "top 93%" },
          },
        ),
      );
    });
    return () => {
      ctx.revert();
      lenis.destroy();
    };
  }, [paused]);
  const Icon = icons[tab];
  return (
    <div className={"landing " + (paused ? "paused" : "")} id="home">
      <header>
        <div className="wrap row between">
          <Logo />
          <nav className={menu ? "shown" : ""} onClick={() => toggle(false)}>
            <a href="#product">Product</a>
            <a href="#workflows">Workflows</a>
            <a href="#integrations">Integrations</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <a className="btn dark" href="#workspace">
            Open workspace
          </a>
          <button
            aria-label="Menu"
            className="icon mobile"
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <section className="hero wrap">
          <div className="intro">
            <div className="eyebrow">
              <span className="pulse" /> Client operations for agencies
            </div>
            <h1>
              Keep clients
              <br />
              in <em>the loop.</em>
            </h1>
            <p>
              Track overdue invoices, prepare follow-ups and hand off new
              projects. Review every message before it goes out.
            </p>
            <div className="row buttons">
              <a className="btn primary" href="#workspace">
                Get started
              </a>
              <a className="btn ghost" href="#product">
                <Play size={16} fill="currentColor" /> See how it works
              </a>
            </div>
          </div>
          <div className="art">
            <Flow paused={paused} />
            <OrbitTools paused={paused} />
            <button
              className="pause"
              aria-label={paused ? "Play motion" : "Pause motion"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        </section>
        <div className="belt wrap">
          <span>Ways to work</span>
          <div>
            {[4, 0, 2, 1, 5, 7].map((i) => {
              const I = icons[i];
              return (
                <a key={i} href="#workflows" onClick={() => set(i)}>
                  <I />
                  {areas[i]}
                </a>
              );
            })}
          </div>
        </div>
        <section id="product" className="wrap block reveal">
          <small>How it works</small>
          <h2>
            From incoming work
            <br />
            to a clear decision.
          </h2>
          <div className="steps">
            {[
              [
                FileUp,
                "Bring your records",
                "Add a request, import a CSV or pull open issues from a public GitHub repository.",
              ],
              [
                Layers,
                "Review the details",
                "See which invoices are overdue, compare balances and edit follow-ups against the original records.",
              ],
              [
                ShieldCheck,
                "Stay in control",
                "Review the tool and its inputs before execution. Check the receipt and the activity log afterward.",
              ],
            ].map(([I, t, d]) => (
              <article key={t}>
                <I />
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="workflows" className="wrap block reveal">
          <small>Workflows</small>
          <h2>Find your starting point.</h2>
          <div className="row split">
            <div className="choices">
              {areas.map((a, i) => (
                <button
                  className={tab === i ? "active" : ""}
                  onClick={() => set(i)}
                  key={a}
                >
                  {a}
                </button>
              ))}
            </div>
            <div className="feature">
              <Icon />
              <h3>{workflows[tab]}</h3>
              <p>
                Start with {fields[tab].map((a) => a.toLowerCase()).join(", ")}{" "}
                and your notes.
              </p>
              <a className="btn dark" href={"#new/" + tab}>
                Add a record
              </a>
            </div>
          </div>
        </section>
        <section id="integrations" className="block wrap reveal">
          <small>Integrations</small>
          <h2>Work across tools.</h2>
          <p>
            Start with CSV and GitHub, then connect Google Workspace, Slack or
            HubSpot with your own account. Additional tools depend on connector
            availability.
          </p>
          <div className="ticker">
            <div>
              {[...toolkits, ...toolkits].map((t, i) => (
                <span key={i}>{t}</span>
              ))}
            </div>
          </div>
          <a className="btn primary" href="#connections">
            Explore connections
          </a>
        </section>
        <section className="wrap block calc reveal">
          <div>
            <small>Time calculator</small>
            <h2>What could you save?</h2>
            <p>
              Estimate hours per month from your own assumptions. Actual results
              depend on review time.
            </p>
          </div>
          <div>
            <strong>{((hours * minutes * 52) / 720).toFixed(1)} hours</strong>
            <label>
              Tasks per week · {hours}
              <input
                type="range"
                min="1"
                max="100"
                value={hours}
                onChange={(e) => change(+e.target.value)}
              />
            </label>
            <label>
              Minutes saved per task · {minutes}
              <input
                type="range"
                min="0"
                max="60"
                value={minutes}
                onChange={(e) => mins(+e.target.value)}
              />
            </label>
          </div>
        </section>
      </main>
      <Bottom Logo={Logo} />
    </div>
  );
}
function Editor({ item, call, close }) {
  const [a, set] = state(item.area || areas[2]);
  return (
    <Dialog title={item.id ? "Edit record" : "Add a record"} close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.target)),
            row = {
              ...v,
              values: Object.fromEntries(
                fields[areas.indexOf(a)].map((k) => [k, v[k]]),
              ),
            };
          if (
            await call(item.id ? "edit" : "add", {
              row,
              id: item.id,
              rows: [row],
            })
          )
            close();
        }}
      >
        <label>
          Function
          <select name="area" value={a} onChange={(e) => set(e.target.value)}>
            {areas.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <label>
          Title
          <input
            name="title"
            required
            maxLength="250"
            defaultValue={item.title}
          />
        </label>
        <div className="grid">
          {["Contact", "Email", "Due"].map((k) => (
            <label key={k}>
              {k}
              <input
                name={k.toLowerCase()}
                type={k === "Due" ? "date" : k === "Email" ? "email" : "text"}
                defaultValue={item[k.toLowerCase()]}
              />
            </label>
          ))}
          {fields[areas.indexOf(a)].map((k) => (
            <label key={k}>
              {k}
              <input
                name={k}
                maxLength="500"
                defaultValue={item.values?.[k]}
                type={
                  /^(Budget|Spend|Conversions|Total|Paid|Stock|Target stock|Cost|Margin %|System balance|Ledger balance)$/.test(
                    k,
                  )
                    ? "number"
                    : "text"
                }
                step="any"
              />
            </label>
          ))}
        </div>
        <label>
          Notes
          <textarea name="notes" maxLength="10000" defaultValue={item.notes} />
        </label>
        <button className="primary">Save record</button>
      </form>
    </Dialog>
  );
}
function Importer({ call, close }) {
  const [rows, set] = state([]),
    [src, source] = state(""),
    [repo, type] = state(""),
    [msg, tell] = state("");
  const cols = [
    "title",
    "area",
    "contact",
    "email",
    "due",
    "notes",
    ...new Set(fields.flat()),
  ];
  return (
    <Dialog title="Import records" close={close}>
      <h4>CSV file</h4>
      <p>
        Use a header row, one title per row and YYYY-MM-DD dates. Function names
        must match the workspace. Missing functions default to Operations.
      </p>
      <button
        className="link"
        onClick={() =>
          saveFile("template.csv", cols.join(",") + "\n", "text/csv")
        }
      >
        Download empty template
      </button>
      <input
        type="file"
        accept=".csv"
        onChange={async (e) => {
          const f = e.target.files[0];
          if (!f) return;
          set([]);
          if (f.size > 300000) return tell("Maximum file size is 300 KB.");
          const d = Papa.parse(await f.text(), {
            header: true,
            skipEmptyLines: "greedy",
            transformHeader: (h) =>
              cols.find((k) => k.toLowerCase() === h.trim().toLowerCase()) || h,
          });
          if (d.errors.length || !d.meta.fields.includes("title"))
            return tell("Check the header and column counts.");
          source("CSV");
          tell("");
          set(
            d.data.map((v) => ({
              title: v.title,
              area: v.area || "Operations",
              due: v.due,
              notes: v.notes,
              contact: v.contact,
              email: v.email,
              values: Object.fromEntries(fields.flat().map((k) => [k, v[k]])),
            })),
          );
        }}
      />
      <h4>Public GitHub issues</h4>
      <p>
        Preview up to ten open issues from the latest 30 issues and pull
        requests.
      </p>
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          set([]);
          const d = await call("github", { repo });
          if (d) {
            source("GitHub · " + repo);
            set(d.rows);
            tell(d.rows.length ? "" : "No open issues in this page.");
          }
        }}
      >
        <input
          placeholder="owner/repository"
          value={repo}
          onChange={(e) => type(e.target.value)}
          required
        />
        <button className="dark">Preview</button>
      </form>
      {msg && <p>{msg}</p>}
      {rows.length > 0 && (
        <>
          <h4>
            {src} · {rows.length} records
          </h4>
          <div className="preview">
            {rows.map((r, i) => (
              <p key={i}>
                {r.area} · {r.title}
              </p>
            ))}
          </div>
          <button
            className="primary"
            onClick={async () => {
              if (await call("add", { rows, source: src })) close();
            }}
          >
            Import records
          </button>
        </>
      )}
    </Dialog>
  );
}
function Detail({ r, call, close, ai, edit, google }) {
  const { flag, reason, draft } = analyze(r, today()),
    [text, set] = state(r.draft ?? draft),
    [time, when] = state("10:00"),
    [msg, show] = state("");
  function ics() {
    const start = new Date(r.due + "T" + time);
    if (!Number.isFinite(+start)) return;
    const stamp = (d) =>
      d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const title = r.title.replace(/[\r\n]/g, " ").replace(/[\\;,]/g, "\\$&");
    saveFile(
      "meeting.ics",
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Swayline//EN",
        "BEGIN:VEVENT",
        "UID:" + r.id + "@swayline",
        "DTSTAMP:" + stamp(new Date()),
        "DTSTART:" + stamp(start),
        "DTEND:" + stamp(new Date(+start + 1800000)),
        "SUMMARY:" + title,
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ].join("\r\n"),
      "text/calendar",
    );
  }
  return (
    <Dialog title={r.title} close={close}>
      <p>
        {r.area} · {r.source} · {r.status} · {r.due || "No deadline"}
      </p>
      <div className="notice">
        <b>{flag}</b> · {reason}
      </div>
      <p>{[r.contact, r.email].filter(Boolean).join(" · ")}</p>
      {Object.entries(r.values)
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k}>
            {k} · {v}
          </div>
        ))}
      <p className="pre">{r.notes}</p>
      {r.stage === "Opted out" ? (
        <div className="notice">Contact opted out. Follow-ups are blocked.</div>
      ) : (
        <>
          <label>
            Editable draft
            <textarea
              value={text}
              rows={6}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div className="row flex">
            <button
              className="primary"
              onClick={async () => {
                if (await call("draft", { id: r.id, text }))
                  show("Draft saved");
              }}
            >
              Save draft
            </button>
            <button
              className="ghost"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(text);
                  show("Copied");
                } catch {
                  show("Select the text to copy manually.");
                }
              }}
            >
              <Copy /> Copy
            </button>
            {r.email && /^[^\s?&]+@[^\s?&]+$/.test(r.email) && (
              <a
                className="btn ghost"
                href={
                  "mailto:" +
                  encodeURIComponent(r.email) +
                  "?subject=" +
                  encodeURIComponent(r.title) +
                  "&body=" +
                  encodeURIComponent(text)
                }
              >
                <Mail /> Open mail
              </a>
            )}
            {google && r.email && text && (
              <button
                className="ghost"
                onClick={async () => {
                  if (
                    await call("proposeNative", {
                      provider: "google",
                      tool: "gmailDraft",
                      args: { subject: r.title, email: r.email, text },
                      recordId: r.id,
                    })
                  ) {
                    close();
                    location.hash = "approvals";
                  }
                }}
              >
                Review Gmail draft
              </button>
            )}
            {ai && (
              <button
                className="ghost"
                onClick={async () => {
                  const d = await call("ask", {
                    id: r.id,
                    text:
                      "Prepare a draft for " + workflows[areas.indexOf(r.area)],
                  });
                  if (d) set(d.answer);
                }}
              >
                Draft with {ai}
              </button>
            )}
          </div>
        </>
      )}{" "}
      {msg && <p role="status">{msg}</p>}
      {r.due && (
        <>
          <h4>30-minute calendar file · local time</h4>
          <div className="row">
            <input
              aria-label="Meeting time"
              type="time"
              value={time}
              onChange={(e) => when(e.target.value)}
            />
            <button className="ghost" onClick={ics}>
              <CalendarPlus /> Download .ics
            </button>
          </div>
        </>
      )}
      <hr />
      <div className="row flex">
        <button
          className="dark"
          onClick={async () => {
            if (
              await call(r.status === "Open" ? "close" : "reopen", { id: r.id })
            )
              close();
          }}
        >
          {r.status === "Open" ? "Mark complete" : "Reopen"}
        </button>
        <button onClick={edit}>
          <Pencil /> Edit
        </button>
        <button
          className="danger"
          onClick={async () => {
            if (
              confirm("Remove this record and its draft?") &&
              (await call("remove", { id: r.id }))
            )
              close();
          }}
        >
          <Trash2 /> Remove
        </button>
      </div>
    </Dialog>
  );
}
function Connect({ call, s }) {
  const [q, query] = state(""),
    [list, set] = state([]),
    [kit, select] = state(null),
    [tool, choose] = state(null),
    [args, input] = state("{}"),
    [err, tell] = state(""),
    [url, link] = state("");
  async function search(t) {
    const d = await call(kit ? "tools" : "catalog", {
      query: t,
      slug: kit?.slug,
    });
    if (d) {
      set(d.items);
      tell(d.items.length ? "" : "No matching results.");
    }
  }
  return (
    <>
      <h2>Connections</h2>
      <Direct s={s} call={call} />
      <p>
        GitHub public issues and CSV imports are available in the inbox.
        Calendar files and email drafts are available inside records.
      </p>
      {!s.broker ? (
        <>
          <div className="notice">
            Additional services require a separately configured connector.
          </div>
          <h3>Additional services</h3>
          <div className="chips">
            {toolkits
              .filter(
                (k) =>
                  !["Gmail", "Google Calendar", "Slack", "HubSpot"].includes(k),
              )
              .map((k) => (
                <span key={k}>{k}</span>
              ))}
          </div>
        </>
      ) : (
        <>
          <p>
            Search the live Composio catalog. Review provider permissions before
            connecting. Each action requires a separate decision.
          </p>
          {kit && (
            <div className="row flex">
              <button
                className="ghost"
                onClick={() => {
                  select(null);
                  choose(null);
                  set([]);
                  query("");
                  link("");
                  tell("");
                }}
              >
                All services
              </button>
              <b>{kit.name}</b>
              <button
                className="primary"
                onClick={async () => {
                  const d = await call("link", { slug: kit.slug });
                  if (d) link(d.url);
                }}
              >
                Request sign-in
              </button>
              {url && (
                <a
                  className="btn dark"
                  target="_blank"
                  rel="noreferrer"
                  href={url}
                >
                  Authorize provider
                </a>
              )}
            </div>
          )}
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              search(q);
            }}
          >
            <input
              value={q}
              onChange={(e) => query(e.target.value)}
              placeholder={kit ? "Find an action" : "Search services"}
            />
            <button className="dark">Search</button>
          </form>
          {!kit && (
            <div className="chips">
              {toolkits
                .filter(
                  (k) =>
                    !["Gmail", "Google Calendar", "Slack", "HubSpot"].includes(
                      k,
                    ),
                )
                .map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      query(k);
                      search(k);
                    }}
                  >
                    {k}
                  </button>
                ))}
            </div>
          )}
          {err && <p>{err}</p>}
          {list.map((i) => (
            <button
              className="record"
              key={i.slug}
              onClick={() => {
                if (kit) {
                  choose(i);
                  input("{}");
                } else {
                  select(i);
                  set([]);
                  query("");
                }
              }}
            >
              {i.name} · {i.slug}
            </button>
          ))}
          {tool && (
            <Dialog title={tool.name} close={() => choose(null)}>
              <p>{tool.description}</p>
              <pre>{JSON.stringify(tool.schema, null, 2)}</pre>
              <label>
                Arguments · JSON
                <textarea
                  value={args}
                  onChange={(e) => input(e.target.value)}
                />
              </label>
              {s.ai && (
                <button
                  className="ghost"
                  onClick={async () => {
                    const instruction = prompt(
                      "Describe your action. The configured model will receive the schema, notes and open records.",
                    );
                    if (!instruction) return;
                    const d = await call("ask", {
                      text:
                        "Return only a JSON object of arguments for " +
                        tool.slug +
                        " to " +
                        instruction +
                        ". Do not invent IDs. Schema: " +
                        JSON.stringify(tool.schema).slice(0, 2200),
                    });
                    if (d) {
                      try {
                        input(JSON.stringify(JSON.parse(d.answer), null, 2));
                      } catch {
                        alert(
                          "Could not derive valid inputs. Enter the arguments manually.",
                        );
                      }
                    }
                  }}
                >
                  Prepare with {s.ai}
                </button>
              )}
              <button
                className="primary"
                onClick={async () => {
                  try {
                    if (
                      await call("propose", {
                        tool: tool.slug,
                        args: JSON.parse(args),
                      })
                    ) {
                      choose(null);
                      location.hash = "approvals";
                    }
                  } catch {
                    alert("Use valid JSON.");
                  }
                }}
              >
                Submit for review
              </button>
            </Dialog>
          )}
        </>
      )}
    </>
  );
}
function Workspace({ page }) {
  const [authStep, auth] = state(null);
  const [s, update] = state(null),
    [busy, wait] = state(false),
    [error, fail] = state(""),
    [modal, open] = state(null),
    [filter, set] = state("All"),
    [query, search] = state(""),
    [status, show] = state("Open"),
    [question, ask] = state(""),
    [answer, reply] = state(""),
    [context, notes] = state(""),
    [menu, toggle] = state(false),
    [url, web] = state("");
  const lock = useRef(false);
  const [onDevice, setDevice] = state(false);
  useEffect(() => {
    if (window.LanguageModel)
      window.LanguageModel.availability()
        .then((v) => setDevice(v === "available"))
        .catch(() => {});
  }, []);
  async function onAsk(text) {
    try {
      wait(true);
      reply(
        await localDraft(
          text,
          s.records.filter((i) => i.status === "Open").slice(0, 10),
          context,
        ),
      );
    } catch {
      fail(
        "On-device model could not process this request. Try a shorter prompt.",
      );
    } finally {
      wait(false);
    }
  }

  async function call(op, p = {}) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    fail("");
    try {
      const res = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-swayline": "1" },
        body: JSON.stringify({ op, version: s?.version, ...p }),
      });
      const v = await res.json();
      if (res.status === 401 && op === "load") {
        auth(v.mfa ? "mfa" : "login");
        return;
      }
      if (!res.ok) throw Error(v.error || "Request failed");
      if (v.records) {
        update(v);
        if (op === "add") {
          show("Open");
          set("All");
          search("");
          if (page !== "workspace" && page !== "pipeline")
            location.hash = "workspace";
        }
        if (op === "load" || op === "context") notes(v.context);
      }
      return v;
    } catch (e) {
      fail(e.message);
      if (document.querySelector("dialog[open]")) alert(e.message);
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    call("load");
  }, []);
  useEffect(() => {
    toggle(false);
    if (page.startsWith("capture/")) {
      try {
        const v = JSON.parse(decodeURIComponent(page.slice(8)));
        open({
          area: "Operations",
          title: String(v.title || "").slice(0, 180),
          notes: String(v.notes || "").slice(0, 1400),
        });
      } catch {
        fail("Invalid browser capture");
      }
      history.replaceState(null, "", "#workspace");
    } else
      open(
        page.startsWith("new/") ? { area: areas[+page.split("/")[1]] } : null,
      );
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    if (!s) return;
    const refresh = async () => {
      if (
        document.hidden ||
        lock.current ||
        modal ||
        document.querySelector("dialog[open]")
      )
        return;
      try {
        const res = await fetch("/api", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-swayline": "1" },
          body: '{"op":"load"}',
        });
        if (res.status === 401) {
          update(null);
          auth("login");
          return;
        }
        if (res.ok) {
          const v = await res.json();
          if (!lock.current && v.version > s.version) {
            if (context === s.context) notes(v.context);
            update(v);
          }
        }
      } catch {}
    };
    const tick = setInterval(refresh, s.standalone ? 60000 : 15000);
    const stream = s.standalone ? new EventSource("/events") : null;
    if (stream)
      stream.onmessage = (e) => {
        if (Number(e.data) > s.version) refresh();
      };
    return () => {
      clearInterval(tick);
      stream?.close();
    };
  }, [s, modal, context]);
  if (authStep) return <Login Logo={Logo} mfa={authStep === "mfa"} />;
  if (!s)
    return (
      <div className="wrap block">
        {error || "Opening workspace…"}{" "}
        {error && <button onClick={() => call("load")}>Retry</button>}
      </div>
    );
  const b = brief(s.records, today()),
    pending = s.jobs.filter((j) => j.status === "Pending").length;
  const tabs = [
    ["workspace", Inbox, "Inbox"],
    ["pipeline", Workflow, "Pipeline"],
    ["approvals", ShieldCheck, "Approvals · " + pending],
    ["knowledge", BookOpen, "Business notes"],
    ["connections", Unplug, "Connections"],
    ["history", History, "Activity"],
    ...(s.standalone ? [["account", ShieldCheck, "Account"]] : []),
    ...(s.founder ? [["founder", Activity, "Founder"]] : []),
  ];
  const current = s.records.find((i) => i.id === modal?.id),
    rows = s.records.filter(
      (r) =>
        (filter === "All" || r.area === filter) &&
        (status === "All" || r.status === status) &&
        (r.title + " " + r.contact + " " + r.notes)
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  const briefText =
    b.open +
    " open records, " +
    b.due +
    " due today or earlier, " +
    b.exceptions.length +
    " flagged. " +
    Object.entries(b.group)
      .filter(([, n]) => n)
      .map(([a, n]) => a + " · " + n)
      .join(" / ");
  function submit(e) {
    e.preventDefault();
    if (/^(today|brief|summarize today|summary)$/i.test(question.trim()))
      reply(briefText);
    else if (s.ai)
      call("ask", { text: question }).then((d) => d && reply(d.answer));
    else if (onDevice) onAsk(question);
    else {
      search(question);
      show("All");
      set("All");
      reply("Showing matching records. AI drafting is offline.");
    }
  }
  const close = () => {
    open(null);
    if (page.startsWith("new/")) location.hash = "workspace";
  };
  return (
    <div className="app">
      <aside className={menu ? "expanded" : ""}>
        <div className="row between">
          <Logo />
          <button
            className="icon mobile"
            onClick={() => toggle(!menu)}
            aria-label="Workspace menu"
          >
            <Menu />
          </button>
        </div>
        <div className="side">
          {tabs.map(([hash, I, t]) => (
            <a
              href={"#" + hash}
              className={page === hash ? "active" : ""}
              key={hash}
              onClick={() => toggle(false)}
            >
              <I />
              {t}
            </a>
          ))}
        </div>
      </aside>
      <main>
        <div className="top row between">
          <span>
            {new Date().toLocaleDateString([], {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </span>
          <div className="row">
            <button
              className="icon"
              aria-label="Reload data"
              onClick={() => call("load")}
            >
              <RefreshCw />
            </button>
            <button className="primary" onClick={() => open({})}>
              <Plus /> Add record
            </button>
          </div>
        </div>
        {busy && (
          <div className="busy">
            <LoaderCircle /> Working…
          </div>
        )}
        {error && (
          <div className="notice danger" role="alert">
            {error}
          </div>
        )}
        {page === "pipeline" ? (
          <Pipeline s={s} call={call} open={open} />
        ) : page === "account" && s.standalone ? (
          <Account />
        ) : page === "founder" && s.founder ? (
          <Founder call={call} />
        ) : page === "connections" ? (
          <Connect s={s} call={call} />
        ) : page === "history" ? (
          <>
            <div className="row between flex">
              <h2>Activity</h2>
              <button
                className="ghost"
                onClick={() =>
                  saveFile(
                    "swayline.json",
                    JSON.stringify(s, null, 2),
                    "application/json",
                  )
                }
              >
                <Download /> Export workspace
              </button>
            </div>
            <p>
              Latest 500 changes. Export includes records, notes, action
              arguments and receipts. Store it privately.
            </p>
            {s.log.map((l, i) => (
              <article className="line" key={i}>
                <b>{l.event}</b>
                <p>{date(l.at)}</p>
              </article>
            ))}
            {!s.log.length && <p>No activity yet.</p>}
          </>
        ) : page === "knowledge" ? (
          <>
            <h2>Business notes</h2>
            <p>
              Save your policies, tone and background here. The configured model
              receives these notes with each AI request when enabled. Keep
              credentials out.
            </p>
            <textarea
              value={context}
              onChange={(e) => notes(e.target.value)}
              maxLength={12000}
              rows={14}
            />
            <div className="row flex">
              <button
                disabled={context === s.context}
                className="primary"
                onClick={() => call("context", { text: context })}
              >
                {context === s.context ? "Saved" : "Save notes"}
              </button>
              <label className="btn ghost">
                Import text
                <input
                  hidden
                  type="file"
                  accept=".txt,.md"
                  onChange={async (e) => {
                    let f = e.target.files[0];
                    if (f && f.size <= 12000)
                      notes(
                        (context + "\n" + (await f.text())).slice(0, 12000),
                      );
                    else fail("Choose a text file under 12 KB.");
                  }}
                />
              </label>
            </div>
            {s.web ? (
              <form
                className="row"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const d = await call("web", { url });
                  if (d)
                    notes(
                      (context + "\n" + url + "\n" + d.text).slice(0, 12000),
                    );
                }}
              >
                <input
                  placeholder="Public HTTPS page"
                  type="url"
                  value={url}
                  onChange={(e) => web(e.target.value)}
                />
                <button className="ghost">Fetch via Firecrawl</button>
              </form>
            ) : (
              <p>Web import requires FIRECRAWL_API_KEY on the server.</p>
            )}
          </>
        ) : page === "approvals" ? (
          <>
            <h2>Approvals</h2>
            <p>
              Check the destination, scope and exact inputs. A provider response
              may still require verification. Never repeat a started action
              without checking its destination.
            </p>
            {!s.jobs.length && (
              <a className="btn ghost" href="#connections">
                Explore connections
              </a>
            )}
            {s.jobs.map((j) => (
              <article className="line" key={j.id}>
                <b>
                  {j.tool} · {j.status}
                </b>
                <p>{date(j.created)}</p>
                <pre>{JSON.stringify(j.args, null, 2)}</pre>
                {j.receipt && <pre>{j.receipt}</pre>}
                {j.status === "Pending" && (
                  <div className="row">
                    <button
                      className="primary"
                      onClick={() => {
                        if (
                          confirm(
                            "Execute " +
                              j.tool +
                              " now with these arguments? This may change an external account.",
                          )
                        )
                          call("execute", { id: j.id, confirm: j.tool });
                      }}
                    >
                      Approve and run
                    </button>
                    <button onClick={() => call("reject", { id: j.id })}>
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </>
        ) : (
          <>
            <h2>Your daily brief</h2>
            <p className="sync">
              {s.standalone
                ? "Live updates with automatic refresh"
                : "Refreshes every 15 seconds"}{" "}
              · {s.ai || (onDevice ? "On-device model" : "Rule-based drafts")}
            </p>
            <div className="stats">
              {[
                ["Open", b.open],
                ["Due by today", b.due],
                ["Flagged", b.exceptions.length],
                ["Completed", b.closed],
              ].map(([k, n]) => (
                <div key={k}>
                  {k}
                  <strong>{n}</strong>
                </div>
              ))}
            </div>
            <form className="command row" onSubmit={submit}>
              <input
                aria-label="Ask or search"
                placeholder={
                  s.ai
                    ? "Ask " + s.ai + " about open work"
                    : onDevice
                      ? "Ask the on-device model"
                      : "Type “brief” or find a record"
                }
                value={question}
                onChange={(e) => ask(e.target.value)}
                required
              />
              <button className="primary icon" aria-label="Run">
                <SendHorizontal />
              </button>
            </form>
            <div className="row flex micro">
              {"documentPictureInPicture" in window && (
                <button
                  onClick={() =>
                    floatBrief().catch(() =>
                      fail("This browser blocked the floating window."),
                    )
                  }
                >
                  Float brief
                </button>
              )}
              <button onClick={() => reply(briefText)}>Summarize today</button>
              <button
                onClick={() => {
                  set("Finance");
                  show("Open");
                  search("");
                  reply(
                    s.records.filter(
                      (r) =>
                        r.status === "Open" &&
                        analyze(r, today()).flag === "Overdue",
                    ).length +
                      " overdue invoices. Select a record to review its draft.",
                  );
                }}
              >
                Check invoices
              </button>
              <button onClick={() => open({ area: "Operations" })}>
                Plan a meeting
              </button>
            </div>
            {answer && (
              <div className="notice pre">
                {answer}
                <div className="row">
                  <button onClick={() => reply("")}>Dismiss</button>
                  {"speechSynthesis" in window && (
                    <button
                      onClick={() => {
                        speechSynthesis.cancel();
                        speechSynthesis.speak(
                          new SpeechSynthesisUtterance(answer),
                        );
                      }}
                    >
                      <Volume2 /> Read aloud
                    </button>
                  )}
                </div>
              </div>
            )}
            <div className="row between flex title">
              <h3>Records</h3>
              <button className="ghost" onClick={() => open("import")}>
                <FileUp /> Import
              </button>
            </div>
            <div className="filters">
              <input
                placeholder="Search records"
                aria-label="Search records"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                aria-label="Function"
                value={filter}
                onChange={(e) => set(e.target.value)}
              >
                {["All", ...areas].map((k) => (
                  <option key={k} value={k}>
                    {k === "All" ? "All functions" : k}
                  </option>
                ))}
              </select>
              <select
                aria-label="Status"
                value={status}
                onChange={(e) => show(e.target.value)}
              >
                {["Open", "Closed", "All"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </div>
            {!rows.length && (
              <div className="empty">
                <Inbox />
                <h3>
                  {s.records.length
                    ? "No matching records"
                    : "Your inbox is ready"}
                </h3>
                <p>
                  {s.records.length
                    ? "Change the search or filters."
                    : "Import real work or add your first record."}
                </p>
                <button className="ghost" onClick={() => open("import")}>
                  Import CSV or GitHub
                </button>
              </div>
            )}
            {rows.map((r) => {
              const a = analyze(r, today()),
                I = icons[areas.indexOf(r.area)];
              return (
                <button className="record" key={r.id} onClick={() => open(r)}>
                  <I />
                  <div>
                    <b>{r.title}</b>
                    <p>
                      {r.area} · {a.reason}
                    </p>
                  </div>
                  <span>
                    {r.status === "Open" ? a.flag : "Closed"}
                    <br />
                    {r.due}
                  </span>
                  <ChevronRight />
                </button>
              );
            })}
          </>
        )}
      </main>
      {modal === "import" ? (
        <Importer call={call} close={close} />
      ) : (
        modal &&
        (current && !modal.edit ? (
          <Detail
            google={s.services.google === "linked"}
            r={current}
            ai={s.ai || (onDevice ? "device AI" : null)}
            call={async (op, p) => {
              if (op === "ask" && !s.ai && onDevice) {
                try {
                  return {
                    answer: await localDraft(p.text, [current], context),
                  };
                } catch {
                  alert("Device model unavailable.");
                  return;
                }
              }
              return call(op, p);
            }}
            close={close}
            edit={() => open({ ...current, edit: true })}
          />
        ) : (
          <Editor item={modal} call={call} close={close} />
        ))
      )}
    </div>
  );
}
function App() {
  const [route, set] = state(location.hash.slice(1));
  useEffect(() => {
    const f = () => set(location.hash.slice(1));
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    if (route === "home") window.scrollTo(0, 0);
    else if (
      ["product", "workflows", "integrations", "pricing", "faq"].includes(route)
    )
      document.getElementById(route)?.scrollIntoView();
  }, [route]);
  if (Object.hasOwn(pages, route))
    return <Page key={route} name={route} Logo={Logo} />;
  return /^(workspace|pipeline|account|founder|approvals|connections|knowledge|history|capture\/|new\/\d)/.test(
    route,
  ) ? (
    <Workspace page={route} />
  ) : (
    <Landing />
  );
}
createRoot(document.getElementById("root")).render(<App />);
