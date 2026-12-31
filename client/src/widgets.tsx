import type { ReactNode } from "react";
import kingImg from "./assets/king";

/* Interaction-link widgets (all artwork drawn in code, original to Tik Fynum). */

export type WidgetKey =
  | "podium" | "top3" | "goldhall" | "giftcounter" | "frame" | "waiting" | "hearts"
  | "goalbar" | "chatbox" | "follower" | "viewers" | "socialbadge" | "wheel" | "fountains";

export type WidgetTab = { key: WidgetKey | "all"; ar: string; en: string };

export const WIDGET_GROUP_1: WidgetTab[] = [
  { key: "all", ar: "الكل", en: "All" },
  { key: "podium", ar: "لوحة الشرف", en: "Honor board" },
  { key: "top3", ar: "نجوم اللايف", en: "Live stars" },
  { key: "goldhall", ar: "قاعة الذهب", en: "Golden hall" },
  { key: "giftcounter", ar: "عدّاد الهدايا", en: "Gift counter" },
  { key: "frame", ar: "إطار البث", en: "Stream frame" },
  { key: "waiting", ar: "شاشة الانتظار", en: "Waiting screen" },
  { key: "hearts", ar: "فوهة القلوب", en: "Hearts crater" },
];

export const WIDGET_GROUP_2: WidgetTab[] = [
  { key: "all", ar: "الكل", en: "All" },
  { key: "goalbar", ar: "هدف البث", en: "Stream goal" },
  { key: "chatbox", ar: "دردشة البث", en: "Stream chat" },
  { key: "follower", ar: "أحدث متابع", en: "Latest follower" },
  { key: "viewers", ar: "عدّاد المشاهدين", en: "Viewer counter" },
  { key: "socialbadge", ar: "شارة السوشل", en: "Social badge" },
  { key: "wheel", ar: "عجلة الحظ", en: "Lucky wheel" },
  { key: "fountains", ar: "النوافير", en: "Fountains" },
];

export const HEART_STYLES: { key: string; ar: string; en: string; colors: string[] }[] = [
  { key: "pink", ar: "وردي", en: "Pink", colors: ["#f9a8d4", "#f472b6", "#ec4899", "#fbcfe8", "#fda4af"] },
  { key: "red", ar: "أحمر", en: "Red", colors: ["#ef4444", "#dc2626", "#f87171", "#b91c1c", "#fca5a5"] },
  { key: "gold", ar: "ذهبي", en: "Gold", colors: ["#fbbf24", "#f59e0b", "#fde68a", "#facc15", "#d97706"] },
  { key: "rainbow", ar: "قوس قزح", en: "Rainbow", colors: ["#fb7185", "#facc15", "#4ade80", "#22d3ee", "#a78bfa", "#f472b6"] },
];

export const FOUNTAIN_STYLES: { key: string; ar: string; en: string; colors: string[] }[] = [
  { key: "cyan", ar: "سماوي", en: "Cyan", colors: ["#22d3ee", "#38bdf8", "#67e8f9", "#0ea5e9"] },
  { key: "violet", ar: "بنفسجي", en: "Violet", colors: ["#a78bfa", "#8b5cf6", "#c4b5fd", "#e879f9"] },
  { key: "gold", ar: "ذهبي", en: "Gold", colors: ["#fbbf24", "#f59e0b", "#fde68a", "#facc15"] },
  { key: "multi", ar: "متعدد", en: "Multi", colors: ["#22d3ee", "#38bdf8", "#a78bfa", "#f472b6", "#bfff3c", "#facc15"] },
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
  hearts: { ar: "فوهة القلوب", en: "Hearts crater" },
  fountains: { ar: "نوافير الضوء", en: "Light fountains" },
};

export type Supporter = { name: string; points: number };

/** Real supporters from the account's saved stream events (label = viewer/event, count = points). */
export function supportersFromEvents(events: { label: string }[]): Supporter[] {
  const counts = new Map<string, number>();
  for (const e of events) {
    const name = e.label.trim();
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, points]) => ({ name, points }))
    .sort((a, b) => b.points - a.points)
    .slice(0, 4);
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

