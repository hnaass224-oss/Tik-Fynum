import { useState, type ReactNode } from "react";
import kingImg from "./assets/king";
import redRoseFrameImg from "./assets/red-rose-frame";

/* Interaction-link widgets (all artwork drawn in code, original to Tik Fynum). */

export type WidgetKey =
  | "podium" | "top3" | "goldhall" | "giftcounter" | "frame" | "waiting" | "hearts"
  | "goalbar" | "chatbox" | "follower" | "viewers" | "socialbadge" | "wheel"
  | "lastlike" | "newfollower" | "topgift" | "followerscount" | "tree"
  | "fireworks" | "heartsfountain" | "giftbar" | "topgiftweek" | "lastgift" | "likescolumn" | "coinjar";

export type WidgetTab = { key: WidgetKey | "all"; ar: string; en: string };

export const WIDGET_GROUP_1: WidgetTab[] = [
  { key: "all", ar: "الكل", en: "All" },
  { key: "podium", ar: "لوحة الشرف", en: "Honor board" },
  { key: "top3", ar: "نجوم اللايف", en: "Live stars" },
  { key: "goldhall", ar: "قاعة الذهب", en: "Golden hall" },
  { key: "giftcounter", ar: "عدّاد الهدايا", en: "Gift counter" },
  { key: "frame", ar: "إطار البث", en: "Stream frame" },
  { key: "waiting", ar: "شاشة الانتظار", en: "Waiting screen" },
  { key: "hearts", ar: "قلوب شفافة", en: "Transparent hearts" },
];

export const WIDGET_GROUP_2: WidgetTab[] = [
  { key: "all", ar: "الكل", en: "All" },
  { key: "goalbar", ar: "هدف البث", en: "Stream goal" },
  { key: "chatbox", ar: "دردشة البث", en: "Stream chat" },
  { key: "follower", ar: "أحدث متابع", en: "Latest follower" },
  { key: "viewers", ar: "عدّاد المشاهدين", en: "Viewer counter" },
  { key: "socialbadge", ar: "شارة السوشل", en: "Social badge" },
  { key: "wheel", ar: "عجلة الحظ", en: "Lucky wheel" },
];

export const HEART_STYLES: { key: string; ar: string; en: string; colors: string[] }[] = [
  { key: "pink", ar: "وردي", en: "Pink", colors: ["#f9a8d4", "#f472b6", "#ec4899", "#fbcfe8", "#fda4af"] },
  { key: "red", ar: "أحمر", en: "Red", colors: ["#ef4444", "#dc2626", "#f87171", "#b91c1c", "#fca5a5"] },
  { key: "gold", ar: "ذهبي", en: "Gold", colors: ["#fbbf24", "#f59e0b", "#fde68a", "#facc15", "#d97706"] },
  { key: "rainbow", ar: "قوس قزح", en: "Rainbow", colors: ["#fb7185", "#facc15", "#4ade80", "#22d3ee", "#a78bfa", "#f472b6"] },
  { key: "purple", ar: "أرجواني", en: "Purple", colors: ["#c084fc", "#a855f7", "#e9d5ff", "#9333ea"] },
  { key: "blue", ar: "أزرق", en: "Blue", colors: ["#38bdf8", "#0ea5e9", "#bae6fd", "#0284c7"] },
  { key: "green", ar: "أخضر", en: "Green", colors: ["#4ade80", "#22c55e", "#bbf7d0", "#16a34a"] },
  { key: "white", ar: "أبيض", en: "White", colors: ["#ffffff", "#f1f5f9", "#e2e8f0", "#fbcfe8"] },
];

export const WIDGET_NAMES: Record<WidgetKey, { ar: string; en: string }> = {
  podium: { ar: "لوحة شرف الداعمين", en: "Supporters honor board" },
  top3: { ar: "نجوم اللايف الثلاثة", en: "Top live stars" },
  goldhall: { ar: "قاعة الذهب", en: "Golden hall" },
  giftcounter: { ar: "عدّاد الهدايا الذهبي", en: "Golden gift counter" },
  frame: { ar: "إطار البث المضيء", en: "Glowing stream frame" },
  waiting: { ar: "شاشة الانتظار", en: "Waiting screen" },
  goalbar: { ar: "شريط هدف البث", en: "Stream goal bar" },
  chatbox: { ar: "صندوق دردشة البث", en: "Stream chat box" },
  follower: { ar: "بطاقة أحدث متابع", en: "Latest follower card" },
  viewers: { ar: "عدّاد المشاهدين", en: "Viewer counter" },
  socialbadge: { ar: "شارة السوشل المتحركة", en: "Animated social badge" },
  wheel: { ar: "عجلة الحظ", en: "Lucky wheel" },
  hearts: { ar: "قلوب شفافة للبث", en: "Transparent hearts" },
  lastlike: { ar: "آخر إعجاب", en: "Latest like" },
  newfollower: { ar: "المتابعة", en: "New follower" },
  topgift: { ar: "توب غيفت بالبث المباشر", en: "Top gift of the live" },
  followerscount: { ar: "عدد المتابعين الكلي (المباشر)", en: "Total followers (live)" },
  tree: { ar: "شجرة الداعمين", en: "Supporters tree" },
  fireworks: { ar: "المفرقعات النارية", en: "Fireworks" },
  heartsfountain: { ar: "نافورة القلوب", en: "Hearts fountain" },
  giftbar: { ar: "شريط الهدايا", en: "Gift bar" },
  topgiftweek: { ar: "أعلى هدية هذا الأسبوع", en: "Top gift this week" },
  lastgift: { ar: "آخر هدية", en: "Latest gift" },
  likescolumn: { ar: "عمود اللايكات", en: "Likes column" },
  coinjar: { ar: "جرة العملات", en: "Coin jar" },
};

export type Supporter = { name: string; points: number; avatarUrl?: string };

/** Real supporters from the account's saved stream events (label = viewer/event, count = points). */
export function supportersFromEvents(events: { label: string; avatarUrl?: string }[]): Supporter[] {
  const counts = new Map<string, { points: number; avatarUrl?: string }>();
  for (const e of events) {
    const name = e.label.trim();
    if (!name) continue;
    const cur = counts.get(name) ?? { points: 0 };
    cur.points += 1;
    if (e.avatarUrl) cur.avatarUrl = e.avatarUrl;
    counts.set(name, cur);
  }
  return [...counts.entries()]
    .map(([name, v]) => ({ name, points: v.points, avatarUrl: v.avatarUrl }))
    .sort((a, b) => b.points - a.points)
    .slice(0, 15);
}

export const DEMO_SUPPORTERS: Supporter[] = [
  { name: "نجم البث", points: 12800 },
  { name: "سارة", points: 9400 },
  { name: "أبو فهد", points: 7200 },
  { name: "ليان", points: 5100 },
];

/** Short two-tone chime for the test button (WebAudio, no assets). */
export function playWidgetChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1318].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.14 + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.55);
    });
  } catch {
    /* audio unavailable */
  }
}

function Crown({ size = 54 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 100 72" aria-hidden="true" className="drop-shadow-[0_4px_14px_rgba(251,191,36,0.65)]">
      <defs>
        <linearGradient id="tf-crown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <path d="M6 62 L14 22 L34 42 L50 10 L66 42 L86 22 L94 62 Z" fill="url(#tf-crown)" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="6" y="60" width="88" height="9" rx="4" fill="url(#tf-crown)" stroke="#92400e" strokeWidth="2.5" />
      <circle cx="14" cy="18" r="6" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
      <circle cx="50" cy="8" r="7" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
      <circle cx="86" cy="18" r="6" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
      <circle cx="50" cy="50" r="6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.6" />
      <circle cx="28" cy="54" r="4.4" fill="#0ea5e9" stroke="#075985" strokeWidth="1.4" />
      <circle cx="72" cy="54" r="4.4" fill="#22c55e" stroke="#166534" strokeWidth="1.4" />
    </svg>
  );
}

function Coin({ size = 34, className = "", delay = "0s" }: { size?: number; className?: string; delay?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`widget-coin pointer-events-none absolute flex items-center justify-center rounded-full font-black text-[#92400e] ${className}`}
      style={{
        width: size, height: size, fontSize: size * 0.44, animationDelay: delay,
        background: "radial-gradient(circle at 35% 30%, #fef3c7, #fbbf24 55%, #d97706 100%)",
        border: "2px solid #b45309",
        boxShadow: "0 6px 18px rgba(245,158,11,0.55), inset 0 0 0 3px rgba(146,64,14,0.35)",
      }}
    >
      ★
    </span>
  );
}

function Cloud({ className = "", delay = "0s" }: { className?: string; delay?: string }) {
  return (
    <span aria-hidden="true" className={`widget-cloud pointer-events-none absolute ${className}`} style={{ animationDelay: delay }}>
      <span className="block h-9 w-28 rounded-full bg-white/85 blur-[6px]" />
      <span className="absolute -top-4 start-6 block h-10 w-14 rounded-full bg-white/85 blur-[6px]" />
    </span>
  );
}

const MEDAL_LOOKS = [
  { ring: "#fbbf24", from: "#f59e0b", to: "#b45309", size: 108 },
  { ring: "#e5e7eb", from: "#dc2626", to: "#7f1d1d", size: 96 },
  { ring: "#fca5a5", from: "#b91c1c", to: "#450a0a", size: 96 },
  { ring: "#fdba74", from: "#9a3412", to: "#431407", size: 90 },
];

