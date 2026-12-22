import { useEffect, useState, type FormEvent } from "react";
import { createRouter, sign, type Result } from "./router";
import { makeOrders, runNight, type Night } from "./sync";
import { FIELDS, TEXT, loadDraft, saveDraft, validate, type Draft, type Problem, type Values } from "./form";

const PAGES = [
  { hash: "#router", name: "Task router", Page: RouterPage },
  { hash: "#sync", name: "Sync monitor", Page: SyncPage },
  { hash: "#form", name: "Form engine", Page: FormPage },
];

export function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    addEventListener("hashchange", update);
    return () => removeEventListener("hashchange", update);
  }, []);
  const current = PAGES.find((p) => p.hash === hash) ?? PAGES[0];
  return (
    <>
      <header>
        <p className="brand">Automation demos</p>
        <nav aria-label="Demos">
          {PAGES.map((p) => (
            <a key={p.hash} href={p.hash} aria-current={p === current ? "page" : undefined}>{p.name}</a>
          ))}
        </nav>
      </header>
      <main><current.Page /></main>
      <footer>Independent demos by Niel Randolf Israel. The bike shop, people and orders are made up.</footer>
    </>
  );
}

// Visible in the page on purpose: a real secret stays on the server.
const DEMO_SECRET = "demo-secret";
const EVENTS = [
  { title: "Where is my bike?", category: "order-status" },
  { title: "Book a tune-up for Friday", category: "booking" },
  { title: "I want my deposit back", category: "refund" },
  { title: "My brakes failed after the repair", category: "safety" },
  { title: "Do you sponsor local races?", category: "other" },
];

function RouterPage() {
  const [handle] = useState(() => createRouter(DEMO_SECRET));
  const [choice, setChoice] = useState(0);
  const [last, setLast] = useState<{ body: string; signature: string } | null>(null);
  const [log, setLog] = useState<(Result & { sent: string })[]>([]);

  async function deliver(sent: string, body: string, signature: string) {
    const result = await handle(body, signature);
    setLog((rows) => [{ sent, ...result }, ...rows]);
  }
  async function sendNew() {
    const body = JSON.stringify({ id: crypto.randomUUID(), ...EVENTS[choice] });
    const signature = await sign(body, DEMO_SECRET);
    setLast({ body, signature });
    await deliver(EVENTS[choice].title, body, signature);
  }

  return (
    <>
      <h1>Webhook task router</h1>
      <p>Each customer request arrives as a signed webhook. The router checks the signature, ignores repeats, then sends routine work to an agent and anything about money or safety to a person.</p>
      <div className="controls">
        <label>Customer request
          <select value={choice} onChange={(e) => setChoice(Number(e.target.value))}>
            {EVENTS.map((e, i) => <option key={e.title} value={i}>{e.title}</option>)}
          </select>
        </label>
        <button className="primary" onClick={sendNew}>Send event</button>
        <button disabled={!last} onClick={() => last && deliver("Repeat of the last event", last.body, last.signature)}>Send it again</button>
        <button disabled={!last} onClick={() => last && deliver("Last event, changed after signing", last.body + " ", last.signature)}>Send tampered copy</button>
      </div>
      <div className="table" aria-live="polite">
        <table>
          <thead><tr><th>Event</th><th>Status</th><th>Goes to</th><th>Why</th></tr></thead>
          <tbody>
            {log.length === 0 && <tr><td colSpan={4}>No events yet. Send one to see where it goes.</td></tr>}
            {log.map((row, i) => (
              <tr key={log.length - i}>
                <td>{row.sent}</td>
                <td><span className={`tag ${row.outcome}`}>{row.status} {row.outcome}</span></td>
                <td>{row.owner}</td>
                <td>{row.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">The signing is real HMAC SHA-256, run in your browser. The agents are names only; no AI model is called.</p>
    </>
  );
}

const TODAY = "2026-03-10";

function SyncPage() {
  const [stored, setStored] = useState(() => makeOrders(240));
  const [nights, setNights] = useState<Night[]>([]);

  function run(sourceCount: number) {
    const night = runNight(stored, makeOrders(sourceCount), TODAY);
    setStored(night.stored);
    setNights([night, ...nights]);
  }

  const checks = nights.find((n) => n.saved)?.checks;
  return (
    <>
      <h1>Nightly sync monitor</h1>
      <p>A nightly job copies orders from the shop system, then checks them for problems. If the source looks broken, it keeps the last good copy instead of overwriting it.</p>
      <div className="controls">
        <button className="primary" onClick={() => run(stored.length + 4)}>Normal night</button>
        <button onClick={() => run(0)}>Source outage</button>
        <button onClick={() => run(Math.floor(stored.length / 2))}>Half the data missing</button>
      </div>
      <dl className="stats">
        <div><dt>Orders stored</dt><dd data-testid="stored">{stored.length}</dd></div>
        {checks?.map((c) => <div key={c.name}><dt>{c.name}</dt><dd>{c.count}</dd></div>)}
      </dl>
      <h2>Run history</h2>
      <ol className="history" aria-live="polite">
        {nights.length === 0 && <li>No runs yet. Start with a normal night.</li>}
        {nights.map((n, i) => (
          <li key={nights.length - i}><span className={`tag ${n.saved ? "agent" : "rejected"}`}>Night {nights.length - i}</span> {n.note}</li>
        ))}
      </ol>
    </>
  );
}

function FormPage() {
  const [draft, setDraft] = useState(loadDraft);
  const [problems, setProblems] = useState<Record<string, Problem>>({});
  const [sent, setSent] = useState<Values | null>(null);
  const { lang, values } = draft;
  const text = TEXT[lang];

  function change(next: Draft) {
    setDraft(next);
    saveDraft(next);
    setSent(null);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validate(values);
    setProblems(found);
    const first = FIELDS.find((f) => found[f.name]);
    if (first) return document.getElementById(first.name)?.focus();
    setSent(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])));
    setDraft({ lang, values: {} });
    saveDraft(null);
  }

  return (
    <>
      <h1>Multi-language form engine</h1>
      <p>The form below is drawn from one list of fields. That list also drives the checks, the translations and the saved draft. Type something and reload the page.</p>
      <form noValidate onSubmit={submit} lang={lang}>
        <label>{text.language}
          <select value={lang} onChange={(e) => change({ values, lang: e.target.value === "fil" ? "fil" : "en" })}>
            <option value="en">English</option>
            <option value="fil">Filipino</option>
          </select>
        </label>
        {FIELDS.map((field) => {
          const problem = problems[field.name];
          const props = {
            id: field.name,
            value: values[field.name] ?? "",
            "aria-invalid": !!problem,
            "aria-describedby": problem ? `${field.name}-problem` : undefined,
            onChange: (e: { target: { value: string } }) => change({ lang, values: { ...values, [field.name]: e.target.value } }),
          };
          return (
            <div key={field.name} className="field">
              <label htmlFor={field.name}>{field.label[lang]}</label>
              {field.type === "select" ? (
                <select {...props}>
                  <option value="">{text.choose}</option>
                  {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label[lang]}</option>)}
                </select>
              ) : field.type === "textarea" ? <textarea rows={3} {...props} /> : <input type={field.type} {...props} />}
              {problem && <p className="problem" id={`${field.name}-problem`}>{text[problem]}</p>}
            </div>
          );
        })}
        <button className="primary">{text.submit}</button>
        <p className="note">{text.saved}</p>
      </form>
      <div role="status">
        {sent && <><p>{text.done}</p><pre data-testid="payload">{JSON.stringify(sent, null, 2)}</pre></>}
      </div>
    </>
  );
}