export function HeartsCrater({ lang, likes, demo, variant }: { lang: "ar" | "en"; likes: number; demo: boolean; variant?: string }) {
  const palette = HEART_STYLES.find((x) => x.key === variant)?.colors ?? HEART_COLORS;
  const main = palette[1 % palette.length]!;
  const hearts = Array.from({ length: 26 }, (_, i) => {
    const seed = (i * 137) % 100;
    return {
      left: 8 + ((i * 29) % 84),
      size: 22 + (seed % 34),
      color: palette[i % palette.length]!,
      delay: (seed % 40) / 10,
      dur: 3.6 + (seed % 24) / 10,
      sway: (seed % 2 === 0 ? 1 : -1) * (18 + (seed % 38)),
    };
  });
  const sparkles = Array.from({ length: 16 }, (_, i) => ({
    left: 4 + ((i * 41) % 92),
    top: 6 + ((i * 53) % 62),
    size: 10 + ((i * 17) % 14),
    delay: (i % 8) * 0.35,
    color: palette[i % palette.length]!,
  }));
  return (
    <div className="relative h-[420px] w-full max-w-[680px] overflow-hidden rounded-[24px] sm:h-[500px]" dir={lang === "ar" ? "rtl" : "ltr"}
      style={{ background: `radial-gradient(75% 62% at 50% 92%, ${main}40, transparent 68%), radial-gradient(55% 45% at 82% 8%, ${palette[0]}2e, transparent 70%), radial-gradient(45% 40% at 12% 22%, ${palette[palette.length - 1]}26, transparent 70%), linear-gradient(180deg,#0d0714,#070409 70%)` }}>
      {sparkles.map((sp, i) => (
        <span key={i} aria-hidden="true" className="sparkle-twinkle absolute leading-none"
          style={{ left: `${sp.left}%`, top: `${sp.top}%`, fontSize: sp.size, color: sp.color, textShadow: `0 0 12px ${sp.color}`, animationDelay: `${sp.delay}s` }}>✦</span>
      ))}
      {hearts.map((h, i) => (
        <span key={i} aria-hidden="true" className="heart-particle absolute bottom-16 leading-none"
          style={{ left: `${h.left}%`, ["--sway" as string]: `${h.sway}px`, ["--dur" as string]: `${h.dur}s`, animationDelay: `-${h.delay}s` }}>
          <span className="heart-pulse block" style={{ animationDelay: `${(i % 6) * 0.35}s` }}>
            <GlossyHeart size={h.size} color={h.color} id={`hg-${variant ?? "pink"}-${i}`} />
          </span>
        </span>
      ))}
      <div className="absolute inset-x-0 bottom-24 flex flex-col items-center">
        <p className="text-[32px] font-black text-white sm:text-[40px]" style={{ textShadow: `0 4px 26px ${main}, 0 0 44px ${main}88` }}>
          {lang === "ar" ? "فوهة القلوب" : "Hearts crater"}
        </p>
        <p className="mt-2.5 flex items-center gap-2 rounded-full border bg-black/55 px-5 py-1.5 text-[16px] font-black backdrop-blur-sm"
          style={{ borderColor: `${main}88`, color: palette[0], boxShadow: `0 0 24px ${main}55` }}>
          <span aria-hidden="true">♥</span>
          <span dir="ltr">{(demo ? 12540 : likes).toLocaleString()}</span>
          <span className="text-[13px] font-semibold text-white/85">{lang === "ar" ? "نقطة تفاعل" : "interaction points"}</span>
        </p>
      </div>
      {[0, 1, 2].map((r) => (
        <span key={r} aria-hidden="true" className="ring-expand absolute bottom-9 left-1/2 h-12 w-[62%] rounded-[100%] border-2"
          style={{ borderColor: `${main}aa`, boxShadow: `0 0 26px ${main}66, inset 0 0 26px ${main}44`, animationDelay: `${r * 0.95}s` }} />
      ))}
      <div aria-hidden="true" className="absolute bottom-0 left-1/2 w-[78%] max-w-[480px] -translate-x-1/2">
        <svg viewBox="0 0 480 96" className="w-full" aria-hidden="true">
          <defs>
            <linearGradient id="crater-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde68a" /><stop offset="45%" stopColor="#f59e0b" /><stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <radialGradient id="crater-lava" cx="50%" cy="42%" r="65%">
              <stop offset="0%" stopColor="#ffffff" /><stop offset="35%" stopColor={palette[0]} /><stop offset="75%" stopColor={main} /><stop offset="100%" stopColor="#000000" stopOpacity="0.4" />
            </radialGradient>
          </defs>
          <polygon points="52,96 78,38 104,96" fill="#e0f2fe" opacity="0.85" />
          <polygon points="376,96 402,34 428,96" fill="#e0f2fe" opacity="0.85" />
          <polygon points="88,96 104,56 122,96" fill="#bae6fd" opacity="0.7" />
          <polygon points="358,96 376,52 394,96" fill="#bae6fd" opacity="0.7" />
          <path d="M30 96 L92 34 Q240 8 388 34 L450 96 Z" fill="#1a0f1e" stroke="url(#crater-gold)" strokeWidth="4" />
          <ellipse cx="240" cy="38" rx="150" ry="24" fill="url(#crater-lava)" stroke="url(#crater-gold)" strokeWidth="5" />
          <ellipse cx="240" cy="36" rx="104" ry="15" fill="#ffffff" opacity="0.35" />
        </svg>
      </div>
    </div>
  );
}