export function SupportersPodium({
  lang,
  supporters,
  demo,
  replayKey = 0,
}: {
  lang: "ar" | "en";
  supporters: Supporter[];
  demo: boolean;
  replayKey?: number;
}) {
  const rows = demo ? DEMO_SUPPORTERS : supporters;
  return (
    <div key={replayKey} className="relative mx-auto w-full max-w-[680px] px-2 py-2 text-center" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div aria-hidden="true" className="absolute inset-0 rounded-[28px]" style={{ background: "radial-gradient(55% 60% at 50% 38%, rgba(251,191,36,0.22), transparent 70%)" }} />
      <Coin size={38} className="start-[6%] top-[16%]" />
      <Coin size={28} className="end-[8%] top-[10%]" delay="0.7s" />
      <Coin size={24} className="start-[16%] top-[42%]" delay="1.2s" />
      <Coin size={30} className="end-[15%] top-[46%]" delay="0.4s" />
      <span aria-hidden="true" className="widget-star absolute start-[24%] top-[6%] text-[26px] text-[#fbbf24]">✦</span>
      <span aria-hidden="true" className="widget-star absolute end-[22%] top-[20%] text-[20px] text-[#fde68a]" style={{ animationDelay: "0.6s" }}>✦</span>
      <span aria-hidden="true" className="widget-star absolute start-[10%] top-[58%] text-[16px] text-[#f59e0b]" style={{ animationDelay: "1.1s" }}>✦</span>
      <Cloud className="start-[4%] top-[30%]" />
      <Cloud className="end-[2%] top-[34%]" delay="1.4s" />

      <div className="widget-rise relative flex flex-col items-center">
        <img
          src={kingImg}
          alt={lang === "ar" ? "ملك Tik Fynum" : "Tik Fynum king"}
          className="widget-floaty relative z-0 -mb-14 h-[290px] w-auto max-w-full object-cover object-top sm:h-[360px]"
          style={{
            maskImage: "radial-gradient(64% 74% at 50% 40%, black 50%, transparent 96%)",
            WebkitMaskImage: "radial-gradient(64% 74% at 50% 40%, black 50%, transparent 96%)",
            filter: "drop-shadow(0 18px 34px rgba(245,158,11,0.35))",
          }}
        />
        <div className="relative z-10 -mt-4 flex items-center">
          <span aria-hidden="true" className="text-[30px] leading-none text-[#f59e0b] drop-shadow-[0_4px_10px_rgba(245,158,11,0.7)]">🪽</span>
          <div
            className="rounded-2xl border-2 border-[#fbbf24] px-10 py-3 sm:px-16"
            style={{ background: "linear-gradient(180deg,#292006,#120c02)", boxShadow: "0 12px 30px rgba(0,0,0,0.65), 0 0 26px rgba(251,191,36,0.4)" }}
          >
            <p className="text-[24px] font-black leading-tight text-[#fde68a] sm:text-[30px]">
              {lang === "ar" ? "أعلى الداعمين" : "Top supporters"}
            </p>
          </div>
          <span aria-hidden="true" className="-scale-x-100 text-[30px] leading-none text-[#f59e0b] drop-shadow-[0_4px_10px_rgba(245,158,11,0.7)]">🪽</span>
        </div>
        {demo && (
          <span className="mt-2 rounded-full bg-[#bfff3c]/15 px-3 py-0.5 text-[11px] font-bold text-[#bfff3c]">
            {lang === "ar" ? "معاينة تجريبية" : "Demo preview"}
          </span>
        )}
      </div>

      <div className="relative z-10 mt-5 flex items-start justify-center gap-2 sm:gap-4">
        {[0, 1, 2, 3].map((i) => {
          const look = MEDAL_LOOKS[i]!;
          const person = rows[i];
          return (
            <div key={i} className="widget-rise flex w-[23%] max-w-[118px] flex-col items-center" style={{ animationDelay: `${0.12 * i}s` }}>
              <div className="relative flex flex-col items-center">
                <span className="relative z-10 -mb-2.5"><Crown size={i === 0 ? 40 : 32} /></span>
                <div
                  className="widget-shine relative flex items-center justify-center overflow-hidden rounded-full font-black text-white"
                  style={{
                    width: look.size, height: look.size, fontSize: look.size * 0.42,
                    background: `radial-gradient(circle at 35% 28%, ${look.from}, ${look.to} 78%)`,
                    border: `4px solid ${look.ring}`,
                    boxShadow: `0 12px 26px rgba(0,0,0,0.6), 0 0 22px ${look.ring}66, inset 0 0 16px rgba(0,0,0,0.45)`,
                    textShadow: "0 2px 8px rgba(0,0,0,0.7)",
                  }}
                >
                  {i + 1}
                </div>
              </div>
              <div
                className="mt-2.5 w-full rounded-xl border border-[#f59e0b]/70 px-1.5 py-1.5"
                style={{ background: "linear-gradient(180deg,#1c1403,#0d0901)", boxShadow: "0 8px 18px rgba(0,0,0,0.55)" }}
              >
                <p className="truncate text-[13px] font-bold leading-tight text-white">{person ? person.name : "—"}</p>
                <p className="mt-0.5 flex items-center justify-center gap-1 text-[12px] font-bold text-[#fbbf24]">
                  <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full border border-[#b45309]" style={{ background: "radial-gradient(circle at 35% 30%, #fef3c7, #f59e0b)" }} />
                  <span dir="ltr">{person ? person.points.toLocaleString() : "0"}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>
      {!demo && rows.length === 0 && (
        <p className="relative z-10 mt-4 text-[13px] text-white/70">
          {lang === "ar"
            ? "لسا ما في داعمين — بيظهروا هون مع أول أحداث بثك بعد الربط المباشر."
            : "No supporters yet — they appear here with your first stream events once linked."}
        </p>
      )}
      <Cloud className="bottom-[1%] start-[10%] opacity-35" delay="0.8s" />
      <Cloud className="bottom-[0%] end-[8%] opacity-35" delay="1.8s" />
    </div>
  );
}

const HEART_COLORS = ["#fb7185", "#f43f5e", "#ec4899", "#f472b6", "#ef4444", "#fda4af", "#e879f9"];

function GlossyHeart({ size, color, id }: { size: number; color: string; id: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ filter: `drop-shadow(0 0 ${size / 3}px ${color}) drop-shadow(0 6px 10px rgba(0,0,0,0.45))` }}>
      <defs>
        <radialGradient id={id} cx="35%" cy="28%" r="85%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="28%" stopColor={color} />
          <stop offset="78%" stopColor={color} />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <path d="M50 88 C20 64 6 46 6 29 C6 14 17 5 29 5 C39 5 47 11 50 19 C53 11 61 5 71 5 C83 5 94 14 94 29 C94 46 80 64 50 88 Z" fill={`url(#${id})`} stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
      <ellipse cx="32" cy="24" rx="11" ry="7" fill="#ffffff" opacity="0.75" transform="rotate(-24 32 24)" />
      <circle cx="68" cy="34" r="3.4" fill="#ffffff" opacity="0.8" />
    </svg>
  );
}

/** Transparent hearts only — no base, no background; ready to sit over a live stream. */
export function HeartsCrater({ lang, variant, preview, count = 30 }: { lang: "ar" | "en"; variant?: string; preview?: boolean; count?: number }) {
  const palette = HEART_STYLES.find((x) => x.key === variant)?.colors ?? HEART_COLORS;
  const hearts = Array.from({ length: Math.max(4, Math.min(60, count)) }, (_, i) => {
    const seed = (i * 137) % 100;
    return {
      left: 4 + ((i * 29) % 90),
      size: 24 + (seed % 38),
      color: palette[i % palette.length]!,
      delay: (seed % 40) / 10,
      dur: 3.6 + (seed % 24) / 10,
      sway: (seed % 2 === 0 ? 1 : -1) * (18 + (seed % 38)),
    };
  });
  return (
    <div className="relative h-[420px] w-full max-w-[680px] overflow-hidden rounded-[24px] sm:h-[500px]" dir={lang === "ar" ? "rtl" : "ltr"}
      style={preview ? {
        backgroundColor: "#18181b",
        backgroundImage: "linear-gradient(45deg,#232327 25%,transparent 25%),linear-gradient(-45deg,#232327 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#232327 75%),linear-gradient(-45deg,transparent 75%,#232327 75%)",
        backgroundSize: "28px 28px",
        backgroundPosition: "0 0,0 14px,14px -14px,-14px 0",
      } : { background: "transparent" }}>
      {hearts.map((h, i) => (
        <span key={i} aria-hidden="true" className="heart-particle absolute bottom-2 leading-none"
          style={{ left: `${h.left}%`, ["--sway" as string]: `${h.sway}px`, ["--dur" as string]: `${h.dur}s`, animationDelay: `-${h.delay}s` }}>
          <span className="heart-pulse block" style={{ animationDelay: `${(i % 6) * 0.35}s` }}>
            {variant?.startsWith("shape-") ? (
              <span aria-hidden="true" style={{ fontSize: h.size, color: h.color, textShadow: `0 0 16px ${h.color}` }}>
                {{ "shape-star": "★", "shape-rose": "🌹", "shape-diamond": "◆", "shape-butterfly": "🦋", "shape-bubble": "○", "shape-coin": "🪙" }[variant] ?? "♥"}
              </span>
            ) : (
              <GlossyHeart size={h.size} color={h.color} id={`hg-${variant ?? "pink"}-${i}`} />
            )}
          </span>
        </span>
      ))}
      {preview && (
        <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/25 bg-black/60 px-4 py-1 text-[13px] font-bold text-white backdrop-blur-sm">
          {lang === "ar" ? "شفاف للبث — القلوب لحالها فوق بثك" : "Transparent for stream — hearts only over your live"}
        </span>
      )}
    </div>
  );
}


export function WidgetPreview({
  widget,
  lang,
  supporters,
  demo,
  replayKey = 0,
  goal,
  displayName,
  accent = "#bfff3c",
  variant,
  forOverlay,
  settings,
}: {
  widget: WidgetKey;
  lang: "ar" | "en";
  supporters: Supporter[];
  demo: boolean;
  replayKey?: number;
  goal: { title: string; current: number; target: number };
  displayName: string;
  accent?: string;
  variant?: string;
  forOverlay?: boolean;
  settings?: CardSettings;
}) {
  const ar = lang === "ar";
  if (widget === "podium") return <SupportersPodium lang={lang} supporters={supporters} demo={demo} replayKey={replayKey} />;
  const rows = demo ? DEMO_SUPPORTERS : supporters;
  const pct = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;
  const wrap = (children: ReactNode) => (
    <div key={replayKey} dir={ar ? "rtl" : "ltr"} className="widget-rise relative mx-auto flex min-h-[280px] w-full max-w-[560px] flex-col items-center justify-center px-4 py-6 text-center">
      {children}
      {demo && (
        <span className="mt-4 rounded-full bg-[#bfff3c]/15 px-3 py-0.5 text-[11px] font-bold text-[#bfff3c]">
          {ar ? "معاينة تجريبية" : "Demo preview"}
        </span>
      )}
    </div>
  );
  switch (widget) {
    case "top3":
      return wrap(
        <div className="flex items-end justify-center gap-3 sm:gap-5">
          {[1, 0, 2].map((i) => {
            const person = rows[i];
            const heights = [150, 190, 128];
            return (
              <div key={i} className="flex w-24 flex-col items-center sm:w-28">
                <Crown size={i === 0 ? 46 : 34} />
                <div className="mt-1 flex h-14 w-14 items-center justify-center rounded-full border-[3px] text-[22px] font-black text-white"
                  style={{ borderColor: MEDAL_LOOKS[i]!.ring, background: `radial-gradient(circle at 35% 28%, ${MEDAL_LOOKS[i]!.from}, ${MEDAL_LOOKS[i]!.to})` }}>
                  {i + 1}
                </div>
                <p className="mt-2 max-w-full truncate text-[14px] font-bold text-white">{person ? person.name : "—"}</p>
                <p className="text-[12px] font-bold text-[#fbbf24]" dir="ltr">{person ? person.points.toLocaleString() : "0"}</p>
                <div className="mt-2 w-full rounded-t-2xl border border-[#f59e0b]/60"
                  style={{ height: heights[i === 0 ? 1 : i === 1 ? 0 : 2], background: "linear-gradient(180deg, rgba(251,191,36,0.35), rgba(120,53,15,0.25))" }} />
              </div>
            );
          })}
        </div>,
      );
    case "goldhall":
      return wrap(
        <div className="relative w-full max-w-[440px] rounded-[26px] border-2 border-[#fbbf24] px-6 py-7"
          style={{ background: "linear-gradient(165deg,#2a1d03,#120c02 70%)", boxShadow: "0 24px 60px rgba(0,0,0,0.7), 0 0 40px rgba(251,191,36,0.35)" }}>
          <Coin size={30} className="start-4 top-4" />
          <Coin size={24} className="end-5 top-6" delay="0.8s" />
          <div className="flex justify-center"><Crown size={64} /></div>
          <p className="mt-2 text-[26px] font-black text-[#fde68a]">{ar ? "قاعة الذهب" : "Golden hall"}</p>
          <p className="mt-1 text-[14px] text-white/75">{displayName || "Tik Fynum"}</p>
          <div className="mx-auto mt-4 h-px w-3/4 bg-gradient-to-l from-transparent via-[#fbbf24] to-transparent" />
          <p className="mt-4 text-[15px] font-semibold text-white">
            {rows[0] ? `${ar ? "الأول:" : "Leader:"} ${rows[0].name}` : ar ? "بانتظار أول داعم" : "Waiting for the first supporter"}
          </p>
        </div>,
      );
    case "giftcounter":
      return wrap(
        <div className="rounded-[26px] border-2 border-[#f59e0b] px-10 py-7" style={{ background: "linear-gradient(165deg,#1c1403,#0d0901)", boxShadow: "0 0 38px rgba(245,158,11,0.4)" }}>
          <p className="text-[44px] leading-none" aria-hidden="true">🎁</p>
          <p className="mt-3 text-[40px] font-black leading-none text-[#fbbf24]" dir="ltr">
            {(demo ? 12800 : rows.reduce((s, r) => s + r.points, 0)).toLocaleString()}
          </p>
          <p className="mt-2 text-[14px] font-semibold text-white/80">{ar ? "نقطة دعم في هالبث" : "support points this stream"}</p>
        </div>,
      );
    case "frame":
      return wrap(
        <div className="relative h-[240px] w-full max-w-[460px] rounded-[22px]" style={{ border: `3px solid ${accent}`, boxShadow: `inset 0 0 34px ${accent}44, 0 0 30px ${accent}55` }}>
          <span className="absolute bottom-3 start-3 rounded-full px-3 py-1 text-[12px] font-black text-black" style={{ backgroundColor: accent }}>● LIVE</span>
          <span className="absolute end-3 top-3 text-[13px] font-bold" style={{ color: accent }}>{displayName || "Tik Fynum"}</span>
          <span className="absolute inset-0 flex items-center justify-center text-[15px] text-white/50">{ar ? "كاميرتك هون" : "Your camera here"}</span>
        </div>,
      );
    case "waiting":
      return wrap(
        <>
          <span className="badge-halo flex h-20 w-20 items-center justify-center rounded-full border-2 text-[30px] text-[#bfff3c]" style={{ borderColor: accent, backgroundColor: `${accent}1f` }} aria-hidden="true">▶</span>
          <p className="mt-5 text-[28px] font-black text-white">{ar ? "البث بيبدأ قريباً" : "Stream starting soon"}</p>
          <p className="mt-1 text-[15px] text-white/70">{displayName || "Tik Fynum"}</p>
          <p className="mt-3 text-[20px] font-bold" style={{ color: accent }} dir="ltr">05:00</p>
        </>,
      );
    case "goalbar":
      return wrap(
        <div className="w-full max-w-[480px] rounded-[22px] border border-white/15 bg-black/55 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3 text-[16px] font-bold text-white">
            <span className="truncate">{goal.title || (ar ? "هدف البث" : "Stream goal")}</span>
            <span dir="ltr">{goal.current.toLocaleString()}/{goal.target.toLocaleString()}</span>
          </div>
          <div className="mt-3 h-4 overflow-hidden rounded-full bg-white/15">
            <div className="tpl-glow h-full rounded-full transition-all duration-700" style={{ width: `${demo ? 72 : pct}%`, backgroundColor: accent }} />
          </div>
          <p className="mt-2 text-[13px] text-white/70">{demo ? 72 : pct}%</p>
        </div>,
      );
    case "chatbox":
      return wrap(
        <div className="w-full max-w-[420px] space-y-2 text-start">
          {[
            ["viewer", "🔥🔥🔥"],
            ["fan", ar ? "🌹 رائع!" : "🌹 Amazing!"],
            ["sara", ar ? "أحلى بث ❤️" : "Best stream ❤️"],
          ].map(([name, msg]) => (
            <p key={name} className="w-fit rounded-2xl bg-black/60 px-4 py-2.5 text-[15px] text-white">
              <span className="font-bold" style={{ color: accent }}>{name}</span> {msg}
            </p>
          ))}
        </div>,
      );
    case "follower":
      return wrap(
        <div className="flex items-center gap-4 rounded-full border-2 py-3 pe-7 ps-4" style={{ borderColor: accent, backgroundColor: "#000000aa", boxShadow: `0 0 30px ${accent}55` }}>
          <span className="flex h-12 w-12 items-center justify-center rounded-full text-[20px] font-black text-black" style={{ backgroundColor: accent }} aria-hidden="true">＋</span>
          <span className="text-start leading-tight">
            <span className="block text-[12px] text-white/70">{ar ? "أحدث متابع" : "Latest follower"}</span>
            <span className="block text-[18px] font-black text-white" dir="ltr">@{demo ? "new_fan" : "—"}</span>
          </span>
        </div>,
      );
    case "viewers":
      return wrap(
        <div className="rounded-[26px] border-2 px-12 py-7" style={{ borderColor: accent, backgroundColor: "#00000088", boxShadow: `0 0 34px ${accent}44` }}>
          <p className="text-[42px] font-black leading-none" style={{ color: accent }} dir="ltr">{demo ? "1,248" : "0"}</p>
          <p className="mt-2 text-[14px] font-semibold text-white/80">{ar ? "مشاهد الآن" : "watching now"}</p>
        </div>,
      );
    case "socialbadge":
      return wrap(
        <div className="badge-in flex items-center gap-3 rounded-full border-2 py-3 pe-7 ps-4" style={{ borderColor: accent, backgroundColor: "#000000aa", boxShadow: `0 0 28px ${accent}55` }}>
          <span className="flex h-11 w-11 items-center justify-center rounded-full text-[19px] font-black text-black" style={{ backgroundColor: accent }} aria-hidden="true">♪</span>
          <span className="text-start leading-tight">
            <span className="block text-[12px] text-white/70">TikTok</span>
            <span className="block text-[17px] font-black text-white" dir="ltr">@{displayName || "username"}</span>
          </span>
        </div>,
      );
    case "wheel":
      return wrap(
        <>
          <div className="relative h-52 w-52 rounded-full border-4" style={{ borderColor: accent, background: `conic-gradient(${accent} 0 45deg, #1f2937 45deg 90deg, #a78bfa 90deg 135deg, #1f2937 135deg 180deg, #f472b6 180deg 225deg, #1f2937 225deg 270deg, #22d3ee 270deg 315deg, #1f2937 315deg 360deg)`, boxShadow: `0 0 36px ${accent}55` }}>
            <span className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-black/80 text-[13px] font-black text-white">Tik Fynum</span>
          </div>
          <p className="mt-4 text-[16px] font-bold text-white">{ar ? "عجلة الحظ" : "Lucky wheel"}</p>
        </>,
      );
    case "hearts":
      return (
        <div key={replayKey} className="widget-rise relative flex w-full flex-col items-center">
          <HeartsCrater lang={lang} variant={variant} preview={!forOverlay} count={typeof settings?.count === "number" ? settings.count : 30} />
          {demo && (
            <span className="mt-1 rounded-full bg-[#bfff3c]/15 px-3 py-0.5 text-[11px] font-bold text-[#bfff3c]">
              {ar ? "معاينة تجريبية" : "Demo preview"}
            </span>
          )}
        </div>
      );
    case "lastlike":
      return wrap(<><LastLikeDesign lang={lang} variant={variant} name={displayName} demo />{forOverlay && <span className="mt-3 rounded-md bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white/85">{ar ? "بيانات تجريبية — بتشتغل حقيقياً بس يكتمل ربط TikTok" : "Demo data — goes live when TikTok linking completes"}</span>}</>);
    case "newfollower":
      return wrap(<><NewFollowerDesign lang={lang} variant={variant} name={displayName} demo />{forOverlay && <span className="mt-3 rounded-md bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white/85">{ar ? "بيانات تجريبية — بتشتغل حقيقياً بس يكتمل ربط TikTok" : "Demo data — goes live when TikTok linking completes"}</span>}</>);
    case "topgift":
      return wrap(<TopGiftDesign lang={lang} variant={variant} name={rows[0]?.name ?? displayName} points={rows[0]?.points ?? 0} demo={demo || rows.length === 0} />);
    case "followerscount":
      return wrap(<><FollowersCountDesign lang={lang} variant={variant} count={0} demo title={typeof settings?.title === "string" ? settings.title : undefined} color={typeof settings?.color1 === "string" ? settings.color1 : undefined} showIcon={settings?.showIcon !== false} showTitle={settings?.showTitle !== false} />{forOverlay && <span className="mt-3 rounded-md bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white/85">{ar ? "بيانات تجريبية — بتشتغل حقيقياً بس يكتمل ربط TikTok" : "Demo data — goes live when TikTok linking completes"}</span>}</>);
    case "fireworks":
      return wrap(<FireworksDesign lang={lang} variant={variant} />);
    case "heartsfountain":
      return <div key={replayKey} className="widget-rise relative flex w-full flex-col items-center"><HeartsCrater lang={lang} variant={variant} preview={!forOverlay} count={typeof settings?.count === "number" ? settings.count : 30} /></div>;
    case "giftbar":
      return wrap(<GiftBarDesign lang={lang} variant={variant} name={rows[0]?.name ?? displayName} demo={demo || rows.length === 0} />);
    case "topgiftweek":
      return wrap(<TopGiftDesign lang={lang} variant={variant} name={rows[0]?.name ?? displayName} points={rows[0]?.points ?? 0} demo={demo || rows.length === 0} title={ar ? "أعلى هدية هذا الأسبوع" : "Top gift this week"} />);
    case "lastgift":
      return wrap(<TopGiftDesign lang={lang} variant={variant} name={rows[0]?.name ?? displayName} points={rows[0]?.points ?? 0} demo={demo || rows.length === 0} title={ar ? "آخر هدية" : "Latest gift"} />);
    case "likescolumn":
      return wrap(<LikesColumnDesign lang={lang} variant={variant} />);
    case "coinjar":
      return wrap(<CoinJarDesign lang={lang} variant={variant} points={rows.reduce((sum, r) => sum + r.points, 0)} demo={demo || rows.length === 0} />);
    default:
      return wrap(null);
  }
}

/** Big stage card: category tabs bar, large preview, footer strip (name + test/sound/copy). */
export function WidgetStageCard({
  lang,
  tabs,
  active,
  onTab,
  designName,
  link,
  copied,
  onCopy,
  onTest,
  soundOn,
  onToggleSound,
  revealed,
  onReveal,
  labels,
  children,
}: {
  lang: "ar" | "en";
  tabs: { key: string; ar: string; en: string }[];
  active: string;
  onTab: (key: string) => void;
  designName: string;
  link: string | null;
  copied: boolean;
  onCopy: () => void;
  onTest: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  revealed: boolean;
  onReveal: () => void;
  labels: { test: string; sound: string; copy: string; copied: string; peek: string; loading: string };
  children: ReactNode;
}) {
  return (
    <section
      className="overflow-hidden rounded-[26px] border border-white/12"
      style={{ background: "linear-gradient(170deg,#17181d,#0c0d10 60%)", boxShadow: "0 26px 60px -24px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.06)" }}
      aria-label={designName}
    >
      <div className="px-3 pt-3"><div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-black/75 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" role="radiogroup" aria-label={designName}>
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onTab(tab.key)}
              className={`h-9 shrink-0 rounded-full px-3.5 text-[12.5px] font-bold transition ${
                isActive
                  ? "bg-[#facc15] text-black shadow-[0_6px_20px_rgba(250,204,21,0.45)]"
                  : "text-white/85 hover:bg-white/10 hover:text-white"
              }`}
            >
              {lang === "ar" ? tab.ar : tab.en}
            </button>
          );
        })}
      </div></div>
      <div
        className="relative flex min-h-[420px] items-center justify-center overflow-hidden px-3 py-5 sm:min-h-[540px]"
        style={{ background: "radial-gradient(70% 90% at 50% 0%, #1e2026 0%, #0a0b0e 72%)" }}
      >
        {revealed ? (
          children
        ) : (
          <button
            type="button"
            onClick={onReveal}
            className="flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-6 text-[15px] font-bold text-white transition hover:bg-white/[0.12]"
          >
            <span aria-hidden="true">▶</span> {labels.peek}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2.5 border-t border-white/10 bg-white/[0.04] px-4 py-3.5">
        <p className="flex min-w-0 basis-full items-center gap-2 text-[15px] font-bold text-white sm:flex-1 sm:basis-auto">
          <span aria-hidden="true" className="text-[#fbbf24]">♛</span>
          <span className="truncate">{designName}</span>
        </p>
        <button
          type="button"
          onClick={onCopy}
          disabled={!link}
          aria-live="polite"
          className={`flex h-11 shrink-0 items-center gap-2 rounded-full px-6 text-[15px] font-black transition disabled:opacity-45 ${
            copied
              ? "bg-emerald-400 text-black shadow-[0_8px_24px_rgba(52,211,153,0.55)]"
              : "bg-[#facc15] text-black shadow-[0_8px_24px_rgba(250,204,21,0.5)] hover:brightness-110 active:scale-[0.98]"
          }`}
        >
          {!copied && <span aria-hidden="true">🔗</span>}
          {copied ? labels.copied : labels.copy}
        </button>
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundOn}
          aria-label={labels.sound}
          title={labels.sound}
          className={`flex h-10 w-11 items-center justify-center rounded-full border text-[16px] transition ${
            soundOn ? "border-[#bfff3c]/60 bg-[#bfff3c]/12 text-[#bfff3c]" : "border-white/20 text-white/60 hover:bg-white/10"
          }`}
        >
          <span aria-hidden="true">{soundOn ? "🔊" : "🔇"}</span>
        </button>
        <button
          type="button"
          onClick={onTest}
          className="btn-lime flex h-10 items-center gap-1.5 rounded-full px-5 text-[14px] font-black text-black"
        >
          <span aria-hidden="true">▶</span> {labels.test}
        </button>
      </div>
      <p dir="ltr" className="truncate border-t border-white/5 bg-black/30 px-4 py-2 text-start font-mono text-[12px] text-white/55">
        {link ?? labels.loading}
      </p>
    </section>
  );
}

