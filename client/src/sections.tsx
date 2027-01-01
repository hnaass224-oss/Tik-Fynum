import { useMemo, useRef, useState } from "react";
import { ChromaEditor } from "./chroma";

// Extra dashboard sections (Tik Fynum originals). Every setting persists per
// account through the dashboard toolTexts JSON store passed in via props,
// and previews/links react to the saved settings. Everything is free.

export type CreatorRow = { name: string; at: number; tiktok: string; kick: string; events: number; isMe: boolean };

export type ExtraProps = {
  id: string;
  lang: "ar" | "en";
  get: (key: string) => string;
  set: (key: string, value: string) => void;
  supporters: { name: string; points: number }[];
  events: { label: string; at: number }[];
  displayName: string;
  tiktokUsername: string;
  kickUsername: string;
  stats: {
    accounts: number; dashboards: number; supportMessages: number;
    dailySignups: { day: string; count: number }[]; recent: { name: string; at: number }[];
    signupsToday?: number; googleAccounts?: number; localAccounts?: number;
    creators?: CreatorRow[];
  } | null;
  overlayLink: string | null;
  overlayBase: string | null;
  onCopyOverlay: () => void;
  copied: boolean;
};

function useJson<T extends Record<string, unknown>>(props: ExtraProps, key: string, def: T) {
  const raw = props.get(`sec:${key}`);
  let value: T = def;
  try { if (raw) value = { ...def, ...(JSON.parse(raw) as T) }; } catch { value = def; }
  const update = (patch: Partial<T>) => props.set(`sec:${key}`, JSON.stringify({ ...value, ...patch }));
  return [value, update] as const;
}

