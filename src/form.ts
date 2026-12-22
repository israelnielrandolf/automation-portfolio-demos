export type Lang = "en" | "fil";
type Text = Record<Lang, string>;
export type Values = Record<string, string>;
export type Problem = "required" | "email";
export type Field = {
  name: string;
  type: "text" | "email" | "select" | "textarea";
  label: Text;
  required?: boolean;
  options?: { value: string; label: Text }[];
};

// The page is drawn from this list. A new question is a new entry, not new page code.
export const FIELDS: Field[] = [
  { name: "name", type: "text", required: true, label: { en: "Your name", fil: "Pangalan mo" } },
  { name: "email", type: "email", required: true, label: { en: "Email", fil: "Email" } },
  {
    name: "service", type: "select", required: true, label: { en: "Service", fil: "Serbisyo" },
    options: [
      { value: "tune-up", label: { en: "Tune-up", fil: "Tune-up" } },
      { value: "brakes", label: { en: "Brake repair", fil: "Ayos ng preno" } },
      { value: "wheel", label: { en: "Wheel repair", fil: "Ayos ng gulong" } },
    ],
  },
  { name: "notes", type: "textarea", label: { en: "What is wrong? (optional)", fil: "Ano ang sira? (opsyonal)" } },
];

export const TEXT = {
  en: { language: "Language", choose: "Choose one", submit: "Submit", required: "This field is required.", email: "Enter a valid email address.", saved: "Your answers are saved in this browser as you type.", done: "Sent. This is the data a server would receive:" },
  fil: { language: "Wika", choose: "Pumili ng isa", submit: "Ipasa", required: "Kailangan itong sagutan.", email: "Maglagay ng tamang email address.", saved: "Nase-save sa browser na ito ang mga sagot mo habang nagta-type.", done: "Naipasa na. Ito ang data na matatanggap ng server:" },
} satisfies Record<Lang, Record<string, string>>;

export function validate(values: Values): Record<string, Problem> {
  const problems: Record<string, Problem> = {};
  for (const field of FIELDS) {
    const value = (values[field.name] ?? "").trim();
    if (!value) {
      if (field.required) problems[field.name] = "required";
    } else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      problems[field.name] = "email";
    }
  }
  return problems;
}

export type Draft = { lang: Lang; values: Values };
const KEY = "repair-draft";

export function loadDraft(): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const values = Object.fromEntries(
      FIELDS.map((f) => [f.name, saved?.values?.[f.name]]).filter(([, value]) => typeof value === "string"),
    );
    return { lang: saved?.lang === "fil" ? "fil" : "en", values };
  } catch {
    return { lang: "en", values: {} };
  }
}

export function saveDraft(draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(KEY, JSON.stringify(draft));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked or full: the form still works, only the draft is lost.
  }
}