/* ---- TikStream-structure overlay cards (original Tik Fynum designs) ---- */

export type CardDesign = { key: string; ar: string; en: string };
export type CardSettings = Record<string, string | number | boolean>;
export function parseCardSettings(raw: string | undefined): CardSettings {
  if (!raw) return {};
  try { const v = JSON.parse(raw) as unknown; return v && typeof v === "object" ? (v as CardSettings) : {}; } catch { return {}; }
}

export const LIKE_DESIGNS: CardDesign[] = [
  { key: "glassheart", ar: "قلب الزجاج", en: "Glass heart" },
  { key: "redrose", ar: "إطار الورد الأحمر", en: "Red rose frame" },
  { key: "livenotify", ar: "إشعار لايف", en: "Live notice" },
  { key: "polaroid", ar: "صورة بولارويد", en: "Polaroid" },
  { key: "neonheart", ar: "نيون القلب", en: "Neon heart" },
  { key: "rings", ar: "الحلقات الدوّارة", en: "Spinning rings" },
];
export const FOLLOW_DESIGNS: CardDesign[] = [
  { key: "goldticket", ar: "التذكرة الذهبية", en: "Golden ticket" },
  { key: "followbtn", ar: "زر المتابعة", en: "Follow button" },
  { key: "portal", ar: "البوابة", en: "Portal" },
  { key: "rings", ar: "الحلقات الدوّارة", en: "Spinning rings" },
  { key: "meteor", ar: "الشهاب", en: "Meteor" },
];
export const TOPGIFT_DESIGNS: CardDesign[] = [
  { key: "goldstage", ar: "نجم البث", en: "Live star" },
  { key: "legend", ar: "بطاقة الأسطورة", en: "Legend card" },
  { key: "medal", ar: "الميدالية الذهبية", en: "Golden medal" },
  { key: "treasure", ar: "صندوق الكنز", en: "Treasure chest" },
];
export const FOLLOWERS_DESIGNS: CardDesign[] = [
  { key: "glowbar", ar: "الزجاج المضيء", en: "Glowing glass" },
  { key: "gold", ar: "العدّاد الذهبي", en: "Golden counter" },
  { key: "orbit", ar: "المدار الأزرق", en: "Blue orbit" },
  { key: "brush", ar: "ضربة الفرشاة", en: "Brush stroke" },
  { key: "glass", ar: "الزجاج الأزرق", en: "Blue glass" },
];
export const PODIUM_DESIGNS: CardDesign[] = [
  { key: "podium", ar: "لوحة الشرف", en: "Honor board" },
  { key: "top3", ar: "نجوم اللايف", en: "Live stars" },
  { key: "goldhall", ar: "قاعة الذهب", en: "Golden hall" },
  { key: "giftcounter", ar: "عدّاد الهدايا", en: "Gift counter" },
];