const card = "glass-card";
function H({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h1 className="text-[24px] font-black sm:text-[28px]">{title}</h1>
      <p className="mt-1 text-[15px] text-[#b8b8bc]">{sub}</p>
    </div>
  );
}
function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-[14.5px] font-bold text-white">{label}</span>
      <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-[#bfff3c]" : "bg-white/20"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
      </button>
    </div>
  );
}
function Slider({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="block py-1.5">
      <span className="mb-1.5 flex items-center justify-between text-[14.5px] font-bold text-white">
        {label}
        <span dir="ltr" className="rounded-md bg-white/10 px-2 py-0.5 text-[12px] font-black text-cyan-200">{value}{unit ?? ""}</span>
      </span>
      <input type="range" aria-label={label} value={value} min={min} max={max} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#bfff3c]" />
    </label>
  );
}
function Chips({ label, options, value, onChange }: { label: string; options: { key: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="py-1.5">
      <p className="mb-2 text-[14.5px] font-bold text-white">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => onChange(o.key)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${value === o.key ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
function Tabs({ label, options, value, onChange }: { label: string; options: { key: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.key} type="button" role="tab" aria-selected={value === o.key} onClick={() => onChange(o.key)}
          className={`rounded-full px-4 py-2 text-[14px] font-black transition ${value === o.key ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
function TextIn({ label, value, onChange, dir, placeholder }: { label: string; value: string; onChange: (v: string) => void; dir?: string; placeholder?: string }) {
  return (
    <label className="block py-1.5">
      <span className="mb-1.5 block text-[14.5px] font-bold text-white">{label}</span>
      <input aria-label={label} value={value} dir={dir} placeholder={placeholder} maxLength={300} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
    </label>
  );
}
function NumIn({ label, value, min, max = 1000000, onChange }: { label: string; value: number; min: number; max?: number; onChange: (v: number) => void }) {
  return (
    <label className="block py-1.5">
      <span className="mb-1.5 block text-[14.5px] font-bold text-white">{label}</span>
      <input type="number" aria-label={label} value={value} min={min} max={max}
        onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))}
        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
    </label>
  );
}
function ColorIn({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-[14.5px] font-bold text-white">{label}</span>
      <span className="flex items-center gap-2">
        <span dir="ltr" className="font-mono text-[12px] text-[#94a3b8]">{value}</span>
        <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
          className="h-9 w-14 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
      </span>
    </div>
  );
}
function SearchBox({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <input aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[15px] text-white" />
  );
}
function CopyRow({ link, ar, copiedKey, copied, onCopy }: {
  link: string | null; ar: boolean; copiedKey: string; copied: string | null; onCopy: (key: string, text: string) => void;
}) {
  if (!link) return null;
  const done = copied === copiedKey;
  return (
    <div className="mt-3 flex items-center gap-2" dir="ltr">
      <input readOnly value={link} aria-label={ar ? "رابط OBS" : "OBS link"}
        className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/50 px-3 py-2.5 text-left text-[12px] text-emerald-100" />
      <button type="button" onClick={() => onCopy(copiedKey, link)}
        className={`shrink-0 rounded-xl px-4 py-2.5 text-[13px] font-black transition ${done ? "bg-emerald-400 text-black" : "bg-yellow-400 text-black hover:brightness-110"}`}>
        {done ? (ar ? "اننسخ ✓" : "Copied ✓") : (ar ? "نسخ الرابط" : "Copy link")}
      </button>
    </div>
  );
}
function LinkRow({ props, ar }: { props: ExtraProps; ar: boolean }) {
  if (!props.overlayLink) return null;
  return (
    <div className="mt-4 flex items-center gap-2" dir="ltr">
      <input readOnly value={props.overlayLink} aria-label={ar ? "رابط OBS" : "OBS link"}
        className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/50 px-3 py-2.5 text-left text-[12px] text-emerald-100" />
      <button type="button" onClick={props.onCopyOverlay}
        className={`shrink-0 rounded-xl px-4 py-2.5 text-[13px] font-black transition ${props.copied ? "bg-emerald-400 text-black" : "bg-yellow-400 text-black hover:brightness-110"}`}>
        {props.copied ? (ar ? "اننسخ ✓" : "Copied ✓") : (ar ? "نسخ الرابط" : "Copy link")}
      </button>
    </div>
  );
}
function Modal({ title, onClose, closeLabel, children }: { title: string; onClose: () => void; closeLabel: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[92dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[24px] border border-white/12 bg-[#0d1420] p-5 shadow-2xl sm:rounded-[24px]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-[18px] font-black text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label={closeLabel}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
function Avatar({ name, size = 52 }: { name: string; size?: number }) {
  const hues = [265, 150, 200, 20, 330, 45, 175, 285];
  const hue = hues[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length] ?? 265;
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-full font-black text-white"
      style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(140deg,hsl(${hue} 80% 45%),hsl(${(hue + 60) % 360} 85% 35%))` }}>
      {(name.trim()[0] ?? "؟").toUpperCase()}
    </span>
  );
}
function beep(freq = 880, dur = 0.18) {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new AC();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.22, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch { /* audio unavailable */ }
}

const GIFTS: { name: string; ar: string; coins: number; icon: string }[] = [
  { name: "Rose", ar: "وردة", coins: 1, icon: "🌹" }, { name: "TikTok", ar: "تيك توك", coins: 1, icon: "🎵" },
  { name: "Ice Cream", ar: "آيس كريم", coins: 1, icon: "🍦" }, { name: "GG", ar: "GG", coins: 1, icon: "🎮" },
  { name: "Finger Heart", ar: "قلب إصبع", coins: 5, icon: "🫰" }, { name: "Perfume", ar: "عطر", coins: 20, icon: "🧴" },
  { name: "Doughnut", ar: "دونات", coins: 30, icon: "🍩" }, { name: "Hand Hearts", ar: "قلوب يد", coins: 100, icon: "🫶" },
  { name: "Sunglasses", ar: "نظارات", coins: 199, icon: "🕶" }, { name: "Love You", ar: "أحبك", coins: 299, icon: "💌" },
  { name: "Coral", ar: "مرجان", coins: 499, icon: "🪸" }, { name: "Money Gun", ar: "مسدس مال", coins: 500, icon: "💸" },
  { name: "Galaxy", ar: "مجرة", coins: 1000, icon: "🌌" }, { name: "Sports Car", ar: "سيارة رياضية", coins: 7000, icon: "🏎" },
  { name: "Lion", ar: "أسد", coins: 29999, icon: "🦁" }, { name: "Universe", ar: "كون", coins: 44999, icon: "🌠" },
];

const ADHKAR = [
  "سبحان الله", "الحمد لله", "الله أكبر", "لا إله إلا الله", "أستغفر الله",
  "سبحان الله وبحمده", "سبحان الله العظيم", "لا حول ولا قوة إلا بالله",
  "اللهم صلِّ على محمد", "رضيت بالله رباً وبالإسلام ديناً وبمحمدٍ نبياً",
];

// 19 original Tik Fynum scene designs.
const SCENES: { key: string; ar: string; en: string; orient: "portrait" | "landscape" | "square"; grad: string; accent: string }[] = [
  { key: "neon-night", ar: "نيون ليلي", en: "Neon night", orient: "portrait", grad: "linear-gradient(160deg,#0f172a,#312e81 60%,#0ea5e9)", accent: "#22d3ee" },
  { key: "royal-gold", ar: "ذهبي ملكي", en: "Royal gold", orient: "portrait", grad: "linear-gradient(160deg,#1c1005,#92400e 60%,#f59e0b)", accent: "#fbbf24" },
  { key: "fynum-lime", ar: "ليموني فينوم", en: "Fynum lime", orient: "portrait", grad: "linear-gradient(160deg,#052e16,#166534 60%,#bfff3c)", accent: "#bfff3c" },
  { key: "soft-rose", ar: "وردي ناعم", en: "Soft rose", orient: "portrait", grad: "linear-gradient(160deg,#2a0a1a,#9d174d 60%,#f472b6)", accent: "#f9a8d4" },
  { key: "deep-ocean", ar: "محيط عميق", en: "Deep ocean", orient: "portrait", grad: "linear-gradient(160deg,#082f49,#0369a1 60%,#22d3ee)", accent: "#38bdf8" },
  { key: "violet-crown", ar: "تاج بنفسجي", en: "Violet crown", orient: "portrait", grad: "linear-gradient(160deg,#1e1b4b,#6d28d9 60%,#c084fc)", accent: "#c084fc" },
  { key: "crimson-stage", ar: "مسرح قرمزي", en: "Crimson stage", orient: "portrait", grad: "linear-gradient(160deg,#1a0505,#7f1d1d 60%,#ef4444)", accent: "#f87171" },
  { key: "mint-fresh", ar: "نعناع منعش", en: "Mint fresh", orient: "portrait", grad: "linear-gradient(160deg,#022c22,#0f766e 60%,#2dd4bf)", accent: "#5eead4" },
  { key: "sunset", ar: "غروب دافئ", en: "Warm sunset", orient: "landscape", grad: "linear-gradient(120deg,#431407,#c2410c 55%,#facc15)", accent: "#fde047" },
  { key: "galaxy-wide", ar: "مجرة واسعة", en: "Wide galaxy", orient: "landscape", grad: "linear-gradient(120deg,#020617,#3730a3 55%,#db2777)", accent: "#f472b6" },
  { key: "studio-pro", ar: "استديو برو", en: "Studio pro", orient: "landscape", grad: "linear-gradient(120deg,#111827,#374151 55%,#9ca3af)", accent: "#e5e7eb" },
  { key: "arena", ar: "ساحة الألعاب", en: "Game arena", orient: "landscape", grad: "linear-gradient(120deg,#052e16,#14532d 55%,#4ade80)", accent: "#4ade80" },
  { key: "podcast", ar: "بودكاست هادئ", en: "Calm podcast", orient: "landscape", grad: "linear-gradient(120deg,#292524,#57534e 55%,#d6d3d1)", accent: "#e7e5e4" },
  { key: "cinema", ar: "سينما", en: "Cinema", orient: "landscape", grad: "linear-gradient(120deg,#000000,#450a0a 55%,#b91c1c)", accent: "#fca5a5" },
  { key: "square-pop", ar: "مربع بوب", en: "Square pop", orient: "square", grad: "linear-gradient(150deg,#500724,#be185d 55%,#fb7185)", accent: "#fda4af" },
  { key: "square-sky", ar: "مربع سماوي", en: "Square sky", orient: "square", grad: "linear-gradient(150deg,#0c4a6e,#0284c7 55%,#7dd3fc)", accent: "#bae6fd" },
  { key: "square-forest", ar: "مربع غابة", en: "Square forest", orient: "square", grad: "linear-gradient(150deg,#052e16,#15803d 55%,#86efac)", accent: "#bbf7d0" },
  { key: "square-royal", ar: "مربع ملكي", en: "Square royal", orient: "square", grad: "linear-gradient(150deg,#2e1065,#7c3aed 55%,#f59e0b)", accent: "#fcd34d" },
  { key: "square-mono", ar: "مربع أحادي", en: "Square mono", orient: "square", grad: "linear-gradient(150deg,#09090b,#3f3f46 55%,#fafafa)", accent: "#ffffff" },
];

// 44 original royal alert designs: 11 motifs x 4 palettes, our names.
const ROYAL_MOTIFS = [
  { key: "crown", ar: "التاج", en: "Crown", icon: "👑" }, { key: "scepter", ar: "الصولجان", en: "Scepter", icon: "🪄" },
  { key: "throne", ar: "العرش", en: "Throne", icon: "🪑" }, { key: "gem", ar: "الجوهرة", en: "Gem", icon: "💎" },
  { key: "lion", ar: "الأسد", en: "Lion", icon: "🦁" }, { key: "castle", ar: "القلعة", en: "Castle", icon: "🏰" },
  { key: "shield", ar: "الدرع", en: "Shield", icon: "🛡" }, { key: "star", ar: "النجمة", en: "Star", icon: "⭐" },
  { key: "moon", ar: "الهلال", en: "Crescent", icon: "🌙" }, { key: "flame", ar: "الشعلة", en: "Flame", icon: "🔥" },
  { key: "wings", ar: "الأجنحة", en: "Wings", icon: "🪽" },
];
const ROYAL_PALETTES = [
  { key: "gold", ar: "الذهبي", en: "Gold", color: "#fbbf24", bg: "linear-gradient(150deg,#2a1a02,#0c0701)" },
  { key: "ruby", ar: "الياقوتي", en: "Ruby", color: "#fb7185", bg: "linear-gradient(150deg,#2a0510,#0c0106)" },
  { key: "sapphire", ar: "الياقوت الأزرق", en: "Sapphire", color: "#38bdf8", bg: "linear-gradient(150deg,#02182a,#01070c)" },
  { key: "emerald", ar: "الزمردي", en: "Emerald", color: "#34d399", bg: "linear-gradient(150deg,#022a1a,#010c06)" },
];
const ROYAL_DESIGNS = ROYAL_MOTIFS.flatMap((m) =>
  ROYAL_PALETTES.map((p) => ({
    id: `${m.key}-${p.key}`,
    ar: `${m.ar} ${p.ar}`, en: `${p.en} ${m.en}`, icon: m.icon, color: p.color, bg: p.bg,
  })),
);

// 21 collector widget types mapped to real overlay widgets.
const COLLECTOR_WIDGETS: { key: string; widget: string; ar: string; en: string; icon: string }[] = [
  { key: "hearts", widget: "hearts", ar: "قلوب شفافة", en: "Transparent hearts", icon: "💗" },
  { key: "podium", widget: "podium", ar: "أعلى الداعمين", en: "Top supporters", icon: "👑" },
  { key: "goal", widget: "goalbar", ar: "شريط الهدف", en: "Goal bar", icon: "🎯" },
  { key: "chat", widget: "chatbox", ar: "دردشة البث", en: "Stream chat", icon: "💬" },
  { key: "social", widget: "socialbadge", ar: "شارة السوشل", en: "Social badge", icon: "🔗" },
  { key: "tree", widget: "tree", ar: "شجرة الداعمين", en: "Supporters tree", icon: "🌳" },
  { key: "fireworks", widget: "fireworks", ar: "ألعاب نارية", en: "Fireworks", icon: "🎆" },
  { key: "fountain", widget: "heartsfountain", ar: "نافورة القلوب", en: "Hearts fountain", icon: "⛲" },
  { key: "lastlike", widget: "lastlike", ar: "آخر إعجاب", en: "Latest like", icon: "♥" },
  { key: "newfollower", widget: "newfollower", ar: "متابع جديد", en: "New follower", icon: "👤" },
  { key: "followerscount", widget: "followerscount", ar: "عدّاد المتابعين", en: "Followers counter", icon: "👥" },
  { key: "topgift", widget: "topgift", ar: "أعلى هدية", en: "Top gift", icon: "🎁" },
  { key: "giftbar", widget: "giftbar", ar: "شريط الهدايا", en: "Gift bar", icon: "🎀" },
  { key: "topgiftweek", widget: "topgiftweek", ar: "هدية الأسبوع", en: "Gift of the week", icon: "🏆" },
  { key: "lastgift", widget: "lastgift", ar: "آخر هدية", en: "Latest gift", icon: "🧧" },
  { key: "likescolumn", widget: "likescolumn", ar: "عمود الإعجابات", en: "Likes column", icon: "📊" },
  { key: "coinjar", widget: "coinjar", ar: "حصالة العملات", en: "Coin jar", icon: "🫙" },
  { key: "wheel", widget: "wheel", ar: "عجلة الحظ", en: "Prize wheel", icon: "🎡" },
  { key: "viewers", widget: "viewers", ar: "عدّاد المشاهدين", en: "Viewers counter", icon: "👁" },
  { key: "frame", widget: "frame", ar: "إطار البث", en: "Stream frame", icon: "🖼" },
  { key: "waiting", widget: "waiting", ar: "شاشة الانتظار", en: "Waiting screen", icon: "⏳" },
];

const THANKS_BGS = [
  "linear-gradient(150deg,#1e1b4b,#7c3aed)", "linear-gradient(150deg,#052e16,#16a34a)",
  "linear-gradient(150deg,#2a0a1a,#db2777)", "linear-gradient(150deg,#082f49,#0284c7)",
  "linear-gradient(150deg,#1c1005,#d97706)", "linear-gradient(150deg,#111827,#4b5563)",
  "linear-gradient(150deg,#450a0a,#dc2626)", "linear-gradient(150deg,#022c22,#0d9488)",
  "linear-gradient(150deg,#312e81,#db2777)", "linear-gradient(150deg,#3b0764,#9333ea)",
  "linear-gradient(150deg,#0f172a,#0ea5e9)", "linear-gradient(150deg,#500724,#f59e0b)",
];

export function ExtraSection(props: ExtraProps) {
  const ar = props.lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const id = props.id;

  const [q, setQ] = useState("");
  const [tab, setTab] = useState("");
  const [modal, setModal] = useState<string | null>(null);
  const [testKey, setTestKey] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [input2, setInput2] = useState("");
  const copy = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 2200);
    }).catch(() => undefined);
  };
  const base = props.overlayBase;
  const widgetLink = (widget: string, style?: string) =>
    base ? `${base}&widget=${widget}${style ? `&style=${style}` : ""}` : null;

  const [creators, setCreators] = useJson(props, "creators", { visible: true, sort: "live" });
  const [editor, setEditor] = useJson(props, "alertEditor", { text: "أهلاً بالداعم!", sub: "{name} أرسل {gift}", color: "#bfff3c", size: 100, x: 50, y: 50, anim: "pop", duration: 5, shape: "rounded", showAvatar: true, showName: true, showMessage: true, font: "plex" });
  const [scene, setScene] = useJson(props, "sceneSetup", {
    applied: "neon-night", orient: "all", title: "", color: "#bfff3c",
    showChat: true, showGoal: true, showSocial: true, showViewers: true, radius: 24,
  });
  const [royal, setRoyal] = useJson(props, "royalAlerts", {
    enabled: true, style: "gold", sound: true, volume: 70, minCoins: 100,
    favorites: [] as string[], selected: "crown-gold",
  });
  const [collector, setCollector] = useJson(props, "linkCollector", {
    selected: ["hearts", "podium", "goal"] as string[],
    scenes: [] as { name: string; elements: string[] }[],
    activeScene: "",
  });
  const [ramadan, setRamadan] = useJson(props, "ramadan", {
    tab: "adhkar", counts: {} as Record<string, number>, target: 33,
    lantern: true, crescent: true, countdown: true, iftar: "18:30", dua: "", fontSize: 17, color: "#fbbf24",
  });
  const [giftPrefs, setGiftPrefs] = useJson(props, "giftGallery", { favorites: [] as string[], sort: "value" });
  const [ranking, setRanking] = useJson(props, "supporterRanking", {
    period: "week", design: "podium", sortType: "points", count: 10,
    color: "#fbbf24", size: 100, showPoints: true, showAvatar: true,
  });
  const [boards, setBoards] = useJson(props, "leaderboards", {
    active: "gifters",
    cfg: {} as Record<string, { enabled: boolean; period: string; count: number; color: string; size: number; fontSize: number; bgOpacity: number; anim: string; sound: boolean }>,
  });
  const [latest, setLatest] = useJson(props, "latestInteractions", {
    shape: "rounded", color: "#f472b6", size: 100, anim: "pop", duration: 5, sound: true,
    enabled: {} as Record<string, boolean>,
  });
  const [analytics, setAnalytics] = useJson(props, "analytics", {
    range: "7", thanksBg: 0, thanksTitle: "شكراً لكم!", thanksSub: "أجمل جمهور بالدنيا 💗",
  });
  const [room, setRoom] = useJson(props, "streamRoom", {
    title: "", moderators: [] as string[], modsOnly: false, slowMode: false, slowSeconds: 10, notifyJoin: true,
  });
  const [challenges, setChallenges] = useJson(props, "challenges", {
    active: "coins",
    cfg: {} as Record<string, { enabled: boolean; target: number; current: number; title: string; color: string; reward: string; duration: number; size: number; sound: boolean }>,
  });
  const [music, setMusic] = useJson(props, "musicPlayer", {
    queue: [] as string[], playing: false, volume: 60, showNow: true, allowRequests: true, maxRequests: 10,
  });
  const [bot, setBot] = useJson(props, "chatBot", {
    enabled: true, welcomeOn: true, welcome: "أهلاً {user} بنورت البث!",
    periodicOn: false, periodic: "", periodicEvery: 10,
    blockLinks: true, blockWords: true, blockSpam: true, followersOnly: false, cooldown: 5,
    commands: [
      { cmd: "rules", reply: "احترم الجميع واستمتع بالبث" },
      { cmd: "goal", reply: "هدفنا اليوم نوصل لأعلى دعم!" },
    ] as { cmd: string; reply: string }[],
  });
  const [comments, setComments] = useJson(props, "commentsScreen", {
    enabled: true, plane: false, design: "bubble", filter: "all", size: 16,
    speed: 10, bgOpacity: 55, color: "#bfff3c", showAvatar: true,
  });
  const [donations, setDonations] = useJson(props, "donationAlerts", {
    active: "classic", enabled: true, minAmount: 1, text: "", duration: 6,
    size: 100, anim: "pop", sound: true, volume: 70, ttsMessage: false,
  });
  const [pricing, setPricing] = useJson(props, "pricing", { plan: "free" });
  const [triggers, setTriggers] = useJson(props, "actionTriggers", { gift: true, follow: true, like: true, share: true, comment: false, join: true, goal: true } as Record<string, boolean>);
  const [ttsX, setTtsX] = useJson(props, "ttsExtra", {
    voice: "", lang: "ar-SA", rate: 1, pitch: 1, minCoins: 0, blocked: "",
    followersOnly: false, queue: [] as string[],
  });
  const [actionsStudio, setActionsStudio] = useJson(props, "actionsStudio", {
    list: [] as { id: string; name: string; event: string; sound: string; text: string; delay: number; cooldown: number; repeat: number; queue: boolean; position: string; size: number; volume: number; minCoins: number; followersOnly: boolean; supportersOnly: boolean; enabled: boolean }[],
    draft: { name: "", event: "gift", sound: "coin", text: "", delay: 0, cooldown: 5, repeat: 1, queue: true, position: "center", size: 100, volume: 70, minCoins: 0, followersOnly: false, supportersOnly: false },
  });
  const [games, setGames] = useJson(props, "gamesExtra", {
    dice: [1, 1] as number[], diceRolls: 0, coin: "", coinFlips: 0, card: "", cardDraws: 0,
  });
  const [socialCustom, setSocialCustom] = useJson(props, "socialCustom", {
    accounts: [] as { platform: string; username: string }[],
  });
  const [editorTab, setEditorTab] = useState("chroma");
  const [testMsg, setTestMsg] = useState("");
  const thanksCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const sortedSupporters = useMemo(
    () => [...props.supporters].sort((a, b) => b.points - a.points),
    [props.supporters],
  );
  const top3 = sortedSupporters.slice(0, 3);
  const maxDaily = Math.max(1, ...(props.stats?.dailySignups.map((d) => d.count) ?? [1]));

  switch (id) {
    case "creators": {
      const rows = props.stats?.creators ?? [];
      const sort = tab || creators.sort;
      const filtered = rows
        .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.tiktok.includes(q) || c.kick.includes(q))
        .filter((c) => sort !== "live" || c.kick || c.tiktok);
      const sorted = [...filtered].sort((a, b) =>
        sort === "oldest" ? a.at - b.at
        : sort === "followed" ? b.events - a.events
        : b.at - a.at);
      const inviteText = L(
        "انضم لمنصة Tik Fynum لأدوات البث المباشر — كل شي مجاني: https://tik-fynum.onrender.com",
        "Join Tik Fynum live-streaming tools — everything free: https://tik-fynum.onrender.com",
      );
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("المبدعون", "Creators")} sub={L("دليل صناع المحتوى على منصتنا — حسابات حقيقية من Tik Fynum.", "Directory of creators on our platform — real Tik Fynum accounts.")} />
          <Tabs label={L("ترتيب المبدعين", "Creator ordering")} value={sort}
            onChange={(v) => { setTab(v); setCreators({ sort: v }); }}
            options={[
              { key: "live", label: L("🔴 يبثون الآن", "🔴 Live now") },
              { key: "followed", label: L("الأكثر متابعة", "Most followed") },
              { key: "oldest", label: L("الأقدم", "Oldest") },
              { key: "all", label: L("الكل", "All") },
            ]} />
          <SearchBox label={L("ابحث عن مبدع…", "Search a creator…")} value={q} onChange={setQ} />
          <section className={card}>
            <Toggle label={L("إظهار اسمي في الدليل", "Show my name in the directory")} on={creators.visible}
              onChange={(v) => setCreators({ visible: v })} />
            <div className="mt-2 flex flex-wrap items-center gap-3 rounded-2xl bg-cyan-400/[0.08] px-4 py-3">
              <p className="min-w-0 flex-1 text-[14px] font-bold text-white">
                {L("ادعُ صديقك صانع المحتوى ينضم للمنصة", "Invite a creator friend to join the platform")}
              </p>
              <button type="button" onClick={() => copy("invite", inviteText)}
                className="shrink-0 rounded-xl bg-cyan-400 px-4 py-2.5 text-[13.5px] font-black text-black">
                {copied === "invite" ? L("اننسخت الدعوة ✓", "Invite copied ✓") : L("نسخ دعوة الانضمام", "Copy invite")}
              </button>
            </div>
            {sort === "followed" && (
              <p className="mt-2 text-[12.5px] text-[#9a9aa0]">{L("الترتيب حسب نشاط الحساب على المنصة لحد ما تتوفر أعداد متابعين رسمية من TikTok.", "Ranked by platform activity until official TikTok follower counts are available.")}</p>
            )}
            {sort === "live" && (
              <p className="mt-2 text-[12.5px] text-[#9a9aa0]">{L("يظهر هون المبدعون اللي حافظين اسم قناتهم؛ حالة البث المباشرة الكاملة بتوصل مع ربط TikTok الرسمي.", "Creators who saved their channel name appear here; full live status arrives with official TikTok linking.")}</p>
            )}
          </section>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {sorted.map((c, i) => (
              <section key={`${c.name}-${c.at}`} className={card}>
                <div className="flex items-center gap-3">
                  <Avatar name={c.name} />
                  <div className="min-w-0">
                    <p className="truncate text-[16.5px] font-black text-white">
                      {c.name} {c.isMe && <span className="text-[12px] font-bold text-[#bfff3c]">({L("أنت", "You")})</span>}
                    </p>
                    <p className="truncate text-[13px] text-cyan-200" dir="ltr">
                      {c.tiktok ? `@${c.tiktok}` : c.kick ? `kick/${c.kick}` : "Tik Fynum"}
                    </p>
                  </div>
                  {sort === "followed" && <span className="ms-auto text-[18px] font-black text-amber-300">#{i + 1}</span>}
                </div>
                <div className="mt-3 flex items-center justify-between text-[13px]">
                  <span className="font-bold text-white/85">{L("نشاط المنصة", "Platform activity")}: {c.events.toLocaleString()}</span>
                  <span className="text-[#9a9aa0]">{L("مشترك منذ", "Member since")} {new Date(c.at).toLocaleDateString(ar ? "ar" : "en")}</span>
                </div>
                {(c.tiktok || c.kick) && (
                  <a href={c.tiktok ? `https://www.tiktok.com/@${c.tiktok}` : `https://kick.com/${c.kick}`}
                    target="_blank" rel="noreferrer"
                    className="mt-3 block rounded-xl bg-white/10 px-4 py-2.5 text-center text-[13.5px] font-black text-white transition hover:bg-white/20">
                    {L("زيارة القناة", "Visit channel")} ↗
                  </a>
                )}
              </section>
            ))}
          </div>
          {!sorted.length && (
            <section className={card}><p className="text-[14.5px] text-[#9a9aa0]">
              {sort === "live"
                ? L("ما في مبدعين حافظين قنواتهم هلق — احفظ اسم قناتك من الرئيسية وبتظهر هون.", "No creators have saved a channel yet — save yours on Home and you will appear here.")
                : L("ما لقينا مبدعين بهالبحث.", "No creators match this search.")}
            </p></section>
          )}
        </main>
      );
    }
    case "alertEditor":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("محرر الأليرتات", "Alert editor")} sub={L("إزالة خلفية الفيديو وتصدير شفاف مجاناً، أو صمّم تنبيهك النصي.", "Remove video backgrounds and export transparent for free, or design your text alert.")} />
          <Tabs label={L("تبويبات المحرر", "Editor tabs")} value={editorTab} onChange={setEditorTab}
            options={[
              { key: "chroma", label: L("🎬 إزالة خلفية الفيديو", "🎬 Video background removal") },
              { key: "design", label: L("✨ تصميم التنبيه", "✨ Alert design") },
            ]} />
          {editorTab === "chroma" ? <ChromaEditor lang={props.lang} /> : (
          <div className="grid gap-4 xl:grid-cols-2">
            <section className={card}>
              <TextIn label={L("النص الرئيسي", "Main text")} value={editor.text} onChange={(v) => setEditor({ text: v })} />
              <TextIn label={L("الرسالة ({name} و{gift})", "Message ({name} and {gift})")} value={editor.sub} onChange={(v) => setEditor({ sub: v })} />
              <ColorIn label={L("لون التنبيه", "Alert color")} value={editor.color} onChange={(v) => setEditor({ color: v })} />
              <Slider label={L("الحجم", "Size")} value={editor.size} min={50} max={200} unit="%" onChange={(v) => setEditor({ size: v })} />
              <Slider label={L("الموضع الأفقي", "Horizontal position")} value={editor.x} min={0} max={100} unit="%" onChange={(v) => setEditor({ x: v })} />
              <Slider label={L("الموضع العمودي", "Vertical position")} value={editor.y} min={0} max={100} unit="%" onChange={(v) => setEditor({ y: v })} />
              <Slider label={L("مدة الظهور", "Duration")} value={editor.duration} min={1} max={15} unit="s" onChange={(v) => setEditor({ duration: v })} />
              <Chips label={L("الحركة", "Animation")} value={editor.anim} onChange={(v) => setEditor({ anim: v })}
                options={[{ key: "pop", label: L("قفزة", "Pop") }, { key: "slide", label: L("انزلاق", "Slide") }, { key: "glow", label: L("توهج", "Glow") }, { key: "float", label: L("طفو", "Float") }]} />
              <Chips label={L("الشكل", "Shape")} value={editor.shape} onChange={(v) => setEditor({ shape: v })}
                options={[{ key: "rounded", label: L("مدوّر", "Rounded") }, { key: "pill", label: L("كبسولة", "Pill") }, { key: "sharp", label: L("حاد", "Sharp") }]} />
              <Chips label={L("الخط", "Font")} value={editor.font} onChange={(v) => setEditor({ font: v })}
                options={[{ key: "plex", label: "IBM Plex" }, { key: "system", label: L("النظام", "System") }, { key: "bold", label: L("عريض", "Bold") }]} />
              <p className="mt-2 text-[13px] font-bold text-[#9a9aa0]">{L("الطبقات", "Layers")}</p>
              <Toggle label={L("طبقة الأفاتار", "Avatar layer")} on={editor.showAvatar} onChange={(v) => setEditor({ showAvatar: v })} />
              <Toggle label={L("طبقة الاسم", "Name layer")} on={editor.showName} onChange={(v) => setEditor({ showName: v })} />
              <Toggle label={L("طبقة الرسالة", "Message layer")} on={editor.showMessage} onChange={(v) => setEditor({ showMessage: v })} />
            </section>
            <section className={card}>
              <p className="mb-3 text-[14.5px] font-bold text-white">{L("معاينة حية", "Live preview")}</p>
              <div className="relative h-72 overflow-hidden rounded-2xl bg-[radial-gradient(70%_90%_at_50%_0%,#1e293b,#020617)]">
                <div key={testKey} className={`tpl-${editor.anim} absolute text-center`}
                  style={{ left: `${editor.x}%`, top: `${editor.y}%`, transform: `translate(-50%,-50%) scale(${editor.size / 100})` }}>
                  <div className={`border px-6 py-4 backdrop-blur ${editor.shape === "pill" ? "rounded-full" : editor.shape === "sharp" ? "rounded-none" : "rounded-3xl"}`}
                    style={{ borderColor: editor.color, background: "rgba(0,0,0,.55)", boxShadow: `0 0 34px ${editor.color}66` }}>
                    {editor.showAvatar && <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full text-[22px]" style={{ background: editor.color }}>👑</div>}
                    <p className="text-[19px] font-black" style={{ color: editor.color }}>{editor.text}</p>
                    {editor.showName && <p className="text-[14px] font-bold text-white">Test User</p>}
                    {editor.showMessage && <p className="text-[13px] text-white/80">{editor.sub.replace("{name}", "Test User").replace("{gift}", "🌹")}</p>}
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => { setTestKey((n) => n + 1); beep(990); }}
                className="mt-3 h-11 rounded-xl bg-[#bfff3c] px-5 text-[14px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
              <p className="mt-3 text-[13px] text-[#9a9aa0]">{L("بينحفظ تلقائياً بحسابك وبيظهر برابط الأوفرلاي.", "Saved automatically to your account and shown in the overlay link.")}</p>
              <LinkRow props={props} ar={ar} />
            </section>
          </div>
          )}
        </main>
      );
    case "sceneSetup": {
      const orient = tab || scene.orient;
      const list = SCENES.filter((s) =>
        (orient === "all" || s.orient === orient) &&
        (!q || s.ar.includes(q) || s.en.toLowerCase().includes(q.toLowerCase())));
      const applied = SCENES.find((s) => s.key === scene.applied) ?? SCENES[0]!;
      const aspect = applied.orient === "portrait" ? "aspect-[9/16] max-w-[220px]"
        : applied.orient === "square" ? "aspect-square max-w-[320px]" : "aspect-video w-full";
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("رتّب بثك", "Arrange your stream")} sub={L("19 تصميم مشهد بأسماء Tik Fynum، تخصيص مفتوح ومجاني بالكامل.", "19 Tik Fynum scene designs, fully open customization, all free.")} />
          <Tabs label={L("اتجاه المشهد", "Scene orientation")} value={orient}
            onChange={(v) => { setTab(v); setScene({ orient: v }); }}
            options={[
              { key: "all", label: L("الكل", "All") },
              { key: "portrait", label: L("عمودي 9:16", "Portrait 9:16") },
              { key: "landscape", label: L("أفقي 16:9", "Landscape 16:9") },
              { key: "square", label: L("مربع 1:1", "Square 1:1") },
            ]} />
          <SearchBox label={L("ابحث عن تصميم…", "Search a design…")} value={q} onChange={setQ} />
          <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {list.map((s) => (
                <section key={s.key} className={`${card} ${scene.applied === s.key ? "!border-[#bfff3c]/70" : ""}`}>
                  <div className={`relative mx-auto w-full overflow-hidden ${s.orient === "portrait" ? "aspect-[9/16] max-w-[130px]" : s.orient === "square" ? "aspect-square" : "aspect-video"}`}
                    style={{ background: s.grad, borderRadius: scene.radius }}>
                    <span className="absolute start-2 top-2 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">LIVE</span>
                    <span className="absolute inset-x-2 bottom-2 rounded-lg bg-black/50 px-2 py-1 text-center text-[11px] font-bold text-white">
                      {scene.title || props.displayName || "Tik Fynum"}
                    </span>
                    {scene.showViewers && <span className="absolute end-2 top-2 rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-bold text-white" dir="ltr">👁 0</span>}
                  </div>
                  <p className="mt-2.5 text-center text-[14px] font-black text-white">{ar ? s.ar : s.en}</p>
                  <p className="text-center text-[11.5px] font-bold text-emerald-300">{L("مجاني", "Free")}</p>
                  <button type="button" onClick={() => setScene({ applied: s.key })}
                    className={`mt-2 h-10 w-full rounded-xl text-[13.5px] font-black transition ${scene.applied === s.key ? "bg-emerald-400 text-black" : "bg-[#bfff3c] text-black hover:brightness-110"}`}>
                    {scene.applied === s.key ? L("مطبّق ✓", "Applied ✓") : L("تطبيق", "Apply")}
                  </button>
                </section>
              ))}
              {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في تصميم بهالبحث.", "No design matches this search.")}</p>}
            </div>
            <section className={card}>
              <h2 className="text-[16px] font-black text-white">{L("تخصيص المشهد المطبّق", "Customize applied scene")} · {ar ? applied.ar : applied.en}</h2>
              <div className={`relative mx-auto mt-3 w-full overflow-hidden ${aspect}`}
                style={{ background: applied.grad, borderRadius: scene.radius, boxShadow: `0 0 34px ${scene.color}44` }}>
                <span className="absolute start-3 top-3 rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-black text-white">LIVE</span>
                {scene.showViewers && <span className="absolute end-3 top-3 rounded-md bg-black/50 px-2 py-0.5 text-[11px] font-bold text-white" dir="ltr">👁 0</span>}
                {scene.showChat && (
                  <div className="absolute bottom-16 start-3 space-y-1.5">
                    <p className="w-fit rounded-lg bg-black/55 px-2.5 py-1 text-[12px] text-white"><b style={{ color: scene.color }}>viewer</b> 🔥🔥</p>
                    <p className="w-fit rounded-lg bg-black/55 px-2.5 py-1 text-[12px] text-white"><b style={{ color: scene.color }}>fan</b> 🌹</p>
                  </div>
                )}
                {scene.showGoal && (
                  <div className="absolute inset-x-3 bottom-11 rounded-lg bg-black/55 px-3 py-2">
                    <div className="h-2 overflow-hidden rounded-full bg-white/20">
                      <div className="h-full w-2/3 rounded-full" style={{ background: scene.color }} />
                    </div>
                  </div>
                )}
                <span className="absolute inset-x-3 bottom-3 rounded-lg bg-black/55 px-2 py-1.5 text-center text-[13px] font-black" style={{ color: scene.color }}>
                  {scene.title || props.displayName || "Tik Fynum"}
                </span>
                {scene.showSocial && <span className="absolute end-3 top-12 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white" dir="ltr">@{props.tiktokUsername || "tikfynum"}</span>}
              </div>
              <TextIn label={L("عنوان المشهد", "Scene title")} value={scene.title} onChange={(v) => setScene({ title: v })} />
              <ColorIn label={L("لون التمييز", "Accent color")} value={scene.color} onChange={(v) => setScene({ color: v })} />
              <Slider label={L("استدارة الحواف", "Corner radius")} value={scene.radius} min={0} max={40} unit="px" onChange={(v) => setScene({ radius: v })} />
              <Toggle label={L("إظهار الدردشة", "Show chat")} on={scene.showChat} onChange={(v) => setScene({ showChat: v })} />
              <Toggle label={L("إظهار شريط الهدف", "Show goal bar")} on={scene.showGoal} onChange={(v) => setScene({ showGoal: v })} />
              <Toggle label={L("إظهار شارة السوشل", "Show social badge")} on={scene.showSocial} onChange={(v) => setScene({ showSocial: v })} />
              <Toggle label={L("إظهار عدّاد المشاهدين", "Show viewers counter")} on={scene.showViewers} onChange={(v) => setScene({ showViewers: v })} />
              <CopyRow link={widgetLink("frame", applied.key)} ar={ar} copiedKey="scene" copied={copied} onCopy={copy} />
            </section>
          </div>
        </main>
      );
    }
    case "royalAlerts": {
      const filter = tab || "all";
      const list = ROYAL_DESIGNS.filter((d) =>
        (filter === "all" || royal.favorites.includes(d.id)) &&
        (!q || d.ar.includes(q) || d.en.toLowerCase().includes(q.toLowerCase())));
      const selected = ROYAL_DESIGNS.find((d) => d.id === modal) ?? null;
      const gift = GIFTS.find((g) => g.name === input2) ?? GIFTS[14]!;
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("أليرتات ملكية", "Royal alerts")} sub={L("44 تصميماً ملكياً بهويات Tik Fynum، كلها مجانية ومفتوحة.", "44 royal designs in Tik Fynum identities, all free and open.")} />
          <section className={card}>
            <Toggle label={L("الأليرتات الملكية مفعّلة", "Royal alerts enabled")} on={royal.enabled} onChange={(v) => setRoyal({ enabled: v })} />
            <Toggle label={L("الصوت", "Sound")} on={royal.sound} onChange={(v) => setRoyal({ sound: v })} />
            <Slider label={L("مستوى الصوت", "Volume")} value={royal.volume} min={0} max={100} unit="%" onChange={(v) => setRoyal({ volume: v })} />
            <NumIn label={L("الحد الأدنى للعملات للظهور", "Minimum coins to trigger")} value={royal.minCoins} min={1} max={100000}
              onChange={(v) => setRoyal({ minCoins: v })} />
          </section>
          <Tabs label={L("فلتر الأليرتات الملكية", "Royal alerts filter")} value={filter} onChange={setTab}
            options={[
              { key: "all", label: `${L("الكل", "All")} (${ROYAL_DESIGNS.length})` },
              { key: "favorites", label: `${L("المفضلة", "Favorites")} (${royal.favorites.length})` },
            ]} />
          <SearchBox label={L("ابحث عن تصميم ملكي…", "Search a royal design…")} value={q} onChange={setQ} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {list.map((d) => {
              const fav = royal.favorites.includes(d.id);
              return (
                <section key={d.id} className={`${card} ${royal.selected === d.id ? "!border-amber-300/70" : ""}`}>
                  <button type="button" onClick={() => { setModal(d.id); setRoyal({ selected: d.id }); }}
                    aria-label={`${L("معاينة", "Preview")} ${ar ? d.ar : d.en}`} className="block w-full text-start">
                    <div className="flex h-28 flex-col items-center justify-center rounded-2xl border px-3 text-center"
                      style={{ background: d.bg, borderColor: `${d.color}88`, boxShadow: `0 0 22px ${d.color}33` }}>
                      <span className="text-[30px]" aria-hidden="true">{d.icon}</span>
                      <span className="mt-1 text-[13.5px] font-black" style={{ color: d.color }}>{ar ? d.ar : d.en}</span>
                      <span className="text-[11px] text-white/70">Test User</span>
                    </div>
                  </button>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="flex-1 truncate text-[13.5px] font-black text-white">{ar ? d.ar : d.en}</span>
                    <span className="rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[10.5px] font-black text-emerald-300">{L("مجاني", "Free")}</span>
                    <button type="button" aria-pressed={fav} aria-label={`${L("مفضلة", "Favorite")} ${ar ? d.ar : d.en}`}
                      onClick={() => setRoyal({ favorites: fav ? royal.favorites.filter((f) => f !== d.id) : [...royal.favorites, d.id] })}
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-[16px] transition ${fav ? "bg-rose-500/25 text-rose-300" : "bg-white/10 text-white/60 hover:bg-white/20"}`}>
                      {fav ? "♥" : "♡"}
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
          {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في تصاميم مطابقة — جرّب بحث تاني أو ضيف مفضلة.", "No matching designs — try another search or add favorites.")}</p>}
          {selected && (
            <Modal title={`${L("معاينة", "Preview")} · ${ar ? selected.ar : selected.en}`} onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              <div className="flex h-56 flex-col items-center justify-center rounded-3xl border px-4 text-center"
                style={{ background: selected.bg, borderColor: `${selected.color}aa`, boxShadow: `0 0 40px ${selected.color}44` }}>
                <div key={testKey} className="tpl-pop">
                  <p className="text-[52px]" aria-hidden="true">{selected.icon}</p>
                  <p className="text-[21px] font-black" style={{ color: selected.color }}>{ar ? selected.ar : selected.en}</p>
                  <p className="mt-1 text-[14px] font-bold text-white">
                    {input || "Test User"} {L("أرسل", "sent")} {gift.icon} {ar ? gift.ar : gift.name}
                  </p>
                  <p className="text-[12.5px] text-white/70">{L("المشاهد", "Viewer")}: {props.displayName || "Tik Fynum"}</p>
                </div>
              </div>
              <label className="block py-2">
                <span className="mb-1.5 block text-[14.5px] font-bold text-white">{L("اختر الهدية", "Choose the gift")}</span>
                <select aria-label={L("اختر الهدية", "Choose the gift")} value={gift.name} onChange={(e) => setInput2(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-[14px] text-white">
                  {GIFTS.map((g) => (
                    <option key={g.name} value={g.name}>{g.icon} {ar ? g.ar : g.name} · {g.coins.toLocaleString()} 🪙</option>
                  ))}
                </select>
              </label>
              <TextIn label={L("اسم المرسل", "Sender name")} value={input} onChange={setInput} placeholder="Test User" />
              <TextIn label={L("اسم المشاهد (أنت)", "Viewer name (you)")} value={props.displayName} onChange={() => undefined} />
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => { setTestKey((n) => n + 1); if (royal.sound) beep(740, 0.25); }}
                  className="h-11 flex-1 rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
                <button type="button" onClick={() => setRoyal({ selected: selected.id })}
                  className="h-11 flex-1 rounded-xl border border-amber-300/50 text-[14.5px] font-black text-amber-200">
                  {royal.selected === selected.id ? L("المختار حالياً ✓", "Currently selected ✓") : L("اختيار هالتصميم", "Select this design")}
                </button>
              </div>
              <CopyRow link={widgetLink("topgift", `royal-${selected.id}`)} ar={ar} copiedKey="royal" copied={copied} onCopy={copy} />
            </Modal>
          )}
        </main>
      );
    }
    case "linkCollector": {
      const view = tab || "widgets";
      const selectedWidgets = COLLECTOR_WIDGETS.filter((w) => collector.selected.includes(w.key));
      const link = base && selectedWidgets.length
        ? `${base}&elements=${selectedWidgets.map((w) => w.widget).join(",")}`
        : null;
      const list = COLLECTOR_WIDGETS.filter((w) => !q || w.ar.includes(q) || w.en.toLowerCase().includes(q.toLowerCase()));
      const toggleWidget = (key: string) =>
        setCollector({
          selected: collector.selected.includes(key)
            ? collector.selected.filter((k) => k !== key)
            : [...collector.selected, key],
          activeScene: "",
        });
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("شاشة جمع الروابط", "Link collector screen")}
            sub={L("اختر من 21 نوع ودجت واجمعهم برابط OBS واحد يشفّر اختيارك فعلاً.", "Pick from 21 widget types and combine them into one OBS link that truly encodes your selection.")} />
          <Tabs label={L("تبويبات جمع الروابط", "Collector tabs")} value={view} onChange={setTab}
            options={[
              { key: "scenes", label: L("المشاهد", "Scenes") },
              { key: "widgets", label: `${L("الودجت", "Widgets")} (${COLLECTOR_WIDGETS.length})` },
            ]} />
          {view === "scenes" ? (
            <section className={card}>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="flex-1 text-[16px] font-black text-white">{L("مشاهدك المحفوظة", "Your saved scenes")}</h2>
                <button type="button"
                  onClick={() => {
                    const name = `${L("مشهد", "Scene")} ${collector.scenes.length + 1}`;
                    setCollector({
                      scenes: [...collector.scenes, { name, elements: [...collector.selected] }],
                      activeScene: name,
                    });
                  }}
                  className="rounded-xl bg-[#bfff3c] px-4 py-2.5 text-[13.5px] font-black text-black">
                  + {L("مشهد جديد من الاختيار الحالي", "New scene from current selection")}
                </button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {collector.scenes.map((sc) => (
                  <div key={sc.name} className={`rounded-2xl border p-4 ${collector.activeScene === sc.name ? "border-[#bfff3c]/70 bg-[#bfff3c]/[0.06]" : "border-white/10 bg-white/[0.03]"}`}>
                    <p className="text-[15px] font-black text-white">{sc.name}</p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#9a9aa0]">
                      {sc.elements.map((k) => COLLECTOR_WIDGETS.find((w) => w.key === k)).filter(Boolean)
                        .map((w) => `${w!.icon} ${ar ? w!.ar : w!.en}`).join(" · ") || L("بدون عناصر", "No elements")}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => setCollector({ selected: [...sc.elements], activeScene: sc.name })}
                        className="h-10 flex-1 rounded-xl bg-[#bfff3c] text-[13.5px] font-black text-black">
                        {collector.activeScene === sc.name ? L("مفعّل ✓", "Active ✓") : L("تفعيل المشهد", "Activate scene")}
                      </button>
                      <button type="button" aria-label={`${L("حذف", "Delete")} ${sc.name}`}
                        onClick={() => setCollector({ scenes: collector.scenes.filter((x) => x.name !== sc.name) })}
                        className="h-10 rounded-xl border border-red-500/40 px-4 text-[13px] font-bold text-red-300">{L("حذف", "Delete")}</button>
                    </div>
                  </div>
                ))}
              </div>
              {!collector.scenes.length && (
                <p className="mt-3 text-[14px] text-[#9a9aa0]">{L("لسا ما عندك مشاهد — اختر عناصر من تبويب الودجت واحفظها كمشهد.", "No scenes yet — pick elements in the Widgets tab and save them as a scene.")}</p>
              )}
            </section>
          ) : (
            <>
              <SearchBox label={L("ابحث عن ودجت…", "Search a widget…")} value={q} onChange={setQ} />
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {list.map((w) => {
                  const on = collector.selected.includes(w.key);
                  return (
                    <button key={w.key} type="button" aria-pressed={on} onClick={() => toggleWidget(w.key)}
                      className={`rounded-3xl border p-4 text-start transition ${on ? "border-[#bfff3c]/70 bg-[#bfff3c]/[0.08]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                      <span className="flex items-start justify-between">
                        <span className="text-[30px]" aria-hidden="true">{w.icon}</span>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-black ${on ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white/50"}`}>{on ? "✓" : "+"}</span>
                      </span>
                      <span className="mt-2 block text-[14.5px] font-black text-white">{ar ? w.ar : w.en}</span>
                      <span className="text-[11.5px] font-bold text-emerald-300">{L("مجاني", "Free")}</span>
                    </button>
                  );
                })}
              </div>
              {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في ودجت بهالبحث.", "No widget matches this search.")}</p>}
            </>
          )}
          <section className={card}>
            <h2 className="text-[16px] font-black text-white">
              {L("رابطك الواحد", "Your single link")} · {selectedWidgets.length} {L("عناصر مختارة", "elements selected")}
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedWidgets.map((w) => (
                <span key={w.key} className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-bold text-white">{w.icon} {ar ? w.ar : w.en}</span>
              ))}
              {!selectedWidgets.length && <span className="text-[13px] text-[#9a9aa0]">{L("اختر عنصراً واحداً على الأقل ليظهر الرابط.", "Select at least one element to get the link.")}</span>}
            </div>
            <CopyRow link={link} ar={ar} copiedKey="collector" copied={copied} onCopy={copy} />
            <p className="mt-2 text-[12.5px] text-[#9a9aa0]">
              {L("الرابط يحمل العناصر المختارة نفسها، وصفحة الأوفرلاي تعرضها مجتمعة بشاشة وحدة.", "The link carries the selected elements themselves; the overlay page renders them together on one screen.")}
            </p>
          </section>
        </main>
      );
    }
    case "ramadan": {
      const total = Object.values(ramadan.counts).reduce((a, b) => a + b, 0);
      const now = new Date();
      const [ih = 18, im = 30] = ramadan.iftar.split(":").map(Number);
      const iftarDate = new Date(now); iftarDate.setHours(ih, im, 0, 0);
      if (iftarDate.getTime() < now.getTime()) iftarDate.setDate(iftarDate.getDate() + 1);
      const diffMs = iftarDate.getTime() - now.getTime();
      const diffH = Math.floor(diffMs / 3600000), diffM = Math.floor((diffMs % 3600000) / 60000);
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("رمضان والأذكار", "Ramadan & adhkar")} sub={L("أذكار بعدّاد وهدف تكرار، وإضافات رمضانية بإعداداتها لبثك.", "Adhkar with counter and repeat target, plus Ramadan extras with their settings.")} />
          <Tabs label={L("تبويبات رمضان", "Ramadan tabs")} value={ramadan.tab}
            onChange={(v) => setRamadan({ tab: v })}
            options={[
              { key: "adhkar", label: L("الأذكار", "Adhkar") },
              { key: "extras", label: L("إضافات رمضان", "Ramadan extras") },
            ]} />
          {ramadan.tab === "adhkar" ? (
            <>
              <section className={card}>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="flex-1 text-[15px] font-black text-white">
                    {L("مجموع تسبيحك", "Your total dhikr")}: <span className="text-[#bfff3c]">{total.toLocaleString()}</span>
                  </p>
                  <button type="button" onClick={() => setRamadan({ counts: {} })}
                    className="rounded-xl border border-white/20 px-4 py-2 text-[13px] font-bold text-white">{L("تصفير الكل", "Reset all")}</button>
                </div>
                <Chips label={L("هدف التكرار لكل ذكر", "Repeat target per dhikr")} value={String(ramadan.target)}
                  onChange={(v) => setRamadan({ target: Number(v) })}
                  options={[33, 100, 500, 1000].map((n) => ({ key: String(n), label: String(n) }))} />
                <Slider label={L("حجم خط الذكر", "Dhikr font size")} value={ramadan.fontSize} min={13} max={30} unit="px"
                  onChange={(v) => setRamadan({ fontSize: v })} />
                <ColorIn label={L("لون الذكر", "Dhikr color")} value={ramadan.color} onChange={(v) => setRamadan({ color: v })} />
              </section>
              <div className="grid gap-3 sm:grid-cols-2">
                {ADHKAR.map((dhikr) => {
                  const count = ramadan.counts[dhikr] ?? 0;
                  const pct = Math.min(100, Math.round((count / Math.max(1, ramadan.target)) * 100));
                  return (
                    <section key={dhikr} className={card}>
                      <p className="font-black leading-relaxed" style={{ fontSize: ramadan.fontSize, color: ramadan.color }}>{dhikr}</p>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={dhikr}>
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: ramadan.color }} />
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <button type="button" aria-label={`${L("عدّ", "Count")} ${dhikr}`}
                          onClick={() => {
                            const next = count + 1;
                            if (next === ramadan.target) beep(1175, 0.3);
                            setRamadan({ counts: { ...ramadan.counts, [dhikr]: next } });
                          }}
                          className="btn-lime h-11 flex-1 rounded-xl text-[15px] font-black text-black">
                          {L("سبّح", "Count")} · {count}/{ramadan.target}{count >= ramadan.target ? " ✓" : ""}
                        </button>
                        <button type="button" aria-label={`${L("تصفير", "Reset")} ${dhikr}`}
                          onClick={() => setRamadan({ counts: { ...ramadan.counts, [dhikr]: 0 } })}
                          className="h-11 rounded-xl border border-white/20 px-3.5 text-[13px] font-bold text-white">{L("تصفير", "Reset")}</button>
                      </div>
                    </section>
                  );
                })}
              </div>
            </>
          ) : (
            <section className={card}>
              <div className="mb-3 flex justify-center gap-6 text-[48px]" aria-hidden="true">
                {ramadan.lantern && <span className="widget-floaty">🏮</span>}
                {ramadan.crescent && <span className="widget-floaty">🌙</span>}
                <span className="widget-floaty">⭐</span>
              </div>
              {ramadan.countdown && (
                <p className="mb-3 text-center text-[17px] font-black text-amber-200">
                  {L("المتبقي للإفطار", "Time to iftar")}: {diffH} {L("ساعة", "h")} {diffM} {L("دقيقة", "min")}
                </p>
              )}
              <Toggle label={L("فانوس رمضان", "Ramadan lantern")} on={ramadan.lantern} onChange={(v) => setRamadan({ lantern: v })} />
              <Toggle label={L("هلال رمضان", "Ramadan crescent")} on={ramadan.crescent} onChange={(v) => setRamadan({ crescent: v })} />
              <Toggle label={L("عدّاد الإفطار", "Iftar countdown")} on={ramadan.countdown} onChange={(v) => setRamadan({ countdown: v })} />
              <label className="block py-1.5">
                <span className="mb-1.5 block text-[14.5px] font-bold text-white">{L("وقت الإفطار", "Iftar time")}</span>
                <input type="time" aria-label={L("وقت الإفطار", "Iftar time")} value={ramadan.iftar}
                  onChange={(e) => setRamadan({ iftar: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
              </label>
              <TextIn label={L("دعاء يظهر بالبث", "Dua shown on stream")} value={ramadan.dua} onChange={(v) => setRamadan({ dua: v })}
                placeholder={L("اللهم تقبل صيامنا وقيامنا", "May Allah accept our fasting")} />
              {ramadan.dua && <p className="mt-2 rounded-2xl bg-amber-400/10 px-4 py-3 text-center text-[16px] font-black text-amber-100">🤲 {ramadan.dua}</p>}
              <CopyRow link={widgetLink("hearts", "ramadan")} ar={ar} copiedKey="ramadan" copied={copied} onCopy={copy} />
            </section>
          )}
        </main>
      );
    }
    case "giftGallery": {
      const range = tab || "all";
      const inRange = (coins: number) =>
        range === "all" ? true
        : range === "low" ? coins <= 10
        : range === "mid" ? coins > 10 && coins <= 100
        : range === "high" ? coins > 100 && coins <= 1000
        : coins > 1000;
      const list = GIFTS
        .filter((g) => inRange(g.coins) && (!q || g.name.toLowerCase().includes(q.toLowerCase()) || g.ar.includes(q)))
        .sort((a, b) => giftPrefs.sort === "name" ? a.name.localeCompare(b.name) : a.coins - b.coins);
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("معرض الهدايا", "Gift gallery")} sub={L("هدايا البث وقيمها التقريبية بالعملات، مع بحث وفلاتر قيمة.", "Stream gifts and approximate coin values, with search and value filters.")} />
          <SearchBox label={L("ابحث عن هدية…", "Search a gift…")} value={q} onChange={setQ} />
          <Tabs label={L("فلتر قيمة الهدية", "Gift value filter")} value={range} onChange={setTab}
            options={[
              { key: "all", label: L("الكل", "All") },
              { key: "low", label: "1–10 🪙" },
              { key: "mid", label: "11–100 🪙" },
              { key: "high", label: "101–1000 🪙" },
              { key: "mega", label: "+1000 🪙" },
            ]} />
          <section className={card}>
            <Chips label={L("الترتيب", "Sort")} value={giftPrefs.sort} onChange={(v) => setGiftPrefs({ sort: v })}
              options={[{ key: "value", label: L("حسب القيمة", "By value") }, { key: "name", label: L("حسب الاسم", "By name") }]} />
          </section>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {list.map((g) => {
              const fav = giftPrefs.favorites.includes(g.name);
              return (
                <section key={g.name} className={`${card} text-center`}>
                  <p className="text-[42px]" aria-hidden="true">{g.icon}</p>
                  <p className="mt-1 text-[15px] font-black text-white">{ar ? g.ar : g.name}</p>
                  <p className="text-[13px] font-bold text-amber-300" dir="ltr">🪙 {g.coins.toLocaleString()}</p>
                  <button type="button" aria-pressed={fav} aria-label={`${L("مفضلة", "Favorite")} ${ar ? g.ar : g.name}`}
                    onClick={() => setGiftPrefs({ favorites: fav ? giftPrefs.favorites.filter((f) => f !== g.name) : [...giftPrefs.favorites, g.name] })}
                    className={`mt-2 rounded-full px-3.5 py-1.5 text-[12.5px] font-black transition ${fav ? "bg-rose-500/25 text-rose-200" : "bg-white/10 text-white/70 hover:bg-white/20"}`}>
                    {fav ? "♥ " + L("بالمفضلة", "Favorited") : "♡ " + L("أضف للمفضلة", "Add to favorites")}
                  </button>
                </section>
              );
            })}
          </div>
          {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في هدية مطابقة للبحث والفلتر.", "No gift matches the search and filter.")}</p>}
        </main>
      );
    }
    case "supporterRanking": {
      const shown = sortedSupporters.slice(0, ranking.count);
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("تصنيف الداعمين", "Supporter ranking")}
            sub={L("فترات وأنواع ترتيب وإعدادات عرض، من بيانات داعمينك الحقيقية.", "Periods, ranking types and display settings, from your real supporter data.")} />
          <section className={card}>
            <Chips label={L("الفترة", "Period")} value={ranking.period} onChange={(v) => setRanking({ period: v })}
              options={[{ key: "day", label: L("اليوم", "Today") }, { key: "week", label: L("الأسبوع", "Week") }, { key: "month", label: L("الشهر", "Month") }, { key: "all", label: L("الكل", "All time") }]} />
            <Chips label={L("نوع الترتيب", "Ranking type")} value={ranking.sortType} onChange={(v) => setRanking({ sortType: v })}
              options={[
                { key: "points", label: L("النقاط", "Points") }, { key: "gifts", label: L("الهدايا", "Gifts") },
                { key: "likes", label: L("الإعجابات", "Likes") }, { key: "follows", label: L("المتابعات", "Follows") },
              ]} />
            <Chips label={L("التصميم", "Design")} value={ranking.design} onChange={(v) => setRanking({ design: v })}
              options={[{ key: "podium", label: L("منصة", "Podium") }, { key: "list", label: L("قائمة", "List") }, { key: "cards", label: L("بطاقات", "Cards") }]} />
            <Slider label={L("عدد المعروضين", "Shown count")} value={ranking.count} min={3} max={20} onChange={(v) => setRanking({ count: v })} />
            <Slider label={L("حجم العرض", "Display size")} value={ranking.size} min={60} max={160} unit="%" onChange={(v) => setRanking({ size: v })} />
            <ColorIn label={L("لون التصنيف", "Ranking color")} value={ranking.color} onChange={(v) => setRanking({ color: v })} />
            <Toggle label={L("إظهار النقاط", "Show points")} on={ranking.showPoints} onChange={(v) => setRanking({ showPoints: v })} />
            <Toggle label={L("إظهار الأفاتار", "Show avatar")} on={ranking.showAvatar} onChange={(v) => setRanking({ showAvatar: v })} />
            <CopyRow link={widgetLink("podium", `ranking-${ranking.period}-${ranking.sortType}`)} ar={ar} copiedKey="ranking" copied={copied} onCopy={copy} />
          </section>
          {shown.length ? (
            <section className={card} style={{ fontSize: `${ranking.size}%` }}>
              {ranking.design === "podium" && top3.length > 0 && (
                <div className="mb-4 flex items-end justify-center gap-3 pt-2">
                  {[top3[1], top3[0], top3[2]].map((s, i) => s ? (
                    <div key={s.name} className="w-28 text-center">
                      <p className="text-[30px]" aria-hidden="true">{i === 1 ? "👑" : i === 0 ? "🥈" : "🥉"}</p>
                      {ranking.showAvatar && <div className="flex justify-center"><Avatar name={s.name} size={44} /></div>}
                      <p className="truncate text-[15px] font-black text-white">{s.name}</p>
                      {ranking.showPoints && <p className="text-[13px] font-bold" style={{ color: ranking.color }} dir="ltr">{s.points.toLocaleString()}</p>}
                      <div className={`mt-2 rounded-t-2xl ${i === 1 ? "h-28" : i === 0 ? "h-20" : "h-14"}`}
                        style={{ background: `linear-gradient(to top, ${ranking.color}55, ${ranking.color})` }} />
                    </div>
                  ) : <div key={i} className="w-28" />)}
                </div>
              )}
              <div className={ranking.design === "cards" ? "grid gap-3 sm:grid-cols-2" : ""}>
                {shown.map((s, i) => (
                  <div key={s.name} className={`flex items-center gap-3 ${ranking.design === "cards" ? "rounded-2xl bg-white/[0.05] px-4 py-3" : "border-b border-white/5 py-2.5 last:border-0"}`}>
                    <span className="w-7 text-center text-[15px] font-black" style={{ color: ranking.color }}>{i + 1}</span>
                    {ranking.showAvatar && <Avatar name={s.name} size={36} />}
                    <span className="flex-1 truncate text-[15px] font-bold text-white">{s.name}</span>
                    {ranking.showPoints && <span className="text-[14px] font-bold" style={{ color: ranking.color }} dir="ltr">{s.points.toLocaleString()}</span>}
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <section className={card}><p className="text-[14.5px] text-[#9a9aa0]">{L("لسا ما في داعمين — بيظهروا هون بس توصل أحداث دعم حقيقية.", "No supporters yet — they will appear here once real support events arrive.")}</p></section>
          )}
        </main>
      );
    }
    case "leaderboards": {
      const BOARD_DEFS = [
        { key: "gifters", ar: "أعلى المهدين", en: "Top gifters", icon: "🎁" },
        { key: "likers", ar: "أعلى المعجبين", en: "Top likers", icon: "♥" },
        { key: "followers", ar: "أحدث المتابعين", en: "Newest followers", icon: "👤" },
        { key: "sharers", ar: "أعلى المشاركين", en: "Top sharers", icon: "↗" },
        { key: "coins", ar: "أعلى العملات", en: "Top coins", icon: "🪙" },
      ];
      const defCfg = { enabled: true, period: "week", count: 5, color: "#fbbf24", size: 100, fontSize: 15, bgOpacity: 55, anim: "pop", sound: true };
      const activeDef = BOARD_DEFS.find((b) => b.key === boards.active) ?? BOARD_DEFS[0]!;
      const cfg = { ...defCfg, ...(boards.cfg[activeDef.key] ?? {}) };
      const setCfg = (patch: Partial<typeof defCfg>) =>
        setBoards({ cfg: { ...boards.cfg, [activeDef.key]: { ...cfg, ...patch } } });
      const shown = sortedSupporters.slice(0, cfg.count);
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("لوحات الصدارة", "Leaderboards")}
            sub={L("5 لوحات صدارة، كلها مفتوحة ومجانية، بإعدادات ومتقدمة لكل لوحة.", "5 leaderboards, all open and free, with settings and advanced options per board.")} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {BOARD_DEFS.map((b) => {
              const bc = { ...defCfg, ...(boards.cfg[b.key] ?? {}) };
              return (
                <button key={b.key} type="button" aria-pressed={boards.active === b.key}
                  onClick={() => setBoards({ active: b.key })}
                  className={`rounded-3xl border p-4 text-start transition ${boards.active === b.key ? "border-amber-300/70 bg-amber-400/[0.08]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <span className="text-[28px]" aria-hidden="true">{b.icon}</span>
                  <span className="mt-1 block text-[14.5px] font-black text-white">{ar ? b.ar : b.en}</span>
                  <span className={`text-[11.5px] font-bold ${bc.enabled ? "text-emerald-300" : "text-[#9a9aa0]"}`}>
                    {bc.enabled ? L("مفعّلة · مجانية", "Enabled · Free") : L("موقوفة", "Disabled")}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <section className={card}>
              <h2 className="text-[16px] font-black text-white">{activeDef.icon} {ar ? activeDef.ar : activeDef.en} — {L("الإعدادات", "Settings")}</h2>
              <Toggle label={L("اللوحة مفعّلة", "Board enabled")} on={cfg.enabled} onChange={(v) => setCfg({ enabled: v })} />
              <Chips label={L("الفترة", "Period")} value={cfg.period} onChange={(v) => setCfg({ period: v })}
                options={[{ key: "day", label: L("اليوم", "Today") }, { key: "week", label: L("الأسبوع", "Week") }, { key: "month", label: L("الشهر", "Month") }, { key: "all", label: L("الكل", "All") }]} />
              <Slider label={L("عدد الأسماء", "Names count")} value={cfg.count} min={3} max={15} onChange={(v) => setCfg({ count: v })} />
              <ColorIn label={L("لون اللوحة", "Board color")} value={cfg.color} onChange={(v) => setCfg({ color: v })} />
              <details className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
                <summary className="cursor-pointer py-1.5 text-[14.5px] font-black text-white">{L("إعدادات متقدمة", "Advanced settings")}</summary>
                <Slider label={L("حجم اللوحة", "Board size")} value={cfg.size} min={60} max={160} unit="%" onChange={(v) => setCfg({ size: v })} />
                <Slider label={L("حجم الخط", "Font size")} value={cfg.fontSize} min={11} max={24} unit="px" onChange={(v) => setCfg({ fontSize: v })} />
                <Slider label={L("شفافية الخلفية", "Background opacity")} value={cfg.bgOpacity} min={0} max={100} unit="%" onChange={(v) => setCfg({ bgOpacity: v })} />
                <Chips label={L("حركة الظهور", "Entrance animation")} value={cfg.anim} onChange={(v) => setCfg({ anim: v })}
                  options={[{ key: "pop", label: L("قفزة", "Pop") }, { key: "slide", label: L("انزلاق", "Slide") }, { key: "glow", label: L("توهج", "Glow") }, { key: "float", label: L("طفو", "Float") }]} />
                <Toggle label={L("صوت عند تغيّر الصدارة", "Sound on lead change")} on={cfg.sound} onChange={(v) => setCfg({ sound: v })} />
              </details>
              <CopyRow link={widgetLink("podium", `board-${activeDef.key}`)} ar={ar} copiedKey="board" copied={copied} onCopy={copy} />
            </section>
            <section className={card}>
              <h2 className="mb-3 text-[16px] font-black text-white">{L("معاينة اللوحة", "Board preview")}</h2>
              {cfg.enabled ? (
                <div key={testKey} className={`tpl-${cfg.anim} rounded-3xl border p-4`}
                  style={{ borderColor: `${cfg.color}88`, background: `rgba(0,0,0,${cfg.bgOpacity / 100})`, transform: `scale(${cfg.size / 100})`, transformOrigin: "top center" }}>
                  <p className="text-center font-black" style={{ color: cfg.color, fontSize: cfg.fontSize + 3 }}>
                    {activeDef.icon} {ar ? activeDef.ar : activeDef.en}
                  </p>
                  {shown.length ? shown.map((s, i) => (
                    <div key={s.name} className="mt-2 flex items-center gap-2.5" style={{ fontSize: cfg.fontSize }}>
                      <span className="w-6 text-center font-black" style={{ color: cfg.color }}>{i + 1}</span>
                      <Avatar name={s.name} size={30} />
                      <span className="flex-1 truncate font-bold text-white">{s.name}</span>
                      <span className="font-bold" style={{ color: cfg.color }} dir="ltr">{s.points.toLocaleString()}</span>
                    </div>
                  )) : (
                    <p className="mt-3 text-center text-[13.5px] text-white/70">{L("بانتظار أول داعمين حقيقيين.", "Waiting for the first real supporters.")}</p>
                  )}
                </div>
              ) : (
                <p className="text-[14px] text-[#9a9aa0]">{L("اللوحة موقوفة — فعّلها من الإعدادات لتظهر بالبث.", "Board disabled — enable it in settings to show on stream.")}</p>
              )}
              <button type="button" onClick={() => { setTestKey((n) => n + 1); if (cfg.sound) beep(880); }}
                className="mt-3 h-11 rounded-xl bg-[#bfff3c] px-5 text-[14px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
            </section>
          </div>
        </main>
      );
    }
    case "latestInteractions": {
      const CARDS = [
        { key: "gift", widget: "lastgift", icon: "🎁", ar: "آخر هدية", en: "Latest gift" },
        { key: "follow", widget: "newfollower", icon: "👤", ar: "آخر متابعة", en: "Latest follow" },
        { key: "like", widget: "lastlike", icon: "♥", ar: "آخر إعجاب", en: "Latest like" },
        { key: "share", widget: "giftbar", icon: "↗", ar: "آخر مشاركة", en: "Latest share" },
        { key: "comment", widget: "chatbox", icon: "💬", ar: "آخر تعليق", en: "Latest comment" },
        { key: "join", widget: "viewers", icon: "🚪", ar: "آخر دخول", en: "Latest join" },
        { key: "donate", widget: "coinjar", icon: "💸", ar: "آخر تبرع", en: "Latest donation" },
      ];
      const selected = CARDS.find((c) => c.key === modal) ?? null;
      const lastEvent = props.events.length ? props.events[props.events.length - 1]!.label : null;
      const shapeClass = latest.shape === "pill" ? "rounded-full" : latest.shape === "sharp" ? "rounded-none"
        : latest.shape === "circle" ? "rounded-full aspect-square" : "rounded-3xl";
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("آخر التفاعلات", "Latest interactions")}
            sub={L("7 بطاقات تفاعل، اضغط أي بطاقة لتعديل شكلها من نافذة الشكل.", "7 interaction cards — tap any card to edit its look in the shape window.")} />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {CARDS.map((c) => {
              const on = latest.enabled[c.key] !== false;
              return (
                <section key={c.key} className={`${card} ${on ? "" : "opacity-55"}`}>
                  <button type="button" onClick={() => setModal(c.key)}
                    aria-label={`${L("نافذة شكل", "Shape window")} ${ar ? c.ar : c.en}`} className="block w-full text-start">
                    <div className={`flex h-28 flex-col items-center justify-center border px-3 text-center ${shapeClass}`}
                      style={{ borderColor: `${latest.color}88`, background: "rgba(0,0,0,.5)", boxShadow: `0 0 20px ${latest.color}33` }}>
                      <span className="text-[28px]" aria-hidden="true">{c.icon}</span>
                      <span className="mt-1 text-[14px] font-black" style={{ color: latest.color }}>{ar ? c.ar : c.en}</span>
                      <span className="max-w-full truncate text-[12px] text-white/75">
                        {lastEvent ?? L("بانتظار أول حدث حقيقي", "Waiting for the first real event")}
                      </span>
                    </div>
                  </button>
                  <Toggle label={ar ? c.ar : c.en} on={on}
                    onChange={(v) => setLatest({ enabled: { ...latest.enabled, [c.key]: v } })} />
                  <CopyRow link={widgetLink(c.widget, `latest-${c.key}`)} ar={ar} copiedKey={`latest-${c.key}`} copied={copied} onCopy={copy} />
                </section>
              );
            })}
          </div>
          {selected && (
            <Modal title={`${L("نافذة الشكل", "Shape window")} · ${ar ? selected.ar : selected.en}`}
              onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              <div className="flex h-44 items-center justify-center rounded-3xl bg-[radial-gradient(70%_90%_at_50%_0%,#1e293b,#020617)] px-4">
                <div key={testKey} className={`tpl-${latest.anim} flex flex-col items-center justify-center border px-6 py-4 text-center ${shapeClass}`}
                  style={{ borderColor: latest.color, background: "rgba(0,0,0,.55)", boxShadow: `0 0 30px ${latest.color}55`, transform: `scale(${latest.size / 100})` }}>
                  <span className="text-[34px]" aria-hidden="true">{selected.icon}</span>
                  <span className="text-[16px] font-black" style={{ color: latest.color }}>{ar ? selected.ar : selected.en}</span>
                  <span className="text-[12.5px] text-white/80">Test User</span>
                </div>
              </div>
              <Chips label={L("الشكل", "Shape")} value={latest.shape} onChange={(v) => setLatest({ shape: v })}
                options={[
                  { key: "rounded", label: L("مدوّر", "Rounded") }, { key: "pill", label: L("كبسولة", "Pill") },
                  { key: "sharp", label: L("حاد", "Sharp") }, { key: "circle", label: L("دائري", "Circle") },
                ]} />
              <ColorIn label={L("لون البطاقة", "Card color")} value={latest.color} onChange={(v) => setLatest({ color: v })} />
              <Slider label={L("الحجم", "Size")} value={latest.size} min={60} max={180} unit="%" onChange={(v) => setLatest({ size: v })} />
              <Chips label={L("الحركة", "Animation")} value={latest.anim} onChange={(v) => setLatest({ anim: v })}
                options={[{ key: "pop", label: L("قفزة", "Pop") }, { key: "slide", label: L("انزلاق", "Slide") }, { key: "glow", label: L("توهج", "Glow") }, { key: "float", label: L("طفو", "Float") }]} />
              <Slider label={L("مدة الظهور", "Duration")} value={latest.duration} min={1} max={15} unit="s" onChange={(v) => setLatest({ duration: v })} />
              <Toggle label={L("الصوت", "Sound")} on={latest.sound} onChange={(v) => setLatest({ sound: v })} />
              <button type="button" onClick={() => { setTestKey((n) => n + 1); if (latest.sound) beep(1046); }}
                className="mt-2 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
              <CopyRow link={widgetLink(selected.widget, `latest-${selected.key}`)} ar={ar} copiedKey="latest-modal" copied={copied} onCopy={copy} />
            </Modal>
          )}
        </main>
      );
    }
    case "analytics": {
      const google = props.stats?.googleAccounts ?? 0;
      const local = props.stats?.localAccounts ?? 0;
      const totalAcc = Math.max(1, google + local);
      const googlePct = Math.round((google / totalAcc) * 100);
      const drawThanks = () => {
        const canvas = thanksCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        const stops: Record<number, [string, string]> = {
          0: ["#1e1b4b", "#7c3aed"], 1: ["#052e16", "#16a34a"], 2: ["#2a0a1a", "#db2777"],
          3: ["#082f49", "#0284c7"], 4: ["#1c1005", "#d97706"], 5: ["#111827", "#4b5563"],
          6: ["#450a0a", "#dc2626"], 7: ["#022c22", "#0d9488"], 8: ["#312e81", "#db2777"],
          9: ["#3b0764", "#9333ea"], 10: ["#0f172a", "#0ea5e9"], 11: ["#500724", "#f59e0b"],
        };
        const [a, b] = stops[analytics.thanksBg] ?? stops[0]!;
        grad.addColorStop(0, a); grad.addColorStop(1, b);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 64px 'IBM Plex Sans Arabic', sans-serif";
        ctx.fillText(analytics.thanksTitle || "شكراً لكم!", canvas.width / 2, 190);
        ctx.font = "700 34px 'IBM Plex Sans Arabic', sans-serif";
        ctx.fillStyle = "rgba(255,255,255,.88)";
        ctx.fillText(analytics.thanksSub, canvas.width / 2, 260);
        ctx.font = "900 30px sans-serif";
        ctx.fillStyle = "#bfff3c";
        ctx.fillText(props.displayName || "Tik Fynum", canvas.width / 2, 350);
        const aEl = document.createElement("a");
        aEl.href = canvas.toDataURL("image/png");
        aEl.download = "tik-fynum-thanks.png";
        aEl.click();
      };
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("تحليلات البث", "Stream analytics")} sub={L("مؤشرات ورسوم حقيقية من منصتنا وحسابك، بدون أرقام مخترعة.", "Real indicators and charts from our platform and your account — nothing invented.")} />
          <section className={card}>
            <Chips label={L("الفترة", "Range")} value={analytics.range} onChange={(v) => setAnalytics({ range: v })}
              options={[{ key: "7", label: L("7 أيام", "7 days") }, { key: "30", label: L("30 يوم", "30 days") }]} />
            <div className="mt-2 grid grid-cols-2 gap-3 text-center sm:grid-cols-3 xl:grid-cols-6">
              {[
                { v: props.stats?.accounts ?? 0, label: L("حسابات المنصة", "Platform accounts") },
                { v: props.stats?.dashboards ?? 0, label: L("لوحات مفعّلة", "Active dashboards") },
                { v: props.stats?.signupsToday ?? 0, label: L("تسجيلات اليوم", "Signups today") },
                { v: props.stats?.supportMessages ?? 0, label: L("رسائل الدعم", "Support messages") },
                { v: props.events.length, label: L("أحداث حسابك", "Your events") },
                { v: props.supporters.length, label: L("داعمونك", "Your supporters") },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-white/[0.05] px-2 py-4">
                  <p className="text-[24px] font-black text-[#bfff3c]">{s.v.toLocaleString()}</p>
                  <p className="text-[12.5px] text-[#a8a29e]">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <div>
                <p className="mb-2 text-[14.5px] font-bold text-white">{L("تسجيلات آخر 7 أيام", "Signups, last 7 days")}</p>
                <div className="flex h-36 items-end gap-2" dir="ltr">
                  {(props.stats?.dailySignups ?? []).map((d) => (
                    <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[11px] font-bold text-cyan-200">{d.count}</span>
                      <div className="w-full rounded-t-lg bg-gradient-to-t from-[#65a30d] to-[#bfff3c]" style={{ height: `${Math.max(6, (d.count / maxDaily) * 100)}px` }} />
                      <span className="text-[10px] text-[#9a9aa0]">{d.day.slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-[14.5px] font-bold text-white">{L("أنواع حسابات المنصة", "Platform account types")}</p>
                <div className="flex items-center gap-5">
                  <div className="relative h-32 w-32 shrink-0 rounded-full"
                    style={{ background: `conic-gradient(#22d3ee 0% ${googlePct}%, #bfff3c ${googlePct}% 100%)` }}
                    role="img" aria-label={`Google ${googlePct}%`}>
                    <div className="absolute inset-4 flex items-center justify-center rounded-full bg-[#0d1420] text-[15px] font-black text-white" dir="ltr">{googlePct}%</div>
                  </div>
                  <ul className="space-y-2 text-[14px] font-bold text-white">
                    <li><span className="me-2 inline-block h-3 w-3 rounded-sm bg-cyan-400" />Google · {google.toLocaleString()}</li>
                    <li><span className="me-2 inline-block h-3 w-3 rounded-sm bg-[#bfff3c]" />{L("بريد إلكتروني", "Email")} · {local.toLocaleString()}</li>
                  </ul>
                </div>
              </div>
            </div>
            <p className="mt-4 text-[13px] text-[#9a9aa0]">{L("جلسات البث التفصيلية بتظهر بس يكتمل ربط TikTok الرسمي.", "Detailed stream sessions appear once official TikTok linking completes.")}</p>
          </section>
          <section className={card}>
            <h2 className="text-[17px] font-black text-white">{L("صورة شكر للجمهور", "Audience thank-you image")}</h2>
            <p className="mt-1 text-[13.5px] text-[#9a9aa0]">{L("اختر من 12 خلفية وعدّل النص ونزّل الصورة جاهزة للنشر.", "Pick from 12 backgrounds, edit the text, and download a ready-to-post image.")}</p>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {THANKS_BGS.map((bg, i) => (
                <button key={i} type="button" aria-pressed={analytics.thanksBg === i}
                  aria-label={`${L("خلفية شكر", "Thank-you background")} ${i + 1}`}
                  onClick={() => setAnalytics({ thanksBg: i })}
                  className={`h-14 rounded-2xl border-2 transition ${analytics.thanksBg === i ? "border-[#bfff3c]" : "border-transparent hover:border-white/40"}`}
                  style={{ background: bg }} />
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <TextIn label={L("عنوان الشكر", "Thank-you title")} value={analytics.thanksTitle} onChange={(v) => setAnalytics({ thanksTitle: v })} />
              <TextIn label={L("نص الشكر", "Thank-you text")} value={analytics.thanksSub} onChange={(v) => setAnalytics({ thanksSub: v })} />
            </div>
            <div className="mt-2 flex h-52 flex-col items-center justify-center rounded-3xl px-4 text-center"
              style={{ background: THANKS_BGS[analytics.thanksBg] ?? THANKS_BGS[0] }}>
              <p className="text-[30px] font-black text-white drop-shadow">{analytics.thanksTitle}</p>
              <p className="mt-1 text-[16px] font-bold text-white/90">{analytics.thanksSub}</p>
              <p className="mt-3 text-[14px] font-black text-[#bfff3c]">{props.displayName || "Tik Fynum"}</p>
            </div>
            <canvas ref={thanksCanvasRef} width={1080} height={540} className="hidden" aria-hidden="true" />
            <button type="button" onClick={drawThanks}
              className="mt-3 h-11 rounded-xl bg-[#bfff3c] px-5 text-[14.5px] font-black text-black">
              ⬇ {L("تنزيل صورة الشكر PNG", "Download thank-you PNG")}
            </button>
          </section>
        </main>
      );
    }
    case "streamRoom": {
      const view = tab || "overview";
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("غرفة إدارة البث", "Stream room")} sub={L("نظرة عامة وتعليقات ومشاهدون ومشرفون وإعدادات غرفتك.", "Overview, comments, viewers, moderators and your room settings.")} />
          <Tabs label={L("تبويبات غرفة البث", "Stream room tabs")} value={view} onChange={setTab}
            options={[
              { key: "overview", label: L("نظرة عامة", "Overview") },
              { key: "comments", label: L("التعليقات", "Comments") },
              { key: "viewers", label: L("المشاهدون", "Viewers") },
              { key: "mods", label: L("المشرفون", "Moderators") },
              { key: "settings", label: L("الإعدادات", "Settings") },
            ]} />
          {view === "overview" && (
            <section className={card}>
              <p className="text-[17px] font-black text-white">{room.title || L("عنوان البث", "Stream title")}</p>
              <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-white/[0.05] px-2 py-4"><p className="text-[22px] font-black text-[#bfff3c]">{props.events.length}</p><p className="text-[12.5px] text-[#a8a29e]">{L("أحداث", "Events")}</p></div>
                <div className="rounded-2xl bg-white/[0.05] px-2 py-4"><p className="text-[22px] font-black text-[#bfff3c]">{props.supporters.length}</p><p className="text-[12.5px] text-[#a8a29e]">{L("داعمون", "Supporters")}</p></div>
                <div className="rounded-2xl bg-white/[0.05] px-2 py-4"><p className="text-[22px] font-black text-[#bfff3c]">{room.moderators.length}</p><p className="text-[12.5px] text-[#a8a29e]">{L("مشرفون", "Moderators")}</p></div>
              </div>
              <p className="mt-3 text-[13.5px] text-[#9a9aa0]">{L("حالة البث المباشرة والمشاهدون لحظياً بيظهروا بس يكتمل ربط TikTok الرسمي.", "Live status and real-time viewers appear once official TikTok linking completes.")}</p>
            </section>
          )}
          {view === "comments" && (
            <section className={card}>
              {props.events.length ? (
                <ul className="space-y-2">
                  {[...props.events].slice(-30).reverse().map((e, i) => (
                    <li key={i} className="rounded-2xl bg-white/[0.05] px-4 py-3 text-[14px] font-bold text-white">💬 {e.label}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14.5px] text-[#9a9aa0]">{L("لسا ما وصلت تعليقات حقيقية — بتظهر هون بس يكتمل الربط الرسمي.", "No real comments yet — they will appear here once official linking completes.")}</p>
              )}
            </section>
          )}
          {view === "viewers" && (
            <section className={card}>
              <p className="text-[14.5px] text-[#9a9aa0]">{L("قائمة المشاهدين اللحظية بتحتاج ربط TikTok الرسمي، وبتظهر هون فور اكتماله.", "The real-time viewers list needs official TikTok linking and will appear here as soon as it completes.")}</p>
            </section>
          )}
          {view === "mods" && (
            <section className={card}>
              <div className="flex flex-wrap gap-2">
                <input aria-label={L("اسم المشرف أو @", "Moderator name or @")} value={input} onChange={(e) => setInput(e.target.value)}
                  placeholder={L("اسم المشرف أو @…", "Moderator name or @…")}
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
                <button type="button" disabled={!input.trim()}
                  onClick={() => { setRoom({ moderators: [...room.moderators, input.trim()] }); setInput(""); }}
                  className="rounded-xl bg-[#bfff3c] px-5 py-2.5 text-[14px] font-black text-black disabled:opacity-40">
                  + {L("إضافة مشرف", "Add moderator")}
                </button>
              </div>
              <div className="mt-4 space-y-2">
                {room.moderators.map((mod, i) => (
                  <div key={`${mod}-${i}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.05] px-4 py-3">
                    <Avatar name={mod} size={36} />
                    <span className="flex-1 truncate text-[15px] font-bold text-white">🛡️ {mod}</span>
                    <button type="button" aria-label={`${L("إزالة المشرف", "Remove moderator")} ${mod}`}
                      onClick={() => setRoom({ moderators: room.moderators.filter((_, j) => j !== i) })}
                      className="rounded-xl border border-red-500/40 px-3.5 py-2 text-[13px] font-bold text-red-300">{L("إزالة", "Remove")}</button>
                  </div>
                ))}
                {!room.moderators.length && <p className="text-[14px] text-[#9a9aa0]">{L("لسا ما عندك مشرفين.", "No moderators yet.")}</p>}
              </div>
            </section>
          )}
          {view === "settings" && (
            <section className={card}>
              <TextIn label={L("عنوان البث", "Stream title")} value={room.title} onChange={(v) => setRoom({ title: v })}
                placeholder={L("أهلاً فيكم بالبث!", "Welcome to the stream!")} />
              <Toggle label={L("وضع المشرفين فقط", "Moderators-only mode")} on={room.modsOnly} onChange={(v) => setRoom({ modsOnly: v })} />
              <Toggle label={L("الوضع البطيء للتعليقات", "Slow mode for comments")} on={room.slowMode} onChange={(v) => setRoom({ slowMode: v })} />
              <Slider label={L("مهلة الوضع البطيء", "Slow mode delay")} value={room.slowSeconds} min={5} max={120} unit="s"
                onChange={(v) => setRoom({ slowSeconds: v })} />
              <Toggle label={L("تنبيه عند دخول متابع جديد", "Notify on new follower")} on={room.notifyJoin} onChange={(v) => setRoom({ notifyJoin: v })} />
            </section>
          )}
        </main>
      );
    }
    case "challenges": {
      const DEFS = [
        { key: "coins", icon: "🪙", ar: "تحدي العملات", en: "Coins challenge", unit: L("عملة", "coins") },
        { key: "likes", icon: "♥", ar: "تحدي الإعجابات", en: "Likes challenge", unit: L("إعجاب", "likes") },
        { key: "followers", icon: "👤", ar: "تحدي المتابعين", en: "Followers challenge", unit: L("متابع", "followers") },
      ];
      const defCfg = { enabled: true, target: 1000, current: 0, title: "", color: "#bfff3c", reward: "", duration: 10, size: 100, sound: true };
      const activeDef = DEFS.find((d) => d.key === challenges.active) ?? DEFS[0]!;
      const cfg = { ...defCfg, ...(challenges.cfg[activeDef.key] ?? {}) };
      const setCfg = (patch: Partial<typeof defCfg>) =>
        setChallenges({ cfg: { ...challenges.cfg, [activeDef.key]: { ...cfg, ...patch } } });
      const pct = Math.min(100, Math.round((cfg.current / Math.max(1, cfg.target)) * 100));
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("تحديات البث", "Stream challenges")} sub={L("تحديات عملات وإعجابات ومتابعين بضبط كامل لكل تحدٍ.", "Coins, likes and followers challenges with full settings for each.")} />
          <div className="grid grid-cols-3 gap-3">
            {DEFS.map((d) => {
              const dc = { ...defCfg, ...(challenges.cfg[d.key] ?? {}) };
              return (
                <button key={d.key} type="button" aria-pressed={challenges.active === d.key}
                  onClick={() => setChallenges({ active: d.key })}
                  className={`rounded-3xl border p-4 text-center transition ${challenges.active === d.key ? "border-[#bfff3c]/70 bg-[#bfff3c]/[0.08]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <span className="text-[30px]" aria-hidden="true">{d.icon}</span>
                  <span className="mt-1 block text-[14.5px] font-black text-white">{ar ? d.ar : d.en}</span>
                  <span className={`text-[11.5px] font-bold ${dc.enabled ? "text-emerald-300" : "text-[#9a9aa0]"}`}>
                    {dc.enabled ? L("مفعّل", "Enabled") : L("موقوف", "Disabled")}
                  </span>
                </button>
              );
            })}
          </div>
          <section className={card}>
            <h2 className="text-[16px] font-black text-white">{activeDef.icon} {ar ? activeDef.ar : activeDef.en}</h2>
            <Toggle label={L("التحدي مفعّل", "Challenge enabled")} on={cfg.enabled} onChange={(v) => setCfg({ enabled: v })} />
            <TextIn label={L("عنوان التحدي", "Challenge title")} value={cfg.title} onChange={(v) => setCfg({ title: v })}
              placeholder={ar ? activeDef.ar : activeDef.en} />
            <div className="grid gap-3 sm:grid-cols-2">
              <NumIn label={L("الهدف", "Target")} value={cfg.target} min={1} onChange={(v) => setCfg({ target: v })} />
              <NumIn label={L("الحالي", "Current")} value={cfg.current} min={0} onChange={(v) => setCfg({ current: v })} />
            </div>
            <TextIn label={L("المكافأة عند الإنجاز", "Reward on completion")} value={cfg.reward} onChange={(v) => setCfg({ reward: v })}
              placeholder={L("مثلاً: أغنية من اختياركم", "e.g. a song of your choice")} />
            <ColorIn label={L("لون التحدي", "Challenge color")} value={cfg.color} onChange={(v) => setCfg({ color: v })} />
            <Slider label={L("مدة التحدي", "Challenge duration")} value={cfg.duration} min={1} max={120} unit="min" onChange={(v) => setCfg({ duration: v })} />
            <Slider label={L("حجم العرض", "Display size")} value={cfg.size} min={60} max={160} unit="%" onChange={(v) => setCfg({ size: v })} />
            <Toggle label={L("صوت الإنجاز", "Completion sound")} on={cfg.sound} onChange={(v) => setCfg({ sound: v })} />
            <div className="mt-3 rounded-3xl bg-black/50 px-5 py-4 text-center" style={{ transform: `scale(${cfg.size / 100})` }}>
              <p className="text-[16px] font-black text-white">{activeDef.icon} {cfg.title || (ar ? activeDef.ar : activeDef.en)}</p>
              <div className="mt-2.5 h-4 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={ar ? activeDef.ar : activeDef.en}>
                <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: cfg.color }} />
              </div>
              <p className="mt-1.5 text-[13.5px] font-bold text-white/85" dir="ltr">
                {cfg.current.toLocaleString()} / {cfg.target.toLocaleString()} {activeDef.unit} · {pct}%
              </p>
              {cfg.reward && <p className="text-[13px] font-bold" style={{ color: cfg.color }}>🎁 {cfg.reward}</p>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setCfg({ current: cfg.current + 10 })}
                className="rounded-xl bg-white/10 px-4 py-2.5 text-[13.5px] font-black text-white">+10</button>
              <button type="button" onClick={() => setCfg({ current: cfg.current + 100 })}
                className="rounded-xl bg-white/10 px-4 py-2.5 text-[13.5px] font-black text-white">+100</button>
              <button type="button" onClick={() => setCfg({ current: 0 })}
                className="rounded-xl border border-white/20 px-4 py-2.5 text-[13.5px] font-bold text-white">{L("تصفير", "Reset")}</button>
              <button type="button" onClick={() => { setTestKey((n) => n + 1); if (cfg.sound) beep(1318, 0.3); }}
                className="rounded-xl bg-[#bfff3c] px-4 py-2.5 text-[13.5px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
            </div>
            <CopyRow link={widgetLink("goalbar", `challenge-${activeDef.key}`)} ar={ar} copiedKey="challenge" copied={copied} onCopy={copy} />
          </section>
        </main>
      );
    }
    case "musicPlayer": {
      const addTrack = () => {
        const t = input.trim();
        if (!t) return;
        setMusic({ queue: [...music.queue, t] });
        setInput("");
      };
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("مشغل الموسيقى", "Music player")} sub={L("قائمة تشغيل وطلبات جمهور وإعدادات صوت لبثك.", "Playlist, audience requests and audio settings for your stream.")} />
          <section className={card}>
            <div className="flex items-center gap-4">
              <span className={`text-[44px] ${music.playing ? "icon-breathe" : ""}`} aria-hidden="true">🎵</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-black text-white">
                  {music.queue[0] ?? L("ما في أغنية بالقائمة", "No song in the queue")}
                </p>
                <p className="text-[13px] text-[#9a9aa0]">{music.playing ? L("يشتغل الآن", "Now playing") : L("متوقف", "Paused")} · {music.queue.length} {L("بالقائمة", "in queue")}</p>
              </div>
              <button type="button" aria-pressed={music.playing} disabled={!music.queue.length}
                onClick={() => setMusic({ playing: !music.playing })}
                className="h-12 w-12 shrink-0 rounded-full bg-[#bfff3c] text-[18px] font-black text-black disabled:opacity-40">
                {music.playing ? "❚❚" : "▶"}
              </button>
              <button type="button" disabled={!music.queue.length} aria-label={L("التالي", "Next")}
                onClick={() => setMusic({ queue: music.queue.slice(1), playing: music.queue.length > 1 })}
                className="h-12 w-12 shrink-0 rounded-full bg-white/10 text-[16px] font-black text-white disabled:opacity-40">⏭</button>
            </div>
            <Slider label={L("مستوى الصوت", "Volume")} value={music.volume} min={0} max={100} unit="%" onChange={(v) => setMusic({ volume: v })} />
            <Toggle label={L("إظهار الأغنية الحالية بالبث", "Show now-playing on stream")} on={music.showNow} onChange={(v) => setMusic({ showNow: v })} />
            <Toggle label={L("السماح بطلبات الجمهور", "Allow audience requests")} on={music.allowRequests} onChange={(v) => setMusic({ allowRequests: v })} />
            <NumIn label={L("أقصى طلبات بالطابور", "Max queued requests")} value={music.maxRequests} min={1} max={50}
              onChange={(v) => setMusic({ maxRequests: v })} />
          </section>
          <section className={card}>
            <h2 className="text-[16px] font-black text-white">{L("طلب أغنية / إضافة للقائمة", "Request a song / add to queue")}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <input aria-label={L("اسم الأغنية أو رابطها", "Song name or link")} value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") addTrack(); }}
                placeholder={L("اسم الأغنية أو رابطها…", "Song name or link…")}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
              <button type="button" disabled={!input.trim()} onClick={addTrack}
                className="rounded-xl bg-[#bfff3c] px-5 py-2.5 text-[14px] font-black text-black disabled:opacity-40">
                + {L("إضافة", "Add")}
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {music.queue.map((track, i) => (
                <div key={`${track}-${i}`} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${i === 0 ? "bg-[#bfff3c]/[0.10]" : "bg-white/[0.05]"}`}>
                  <span className="w-6 text-center text-[14px] font-black text-[#bfff3c]">{i + 1}</span>
                  <span className="flex-1 truncate text-[14.5px] font-bold text-white">{track}</span>
                  {i > 0 && (
                    <button type="button" aria-label={`${L("تقديم", "Move up")} ${track}`}
                      onClick={() => {
                        const next = [...music.queue];
                        [next[i - 1], next[i]] = [next[i]!, next[i - 1]!];
                        setMusic({ queue: next });
                      }}
                      className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[13px] font-black text-white">↑</button>
                  )}
                  <button type="button" aria-label={`${L("إزالة", "Remove")} ${track}`}
                    onClick={() => setMusic({ queue: music.queue.filter((_, j) => j !== i) })}
                    className="rounded-lg border border-red-500/40 px-2.5 py-1.5 text-[13px] font-bold text-red-300">✕</button>
                </div>
              ))}
              {!music.queue.length && <p className="text-[14px] text-[#9a9aa0]">{L("القائمة فارغة — أضف أول أغنية.", "Queue is empty — add the first song.")}</p>}
            </div>
            <CopyRow link={widgetLink("chatbox", "music")} ar={ar} copiedKey="music" copied={copied} onCopy={copy} />
          </section>
        </main>
      );
    }
    case "chatBot": {
      const view = tab || "commands";
      const addCommand = () => {
        if (!input.trim() || !input2.trim()) return;
        setBot({ commands: [...bot.commands, { cmd: input.trim().replace(/^\//, ""), reply: input2.trim() }] });
        setInput(""); setInput2("");
      };
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("بوت شات", "Chat bot")} sub={L("أوامر مخصصة وترحيب ورسائل دورية وإعدادات بوتك.", "Custom commands, welcome, periodic messages and bot settings.")} />
          <Tabs label={L("تبويبات بوت الشات", "Chat bot tabs")} value={view} onChange={setTab}
            options={[
              { key: "commands", label: L("الأوامر", "Commands") },
              { key: "welcome", label: L("الترحيب", "Welcome") },
              { key: "periodic", label: L("الدورية", "Periodic") },
              { key: "settings", label: L("الإعدادات", "Settings") },
            ]} />
          {view === "commands" && (
            <section className={card}>
              <div className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
                <input aria-label={L("الأمر", "Command")} value={input} onChange={(e) => setInput(e.target.value)}
                  placeholder="!rules" dir="ltr"
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
                <input aria-label={L("رد البوت", "Bot reply")} value={input2} onChange={(e) => setInput2(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") addCommand(); }}
                  placeholder={L("رد البوت على الأمر…", "Bot reply to the command…")}
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
                <button type="button" disabled={!input.trim() || !input2.trim()} onClick={addCommand}
                  className="rounded-xl bg-[#bfff3c] px-5 py-2.5 text-[14px] font-black text-black disabled:opacity-40">
                  + {L("إضافة أمر", "Add command")}
                </button>
              </div>
              <div className="mt-4 space-y-2">
                {bot.commands.map((c, i) => (
                  <div key={`${c.cmd}-${i}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.05] px-4 py-3">
                    <code className="rounded-lg bg-black/50 px-2.5 py-1 text-[13.5px] font-black text-cyan-300" dir="ltr">!{c.cmd}</code>
                    <span className="flex-1 truncate text-[14px] font-bold text-white">{c.reply}</span>
                    <button type="button" aria-label={`${L("حذف الأمر", "Delete command")} ${c.cmd}`}
                      onClick={() => setBot({ commands: bot.commands.filter((_, j) => j !== i) })}
                      className="rounded-xl border border-red-500/40 px-3.5 py-2 text-[13px] font-bold text-red-300">{L("حذف", "Delete")}</button>
                  </div>
                ))}
                {!bot.commands.length && <p className="text-[14px] text-[#9a9aa0]">{L("لسا ما عندك أوامر — أضف أول أمر.", "No commands yet — add your first one.")}</p>}
              </div>
            </section>
          )}
          {view === "welcome" && (
            <section className={card}>
              <Toggle label={L("ترحيب بالداخلين الجدد", "Welcome new joiners")} on={bot.welcomeOn} onChange={(v) => setBot({ welcomeOn: v })} />
              <TextIn label={L("رسالة الترحيب", "Welcome message")} value={bot.welcome} onChange={(v) => setBot({ welcome: v })}
                placeholder={L("أهلاً {user} بنورت البث!", "Welcome {user}!")} />
              <p className="mt-1 text-[12.5px] text-[#9a9aa0]">{L("استخدم {user} لاسم الداخل.", "Use {user} for the joiner's name.")}</p>
            </section>
          )}
          {view === "periodic" && (
            <section className={card}>
              <Toggle label={L("رسائل دورية بالشات", "Periodic chat messages")} on={bot.periodicOn} onChange={(v) => setBot({ periodicOn: v })} />
              <TextIn label={L("الرسالة الدورية", "Periodic message")} value={bot.periodic} onChange={(v) => setBot({ periodic: v })}
                placeholder={L("تابعنا ليصلك جديد البث!", "Follow us for stream updates!")} />
              <Slider label={L("كل كم دقيقة", "Every minutes")} value={bot.periodicEvery} min={1} max={60} unit="min"
                onChange={(v) => setBot({ periodicEvery: v })} />
            </section>
          )}
          {view === "settings" && (
            <section className={card}>
              <Toggle label={L("البوت مفعّل", "Bot enabled")} on={bot.enabled} onChange={(v) => setBot({ enabled: v })} />
              <Toggle label={L("حذف الروابط من الشات", "Delete links in chat")} on={bot.blockLinks} onChange={(v) => setBot({ blockLinks: v })} />
              <Toggle label={L("حذف الكلمات المسيئة", "Delete offensive words")} on={bot.blockWords} onChange={(v) => setBot({ blockWords: v })} />
              <Toggle label={L("حذف التكرار (سبام)", "Delete repetition (spam)")} on={bot.blockSpam} onChange={(v) => setBot({ blockSpam: v })} />
              <Toggle label={L("وضع المتابعين فقط", "Followers-only mode")} on={bot.followersOnly} onChange={(v) => setBot({ followersOnly: v })} />
              <Slider label={L("مهلة بين ردود البوت", "Bot reply cooldown")} value={bot.cooldown} min={0} max={60} unit="s"
                onChange={(v) => setBot({ cooldown: v })} />
              <p className="mt-2 text-[13px] text-[#9a9aa0]">{L("تنفيذ البوت بالشات الحي بيبدأ بس يكتمل ربط TikTok الرسمي، والإعدادات محفوظة وجاهزة.", "Live chat execution starts once official TikTok linking completes; settings are saved and ready.")}</p>
            </section>
          )}
        </main>
      );
    }
    case "commentsScreen": {
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("التعليقات", "Comments")} sub={L("شاشة تعليقات ووضع الطائرة: تعليقات تطير عبر شاشتك.", "Comments screen and plane mode: comments fly across your screen.")} />
          <section className={card}>
            <Toggle label={L("شاشة التعليقات مفعّلة", "Comments screen enabled")} on={comments.enabled} onChange={(v) => setComments({ enabled: v })} />
            <Toggle label={L("✈ وضع الطائرة (تعليقات طائرة)", "✈ Plane mode (flying comments)")} on={comments.plane} onChange={(v) => setComments({ plane: v })} />
            <Chips label={L("تصميم التعليق", "Comment design")} value={comments.design} onChange={(v) => setComments({ design: v })}
              options={[
                { key: "bubble", label: L("فقاعة", "Bubble") }, { key: "card", label: L("بطاقة", "Card") },
                { key: "minimal", label: L("بسيط", "Minimal") }, { key: "neon", label: L("نيون", "Neon") },
              ]} />
            <Chips label={L("فلتر التعليقات", "Comment filter")} value={comments.filter} onChange={(v) => setComments({ filter: v })}
              options={[
                { key: "all", label: L("الكل", "All") }, { key: "followers", label: L("المتابعون", "Followers") },
                { key: "supporters", label: L("الداعمون", "Supporters") }, { key: "gifts", label: L("مع هدية", "With gift") },
              ]} />
            <Slider label={L("حجم التعليق", "Comment size")} value={comments.size} min={12} max={30} unit="px" onChange={(v) => setComments({ size: v })} />
            <Slider label={L("سرعة الطيران", "Flight speed")} value={comments.speed} min={3} max={20} unit="s" onChange={(v) => setComments({ speed: v })} />
            <Slider label={L("شفافية الخلفية", "Background opacity")} value={comments.bgOpacity} min={0} max={100} unit="%" onChange={(v) => setComments({ bgOpacity: v })} />
            <ColorIn label={L("لون التعليق", "Comment color")} value={comments.color} onChange={(v) => setComments({ color: v })} />
            <Toggle label={L("إظهار صورة المعلّق", "Show commenter avatar")} on={comments.showAvatar} onChange={(v) => setComments({ showAvatar: v })} />
            <div className="relative mt-3 h-44 overflow-hidden rounded-3xl bg-[radial-gradient(80%_100%_at_50%_0%,#0f172a,#020617)]">
              {[0, 1, 2].map((i) => (
                <div key={`${testKey}-${i}`}
                  className={`absolute flex items-center gap-2 whitespace-nowrap px-3.5 py-2 font-bold text-white ${comments.design === "pill" ? "rounded-full" : "rounded-2xl"} ${comments.plane ? "marquee-x" : ""}`}
                  style={{
                    top: `${14 + i * 52}px`, insetInlineStart: comments.plane ? undefined : "16px",
                    fontSize: comments.size, background: `rgba(0,0,0,${comments.bgOpacity / 100})`,
                    border: `1.5px solid ${comments.color}`, boxShadow: comments.design === "neon" ? `0 0 16px ${comments.color}` : undefined,
                    animationDuration: `${comments.speed}s`, animationDelay: `${i * 1.4}s`,
                  }}>
                  {comments.plane && <span aria-hidden="true">✈️</span>}
                  {comments.showAvatar && <Avatar name={["Sara", "Omar", "Lina"][i]!} size={26} />}
                  <span>{["Sara", "Omar", "Lina"][i]}: {["بث أسطوري 🔥", "أهلاً بالجميع!", "منورين ♥"][i]}</span>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setTestKey((n) => n + 1)}
              className="mt-3 h-11 rounded-xl bg-[#bfff3c] px-5 text-[14px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
            <CopyRow link={widgetLink("chatbox", comments.plane ? "plane" : comments.design)} ar={ar} copiedKey="comments" copied={copied} onCopy={copy} />
          </section>
        </main>
      );
    }
    case "donationAlerts": {
      const DON_DEFS = [
        { key: "classic", icon: "💸", ar: "كلاسيك", en: "Classic", grad: "linear-gradient(135deg,#052e16,#16a34a)" },
        { key: "gold", icon: "👑", ar: "ذهبي ملكي", en: "Royal gold", grad: "linear-gradient(135deg,#451a03,#d97706)" },
        { key: "neon", icon: "💎", ar: "نيون", en: "Neon", grad: "linear-gradient(135deg,#082f49,#db2777)" },
        { key: "rocket", icon: "🚀", ar: "صاروخ", en: "Rocket", grad: "linear-gradient(135deg,#1e1b4b,#7c3aed)" },
        { key: "hearts", icon: "♥", ar: "قلوب", en: "Hearts", grad: "linear-gradient(135deg,#500724,#e11d48)" },
        { key: "minimal", icon: "✨", ar: "بسيط", en: "Minimal", grad: "linear-gradient(135deg,#111827,#374151)" },
      ];
      const activeDef = DON_DEFS.find((d) => d.key === donations.active) ?? DON_DEFS[0]!;
      const testDonor = input.trim() || "Test User";
      const testAmount = Math.max(1, Number(input2) || 50);
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("تنبيهات التبرعات", "Donation alerts")}
            sub={L("أنشئ تنبيهات تبرع بتصاميم جاهزة وإعدادات متقدمة، وجرّبها فوراً.", "Create donation alerts with ready designs and advanced settings, and test them instantly.")} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {DON_DEFS.map((d) => (
              <button key={d.key} type="button" aria-pressed={donations.active === d.key}
                onClick={() => setDonations({ active: d.key })}
                className={`overflow-hidden rounded-3xl border text-start transition ${donations.active === d.key ? "border-[#bfff3c]/70" : "border-white/10 hover:border-white/30"}`}>
                <span className="flex h-24 items-center justify-center text-[36px]" style={{ background: d.grad }} aria-hidden="true">{d.icon}</span>
                <span className="block bg-white/[0.04] px-3.5 py-2.5 text-[14.5px] font-black text-white">
                  {ar ? d.ar : d.en} <span className="text-[11.5px] font-bold text-emerald-300">· {L("مجاني", "Free")}</span>
                </span>
              </button>
            ))}
          </div>
          <section className={card}>
            <h2 className="text-[16px] font-black text-white">{L("إعدادات التنبيه", "Alert settings")} · {ar ? activeDef.ar : activeDef.en}</h2>
            <Toggle label={L("التنبيه مفعّل", "Alert enabled")} on={donations.enabled} onChange={(v) => setDonations({ enabled: v })} />
            <NumIn label={L("الحد الأدنى للتبرع", "Minimum donation")} value={donations.minAmount} min={1}
              onChange={(v) => setDonations({ minAmount: v })} />
            <TextIn label={L("نص التنبيه", "Alert text")} value={donations.text} onChange={(v) => setDonations({ text: v })}
              placeholder={L("شكراً {donor} على تبرعك {amount}!", "Thanks {donor} for donating {amount}!")} />
            <p className="text-[12.5px] text-[#9a9aa0]">{L("المتغيرات: {donor} اسم المتبرع · {amount} المبلغ", "Variables: {donor} donor name · {amount} amount")}</p>
            <details className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
              <summary className="cursor-pointer py-1.5 text-[14.5px] font-black text-white">{L("إعدادات متقدمة", "Advanced settings")}</summary>
              <Slider label={L("مدة الظهور", "Duration")} value={donations.duration} min={1} max={20} unit="s" onChange={(v) => setDonations({ duration: v })} />
              <Slider label={L("حجم التنبيه", "Alert size")} value={donations.size} min={60} max={180} unit="%" onChange={(v) => setDonations({ size: v })} />
              <Chips label={L("حركة الظهور", "Entrance animation")} value={donations.anim} onChange={(v) => setDonations({ anim: v })}
                options={[{ key: "pop", label: L("قفزة", "Pop") }, { key: "slide", label: L("انزلاق", "Slide") }, { key: "glow", label: L("توهج", "Glow") }, { key: "shake", label: L("اهتزاز", "Shake") }]} />
              <Toggle label={L("الصوت", "Sound")} on={donations.sound} onChange={(v) => setDonations({ sound: v })} />
              <Slider label={L("مستوى الصوت", "Sound volume")} value={donations.volume} min={0} max={100} unit="%" onChange={(v) => setDonations({ volume: v })} />
              <Toggle label={L("قراءة رسالة المتبرع صوتياً", "Read donor message aloud")} on={donations.ttsMessage} onChange={(v) => setDonations({ ttsMessage: v })} />
            </details>
            <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_140px_auto]">
              <input aria-label={L("اسم متبرع التجربة", "Test donor name")} value={input} onChange={(e) => setInput(e.target.value)}
                placeholder={L("اسم متبرع التجربة", "Test donor name")}
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
              <input aria-label={L("مبلغ التجربة", "Test amount")} type="number" min={1} value={input2} onChange={(e) => setInput2(e.target.value)}
                placeholder="50" dir="ltr"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
              <button type="button" onClick={() => { setTestKey((n) => n + 1); if (donations.sound) beep(1568, 0.3); }}
                className="rounded-xl bg-[#bfff3c] px-5 py-2.5 text-[14px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
            </div>
            <div className="mt-3 flex h-48 items-center justify-center rounded-3xl bg-[radial-gradient(70%_90%_at_50%_0%,#1e293b,#020617)] px-4">
              <div key={testKey} className={`tpl-${donations.anim} w-full max-w-sm rounded-3xl px-5 py-4 text-center`}
                style={{ background: activeDef.grad, transform: `scale(${donations.size / 100})` }}>
                <p className="text-[34px]" aria-hidden="true">{activeDef.icon}</p>
                <p className="text-[17px] font-black text-white">
                  {(donations.text || L("شكراً {donor} على تبرعك {amount}!", "Thanks {donor} for donating {amount}!"))
                    .replaceAll("{donor}", testDonor).replaceAll("{amount}", String(testAmount))}
                </p>
              </div>
            </div>
            <CopyRow link={widgetLink("giftbar", `donation-${activeDef.key}`)} ar={ar} copiedKey="donation" copied={copied} onCopy={copy} />
          </section>
        </main>
      );
    }
    case "pricing": {
      const PLANS = [
        { key: "free", ar: "المجانية", en: "Free", desc: L("كل الأدوات الأساسية مفتوحة", "All core tools open") },
        { key: "monthly", ar: "الشهرية", en: "Monthly", desc: L("للمبدعين النشطين", "For active creators") },
        { key: "yearly", ar: "السنوية", en: "Yearly", desc: L("أفضل قيمة", "Best value") },
      ];
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("الأسعار", "Pricing")} sub={L("كل شيء مجاني عندنا — الخطط للعرض فقط، بدون دفع.", "Everything is free here — plans are display-only, no payment.")} />
          <div className="grid gap-4 md:grid-cols-3">
            {PLANS.map((p) => (
              <section key={p.key} className={`${card} text-center ${pricing.plan === p.key ? "!border-[#bfff3c]/70" : ""}`}>
                <p className="text-[18px] font-black text-white">{ar ? p.ar : p.en}</p>
                <p className="mt-2 text-[34px] font-black text-[#bfff3c]">{L("مجاني", "Free")}</p>
                <p className="mt-1 text-[13.5px] text-[#9a9aa0]">{p.desc}</p>
                <ul className="mt-4 space-y-1.5 text-start text-[13.5px] font-bold text-white/85">
                  <li>✓ {L("كل أقسام البث", "All stream sections")}</li>
                  <li>✓ {L("روابط OBS غير محدودة", "Unlimited OBS links")}</li>
                  <li>✓ {L("تصدير شفاف مجاني", "Free transparent export")}</li>
                  <li>✓ {L("بدون علامة مائية", "No watermark")}</li>
                </ul>
                <button type="button" aria-pressed={pricing.plan === p.key}
                  onClick={() => setPricing({ plan: p.key })}
                  className={`mt-4 h-11 w-full rounded-xl text-[14px] font-black transition ${pricing.plan === p.key ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
                  {pricing.plan === p.key ? L("خطتك الحالية ✓", "Your current plan ✓") : L("اختر الخطة", "Choose plan")}
                </button>
              </section>
            ))}
          </div>
        </main>
      );
    }
    case "actionsExtra": {
      const EVENTS = [
        { key: "gift", icon: "🎁", ar: "عند هدية", en: "On gift" },
        { key: "follow", icon: "👤", ar: "عند متابعة", en: "On follow" },
        { key: "like", icon: "♥", ar: "عند إعجاب", en: "On like" },
        { key: "share", icon: "↗", ar: "عند مشاركة", en: "On share" },
        { key: "comment", icon: "💬", ar: "عند تعليق", en: "On comment" },
        { key: "join", icon: "🚪", ar: "عند دخول", en: "On join" },
        { key: "goal", icon: "🏁", ar: "عند إنجاز هدف", en: "On goal complete" },
      ];
      return (
        <section className={card}>
          <h2 className="text-[16px] font-black text-white">{L("أحداث سريعة", "Quick events")}</h2>
          <p className="mt-1 text-[13px] text-[#9a9aa0]">{L("فعّل أو أوقف كل حدث، وجرّب صوته فوراً.", "Enable or disable each event and test its sound instantly.")}</p>
          <div className="mt-2">
            {EVENTS.map((e) => (
              <div key={e.key} className="flex items-center gap-2">
                <div className="flex-1">
                  <Toggle label={`${e.icon} ${ar ? e.ar : e.en}`} on={triggers[e.key] !== false}
                    onChange={(v) => setTriggers({ ...triggers, [e.key]: v })} />
                </div>
                <button type="button" aria-label={`${L("تجربة", "Test")} ${ar ? e.ar : e.en}`}
                  onClick={() => beep(660 + EVENTS.indexOf(e) * 90)}
                  className="rounded-xl bg-white/10 px-4 py-2 text-[13px] font-black text-white">{L("تجربة", "Test")}</button>
              </div>
            ))}
          </div>
        </section>
      );
    }
    case "ttsExtra": {
      const speak = (text: string) => {
        try {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = ttsX.lang;
          u.rate = ttsX.rate;
          u.pitch = ttsX.pitch;
          const voices = window.speechSynthesis.getVoices();
          const voice = voices.find((v) => v.name === ttsX.voice) ?? voices.find((v) => v.lang.startsWith(ttsX.lang.slice(0, 2)));
          if (voice) u.voice = voice;
          window.speechSynthesis.speak(u);
        } catch { /* TTS unsupported in this browser */ }
      };
      const filteredQueue = ttsX.queue.filter((item) => {
        const blocked = ttsX.blocked.split(/[\n,،]/).map((w) => w.trim().toLowerCase()).filter(Boolean);
        return !blocked.some((w) => item.toLowerCase().includes(w));
      });
      return (
        <section className={card}>
          <h2 className="text-[16px] font-black text-white">{L("فلاتر وطابور القارئ الصوتي", "Voice reader filters & queue")}</h2>
          <Chips label={L("لغة القراءة", "Reading language")} value={ttsX.lang} onChange={(v) => setTtsX({ lang: v })}
            options={[{ key: "ar-SA", label: "العربية" }, { key: "en-US", label: "English" }]} />
          <Slider label={L("سرعة القراءة", "Reading speed")} value={Math.round(ttsX.rate * 100)} min={50} max={200} unit="%"
            onChange={(v) => setTtsX({ rate: v / 100 })} />
          <Slider label={L("طبقة الصوت", "Voice pitch")} value={Math.round(ttsX.pitch * 100)} min={50} max={200} unit="%"
            onChange={(v) => setTtsX({ pitch: v / 100 })} />
          <NumIn label={L("أقل عملات للقراءة", "Minimum coins to read")} value={ttsX.minCoins} min={0}
            onChange={(v) => setTtsX({ minCoins: v })} />
          <Toggle label={L("للمتابعين فقط", "Followers only")} on={ttsX.followersOnly} onChange={(v) => setTtsX({ followersOnly: v })} />
          <label className="block py-1.5">
            <span className="mb-1.5 block text-[14.5px] font-bold text-white">{L("كلمات محظورة (سطر لكل كلمة)", "Blocked words (one per line)")}</span>
            <textarea aria-label={L("كلمات محظورة", "Blocked words")} value={ttsX.blocked} rows={3}
              onChange={(e) => setTtsX({ blocked: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <input aria-label={L("نص للقراءة", "Text to read")} value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && input.trim()) { setTtsX({ queue: [...ttsX.queue, input.trim()] }); setInput(""); } }}
              placeholder={L("أضف نصاً لطابور القراءة…", "Add text to the reading queue…")}
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
            <button type="button" disabled={!input.trim()}
              onClick={() => { setTtsX({ queue: [...ttsX.queue, input.trim()] }); setInput(""); }}
              className="rounded-xl bg-white/10 px-5 py-2.5 text-[14px] font-black text-white disabled:opacity-40">
              + {L("للطابور", "Queue")}
            </button>
            <button type="button" disabled={!filteredQueue.length}
              onClick={() => { filteredQueue.forEach((item) => speak(item)); setTtsX({ queue: [] }); }}
              className="rounded-xl bg-[#bfff3c] px-5 py-2.5 text-[14px] font-black text-black disabled:opacity-40">
              🔊 {L("اقرأ الطابور", "Read queue")} ({filteredQueue.length})
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {ttsX.queue.map((item, i) => {
              const blockedOut = !filteredQueue.includes(item);
              return (
                <div key={`${item}-${i}`} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${blockedOut ? "bg-red-500/10 opacity-60" : "bg-white/[0.05]"}`}>
                  <span className="flex-1 truncate text-[14px] font-bold text-white">
                    {blockedOut ? "🚫 " : "🔊 "}{item}
                  </span>
                  <button type="button" aria-label={`${L("إزالة من الطابور", "Remove from queue")} ${item}`}
                    onClick={() => setTtsX({ queue: ttsX.queue.filter((_, j) => j !== i) })}
                    className="rounded-lg border border-red-500/40 px-2.5 py-1.5 text-[13px] font-bold text-red-300">✕</button>
                </div>
              );
            })}
            {!ttsX.queue.length && <p className="text-[13.5px] text-[#9a9aa0]">{L("الطابور فارغ.", "Queue is empty.")}</p>}
          </div>
        </section>
      );
    }
    case "actionsStudio": {
      const view = tab || "actions";
      const EVENT_OPTS = [
        { key: "gift", label: L("عند هدية 🎁", "On gift 🎁") },
        { key: "follow", label: L("عند متابعة 👤", "On follow 👤") },
        { key: "like", label: L("عند إعجاب ♥", "On like ♥") },
        { key: "share", label: L("عند مشاركة ↗", "On share ↗") },
        { key: "comment", label: L("عند تعليق 💬", "On comment 💬") },
        { key: "join", label: L("عند دخول 🚪", "On join 🚪") },
        { key: "goal", label: L("عند إنجاز هدف 🏁", "On goal 🏁") },
      ];
      const SOUNDS = [
        { key: "ding", icon: "🔔", ar: "جرس", en: "Bell", freq: 1175 },
        { key: "coin", icon: "🪙", ar: "عملة", en: "Coin", freq: 1568 },
        { key: "pop", icon: "🎈", ar: "فرقعة", en: "Pop", freq: 660 },
        { key: "fanfare", icon: "🎺", ar: "نفير", en: "Fanfare", freq: 880 },
        { key: "heart", icon: "♥", ar: "قلب", en: "Heart", freq: 1046 },
        { key: "drum", icon: "🥁", ar: "طبل", en: "Drum", freq: 220 },
        { key: "sparkle", icon: "✨", ar: "بريق", en: "Sparkle", freq: 1760 },
        { key: "rocket", icon: "🚀", ar: "صاروخ", en: "Rocket", freq: 523 },
      ];
      const draft = actionsStudio.draft;
      const setDraft = (patch: Partial<typeof draft>) => setActionsStudio({ draft: { ...draft, ...patch } });
      const createAction = () => {
        if (!draft.name.trim()) return;
        setActionsStudio({
          list: [...actionsStudio.list, { ...draft, id: `a${Date.now()}`, enabled: true }],
          draft: { ...draft, name: "", text: "" },
        });
      };
      return (
        <section className={card}>
          <Tabs label={L("تبويبات الإجراءات", "Actions tabs")} value={view} onChange={setTab}
            options={[
              { key: "actions", label: `${L("الإجراءات", "Actions")} (${actionsStudio.list.length})` },
              { key: "events", label: L("الأحداث", "Events") },
              { key: "sounds", label: L("مكتبة الأصوات", "Sound library") },
            ]} />
          {view === "actions" && (
            <div className="mt-3">
              <div className="space-y-2">
                {actionsStudio.list.map((a) => (
                  <div key={a.id} className={`rounded-2xl px-4 py-3 ${a.enabled ? "bg-white/[0.05]" : "bg-white/[0.02] opacity-60"}`}>
                    <div className="flex items-center gap-3">
                      <span className="flex-1 truncate text-[15px] font-black text-white">{a.name}</span>
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-bold text-white/80">
                        {EVENT_OPTS.find((e) => e.key === a.event)?.label ?? a.event}
                      </span>
                      <button type="button" aria-label={`${L("تجربة الإجراء", "Test action")} ${a.name}`}
                        onClick={() => beep(SOUNDS.find((s) => s.key === a.sound)?.freq ?? 880, 0.3)}
                        className="rounded-xl bg-[#bfff3c] px-3.5 py-2 text-[13px] font-black text-black">{L("تجربة", "Test")}</button>
                      <button type="button" aria-label={`${L("حذف الإجراء", "Delete action")} ${a.name}`}
                        onClick={() => setActionsStudio({ list: actionsStudio.list.filter((x) => x.id !== a.id) })}
                        className="rounded-xl border border-red-500/40 px-3.5 py-2 text-[13px] font-bold text-red-300">{L("حذف", "Delete")}</button>
                    </div>
                    <Toggle label={L("مفعّل", "Enabled")} on={a.enabled}
                      onChange={(v) => setActionsStudio({ list: actionsStudio.list.map((x) => (x.id === a.id ? { ...x, enabled: v } : x)) })} />
                    {a.text && <p className="text-[13px] text-[#9a9aa0]">“{a.text}”</p>}
                  </div>
                ))}
                {!actionsStudio.list.length && (
                  <p className="text-[14px] text-[#9a9aa0]">{L("لسا ما عندك إجراءات — أنشئ أول إجراء من النموذج تحت.", "No actions yet — create your first one with the form below.")}</p>
                )}
              </div>
              <h3 className="mt-5 text-[16px] font-black text-white">+ {L("إنشاء إجراء جديد", "Create a new action")}</h3>
              <TextIn label={L("اسم الإجراء", "Action name")} value={draft.name} onChange={(v) => setDraft({ name: v })}
                placeholder={L("مثلاً: شكر المهدي", "e.g. Thank the gifter")} />
              <Chips label={L("الحدث المشغّل", "Trigger event")} value={draft.event} onChange={(v) => setDraft({ event: v })} options={EVENT_OPTS} />
              <Chips label={L("الصوت", "Sound")} value={draft.sound} onChange={(v) => { setDraft({ sound: v }); beep(SOUNDS.find((s) => s.key === v)?.freq ?? 880); }}
                options={SOUNDS.map((s) => ({ key: s.key, label: `${s.icon} ${ar ? s.ar : s.en}` }))} />
              <TextIn label={L("النص الظاهر", "Shown text")} value={draft.text} onChange={(v) => setDraft({ text: v })}
                placeholder={L("شكراً {user} على {gift}!", "Thanks {user} for {gift}!")} />
              <p className="text-[12.5px] text-[#9a9aa0]">{L("المتغيرات: {user} الاسم · {gift} الهدية · {amount} المبلغ · {goal} الهدف", "Variables: {user} name · {gift} gift · {amount} amount · {goal} goal")}</p>
              <details className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
                <summary className="cursor-pointer py-1.5 text-[14.5px] font-black text-white">{L("إعدادات متقدمة", "Advanced settings")}</summary>
                <Slider label={L("التأخير قبل التنفيذ", "Delay before running")} value={draft.delay} min={0} max={30} unit="s" onChange={(v) => setDraft({ delay: v })} />
                <Slider label={L("التبريد بين التنفيذات", "Cooldown between runs")} value={draft.cooldown} min={0} max={300} unit="s" onChange={(v) => setDraft({ cooldown: v })} />
                <Slider label={L("عدد مرات التكرار", "Repeat count")} value={draft.repeat} min={1} max={10} onChange={(v) => setDraft({ repeat: v })} />
                <Toggle label={L("إضافة للطابور بدل المقاطعة", "Queue instead of interrupting")} on={draft.queue} onChange={(v) => setDraft({ queue: v })} />
                <Chips label={L("الموضع على الشاشة", "Screen position")} value={draft.position} onChange={(v) => setDraft({ position: v })}
                  options={[
                    { key: "top", label: L("أعلى", "Top") }, { key: "center", label: L("وسط", "Center") },
                    { key: "bottom", label: L("أسفل", "Bottom") }, { key: "left", label: L("يسار", "Left") },
                    { key: "right", label: L("يمين", "Right") },
                  ]} />
                <Slider label={L("الحجم", "Size")} value={draft.size} min={50} max={200} unit="%" onChange={(v) => setDraft({ size: v })} />
                <Slider label={L("مستوى الصوت", "Sound volume")} value={draft.volume} min={0} max={100} unit="%" onChange={(v) => setDraft({ volume: v })} />
                <NumIn label={L("شرط: أقل عملات للتنفيذ", "Condition: minimum coins")} value={draft.minCoins} min={0} onChange={(v) => setDraft({ minCoins: v })} />
                <Toggle label={L("شرط: للمتابعين فقط", "Condition: followers only")} on={draft.followersOnly} onChange={(v) => setDraft({ followersOnly: v })} />
                <Toggle label={L("شرط: للداعمين فقط", "Condition: supporters only")} on={draft.supportersOnly} onChange={(v) => setDraft({ supportersOnly: v })} />
              </details>
              <button type="button" disabled={!draft.name.trim()} onClick={createAction}
                className="mt-3 h-11 w-full rounded-xl bg-[#bfff3c] text-[15px] font-black text-black disabled:opacity-40">
                + {L("إنشاء الإجراء", "Create action")}
              </button>
            </div>
          )}
          {view === "events" && (
            <div className="mt-2">
              {EVENT_OPTS.map((e) => (
                <div key={e.key} className="flex items-center gap-2">
                  <div className="flex-1">
                    <Toggle label={e.label} on={triggers[e.key] !== false}
                      onChange={(v) => setTriggers({ ...triggers, [e.key]: v })} />
                  </div>
                  <button type="button" aria-label={`${L("تجربة", "Test")} ${e.label}`}
                    onClick={() => beep(660 + EVENT_OPTS.indexOf(e) * 90)}
                    className="rounded-xl bg-white/10 px-4 py-2 text-[13px] font-black text-white">{L("تجربة", "Test")}</button>
                </div>
              ))}
            </div>
          )}
          {view === "sounds" && (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {SOUNDS.map((s) => (
                <button key={s.key} type="button" aria-label={`${L("تشغيل صوت", "Play sound")} ${ar ? s.ar : s.en}`}
                  onClick={() => beep(s.freq, 0.35)}
                  className="rounded-3xl border border-white/10 bg-white/[0.03] p-4 text-center transition hover:bg-white/[0.07]">
                  <span className="text-[30px]" aria-hidden="true">{s.icon}</span>
                  <span className="mt-1 block text-[14px] font-black text-white">{ar ? s.ar : s.en}</span>
                  <span className="text-[11.5px] font-bold text-emerald-300">{L("مجاني · اضغط للسماع", "Free · tap to hear")}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      );
    }
    case "gamesExtra": {
      const rollDice = () => {
        const a = 1 + Math.floor(Math.random() * 6);
        const b = 1 + Math.floor(Math.random() * 6);
        setGames({ dice: [a, b], diceRolls: games.diceRolls + 1 });
        beep(740, 0.2);
      };
      const flipCoin = () => {
        setGames({ coin: Math.random() < 0.5 ? "heads" : "tails", coinFlips: games.coinFlips + 1 });
        beep(1175, 0.25);
      };
      const drawCard = () => {
        const suits = ["♠", "♥", "♦", "♣"];
        const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
        setGames({
          card: `${ranks[Math.floor(Math.random() * ranks.length)]}${suits[Math.floor(Math.random() * suits.length)]}`,
          cardDraws: games.cardDraws + 1,
        });
        beep(880, 0.2);
      };
      const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
      return (
        <div className="grid gap-4 md:grid-cols-3">
          <section className={`${card} text-center`}>
            <p className="text-[44px]" aria-hidden="true">🎲</p>
            <h2 className="text-[16px] font-black text-white">{L("رمي النرد", "Dice roll")}</h2>
            <p className="mt-2 text-[40px] leading-none" aria-live="polite">
              {DICE_FACES[(games.dice[0] ?? 1) - 1]} {DICE_FACES[(games.dice[1] ?? 1) - 1]}
            </p>
            <p className="mt-1 text-[13px] text-[#9a9aa0]">{L("المجموع", "Total")}: {(games.dice[0] ?? 0) + (games.dice[1] ?? 0)} · {games.diceRolls} {L("رميات", "rolls")}</p>
            <button type="button" onClick={rollDice} className="mt-3 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">
              🎲 {L("ارمِ النرد", "Roll dice")}
            </button>
          </section>
          <section className={`${card} text-center`}>
            <p className="text-[44px]" aria-hidden="true">🪙</p>
            <h2 className="text-[16px] font-black text-white">{L("رمي العملة", "Coin flip")}</h2>
            <p className="mt-2 text-[26px] font-black text-[#bfff3c]" aria-live="polite">
              {games.coin === "heads" ? L("وجه 👑", "Heads 👑") : games.coin === "tails" ? L("ظهر ⭐", "Tails ⭐") : "—"}
            </p>
            <p className="mt-1 text-[13px] text-[#9a9aa0]">{games.coinFlips} {L("رميات", "flips")}</p>
            <button type="button" onClick={flipCoin} className="mt-3 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">
              🪙 {L("ارمِ العملة", "Flip coin")}
            </button>
          </section>
          <section className={`${card} text-center`}>
            <p className="text-[44px]" aria-hidden="true">🃏</p>
            <h2 className="text-[16px] font-black text-white">{L("سحب بطاقة", "Draw a card")}</h2>
            <p className="mt-2 text-[34px] font-black text-white" aria-live="polite" dir="ltr">{games.card || "—"}</p>
            <p className="mt-1 text-[13px] text-[#9a9aa0]">{games.cardDraws} {L("سحبات", "draws")}</p>
            <button type="button" onClick={drawCard} className="mt-3 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">
              🃏 {L("اسحب بطاقة", "Draw card")}
            </button>
          </section>
        </div>
      );
    }
    case "socialExtra": {
      const addAccount = () => {
        if (!input.trim() || !input2.trim()) return;
        setSocialCustom({ accounts: [...socialCustom.accounts, { platform: input.trim(), username: input2.trim().replace(/^@/, "") }] });
        setInput(""); setInput2("");
      };
      return (
        <section className={card}>
          <h2 className="text-[16px] font-black text-white">+ {L("إضافة حساب سوشل ميديا", "Add a social account")}</h2>
          <p className="mt-1 text-[13px] text-[#9a9aa0]">{L("أي منصة إضافية غير الموجودة فوق — اسم المنصة واسم حسابك.", "Any extra platform beyond the ones above — platform name and your handle.")}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input aria-label={L("اسم المنصة", "Platform name")} value={input} onChange={(e) => setInput(e.target.value)}
              placeholder={L("اسم المنصة (مثلاً: سناب شات)", "Platform name (e.g. Snapchat)")}
              className="rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
            <input aria-label={L("اسم الحساب", "Account handle")} value={input2} onChange={(e) => setInput2(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") addAccount(); }}
              placeholder="@username" dir="ltr"
              className="rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white outline-none focus:border-[#bfff3c]/70" />
            <button type="button" disabled={!input.trim() || !input2.trim()} onClick={addAccount}
              className="rounded-xl bg-[#bfff3c] px-5 py-2.5 text-[14px] font-black text-black disabled:opacity-40">
              + {L("إضافة حساب", "Add account")}
            </button>
          </div>
          <div className="mt-4 space-y-2">
            {socialCustom.accounts.map((acc, i) => (
              <div key={`${acc.platform}-${i}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.05] px-4 py-3">
                <Avatar name={acc.platform} size={36} />
                <span className="flex-1 truncate text-[15px] font-bold text-white">
                  {acc.platform} · <span dir="ltr">@{acc.username}</span>
                </span>
                <button type="button" aria-label={`${L("حذف حساب", "Delete account")} ${acc.platform}`}
                  onClick={() => setSocialCustom({ accounts: socialCustom.accounts.filter((_, j) => j !== i) })}
                  className="rounded-xl border border-red-500/40 px-3.5 py-2 text-[13px] font-bold text-red-300">{L("حذف", "Delete")}</button>
              </div>
            ))}
            {!socialCustom.accounts.length && <p className="text-[14px] text-[#9a9aa0]">{L("لسا ما أضفت حسابات إضافية.", "No extra accounts added yet.")}</p>}
          </div>
        </section>
      );
    }
    default:
      return null;
  }
}

export const EXTRA_SECTIONS = [
  "creators", "alertEditor", "sceneSetup", "royalAlerts", "linkCollector", "ramadan",
  "giftGallery", "supporterRanking", "leaderboards", "latestInteractions", "analytics",
  "streamRoom", "challenges", "musicPlayer", "chatBot", "commentsScreen",
  "donationAlerts", "pricing", "actionsExtra", "ttsExtra",
] as const;