const FOUNTAIN_COLORS = ["#22d3ee", "#38bdf8", "#a78bfa", "#f472b6", "#bfff3c", "#facc15"];

export function LightFountains({ lang, variant }: { lang: "ar" | "en"; variant?: string }) {
  const palette = FOUNTAIN_STYLES.find((x) => x.key === variant)?.colors ?? FOUNTAIN_COLORS;
  const main = palette[0]!;
  const jets = [
    { left: 22, peak: -310, color: palette[0]! },
    { left: 50, peak: -395, color: palette[1 % palette.length]! },
    { left: 78, peak: -310, color: palette[2 % palette.length]! },
  ];
  return (
    <div className="relative h-[420px] w-full max-w-[680px] overflow-hidden rounded-[24px] sm:h-[500px]" dir={lang === "ar" ? "rtl" : "ltr"}
      style={{ background: `radial-gradient(75% 60% at 50% 96%, ${main}3d, transparent 68%), radial-gradient(50% 42% at 85% 6%, ${palette[1 % palette.length]}2b, transparent 70%), radial-gradient(45% 40% at 10% 18%, ${palette[palette.length - 1]}24, transparent 70%), linear-gradient(180deg,#050b16,#04060c 72%)` }}>
      <svg aria-hidden="true" className="absolute inset-x-0 bottom-16 h-[380px] w-full" viewBox="0 0 680 380" preserveAspectRatio="none">
        {jets.map((jet, ji) => {
          const cx = (jet.left / 100) * 680;
          const top = 380 + jet.peak + 40;
          return (
            <g key={ji}>
              <path d={`M ${cx - 118} 380 Q ${cx} ${top - 60} ${cx + 118} 380`} fill="none" stroke={jet.color} strokeWidth="2.4" strokeDasharray="7 9" opacity="0.55" className="arc-flow" />
              <path d={`M ${cx - 74} 380 Q ${cx} ${top - 26} ${cx + 74} 380`} fill="none" stroke={jet.color} strokeWidth="1.8" strokeDasharray="5 8" opacity="0.4" className="arc-flow" />
            </g>
          );
        })}
      </svg>
      {jets.map((jet, ji) => (
        <div key={ji} aria-hidden="true" className="absolute bottom-16" style={{ left: `${jet.left}%` }}>
          <span className="absolute bottom-0 left-1/2 w-12 -translate-x-1/2 rounded-full blur-lg"
            style={{ height: Math.abs(jet.peak) * 0.94, background: `linear-gradient(to top, ${jet.color}66, ${jet.color}1f 55%, transparent)` }} />
          {Array.from({ length: 38 }, (_, i) => {
            const seed = (i * 173 + ji * 61) % 100;
            const dx = (seed - 50) * 1.7;
            const c = palette[(i + ji * 2) % palette.length]!;
            const sz = 6 + (seed % 8);
            return (
              <span key={i} className="fountain-drop absolute bottom-0 rounded-full"
                style={{
                  width: sz, height: sz * 1.25,
                  background: `radial-gradient(circle at 32% 26%, #ffffff 0%, ${c} 42%, ${c}55 78%, transparent 100%)`,
                  boxShadow: `0 0 14px ${c}, 0 0 28px ${jet.color}77`,
                  ["--dx" as string]: `${dx}px`,
                  ["--peak" as string]: `${jet.peak + (seed % 46)}px`,
                  ["--dur" as string]: `${2.2 + (seed % 16) / 10}s`,
                  animationDelay: `-${(seed % 30) / 10}s`,
                }} />
            );
          })}
        </div>
      ))}
      <p className="absolute inset-x-0 top-7 text-center text-[32px] font-black text-white sm:text-[40px]"
        style={{ textShadow: `0 4px 28px ${main}, 0 0 48px ${main}88` }}>
        {lang === "ar" ? "نوافير الضوء" : "Light fountains"}
      </p>
      {[0, 1, 2].map((r) => (
        <span key={r} aria-hidden="true" className="ripple-ring absolute bottom-9 left-1/2 h-10 w-[74%] rounded-[100%] border-2"
          style={{ borderColor: `${main}99`, boxShadow: `0 0 24px ${main}55`, animationDelay: `${r * 1.05}s` }} />
      ))}
      <div aria-hidden="true" className="absolute bottom-0 left-1/2 w-[88%] max-w-[560px] -translate-x-1/2">
        <svg viewBox="0 0 560 92" className="w-full" aria-hidden="true">
          <defs>
            <linearGradient id="basin-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde68a" /><stop offset="45%" stopColor="#f59e0b" /><stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <radialGradient id="basin-water" cx="50%" cy="40%" r="68%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="38%" stopColor={palette[0]} />
              <stop offset="78%" stopColor={palette[1 % palette.length]} />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          <path d="M16 92 L64 34 Q280 8 496 34 L544 92 Z" fill="#0a1220" stroke="url(#basin-gold)" strokeWidth="4" />
          <ellipse cx="280" cy="36" rx="218" ry="27" fill="url(#basin-water)" stroke="url(#basin-gold)" strokeWidth="5" />
          <ellipse cx="280" cy="34" rx="150" ry="17" fill="#ffffff" opacity="0.28" />
          {[150, 280, 410].map((x) => (
            <rect key={x} x={x - 5} y="44" width="10" height="40" rx="5" fill={main} opacity="0.35" />
          ))}
        </svg>
      </div>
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
          <HeartsCrater lang={lang} likes={rows.reduce((sum, r) => sum + r.points, 0)} demo={demo} variant={variant} />
          {demo && (
            <span className="mt-1 rounded-full bg-[#bfff3c]/15 px-3 py-0.5 text-[11px] font-bold text-[#bfff3c]">
              {ar ? "معاينة تجريبية" : "Demo preview"}
            </span>
          )}
        </div>
      );
    case "fountains":
      return (
        <div key={replayKey} className="widget-rise relative flex w-full flex-col items-center">
          <LightFountains lang={lang} variant={variant} />
          {demo && (
            <span className="mt-1 rounded-full bg-[#bfff3c]/15 px-3 py-0.5 text-[11px] font-bold text-[#bfff3c]">
              {ar ? "معاينة تجريبية" : "Demo preview"}
            </span>
          )}
        </div>
      );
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