function Avatar({ size, ring }: { size: number; ring: string }) {
  return (
    <img src={kingImg} alt="" width={size} height={size}
      className="rounded-full object-cover object-top"
      style={{ width: size, height: size, border: `3px solid ${ring}`, boxShadow: `0 0 26px ${ring}88` }} />
  );
}

export function LastLikeDesign({ lang, variant, name, demo }: { lang: "ar" | "en"; variant?: string; name: string; demo: boolean }) {
  const ar = lang === "ar";
  const display = demo ? "Test User" : name || "Test User";
  if (variant === "redrose") {
    return (
      <div className="widget-rise flex flex-col items-center" dir={ar ? "rtl" : "ltr"}>
        <div className="relative h-[280px] w-[280px] max-w-full">
          <span className="absolute inset-0 flex items-center justify-center">
            <Avatar size={150} ring="#f43f5e" />
          </span>
          <img
            src={redRoseFrameImg}
            alt=""
            className="widget-floaty absolute inset-0 h-full w-full object-contain"
            style={{ filter: "drop-shadow(0 14px 34px rgba(225,29,72,0.55))" }}
          />
          <span className="absolute bottom-1 end-1 flex h-16 w-16 flex-col items-center justify-center rounded-full bg-gradient-to-b from-rose-400 to-red-600 text-white shadow-[0_10px_28px_rgba(225,29,72,0.75)]">
            <span className="text-[19px] font-black leading-none">24</span>
            <span className="text-[11px] font-bold">{ar ? "إعجاب ♥" : "likes ♥"}</span>
          </span>
        </div>
        <p className="relative z-10 -mt-6 rounded-full bg-gradient-to-l from-red-500 via-rose-500 to-red-500 px-10 py-2 text-[19px] font-black text-white shadow-[0_12px_32px_rgba(225,29,72,0.6)]">{display}</p>
        <p className="mt-2.5 text-[16px] font-bold text-white" style={{ textShadow: "0 2px 14px rgba(225,29,72,0.9)" }}>{ar ? "أرسل إعجاب ♥" : "sent a like ♥"}</p>
      </div>
    );
  }
  if (variant === "livenotify") {
    return (
      <div className="widget-rise flex items-center gap-3 rounded-full border border-pink-400/50 bg-black/70 py-2 pe-6 ps-2 shadow-[0_0_34px_rgba(244,114,182,0.45)]" dir={ar ? "rtl" : "ltr"}>
        <Avatar size={52} ring="#f472b6" />
        <span className="text-start leading-tight">
          <span className="block text-[17px] font-black text-white">{display}</span>
          <span className="block text-[13px] font-bold text-pink-300">{ar ? "أرسل إعجاب ♥" : "sent a like ♥"}</span>
        </span>
        <span className="rounded-full bg-pink-500 px-2.5 py-0.5 text-[13px] font-black text-white">24</span>
      </div>
    );
  }
  if (variant === "polaroid") {
    return (
      <div className="widget-rise rotate-[-3deg] rounded-lg bg-white p-2.5 pb-3 shadow-[0_18px_44px_rgba(0,0,0,0.6)]" dir={ar ? "rtl" : "ltr"}>
        <img src={kingImg} alt="" className="h-44 w-40 rounded object-cover object-top" />
        <p className="mt-2 text-center text-[15px] font-black text-neutral-800">{display}</p>
        <p className="text-center text-[12px] font-bold text-pink-500">{ar ? "أرسل إعجاب ♥" : "sent a like ♥"}</p>
      </div>
    );
  }
  if (variant === "neonheart") {
    return (
      <div className="widget-rise flex flex-col items-center" dir={ar ? "rtl" : "ltr"}>
        <div className="relative">
          <GlossyHeart size={190} color="#ec4899" id="neon-heart" />
          <span className="absolute inset-0 flex items-center justify-center pb-6"><Avatar size={84} ring="#fbcfe8" /></span>
          <span className="absolute -top-2 end-0 rounded-full bg-pink-500 px-3 py-1 text-[14px] font-black text-white shadow-[0_0_20px_rgba(236,72,153,0.8)]">24 {ar ? "إعجاب" : "likes"}</span>
        </div>
        <p className="mt-1 rounded-full bg-gradient-to-l from-pink-500 to-rose-500 px-8 py-1.5 text-[18px] font-black text-white shadow-[0_10px_30px_rgba(236,72,153,0.55)]">{display}</p>
        <p className="mt-2 text-[15px] font-bold text-pink-200">{ar ? "أرسل إعجاب" : "sent a like"}</p>
      </div>
    );
  }
  return (
    <div className="widget-rise flex flex-col items-center" dir={ar ? "rtl" : "ltr"}>
      <div className="relative">
        <svg width="230" height="230" viewBox="0 0 100 100" aria-hidden="true" style={{ filter: "drop-shadow(0 0 34px rgba(236,72,153,0.65))" }}>
          <defs>
            <radialGradient id="glass-heart" cx="35%" cy="28%" r="85%">
              <stop offset="0%" stopColor="#fff1f2" /><stop offset="45%" stopColor="#f472b6" /><stop offset="100%" stopColor="#9d174d" />
            </radialGradient>
          </defs>
          <path d="M50 88 C20 64 6 46 6 29 C6 14 17 5 29 5 C39 5 47 11 50 19 C53 11 61 5 71 5 C83 5 94 14 94 29 C94 46 80 64 50 88 Z" fill="url(#glass-heart)" stroke="#fbcfe8" strokeWidth="2.4" />
          <ellipse cx="31" cy="23" rx="12" ry="7" fill="#ffffff" opacity="0.8" transform="rotate(-24 31 23)" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center pb-8"><Avatar size={104} ring="#fff1f2" /></span>
        <span className="absolute -top-1 end-1 flex h-16 w-16 flex-col items-center justify-center rounded-full bg-gradient-to-b from-pink-400 to-pink-600 text-white shadow-[0_10px_28px_rgba(236,72,153,0.7)]">
          <span className="text-[19px] font-black leading-none">24</span>
          <span className="text-[11px] font-bold">{ar ? "إعجاب" : "likes"}</span>
        </span>
      </div>
      <p className="relative z-10 -mt-7 rounded-md bg-gradient-to-l from-pink-500 via-rose-500 to-pink-500 px-10 py-2 text-[19px] font-black text-white shadow-[0_12px_32px_rgba(236,72,153,0.55)]">{display}</p>
      <p className="mt-2.5 text-[16px] font-bold text-white" style={{ textShadow: "0 2px 14px rgba(236,72,153,0.8)" }}>{ar ? "أرسل إعجاب" : "sent a like"}</p>
    </div>
  );
}

export function NewFollowerDesign({ lang, variant, name, demo }: { lang: "ar" | "en"; variant?: string; name: string; demo: boolean }) {
  const ar = lang === "ar";
  const display = demo ? "Test User" : name || "Test User";
  if (variant === "followbtn") {
    return (
      <div className="widget-rise flex items-center gap-3 rounded-full border border-[#bfff3c]/50 bg-black/70 py-2 pe-2 ps-5 shadow-[0_0_34px_rgba(191,255,60,0.4)]" dir={ar ? "rtl" : "ltr"}>
        <span className="leading-tight">
          <span className="block text-[17px] font-black text-white">{display}</span>
          <span className="block text-[13px] font-bold text-[#bfff3c]">{ar ? "متابع جديد ✓" : "new follower ✓"}</span>
        </span>
        <Avatar size={54} ring="#bfff3c" />
        <span className="rounded-full bg-[#bfff3c] px-4 py-1.5 text-[14px] font-black text-black">{ar ? "متابعة" : "Follow"}</span>
      </div>
    );
  }
  if (variant === "portal") {
    return (
      <div className="widget-rise flex flex-col items-center" dir={ar ? "rtl" : "ltr"}>
        <div className="relative flex h-52 w-52 items-center justify-center">
          <span aria-hidden="true" className="badge-spin-ring absolute inset-0 rounded-full border-4 border-dashed border-cyan-300/80" style={{ boxShadow: "0 0 44px rgba(34,211,238,0.55), inset 0 0 44px rgba(34,211,238,0.35)" }} />
          <span aria-hidden="true" className="absolute inset-4 rounded-full border-2 border-violet-400/70" />
          <Avatar size={128} ring="#67e8f9" />
        </div>
        <p className="mt-3 text-[20px] font-black text-white" style={{ textShadow: "0 0 22px rgba(34,211,238,0.9)" }}>{display}</p>
        <p className="text-[15px] font-bold text-cyan-200">{ar ? "متابع جديد، أهلاً فيك!" : "New follower, welcome!"}</p>
      </div>
    );
  }
  if (variant === "rings") {
    return (
      <div className="widget-rise flex flex-col items-center" dir={ar ? "rtl" : "ltr"}>
        <div className="relative flex h-48 w-48 items-center justify-center">
          <span aria-hidden="true" className="badge-halo absolute inset-0 rounded-full border-[6px] border-amber-300" />
          <span aria-hidden="true" className="badge-spin-ring absolute inset-3 rounded-full border-4 border-dashed border-yellow-500/80" />
          <Avatar size={116} ring="#fbbf24" />
          <span aria-hidden="true" className="absolute -top-4 text-[30px]">👑</span>
        </div>
        <p className="mt-3 rounded-full bg-gradient-to-l from-amber-400 to-yellow-500 px-8 py-1.5 text-[18px] font-black text-black">{display}</p>
        <p className="mt-2 text-[15px] font-bold text-amber-200">{ar ? "متابع جديد" : "New follower"}</p>
      </div>
    );
  }
  return (
    <div className="widget-rise relative w-full max-w-[520px]" dir={ar ? "rtl" : "ltr"}>
      <div aria-hidden="true" className="absolute -top-3 inset-x-6 h-4 rounded-full bg-gradient-to-l from-yellow-600 via-amber-300 to-yellow-600 shadow-[0_6px_20px_rgba(245,158,11,0.6)]" />
      <div className="flex overflow-hidden rounded-2xl bg-gradient-to-l from-amber-300 via-yellow-400 to-amber-500 shadow-[0_24px_54px_rgba(245,158,11,0.45)]">
        <div className="relative flex flex-col items-center justify-center px-4 py-5">
          <span aria-hidden="true" className="absolute top-1 text-[24px]">👑</span>
          <Avatar size={92} ring="#92400e" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-2 py-5 text-center">
          <p className="text-[13px] font-bold tracking-wide text-amber-900">◆ {ar ? "متابع جديد" : "New follower"} ◆</p>
          <p className="mt-1 text-[30px] font-black leading-tight text-amber-950">{display}</p>
          <p className="mt-1 text-[15px] font-bold text-amber-900">{ar ? "شكراً على المتابعة" : "Thanks for following"}</p>
        </div>
        <div className="flex w-[104px] flex-col items-center justify-center border-s-2 border-dashed border-amber-700/60 px-2 py-5 text-center">
          <p className="text-[12px] font-bold text-amber-900">{ar ? "المتابع رقم" : "Follower No."}</p>
          <p className="text-[21px] font-black text-amber-950" dir="ltr">12,840</p>
          <p aria-hidden="true" className="mt-1 text-[22px] leading-none tracking-[2px] text-amber-950">▌▍▎▌▏▍▌▎</p>
          <p className="mt-1 text-[11px] font-bold text-amber-900">{ar ? "تذكرة دخول" : "Entry ticket"}</p>
        </div>
      </div>
    </div>
  );
}

export function TopGiftDesign({ lang, variant, name, points, demo, title }: { lang: "ar" | "en"; variant?: string; name: string; points: number; demo: boolean; title?: string }) {
  const ar = lang === "ar";
  const display = demo ? "Test User" : name || "Test User";
  const accent = variant === "neon" || variant === "giftbeam" ? "#22d3ee" : variant === "legend" ? "#a78bfa" : "#fbbf24";
  return (
    <div className="widget-rise flex flex-col items-center" dir={ar ? "rtl" : "ltr"}>
      <p className="text-[30px] font-black tracking-wide" style={{ color: accent, textShadow: `0 0 30px ${accent}` }}>{title ?? "TOP GIFT"}</p>
      <div className="relative mt-3">
        {variant === "crown" && <span aria-hidden="true" className="absolute -top-9 left-1/2 z-10 -translate-x-1/2 text-[44px]">👑</span>}
        {variant === "stars" && <span aria-hidden="true" className="sparkle-twinkle absolute -top-4 -start-6 text-[30px] text-yellow-300">✦</span>}
        {variant === "stars" && <span aria-hidden="true" className="sparkle-twinkle absolute -top-2 -end-6 text-[24px] text-amber-200" style={{ animationDelay: "0.7s" }}>✦</span>}
        {(variant === "goldlights" || variant === "giftbeam") && <span aria-hidden="true" className="absolute -top-16 left-1/2 h-20 w-24 -translate-x-1/2" style={{ background: `linear-gradient(to bottom, transparent, ${accent}55)`, clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)" }} />}
        {variant === "medal" && <span aria-hidden="true" className="absolute -bottom-7 left-1/2 z-10 -translate-x-1/2 text-[38px]">🏅</span>}
        {variant === "treasure" && <span aria-hidden="true" className="absolute -bottom-9 left-1/2 z-10 -translate-x-1/2 text-[42px]">🧰</span>}
        {variant === "legend" && <span aria-hidden="true" className="absolute -inset-6 rounded-[28px] border-2 border-violet-300/70" style={{ boxShadow: "0 0 36px rgba(167,139,250,0.55)" }} />}
        <span aria-hidden="true" className="badge-spin-ring absolute -inset-3 rounded-full border-4 border-dashed" style={{ borderColor: `${accent}99` }} />
        <Avatar size={132} ring={accent} />
      </div>
      <p className="mt-5 rounded-full px-8 py-1.5 text-[19px] font-black text-black" style={{ background: `linear-gradient(90deg, ${accent}, #fff7cc, ${accent})`, boxShadow: `0 12px 34px ${accent}66` }}>{display}</p>
      <p className="mt-2 text-[15px] font-bold text-white/90">
        {ar ? "أعلى هدية بالبث" : "Top gift of the live"} · <span dir="ltr">{(demo ? 5000 : points).toLocaleString()}</span> {ar ? "نقطة" : "pts"}
      </p>
      <div aria-hidden="true" className="mt-3 h-5 w-64 rounded-[100%]" style={{ background: `radial-gradient(50% 100% at 50% 0%, ${accent}88, transparent 75%)` }} />
    </div>
  );
}

export function FollowersCountDesign({ lang, variant, count, demo, title, color, showIcon = true, showTitle = true }: { lang: "ar" | "en"; variant?: string; count: number; demo: boolean; title?: string; color?: string; showIcon?: boolean; showTitle?: boolean }) {
  const ar = lang === "ar";
  const value = demo ? 12840 : count;
  const styles: Record<string, string> = {
    glowbar: "border-cyan-300/60 bg-gradient-to-l from-cyan-500/25 via-blue-600/25 to-cyan-500/25 shadow-[0_0_40px_rgba(34,211,238,0.5)]",
    glass: "border-white/25 bg-white/10 backdrop-blur-md shadow-[0_18px_44px_rgba(0,0,0,0.5)]",
    gold: "border-amber-300/70 bg-gradient-to-l from-amber-500/30 via-yellow-400/25 to-amber-500/30 shadow-[0_0_40px_rgba(245,158,11,0.5)]",
    neon: "border-[#bfff3c]/60 bg-black/70 shadow-[0_0_40px_rgba(191,255,60,0.45)]",
  };
  return (
    <div className={`widget-rise flex w-full max-w-[460px] items-center justify-between gap-4 rounded-full border-2 px-7 py-4 ${styles[variant ?? "glowbar"] ?? styles.glowbar}`} dir={ar ? "rtl" : "ltr"}>
      <span className="flex items-center gap-2.5 text-[16px] font-black" style={{ color: color ?? "#ffffff" }}>
        {showIcon && <span aria-hidden="true" className="pulse-dot h-3 w-3 rounded-full bg-red-500" />}
        {showTitle ? (title || (ar ? "إجمالي المتابعين" : "Total followers")) : ""}
      </span>
      <span className="text-[32px] font-black leading-none text-white" dir="ltr" style={{ textShadow: "0 0 24px rgba(255,255,255,0.55)" }}>
        {value.toLocaleString()}
      </span>
    </div>
  );
}

/** Card in the reference structure: title, big preview with arrows + demo badge, design picker, link row. */
export function OverlayCard({
  lang, title, icon, designs, active, onSelect, link, copied, onCopy, onTest, soundOn, onToggleSound, demo, children, note, onSettings, isNew,
}: {
  lang: "ar" | "en";
  title: string;
  icon: string;
  designs: CardDesign[];
  active: string;
  onSelect: (key: string) => void;
  link: string | null;
  copied: boolean;
  onCopy: () => void;
  onTest: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  demo: boolean;
  children: ReactNode;
  note?: string;
  onSettings?: () => void;
  isNew?: boolean;
}) {
  const ar = lang === "ar";
  const [settingsOpen, setSettingsOpen] = useState(false);
  const idx = Math.max(0, designs.findIndex((d) => d.key === active));
  const step = (dir: number) => {
    const next = designs[(idx + dir + designs.length) % designs.length];
    if (next) onSelect(next.key);
  };
  return (
    <section className="overflow-hidden rounded-[22px] border border-white/10 bg-[#101828] shadow-[0_22px_54px_-20px_rgba(0,0,0,0.85)]" dir={ar ? "rtl" : "ltr"}>
      <header className="flex items-center justify-between gap-3 border-b border-white/8 px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-[17px] font-black text-white">
          <span aria-hidden="true">{icon}</span>{title}
        </h2>
        <span className="flex items-center gap-1.5">{isNew && <span className="rounded-full bg-cyan-400 px-2.5 py-1 text-[11px] font-black text-black">{ar ? "جديد" : "New"}</span>}<span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[12px] font-black text-emerald-300">{ar ? "مجاني" : "Free"}</span></span>
      </header>
      <div className="relative flex min-h-[340px] items-center justify-center bg-[radial-gradient(70%_80%_at_50%_20%,#16263f,#0b1220_75%)] px-12 py-8">
        {demo && (
          <span className="absolute top-3 end-3 rounded-md bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white/85">
            {ar ? "بيانات تجريبية" : "Demo data"}
          </span>
        )}
        <button type="button" aria-label={ar ? "التصميم السابق" : "Previous design"} onClick={() => step(-1)}
          className="absolute start-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-cyan-300/40 bg-cyan-400/10 text-[18px] font-black text-cyan-200 transition hover:bg-cyan-400/25">
          {ar ? "›" : "‹"}
        </button>
        <div className="flex w-full flex-col items-center">{children}</div>
        <button type="button" aria-label={ar ? "التصميم التالي" : "Next design"} onClick={() => step(1)}
          className="absolute end-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-cyan-300/40 bg-cyan-400/10 text-[18px] font-black text-cyan-200 transition hover:bg-cyan-400/25">
          {ar ? "‹" : "›"}
        </button>
      </div>
      <div className="border-t border-white/8 px-5 py-4">
        {note && <p className="mt-3 text-[12.5px] leading-relaxed text-[#94a3b8]">{note}</p>}
        <div className="mt-4 flex items-stretch gap-2">
          <button type="button" onClick={onCopy} disabled={!link}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 text-[14px] font-black transition disabled:opacity-50 ${copied ? "bg-emerald-400 text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
            {copied ? (ar ? "اننسخ ✓" : "Copied ✓") : (ar ? "نسخ" : "Copy")}
          </button>
          <p dir="ltr" className="min-w-0 flex-1 truncate rounded-xl border border-white/10 bg-black/40 px-3.5 py-3 text-left text-[12.5px] text-[#a5b4c8]">
            {link ?? (ar ? "عم يجهز رابطك…" : "Preparing your link…")}
          </p>
          <button type="button" aria-label={ar ? "اختبار" : "Test"} onClick={onTest}
            className="flex w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-300/40 bg-cyan-400/10 text-[16px] text-cyan-200 transition hover:bg-cyan-400/25">▶</button>
          <button type="button" aria-label={ar ? "إعدادات" : "Settings"} aria-expanded={settingsOpen} onClick={() => (onSettings ? onSettings() : setSettingsOpen((v) => !v))}
            className={`flex w-12 shrink-0 items-center justify-center rounded-xl border text-[17px] transition ${settingsOpen ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-200" : "border-white/15 bg-white/5 text-white/70 hover:bg-white/10"}`}>
            ⚙
          </button>
        </div>
        {settingsOpen && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-white/10 bg-black/35 px-4 py-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13.5px] font-bold text-white">{ar ? "صوت الاختبار" : "Test sound"}</span>
              <button type="button" role="switch" aria-checked={soundOn} aria-label={ar ? "صوت الاختبار" : "Test sound"} onClick={onToggleSound}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${soundOn ? "bg-[#bfff3c]" : "bg-white/20"}`}>
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${soundOn ? "start-6" : "start-1"}`} />
              </button>
            </div>
            <p className="text-[12.5px] leading-relaxed text-[#94a3b8]">
              {ar
                ? "الرابط شفاف تماماً: حطه كمصدر متصفح (Browser Source) في OBS أو TikTok Studio وبيظهر التصميم لحاله فوق بثك."
                : "The link is fully transparent: add it as a Browser Source in OBS or TikTok Studio and only the design shows over your stream."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export const FIREWORKS_DESIGNS: CardDesign[] = [
  { key: "classic", ar: "كلاسيكية", en: "Classic" },
  { key: "hearts", ar: "قلوب", en: "Hearts" },
  { key: "stars", ar: "نجوم", en: "Stars" },
  { key: "rings", ar: "حلقات", en: "Rings" },
  { key: "sparks", ar: "شرارات", en: "Sparks" },
  { key: "double", ar: "انفجار مزدوج", en: "Double burst" },
  { key: "fan", ar: "مروحة", en: "Fan" },
  { key: "rose", ar: "وردة", en: "Rose" },
  { key: "paws", ar: "كفوف", en: "Paws" },
  { key: "crystal", ar: "كريستال", en: "Crystal" },
  { key: "spiral", ar: "حلزونية", en: "Spiral" },
  { key: "comet", ar: "مذنّب", en: "Comet" },
  { key: "butterfly", ar: "فراشة", en: "Butterfly" },
  { key: "crown", ar: "تاج", en: "Crown" },
  { key: "wave", ar: "موجة", en: "Wave" },
  { key: "galaxy", ar: "مجرة", en: "Galaxy" },
  { key: "frame-lime", ar: "إطار ليموني", en: "Lime frame" },
  { key: "frame-gold", ar: "إطار ذهبي", en: "Gold frame" },
  { key: "frame-pink", ar: "إطار وردي", en: "Pink frame" },
  { key: "frame-cyan", ar: "إطار سماوي", en: "Cyan frame" },
  { key: "frame-violet", ar: "إطار بنفسجي", en: "Violet frame" },
  { key: "frame-red", ar: "إطار أحمر", en: "Red frame" },
  { key: "frame-rainbow", ar: "إطار قوس قزح", en: "Rainbow frame" },
  { key: "frame-crystal", ar: "إطار كريستال", en: "Crystal frame" },
  { key: "frame-fire", ar: "إطار ناري", en: "Fire frame" },
  { key: "frame-ice", ar: "إطار جليدي", en: "Ice frame" },
  { key: "frame-rose", ar: "إطار ورد", en: "Rose frame" },
  { key: "frame-star", ar: "إطار نجوم", en: "Star frame" },
  { key: "frame-heart", ar: "إطار قلوب", en: "Heart frame" },
  { key: "frame-royal", ar: "إطار ملكي", en: "Royal frame" },
  { key: "frame-neon", ar: "إطار نيون", en: "Neon frame" },
  { key: "frame-sakura", ar: "إطار ساكورا", en: "Sakura frame" },
];
export const GIFTBAR_DESIGNS: CardDesign[] = [
  { key: "curtain", ar: "ستارة المسرح", en: "Stage curtain" },
  { key: "wheel", ar: "الدولاب", en: "Wheel" },
  { key: "cards", ar: "أوراق اللعب", en: "Playing cards" },
  { key: "galaxy", ar: "مدار المجرة", en: "Galaxy orbit" },
  { key: "ticker", ar: "شريط الأخبار", en: "News ticker" },
];
export const LIKES_DESIGNS: CardDesign[] = [
  { key: "pink", ar: "وردي", en: "Pink" },
  { key: "red", ar: "أحمر", en: "Red" },
  { key: "gold", ar: "ذهبي", en: "Golden" },
  { key: "cyan", ar: "سماوي", en: "Cyan" },
  { key: "violet", ar: "بنفسجي", en: "Violet" },
  { key: "rainbow", ar: "قوس قزح", en: "Rainbow" },
  { key: "lime", ar: "ليموني", en: "Lime" },
  { key: "blue", ar: "أزرق", en: "Blue" },
  { key: "green", ar: "أخضر", en: "Green" },
  { key: "orange", ar: "برتقالي", en: "Orange" },
  { key: "white", ar: "أبيض", en: "White" },
  { key: "teal", ar: "فيروزي", en: "Teal" },
  { key: "icon-heart", ar: "إطار قلب", en: "Heart frame" },
  { key: "icon-star", ar: "إطار نجمة", en: "Star frame" },
  { key: "icon-crown", ar: "إطار تاج", en: "Crown frame" },
  { key: "icon-fire", ar: "إطار نار", en: "Fire frame" },
  { key: "icon-gem", ar: "إطار جوهرة", en: "Gem frame" },
  { key: "icon-rose", ar: "إطار وردة", en: "Rose frame" },
  { key: "icon-neon", ar: "إطار نيون", en: "Neon frame" },
  { key: "icon-gold", ar: "إطار ذهبي", en: "Gold frame" },
];
export const COINJAR_DESIGNS: CardDesign[] = [
  { key: "glassvase", ar: "المزهرية الزجاجية", en: "Glass vase" },
  { key: "royal", ar: "المطربان الملكي", en: "Royal jar" },
  { key: "sky", ar: "الكريستال السماوي", en: "Sky crystal" },
  { key: "vault", ar: "الخزنة الملكية", en: "Royal vault" },
  { key: "classic", ar: "المزهرية الكلاسيكية", en: "Classic vase" },
  { key: "sakura", ar: "مطربان الساكورا", en: "Sakura jar" },
];

const FW_COLORS = ["#f472b6", "#facc15", "#22d3ee", "#a78bfa", "#4ade80", "#fb7185"];
const FW_GLYPHS: Record<string, string> = {
  classic: "✦", hearts: "♥", stars: "★", rings: "◎", sparks: "✧",
  double: "✺", fan: "❋", rose: "🌹", paws: "🐾", crystal: "◆",
};

export function FireworksDesign({ lang, variant }: { lang: "ar" | "en"; variant?: string }) {
  const glyph = FW_GLYPHS[variant ?? "classic"] ?? "✦";
  const bursts = variant === "double" ? [30, 70] : [50];
  return (
    <div className="relative h-[320px] w-full max-w-[520px]" dir={lang === "ar" ? "rtl" : "ltr"} aria-label={lang === "ar" ? "المفرقعات النارية" : "Fireworks"}>
      {bursts.map((cx, bi) => (
        <div key={bi} aria-hidden="true" className="absolute top-[46%]" style={{ left: `${cx}%` }}>
          {Array.from({ length: 26 }, (_, i) => {
            const angle = (i / 26) * Math.PI * 2;
            const dist = 74 + ((i * 37) % 66);
            const color = FW_COLORS[(i + bi * 3) % FW_COLORS.length]!;
            return (
              <span key={i} className="fw-particle absolute leading-none"
                style={{
                  fontSize: 15 + ((i * 13) % 17), color, textShadow: `0 0 14px ${color}`,
                  ["--dx" as string]: `${Math.cos(angle) * dist}px`,
                  ["--dy" as string]: `${Math.sin(angle) * dist - 26}px`,
                  ["--dur" as string]: `${2 + ((i * 7) % 12) / 10}s`,
                  animationDelay: `${((i * 11) % 20) / 10}s`,
                }}>{glyph}</span>
            );
          })}
          <span className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-pink-300/80 p-1" style={{ boxShadow: "0 0 26px rgba(244,114,182,0.65)" }}>
            <Avatar size={54} ring="#f9a8d4" />
          </span>
        </div>
      ))}
      <p className="absolute inset-x-0 bottom-1 text-center text-[17px] font-black text-white" style={{ textShadow: "0 0 22px rgba(244,114,182,0.9)" }}>
        {lang === "ar" ? "المفرقعات النارية 🎆" : "Fireworks 🎆"}
      </p>
    </div>
  );
}

export function GiftBarDesign({ lang, variant, name, demo }: { lang: "ar" | "en"; variant?: string; name: string; demo: boolean }) {
  const ar = lang === "ar";
  const display = demo ? "Test User" : name || "Test User";
  const themes: Record<string, string> = {
    curtain: "from-red-900 via-red-700 to-red-900 border-amber-300/60",
    wheel: "from-violet-900 via-purple-700 to-violet-900 border-violet-300/60",
    cards: "from-emerald-900 via-emerald-700 to-emerald-900 border-emerald-300/60",
    galaxy: "from-indigo-950 via-indigo-800 to-indigo-950 border-cyan-300/60",
    ticker: "from-neutral-900 via-neutral-800 to-neutral-900 border-[#bfff3c]/60",
  };
  const gifts = ["🎁", "🌹", "👑", "💎", "🚀", "🦁", "🎂", "💐"];
  const row = [...gifts, ...gifts];
  return (
    <div className="widget-rise w-full max-w-[540px]" dir={ar ? "rtl" : "ltr"}>
      <div className={`overflow-hidden rounded-2xl border-2 bg-gradient-to-l shadow-[0_20px_46px_rgba(0,0,0,0.55)] ${themes[variant ?? "curtain"] ?? themes.curtain}`}>
        <div className="flex items-center gap-3 px-4 pt-3.5">
          <Avatar size={46} ring="#fde68a" />
          <p className="text-[16px] font-black text-white">{display}</p>
          <span className="ms-auto rounded-full bg-black/45 px-3 py-1 text-[12px] font-black text-amber-200">{ar ? "شريط الهدايا" : "Gift bar"}</span>
        </div>
        <div className="relative overflow-hidden py-3.5" dir="ltr">
          <div className="marquee-x flex w-max gap-5 px-3">
            {row.map((g, i) => (
              <span key={i} aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-xl bg-black/40 text-[24px] shadow-inner">{g}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LikesColumnDesign({ lang, variant }: { lang: "ar" | "en"; variant?: string }) {
  const palette = HEART_STYLES.find((x) => x.key === variant)?.colors ?? HEART_COLORS;
  return (
    <div className="flex flex-col items-center" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="relative h-[330px] w-[104px] overflow-hidden rounded-full border-2 bg-black/35 backdrop-blur-sm"
        style={{ borderColor: `${palette[1 % palette.length]}99`, boxShadow: `0 0 36px ${palette[1 % palette.length]}55, inset 0 0 30px ${palette[1 % palette.length]}33` }}>
        {Array.from({ length: 14 }, (_, i) => {
          const seed = (i * 97) % 100;
          return (
            <span key={i} aria-hidden="true" className="heart-particle absolute bottom-2 leading-none"
              style={{ left: `${12 + (seed % 58)}%`, ["--sway" as string]: `${(seed % 2 ? 1 : -1) * 12}px`, ["--dur" as string]: `${3 + (seed % 18) / 10}s`, animationDelay: `-${(seed % 30) / 10}s` }}>
              <GlossyHeart size={22 + (seed % 22)} color={palette[i % palette.length]!} id={`lc-${variant ?? "pink"}-${i}`} />
            </span>
          );
        })}
      </div>
      <p className="mt-3 text-[16px] font-black text-white" style={{ textShadow: `0 0 20px ${palette[1 % palette.length]}` }}>
        {lang === "ar" ? "عمود اللايكات ♥" : "Likes column ♥"}
      </p>
    </div>
  );
}

export function CoinJarDesign({ lang, variant, points, demo }: { lang: "ar" | "en"; variant?: string; points: number; demo: boolean }) {
  const ar = lang === "ar";
  const [reset, setReset] = useState(0);
  const total = demo ? 2480 : points;
  const fill = Math.min(88, 18 + (total % 70));
  const accents: Record<string, string> = {
    glassvase: "#67e8f9", royal: "#fbbf24", sky: "#38bdf8", vault: "#f59e0b", classic: "#a78bfa", sakura: "#f9a8d4",
  };
  const accent = accents[variant ?? "glassvase"] ?? "#67e8f9";
  return (
    <div className="flex flex-col items-center" dir={ar ? "rtl" : "ltr"}>
      <div className="relative" key={reset}>
        <span aria-hidden="true" className="coin-drop absolute -top-9 left-1/2 z-10 -translate-x-1/2 text-[30px]">🪙</span>
        <svg width="210" height="250" viewBox="0 0 210 250" aria-hidden="true" style={{ filter: `drop-shadow(0 0 30px ${accent}66)` }}>
          <defs>
            <linearGradient id="jar-glass" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
            </linearGradient>
            <clipPath id="jar-clip"><path d="M62 34 h86 v18 c34 16 44 44 44 84 c0 62 -34 96 -87 96 c-53 0 -87 -34 -87 -96 c0 -40 10 -68 44 -84 z" /></clipPath>
          </defs>
          <g clipPath="url(#jar-clip)">
            <rect x="10" y={232 - fill * 1.9} width="190" height="220" fill="#f59e0b" opacity="0.85" />
            {Array.from({ length: 26 }, (_, i) => (
              <circle key={i} cx={34 + ((i * 53) % 142)} cy={222 - ((i * 29) % Math.max(24, fill * 1.7))} r={11 + (i % 4) * 2.4} fill="#fbbf24" stroke="#b45309" strokeWidth="2.4" />
            ))}
            <rect x="10" y="10" width="190" height="240" fill="url(#jar-glass)" />
          </g>
          <path d="M62 34 h86 v18 c34 16 44 44 44 84 c0 62 -34 96 -87 96 c-53 0 -87 -34 -87 -96 c0 -40 10 -68 44 -84 z" fill="none" stroke={accent} strokeWidth="4" />
          <rect x="54" y="18" width="102" height="18" rx="8" fill={accent} opacity="0.9" />
        </svg>
      </div>
      <p className="mt-2 text-[19px] font-black text-white" style={{ textShadow: `0 0 22px ${accent}` }}>
        {ar ? "جرة العملات" : "Coin jar"} · <span dir="ltr">{total.toLocaleString()}</span>
      </p>
      <button type="button" onClick={() => setReset((n) => n + 1)}
        className="mt-2.5 rounded-full border border-white/25 bg-white/10 px-5 py-1.5 text-[13px] font-black text-white transition hover:bg-white/20">
        {ar ? "إعادة تعيين" : "Reset"}
      </button>
    </div>
  );
}

export function SupporterTreeBanner({ lang, supporters, onSettings, treeSettings, onTreeChange, link, copied, onCopy }: {
  lang: "ar" | "en"; supporters: Supporter[];
  onSettings?: () => void; treeSettings?: CardSettings;
  onTreeChange?: (values: CardSettings) => void;
  link?: string; copied?: boolean; onCopy?: () => void;
}) {
  const goal = typeof treeSettings?.goal === "number" ? treeSettings.goal : 10000;
  const current = typeof treeSettings?.current === "number" ? treeSettings.current : supporters.reduce((a, x) => a + x.points, 0);
  const pct = Math.min(100, Math.round((current / Math.max(1, goal)) * 100));
  const treeColors: Record<string, string> = { green: "#4ade80", cherry: "#f9a8d4", autumn: "#fb923c", snow: "#e0f2fe", olive: "#a3b18a", palm: "#2dd4bf" };
  const leaf = treeColors[String(treeSettings?.treeType ?? "green")] ?? "#4ade80";
  const setTree = (patch: CardSettings) => onTreeChange?.({ ...(treeSettings ?? {}), ...patch });
  const ar = lang === "ar";
  const names = supporters.length > 0 ? supporters.slice(0, 7) : [];
  return (
    <section className="relative overflow-hidden rounded-[22px] border border-emerald-300/25 bg-[radial-gradient(70%_120%_at_50%_0%,#123524,#08130d_78%)] px-5 py-6" dir={ar ? "rtl" : "ltr"}>
      <span className="absolute top-3 end-3 rounded-full bg-[#bfff3c] px-3 py-1 text-[12px] font-black text-black">{ar ? "جديد" : "New"}</span>
      <div className="flex flex-col items-center text-center">
        <div aria-hidden="true" className="relative flex h-36 w-56 items-end justify-center">
          <span className="absolute bottom-0 h-16 w-3 rounded bg-gradient-to-t from-amber-900 to-amber-700" />
          <span className="absolute bottom-12 h-28 w-28 rounded-full blur-md" style={{ background: `${leaf}40` }} />
          {(names.length > 0 ? names : [null, null, null, null, null, null, null]).map((s, i) => {
            const pos = [[50, 6], [26, 22], [74, 22], [14, 48], [86, 48], [36, 52], [64, 52]][i]!;
            return (
              <span key={i} className="absolute -translate-x-1/2" style={{ left: `${pos[0]}%`, top: `${pos[1]}%` }} title={s?.name ?? ""}>
                <Avatar size={i === 0 ? 52 : 40} ring={leaf} />
              </span>
            );
          })}
          <span aria-hidden="true" className="sparkle-twinkle absolute top-0 start-8 text-emerald-200">✦</span>
          <span aria-hidden="true" className="sparkle-twinkle absolute top-4 end-8 text-lime-200" style={{ animationDelay: "0.8s" }}>✦</span>
        </div>
        <h2 className="mt-2 text-[22px] font-black text-white">🌳 {ar ? "شجرة الداعمين" : "Supporters tree"}</h2>
        <p className="mt-1 max-w-xl text-[14px] leading-relaxed text-emerald-100/80">
          {names.length > 0
            ? (ar ? "أعلى داعمينك بيكبروا على الشجرة مع كل هدية." : "Your top supporters grow on the tree with every gift.")
            : (ar ? "أعلى داعمينك بيظهروا على الشجرة بس توصل أول أحداث دعم حقيقية." : "Your top supporters will appear on the tree once real support events arrive.")}
        </p>
        {treeSettings?.showBar !== false && (
          <div className="mt-4 w-full max-w-md">
            <div className="h-3 overflow-hidden rounded-full bg-black/50" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={ar ? "تقدم الشجرة" : "Tree progress"}>
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${leaf}, #bfff3c)` }} />
            </div>
            {treeSettings?.showNumbers !== false && (
              <p className="mt-1.5 text-[13px] font-bold text-emerald-100/90" dir="ltr">{current.toLocaleString()} / {goal.toLocaleString()} · {pct}%</p>
            )}
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {[1000, 5000, 10000, 30000, 100000].map((g) => (
            <button key={g} type="button" onClick={() => setTree({ goal: g })}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-black transition ${goal === g ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
              {g.toLocaleString()}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {[
            { label: ar ? "تجربة هدية صغيرة" : "Test small gift", add: 100 },
            { label: ar ? "تجربة هدية متوسطة" : "Test medium gift", add: 1000 },
            { label: ar ? "تجربة هدية كبيرة" : "Test big gift", add: 5000 },
          ].map((b) => (
            <button key={b.label} type="button" onClick={() => setTree({ current: Math.min(goal, current + b.add) })}
              className="rounded-xl bg-white/10 px-3.5 py-2 text-[13px] font-bold text-white transition hover:bg-white/20">
              🎁 {b.label}
            </button>
          ))}
          <button type="button" onClick={() => setTree({ current: goal })}
            className="rounded-xl bg-emerald-400 px-3.5 py-2 text-[13px] font-black text-black transition hover:brightness-110">
            {ar ? "أكمل الشجرة" : "Complete the tree"}
          </button>
          <button type="button" onClick={() => setTree({ current: 0 })}
            className="rounded-xl border border-white/25 px-3.5 py-2 text-[13px] font-bold text-white transition hover:bg-white/10">
            {ar ? "ابدأ من جديد" : "Start over"}
          </button>
          {onSettings && (
            <button type="button" onClick={onSettings}
              className="rounded-xl bg-[#bfff3c] px-4 py-2 text-[13px] font-black text-black transition hover:brightness-110">
              ⚙ {ar ? "إعدادات الشجرة" : "Tree settings"}
            </button>
          )}
        </div>
        {link && (
          <div className="mt-4 flex w-full max-w-md items-center gap-2" dir="ltr">
            <input readOnly value={link} aria-label={ar ? "رابط OBS لشجرة الداعمين" : "Supporters tree OBS link"}
              className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/50 px-3 py-2.5 text-left text-[12px] text-emerald-100" />
            <button type="button" onClick={onCopy}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-[13px] font-black transition ${copied ? "bg-emerald-400 text-black" : "bg-yellow-400 text-black hover:brightness-110"}`}>
              {copied ? (ar ? "اننسخ ✓" : "Copied ✓") : (ar ? "نسخ الرابط" : "Copy link")}
            </button>
          </div>
        )}
        <p className="mt-3 text-[12px] text-emerald-100/70">
          {ar ? "حط رابط OBS كمصدر متصفح، والمقاس 1920×1080 للعرضي أو 1080×1920 للطولي." : "Add the OBS link as a browser source; size 1920×1080 landscape or 1080×1920 portrait."}
        </p>
      </div>
    </section>
  );
}

export const FOUNTAIN_DESIGNS: CardDesign[] = [
  { key: "pink", ar: "وردي", en: "Pink" },
  { key: "red", ar: "أحمر", en: "Red" },
  { key: "purple", ar: "أرجواني", en: "Purple" },
  { key: "gold", ar: "ذهبي", en: "Golden" },
  { key: "blue", ar: "أزرق", en: "Blue" },
  { key: "green", ar: "أخضر", en: "Green" },
  { key: "white", ar: "أبيض", en: "White" },
  { key: "rainbow", ar: "قوس قزح", en: "Rainbow" },
  { key: "shape-star", ar: "شكل نجمة", en: "Star shape" },
  { key: "shape-rose", ar: "شكل وردة", en: "Rose shape" },
  { key: "shape-diamond", ar: "شكل ماسة", en: "Diamond shape" },
  { key: "shape-butterfly", ar: "شكل فراشة", en: "Butterfly shape" },
  { key: "shape-bubble", ar: "شكل فقاعة", en: "Bubble shape" },
  { key: "shape-coin", ar: "شكل عملة", en: "Coin shape" },
];
export const TOPGIFTWEEK_DESIGNS: CardDesign[] = [
  { key: "goldlights", ar: "أضواء الذهب", en: "Golden lights" },
  { key: "legend", ar: "بطاقة الأسطورة", en: "Legend card" },
  { key: "medal", ar: "الميدالية الذهبية", en: "Golden medal" },
  { key: "treasure", ar: "صندوق الكنز", en: "Treasure chest" },
];
export const LASTGIFT_DESIGNS: CardDesign[] = [
  { key: "giftbeam", ar: "شعاع الهدية", en: "Gift beam" },
  { key: "legend", ar: "بطاقة الأسطورة", en: "Legend card" },
  { key: "medal", ar: "الميدالية الذهبية", en: "Golden medal" },
  { key: "treasure", ar: "صندوق الكنز", en: "Treasure chest" },
];
