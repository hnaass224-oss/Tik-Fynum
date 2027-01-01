import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChromaEditor } from "./chroma";
import royalCrownFrame from "./assets/royal-crown-frame";

// Extra dashboard sections (Tik Fynum originals). Layouts follow the
// reference structure the owner asked for, in Tik Fynum's own identity,
// names and artwork. Every setting persists per account through the
// dashboard toolTexts JSON store; every OBS link is real and free.

export type CreatorRow = { name: string; at: number; tiktok: string; kick: string; events: number; isMe: boolean };

export type ExtraProps = {
  id: string;
  lang: "ar" | "en";
  get: (key: string) => string;
  set: (key: string, value: string) => void;
  supporters: { name: string; points: number; avatarUrl?: string }[];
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
const navyCard = "rounded-[22px] border border-cyan-200/10 bg-[#0a1322] p-5 shadow-[0_18px_44px_-18px_rgba(0,0,0,.8)]";

function H({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h1 className="text-[24px] font-black sm:text-[28px]">{title}</h1>
      <p className="mt-1 text-[15px] text-[#b8b8bc]">{sub}</p>
    </div>
  );
}
// Teal banner like the reference top strip, but ours says everything is free.
function FreeBanner({ ar }: { ar: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-cyan-300/25 bg-cyan-400/[0.09] px-4 py-3">
      <span className="shrink-0 rounded-lg bg-cyan-400 px-3 py-1.5 text-[12.5px] font-black text-black">
        {ar ? "كل شيء مجاني" : "Everything free"}
      </span>
      <p className="text-[13.5px] font-bold leading-relaxed text-cyan-50">
        {ar
          ? "تصفّح الإعدادات والتصاميم وجرّب المعاينة، وشغّلها في البث وانسخ الروابط — كلها مجاناً بدون اشتراك."
          : "Browse settings and designs, try previews, run them on stream and copy links — all free, no subscription."}
      </p>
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
function GoldToggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-amber-400" : "bg-white/20"}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
    </button>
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
// طابع التصميم filter row (الكل / شبابي / أنثوي)
function StyleFilter({ ar, value, onChange }: { ar: boolean; value: string; onChange: (v: string) => void }) {
  const opts = [
    { key: "all", label: ar ? "الكل" : "All" },
    { key: "youth", label: ar ? "شبابي" : "Youth" },
    { key: "feminine", label: ar ? "أنثوي" : "Feminine" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[13.5px] font-bold text-[#9a9aa0]">{ar ? "طابع التصميم" : "Design style"}</span>
      {opts.map((o) => (
        <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => onChange(o.key)}
          className={`rounded-xl border px-4 py-2 text-[13.5px] font-black transition ${value === o.key ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-100" : "border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10"}`}>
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
function SelectIn({ label, value, options, onChange }: { label: string; value: string; options: { key: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <label className="block py-1.5">
      <span className="mb-1.5 block text-[14.5px] font-bold text-white">{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-[14px] font-bold text-white">
        {options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
      </select>
    </label>
  );
}
function SearchBox({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <input aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[15px] text-white" />
  );
}
// Reference-style link bar: [نسخ] [link........] محفوظ — with a real free link.
function LinkBar({ link, ar, copiedKey, copied, onCopy, extra }: {
  link: string | null; ar: boolean; copiedKey: string; copied: string | null;
  onCopy: (key: string, text: string) => void; extra?: React.ReactNode;
}) {
  if (!link) return null;
  const done = copied === copiedKey;
  return (
    <div className="mt-3 flex items-center gap-2">
      <button type="button" onClick={() => onCopy(copiedKey, link)} aria-label={ar ? "نسخ الرابط" : "Copy link"}
        className={`flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-4 text-[13.5px] font-black transition ${done ? "border-emerald-300/60 bg-emerald-400/20 text-emerald-100" : "border-cyan-300/40 bg-cyan-400/10 text-cyan-50 hover:bg-cyan-400/20"}`}>
        {done ? (ar ? "اننسخ ✓" : "Copied ✓") : (ar ? "نسخ" : "Copy")}
      </button>
      <input readOnly value={link} dir="ltr" aria-label={ar ? "رابط OBS" : "OBS link"}
        className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-black/50 px-3 text-left text-[12px] text-emerald-100" />
      {extra}
      <span className="hidden shrink-0 text-[12px] font-bold text-[#9a9aa0] sm:block">{ar ? "محفوظ" : "Saved"}</span>
    </div>
  );
}
function CopyRow({ link, ar, copiedKey, copied, onCopy }: {
  link: string | null; ar: boolean; copiedKey: string; copied: string | null; onCopy: (key: string, text: string) => void;
}) {
  return <LinkBar link={link} ar={ar} copiedKey={copiedKey} copied={copied} onCopy={onCopy} />;
}
function LinkRow({ props, ar }: { props: ExtraProps; ar: boolean }) {
  if (!props.overlayLink) return null;
  return (
    <div className="mt-3 flex items-center gap-2">
      <button type="button" onClick={props.onCopyOverlay} aria-label={ar ? "نسخ الرابط" : "Copy link"}
        className={`h-11 shrink-0 rounded-xl border px-4 text-[13.5px] font-black transition ${props.copied ? "border-emerald-300/60 bg-emerald-400/20 text-emerald-100" : "border-cyan-300/40 bg-cyan-400/10 text-cyan-50 hover:bg-cyan-400/20"}`}>
        {props.copied ? (ar ? "اننسخ ✓" : "Copied ✓") : (ar ? "نسخ" : "Copy")}
      </button>
      <input readOnly value={props.overlayLink} dir="ltr" aria-label={ar ? "رابط OBS" : "OBS link"}
        className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-black/50 px-3 text-left text-[12px] text-emerald-100" />
      <span className="hidden shrink-0 text-[12px] font-bold text-[#9a9aa0] sm:block">{ar ? "محفوظ" : "Saved"}</span>
    </div>
  );
}
// Prev/next design arrows with the design-name chip between them.
function DesignArrows({ ar, name, onPrev, onNext }: { ar: boolean; name: string; onPrev: () => void; onNext: () => void }) {
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <button type="button" onClick={onPrev} aria-label={ar ? "التصميم السابق" : "Previous design"}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-[18px] font-black text-white transition hover:bg-white/10">‹</button>
      <span className="rounded-lg border border-white/15 bg-black/40 px-4 py-2 text-[13px] font-black text-white">{name}</span>
      <button type="button" onClick={onNext} aria-label={ar ? "التصميم التالي" : "Next design"}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-[18px] font-black text-white transition hover:bg-white/10">›</button>
    </div>
  );
}
function Modal({ title, onClose, closeLabel, children }: { title: string; onClose: () => void; closeLabel: string; children: React.ReactNode }) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[92dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[24px] border border-white/12 bg-[#0d1420] p-5 shadow-2xl sm:rounded-[24px]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-[18px] font-black text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label={closeLabel}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10">✕</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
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
// Ornate avatar frame (our own ring designs) around an initial avatar.
const FRAME_RINGS: Record<string, { ring: string; glow: string }> = {
  skull: { ring: "conic-gradient(from 20deg,#450a0a,#ef4444,#1a0505,#b91c1c,#450a0a)", glow: "rgba(239,68,68,.55)" },
  cloud: { ring: "conic-gradient(from 0deg,#f8fafc,#bae6fd,#ffffff,#fbcfe8,#f8fafc)", glow: "rgba(186,230,253,.65)" },
  neon: { ring: "conic-gradient(from 0deg,#022c22,#34d399,#a7f3d0,#059669,#022c22)", glow: "rgba(52,211,153,.6)" },
  gold: { ring: "conic-gradient(from 30deg,#713f12,#fbbf24,#fff7cc,#d97706,#713f12)", glow: "rgba(251,191,36,.55)" },
  violet: { ring: "conic-gradient(from 0deg,#2e1065,#a855f7,#e9d5ff,#7c3aed,#2e1065)", glow: "rgba(168,85,247,.55)" },
  rose: { ring: "conic-gradient(from 0deg,#500724,#f472b6,#ffe4e6,#db2777,#500724)", glow: "rgba(244,114,182,.55)" },
  ice: { ring: "conic-gradient(from 0deg,#082f49,#38bdf8,#e0f2fe,#0284c7,#082f49)", glow: "rgba(56,189,248,.55)" },
  lime: { ring: "conic-gradient(from 0deg,#1a2e05,#bfff3c,#ecfccb,#65a30d,#1a2e05)", glow: "rgba(191,255,60,.5)" },
};
function FramedAvatar({ name, frame, size = 128, avatarUrl, effectOn = true, effectSpeed = 1, effectPower = 1 }: { name: string; frame: string; size?: number; avatarUrl?: string; effectOn?: boolean; effectSpeed?: number; effectPower?: number }) {
  if (frame === "royalcrown") {
    // Owner-supplied royal crown frame (transparent): avatar inside the ring.
    const dur = `${(3.2 / Math.max(0.2, effectSpeed)).toFixed(2)}s`;
    const sparkles = [
      { left: "8%", top: "16%", dx: "-14px", dy: "-40px", delay: "0s", glyph: "✦", color: "#fde68a" },
      { left: "84%", top: "12%", dx: "16px", dy: "-48px", delay: ".7s", glyph: "✦", color: "#fff7ed" },
      { left: "16%", top: "72%", dx: "-18px", dy: "-34px", delay: "1.3s", glyph: "♥", color: "#fb7185" },
      { left: "78%", top: "76%", dx: "14px", dy: "-52px", delay: ".4s", glyph: "♥", color: "#f43f5e" },
      { left: "48%", top: "4%", dx: "6px", dy: "-36px", delay: "1.8s", glyph: "✦", color: "#fbbf24" },
      { left: "92%", top: "46%", dx: "18px", dy: "-30px", delay: "2.2s", glyph: "✦", color: "#fde68a" },
    ];
    return (
      <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
        <span className={`relative flex items-center justify-center ${effectOn ? "royal-breathe" : ""}`}
          style={{ width: size, height: size, ["--royal-dur" as string]: dur }}>
          <span className="flex items-center justify-center overflow-hidden rounded-full bg-[radial-gradient(70%_70%_at_50%_30%,#3f3f46,#09090b)]"
            style={{ width: size * 0.62, height: size * 0.62 }}>
            {avatarUrl
              ? <img src={avatarUrl} alt={name} className="h-full w-full rounded-full object-cover" />
              : <Avatar name={name} size={Math.round(size * 0.62)} />}
          </span>
          <img src={royalCrownFrame} alt="" aria-hidden="true" draggable={false}
            className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${effectOn ? "royal-glow" : "drop-shadow-[0_0_18px_rgba(251,191,36,0.45)]"}`}
            style={{ ["--royal-dur" as string]: dur, opacity: 0.75 + effectPower * 0.25 }} />
          {effectOn && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
              <span className="royal-shine absolute inset-y-0 w-1/3 bg-[linear-gradient(100deg,transparent,rgba(255,244,214,0.55),transparent)]"
                style={{ ["--royal-dur" as string]: dur, opacity: effectPower }} />
            </span>
          )}
        </span>
        {effectOn && sparkles.slice(0, Math.max(2, Math.round(6 * effectPower))).map((sp, i) => (
          <span key={i} aria-hidden="true"
            className={`pointer-events-none absolute font-black ${sp.glyph === "♥" ? "royal-heart" : "royal-sparkle"}`}
            style={{
              left: sp.left, top: sp.top, color: sp.color, fontSize: Math.max(9, size * 0.11),
              textShadow: `0 0 10px ${sp.color}`, animationDelay: sp.delay,
              ["--royal-dur" as string]: dur, ["--dx" as string]: sp.dx, ["--dy" as string]: sp.dy,
            }}>{sp.glyph}</span>
        ))}
      </span>
    );
  }
  const f = FRAME_RINGS[frame] ?? FRAME_RINGS.lime!;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center rounded-full p-[7px]"
      style={{ width: size, height: size, background: f.ring, boxShadow: `0 0 42px ${f.glow}, inset 0 0 18px rgba(0,0,0,.5)` }}>
      <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[radial-gradient(70%_70%_at_50%_30%,#3f3f46,#09090b)]">
        {avatarUrl
          ? <img src={avatarUrl} alt={name} className="h-full w-full rounded-full object-cover" />
          : <Avatar name={name} size={size - 22} />}
      </span>
      <span aria-hidden="true" className="absolute -top-1 start-1/2 -translate-x-1/2 text-[16px] drop-shadow">✦</span>
    </span>
  );
}
// Three-place podium with glowing frames and banners (leaderboards/ranking).
export function Podium3({ names, color, frame, icon, ar, effectOn = true, effectSpeed = 1, effectPower = 1, showAvatars = true, showNumbers = true, fontSize = 15, orientation = "horizontal" }: {
  names: { name: string; points: number; avatarUrl?: string }[]; color: string; frame: string; icon: string; ar: boolean;
  effectOn?: boolean; effectSpeed?: number; effectPower?: number; showAvatars?: boolean; showNumbers?: boolean; fontSize?: number;
  orientation?: "horizontal" | "vertical";
}) {
  if (orientation === "vertical") {
    // Vertical 9:16 layout: places stacked, first on top and biggest.
    return (
      <ol className="mx-auto flex w-full max-w-[340px] flex-col items-stretch gap-2 px-2 pt-3" aria-label={ar ? "لوحة صدارة عمودية" : "Vertical leaderboard"}>
        {names.map((s, idx) => {
          const big = idx === 0;
          return (
            <li key={idx} className={`flex items-center gap-3 rounded-2xl border px-3 ${big ? "py-2.5" : "py-1.5"}`}
              style={{ borderColor: `${color}${big ? "aa" : "55"}`, background: `linear-gradient(165deg, ${color}${big ? "38" : "1f"}, rgba(0,0,0,.72))`, boxShadow: big ? `0 14px 34px -12px ${color}` : undefined }}>
              {showAvatars && (
                <FramedAvatar name={s?.name ?? "—"} avatarUrl={s?.avatarUrl} frame={frame}
                  effectOn={effectOn} effectSpeed={effectSpeed} effectPower={effectPower}
                  size={big ? (frame === "royalcrown" ? 118 : 96) : 62} />
              )}
              {showNumbers && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-[14px] font-black text-black shadow-lg"
                  style={{ background: idx === 0 ? "#fbbf24" : idx === 1 ? "#e5e7eb" : idx === 2 ? "#d97706" : "#94a3b8", borderColor: "rgba(0,0,0,.35)" }}>
                  {idx + 1}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-black text-white" style={{ fontSize: big ? fontSize + 3 : fontSize }} dir="auto">{s?.name ?? "—"}</span>
                <span className="block font-black" style={{ color, fontSize }}>{icon} {(s?.points ?? 0).toLocaleString()}</span>
              </span>
              <span className="sr-only">{ar ? `المركز ${idx + 1}` : `Rank ${idx + 1}`}</span>
            </li>
          );
        })}
      </ol>
    );
  }
  const order = [1, 0, 2];
  return (
    <div className="flex items-end justify-center gap-2 px-1 pt-4 sm:gap-5" dir="ltr">
      {order.map((idx) => {
        const s = names[idx];
        const big = idx === 0;
        return (
          <div key={idx} className="flex w-[31%] max-w-[170px] flex-col items-center text-center">
            {showAvatars && <FramedAvatar name={s?.name ?? "—"} avatarUrl={s?.avatarUrl} frame={frame} effectOn={effectOn} effectSpeed={effectSpeed} effectPower={effectPower} size={big ? (frame === "royalcrown" ? 140 : 118) : 92} />}
            {showNumbers && <span className="z-10 -mt-4 flex h-8 w-8 items-center justify-center rounded-full border-2 text-[14px] font-black text-black shadow-lg"
              style={{ background: idx === 0 ? "#fbbf24" : idx === 1 ? "#e5e7eb" : "#d97706", borderColor: "rgba(0,0,0,.35)" }}>
              {idx + 1}
            </span>}
            <div className="mt-1.5 w-full rounded-xl border px-2 py-2"
              style={{ borderColor: `${color}77`, background: `linear-gradient(165deg, ${color}30, rgba(0,0,0,.72))`, boxShadow: `0 10px 26px -12px ${color}` }}>
              <p className="truncate font-black text-white" style={{ fontSize }} dir="auto">{s?.name ?? "—"}</p>
              <p className="text-[13px] font-black" style={{ color }}>
                {icon} {(s?.points ?? 0).toLocaleString()}
              </p>
            </div>
            <span className="sr-only">{ar ? `المركز ${idx + 1}` : `Rank ${idx + 1}`}</span>
          </div>
        );
      })}
    </div>
  );
}
// Sticky save bar (حفظ / إلغاء / افتراضي + الإعدادات محفوظة).
function SaveBar({ ar, onSave, onCancel, onReset }: {
  ar: boolean; onSave: () => void; onCancel: () => void; onReset: () => void;
}) {
  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-cyan-200/15 bg-[#0a1322]/95 px-3 py-2.5 shadow-2xl backdrop-blur">
      <button type="button" onClick={onSave}
        className="h-11 rounded-xl bg-cyan-400 px-5 text-[14px] font-black text-black transition hover:brightness-110">
        {ar ? "حفظ التغييرات" : "Save changes"}
      </button>
      <button type="button" onClick={onCancel}
        className="h-11 rounded-xl border border-white/20 px-4 text-[13.5px] font-bold text-white transition hover:bg-white/10">
        {ar ? "إلغاء التغييرات" : "Discard"}
      </button>
      <button type="button" onClick={onReset}
        className="h-11 rounded-xl border border-white/20 px-4 text-[13.5px] font-bold text-white transition hover:bg-white/10">
        {ar ? "الإعدادات الافتراضية" : "Defaults"}
      </button>
      <span className="ms-auto text-[12.5px] font-bold text-emerald-300">{ar ? "الإعدادات محفوظة ✓" : "Settings saved ✓"}</span>
    </div>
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
const SCENES: { key: string; ar: string; en: string; orient: "portrait" | "landscape" | "square"; cat: string; grad: string; accent: string; colors: string[] }[] = [
  { key: "neon-night", ar: "نيون ليلي", en: "Neon night", orient: "portrait", cat: "games", grad: "linear-gradient(160deg,#0f172a,#312e81 60%,#0ea5e9)", accent: "#22d3ee", colors: ["#22d3ee", "#818cf8", "#0ea5e9"] },
  { key: "royal-gold", ar: "ذهبي ملكي", en: "Royal gold", orient: "portrait", cat: "luxury", grad: "linear-gradient(160deg,#1c1005,#92400e 60%,#f59e0b)", accent: "#fbbf24", colors: ["#fbbf24", "#f59e0b", "#fff7cc"] },
  { key: "fynum-lime", ar: "ليموني فينوم", en: "Fynum lime", orient: "portrait", cat: "games", grad: "linear-gradient(160deg,#052e16,#166534 60%,#bfff3c)", accent: "#bfff3c", colors: ["#bfff3c", "#4ade80", "#166534"] },
  { key: "soft-rose", ar: "وردي ناعم", en: "Soft rose", orient: "portrait", cat: "cute", grad: "linear-gradient(160deg,#2a0a1a,#9d174d 60%,#f472b6)", accent: "#f9a8d4", colors: ["#f472b6", "#f9a8d4", "#db2777"] },
  { key: "deep-ocean", ar: "محيط عميق", en: "Deep ocean", orient: "portrait", cat: "chat", grad: "linear-gradient(160deg,#082f49,#0369a1 60%,#22d3ee)", accent: "#38bdf8", colors: ["#38bdf8", "#0369a1", "#22d3ee"] },
  { key: "violet-crown", ar: "تاج بنفسجي", en: "Violet crown", orient: "portrait", cat: "luxury", grad: "linear-gradient(160deg,#1e1b4b,#6d28d9 60%,#c084fc)", accent: "#c084fc", colors: ["#a855f7", "#c084fc", "#6d28d9"] },
  { key: "crimson-stage", ar: "مسرح قرمزي", en: "Crimson stage", orient: "portrait", cat: "challenges", grad: "linear-gradient(160deg,#1a0505,#7f1d1d 60%,#ef4444)", accent: "#f87171", colors: ["#ef4444", "#f87171", "#7f1d1d"] },
  { key: "mint-fresh", ar: "نعناع منعش", en: "Mint fresh", orient: "portrait", cat: "cute", grad: "linear-gradient(160deg,#022c22,#0f766e 60%,#2dd4bf)", accent: "#5eead4", colors: ["#2dd4bf", "#5eead4", "#0f766e"] },
  { key: "sunset", ar: "غروب دافئ", en: "Warm sunset", orient: "landscape", cat: "seasonal", grad: "linear-gradient(120deg,#431407,#c2410c 55%,#facc15)", accent: "#fde047", colors: ["#f97316", "#facc15", "#c2410c"] },
  { key: "galaxy-wide", ar: "مجرة واسعة", en: "Wide galaxy", orient: "landscape", cat: "games", grad: "linear-gradient(120deg,#020617,#3730a3 55%,#db2777)", accent: "#f472b6", colors: ["#6366f1", "#db2777", "#38bdf8"] },
  { key: "studio-pro", ar: "استديو برو", en: "Studio pro", orient: "landscape", cat: "chat", grad: "linear-gradient(120deg,#111827,#374151 55%,#9ca3af)", accent: "#e5e7eb", colors: ["#9ca3af", "#e5e7eb", "#374151"] },
  { key: "arena", ar: "ساحة الألعاب", en: "Game arena", orient: "landscape", cat: "sport", grad: "linear-gradient(120deg,#052e16,#14532d 55%,#4ade80)", accent: "#4ade80", colors: ["#4ade80", "#22c55e", "#14532d"] },
  { key: "podcast", ar: "بودكاست هادئ", en: "Calm podcast", orient: "landscape", cat: "chat", grad: "linear-gradient(120deg,#292524,#57534e 55%,#d6d3d1)", accent: "#e7e5e4", colors: ["#d6d3d1", "#a8a29e", "#57534e"] },
  { key: "cinema", ar: "سينما", en: "Cinema", orient: "landscape", cat: "luxury", grad: "linear-gradient(120deg,#000000,#450a0a 55%,#b91c1c)", accent: "#fca5a5", colors: ["#dc2626", "#fca5a5", "#450a0a"] },
  { key: "square-pop", ar: "مربع بوب", en: "Square pop", orient: "square", cat: "cute", grad: "linear-gradient(150deg,#500724,#be185d 55%,#fb7185)", accent: "#fda4af", colors: ["#fb7185", "#f472b6", "#be185d"] },
  { key: "square-sky", ar: "مربع سماوي", en: "Square sky", orient: "square", cat: "seasonal", grad: "linear-gradient(150deg,#0c4a6e,#0284c7 55%,#7dd3fc)", accent: "#bae6fd", colors: ["#38bdf8", "#7dd3fc", "#0284c7"] },
  { key: "square-forest", ar: "مربع غابة", en: "Square forest", orient: "square", cat: "seasonal", grad: "linear-gradient(150deg,#052e16,#15803d 55%,#86efac)", accent: "#bbf7d0", colors: ["#4ade80", "#86efac", "#15803d"] },
  { key: "square-royal", ar: "مربع ملكي", en: "Square royal", orient: "square", cat: "luxury", grad: "linear-gradient(150deg,#2e1065,#7c3aed 55%,#f59e0b)", accent: "#fcd34d", colors: ["#a855f7", "#f59e0b", "#7c3aed"] },
  { key: "square-mono", ar: "مربع أحادي", en: "Square mono", orient: "square", cat: "sport", grad: "linear-gradient(150deg,#09090b,#3f3f46 55%,#fafafa)", accent: "#ffffff", colors: ["#fafafa", "#a1a1aa", "#3f3f46"] },
];

// 44 original royal alert designs: 11 motifs x 4 palettes, our names.
const ROYAL_MOTIFS = [
  { key: "crown", ar: "التاج", en: "Crown", icon: "👑", cat: "support" }, { key: "scepter", ar: "الصولجان", en: "Scepter", icon: "🪄", cat: "support" },
  { key: "throne", ar: "العرش", en: "Throne", icon: "🪑", cat: "donation" }, { key: "gem", ar: "الجوهرة", en: "Gem", icon: "💎", cat: "donation" },
  { key: "lion", ar: "الأسد", en: "Lion", icon: "🦁", cat: "support" }, { key: "castle", ar: "القلعة", en: "Castle", icon: "🏰", cat: "countries" },
  { key: "shield", ar: "الدرع", en: "Shield", icon: "🛡", cat: "countries" }, { key: "star", ar: "النجمة", en: "Star", icon: "⭐", cat: "follow" },
  { key: "moon", ar: "الهلال", en: "Crescent", icon: "🌙", cat: "follow" }, { key: "flame", ar: "الشعلة", en: "Flame", icon: "🔥", cat: "taps" },
  { key: "wings", ar: "الأجنحة", en: "Wings", icon: "🪽", cat: "love" },
];
const ROYAL_PALETTES = [
  { key: "gold", ar: "الذهبي", en: "Gold", color: "#fbbf24", bg: "linear-gradient(150deg,#2a1a02,#0c0701)" },
  { key: "ruby", ar: "الياقوتي", en: "Ruby", color: "#fb7185", bg: "linear-gradient(150deg,#2a0510,#0c0106)" },
  { key: "sapphire", ar: "الياقوت الأزرق", en: "Sapphire", color: "#38bdf8", bg: "linear-gradient(150deg,#02182a,#01070c)" },
  { key: "emerald", ar: "الزمردي", en: "Emerald", color: "#34d399", bg: "linear-gradient(150deg,#022a1a,#010c06)" },
];
const ROYAL_DESIGNS = ROYAL_MOTIFS.flatMap((m, mi) =>
  ROYAL_PALETTES.map((p, pi) => ({
    id: `${m.key}-${p.key}`,
    ar: `${m.ar} ${p.ar}`, en: `${p.en} ${m.en}`, icon: m.icon, color: p.color, bg: p.bg,
    cat: m.cat, seconds: 8 + ((mi * 4 + pi) % 5) * 4,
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
  const [styleFilter, setStyleFilter] = useState("all");
  const [pop, setPop] = useState<string | null>(null);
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
    cat: "all", colorFilter: "", motion: "all", favorites: [] as string[],
  });
  const [royal, setRoyal] = useJson(props, "royalAlerts", {
    enabled: true, style: "gold", sound: true, volume: 70, minCoins: 100,
    favorites: [] as string[], selected: "crown-gold", cat: "all",
  });
  const [collector, setCollector] = useJson(props, "linkCollector", {
    selected: ["hearts", "podium", "goal"] as string[],
    scenes: [] as { name: string; elements: string[] }[],
    activeScene: "", dims: "1920x1080", snap: true, transparent: true,
    layers: [] as { key: string; x: number; y: number; scale: number; visible: boolean }[],
  });
  const [ramadan, setRamadan] = useJson(props, "ramadan", {
    tab: "adhkar", counts: {} as Record<string, number>, target: 33,
    lantern: true, crescent: true, countdown: true, iftar: "18:30", dua: "", fontSize: 17, color: "#fbbf24",
    showOnStream: true, mode: "time", period: "morning", enabledDhikr: {} as Record<string, boolean>,
    shape: "text", orient: "landscape", bg: "game", soundOn: true, volume: 60,
  });
  const [giftPrefs, setGiftPrefs] = useJson(props, "giftGallery", {
    favorites: [] as string[], sort: "value", orient: "horizontal", showTitle: true,
    glow: "#edca83", light: "gold", motionMode: "groups", visibleCount: 5,
    speed: 100, groupSeconds: 6, barSize: 100, animated: true, which: "all",
  });
  const [ranking, setRanking] = useJson(props, "supporterRanking", {
    period: "week", design: "podium", sortType: "points", count: 10,
    color: "#fbbf24", size: 100, showPoints: true, showAvatar: true,
    style: "all", font: "cairo", direction: "right", entrance: "current",
    manual: [] as { name: string; points: number }[],
  });
  const [boards, setBoards] = useJson(props, "leaderboards", {
    active: "gifters", style: "all",
    cfg: {} as Record<string, { enabled: boolean; period: string; count: number; color: string; size: number; fontSize: number; bgOpacity: number; anim: string; sound: boolean; design: number }>,
  });
  const [latest, setLatest] = useJson(props, "latestInteractions", {
    shape: "rounded", color: "#f472b6", size: 100, anim: "pop", duration: 5, sound: true,
    enabled: {} as Record<string, boolean>,
    per: {} as Record<string, { design: number; shape: string; color: string; font: string; nameSize: number; nameAnim: string; frameTheme: string }>,
  });
  const [analytics, setAnalytics] = useJson(props, "analytics", {
    range: "7", thanksBg: 0, thanksTitle: "شكراً لكم!", thanksSub: "أجمل جمهور بالدنيا 💗",
    thanksMsg: "شكراً لدعمكم", showSupporters: true, supportersCount: 5,
    showLikers: true, likersCount: 5, showSharers: true, sharersCount: 5,
    showViews: true, hideCoins: false,
  });
  const [room, setRoom] = useJson(props, "streamRoom", {
    title: "", moderators: [] as string[], modsOnly: false, slowMode: false, slowSeconds: 10, notifyJoin: true,
  });
  const [challenges, setChallenges] = useJson(props, "challenges", {
    active: "coins", template: "supporters-vs", model: 0,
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
    mode: "list", orient: "portrait", theme: "dark", shape: "shell",
  });
  const [donations, setDonations] = useJson(props, "donationAlerts", {
    active: "classic", enabled: true, minAmount: 1, text: "", duration: 6,
    size: 100, anim: "pop", sound: true, volume: 70, ttsMessage: false,
    alerts: [] as { id: string; name: string; design: string; minAmount: number; enabled: boolean }[],
    streamlabs: "",
  });
  const [pricing, setPricing] = useJson(props, "pricing", { plan: "free" });
  const [triggers, setTriggers] = useJson(props, "actionTriggers", { gift: true, follow: true, like: true, share: true, comment: false, join: true, goal: true } as Record<string, boolean>);
  const [ttsX, setTtsX] = useJson(props, "ttsExtra", {
    voice: "", lang: "ar-SA", rate: 1, pitch: 1, minCoins: 0, blocked: "",
    followersOnly: false, queue: [] as string[],
  });
  const [actionsStudio, setActionsStudio] = useJson(props, "actionsStudio", {
    list: [] as { id: string; name: string; event: string; sound: string; text: string; delay: number; cooldown: number; repeat: number; queue: boolean; position: string; size: number; volume: number; minCoins: number; followersOnly: boolean; supportersOnly: boolean; enabled: boolean; group: string }[],
    draft: { name: "", event: "gift", sound: "coin", text: "", delay: 0, cooldown: 5, repeat: 1, queue: true, position: "center", size: 100, volume: 70, minCoins: 0, followersOnly: false, supportersOnly: false },
    groups: [] as string[], motion: "normal", log: [] as string[],
  });
  const [games, setGames] = useJson(props, "gamesExtra", {
    dice: [1, 1] as number[], diceRolls: 0, coin: "", coinFlips: 0, card: "", cardDraws: 0,
  });
  const [socialCustom, setSocialCustom] = useJson(props, "socialCustom", {
    accounts: [] as { platform: string; username: string }[],
  });

  const [finTools, setFinTools] = useJson(props, "finTools", {
    webhook: "", streamerBot: "", botAccount: "",
    gifts: [] as string[], sounds: [] as string[], images: [] as string[], videos: [] as string[],
    banned: [] as string[], pointsResetAt: 0,
  });
  const [finWidgets, setFinWidgets] = useJson(props, "finWidgets", {
    cfg: {} as Record<string, { enabled: boolean; color: string; size: number; duration: number; sound: boolean }>,
    screens: [] as { name: string; widgets: string[] }[],
    countdownTarget: "", followerGoal: 1000, followerCurrent: 0,
  });
  const [finSim, setFinSim] = useJson(props, "finSimulator", {
    log: [] as { kind: string; text: string; at: number }[],
    soundAlerts: true, volume: 70,
  });
  const [finPoints, setFinPoints] = useJson(props, "finPoints", {
    perGift: 10, perLike: 1, perFollow: 25, perMinute: 5,
    balances: {} as Record<string, number>,
    tx: [] as { name: string; delta: number; reason: string; at: number }[],
  });
  const [finSongs, setFinSongs] = useJson(props, "finSongs", {
    queue: [] as { title: string; by: string }[], playing: "", volume: 60,
    requestsOn: true, followersOnly: false, maxPerUser: 3, skipVotes: 0, skipNeeded: 5,
  });
  const [finStreamTools, setFinStreamTools] = useJson(props, "finStreamTools", {
    likeathonMinutes: 30, likeathonLikes: 0, likeathonGoal: 10000, likeathonSecPerLike: 1, timerMinutes: 10, timerLeft: 0,
    countdownTo: "", giveawayPrize: "", giveawayEntries: [] as string[], giveawayWinner: "",
    pollQuestion: "", pollOptions: ["", ""] as string[], pollVotes: {} as Record<string, number>,
    wheelItems: [] as string[], wheelResult: "", dropPoints: 100, dropKeyword: "!drop", challengeGoal: 500, challengeCurrent: 0, halvingEvery: 100, eventWebhook: "",
  });
  const [finAgencies, setFinAgencies] = useJson(props, "finAgencies", {
    mine: [] as { name: string; country: string; members: number; note: string }[],
    country: "all",
  });
  const [editorTab, setEditorTab] = useState("chroma");
  const [boardModal, setBoardModal] = useState<{ key: string; draft: Record<string, unknown> } | null>(null);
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
      const liveCount = rows.filter((c) => c.kick || c.tiktok).length;
      const inviteText = L(
        "انضم لمنصة Tik Fynum لأدوات البث المباشر — كل شي مجاني: https://tik-fynum.onrender.com",
        "Join Tik Fynum live-streaming tools — everything free: https://tik-fynum.onrender.com",
      );
      const featured = sorted[0];
      const rest = sorted.slice(1);
      const orbitNames = rows.slice(0, 7);
      return (
        <main className="card-in space-y-4 pt-1">
          <section className={navyCard}>
            <h1 className="text-[17px] font-black text-white">{L("صفحة المبدعون", "Creators page")}</h1>
            <p className="mt-1.5 max-w-[640px] text-[13.5px] leading-relaxed text-[#a8b6c8]">
              {L("يظهر اسم حسابك وصورة قناتك وحالة بثك في صفحة «المبدعون» العامة ما دام ظهورك مفعّلاً. يمكنك إيقاف ذلك متى شئت — وكل شيء مجاني.",
                 "Your account name, channel and stream status appear on the public Creators page while visibility is on. Turn it off anytime — everything is free.")}
            </p>
            <label className="mt-3 flex w-fit cursor-pointer items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5">
              <input type="checkbox" checked={!creators.visible} aria-label={L("لا أريد الظهور في صفحة المبدعين", "Hide me from the creators page")}
                onChange={(e) => setCreators({ visible: !e.target.checked })} className="h-4.5 w-4.5 accent-cyan-400" />
              <span className="text-[13.5px] font-bold text-white">{L("لا أريد الظهور في صفحة المبدعين", "I don't want to appear on the creators page")}</span>
            </label>
          </section>

          <section className="relative overflow-hidden rounded-[26px] border border-cyan-200/10 bg-[radial-gradient(80%_100%_at_50%_0%,#0c2a4a,#050b16_70%)] px-5 pb-7 pt-6 text-center">
            <div className="relative mx-auto h-44 max-w-[420px]" aria-hidden="true">
              <span className="absolute inset-x-6 top-8 h-28 rounded-[50%] border border-cyan-300/25" />
              <span className="absolute inset-x-14 top-14 h-20 rounded-[50%] border border-cyan-300/15" />
              <span className="absolute start-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[radial-gradient(70%_70%_at_50%_30%,#164e63,#082f49)] text-[15px] font-black text-[#bfff3c] shadow-[0_0_44px_rgba(34,211,238,.45)]">
                Tik<br />Fynum
              </span>
              {orbitNames.map((c, i) => {
                const pos = [
                  "start-[6%] top-10", "start-[20%] top-2", "end-[18%] top-1", "end-[4%] top-12",
                  "start-[14%] bottom-1", "end-[16%] bottom-0", "start-[38%] -top-1",
                ][i] ?? "start-0 top-0";
                return (
                  <span key={`${c.name}-${i}`} className={`absolute ${pos}`}>
                    <Avatar name={c.name} size={i % 2 ? 40 : 50} />
                  </span>
                );
              })}
            </div>
            <h2 className="text-[44px] font-black leading-tight text-cyan-100 sm:text-[56px]">{L("المبدعون", "Creators")}</h2>
            <p className="mx-auto mt-1 max-w-[560px] text-[15px] leading-relaxed text-[#a8b6c8]">
              {L("صنّاع محتوى يقدّمون بثوثهم مع Tik Fynum. شاهد من يبثّ الآن، وتعرّف على الأكثر نشاطاً والأقدم معنا.",
                 "Creators streaming with Tik Fynum. See who is live now, the most active, and our longest-standing members.")}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2" role="tablist" aria-label={L("ترتيب المبدعين", "Creator ordering")}>
              {[
                { key: "live", label: `● ${L("يبثّون الآن", "Live now")} ${liveCount}` },
                { key: "followed", label: L("الأكثر متابعة", "Most followed") },
                { key: "oldest", label: L("الأقدم معنا", "Oldest with us") },
                { key: "all", label: L("الكل", "All") },
              ].map((o) => (
                <button key={o.key} type="button" role="tab" aria-selected={sort === o.key}
                  onClick={() => { setTab(o.key); setCreators({ sort: o.key }); }}
                  className={`rounded-xl px-4 py-2.5 text-[14px] font-black transition ${sort === o.key ? (o.key === "live" ? "bg-rose-500 text-white" : "bg-cyan-400 text-black") : "border border-cyan-200/25 bg-white/[0.04] text-white hover:bg-white/10"}`}>
                  {o.label}
                </button>
              ))}
            </div>
            <div className="mx-auto mt-4 flex max-w-[520px] flex-wrap items-center justify-center gap-2">
              <div className="min-w-[220px] flex-1"><SearchBox label={L("ابحث عن مبدع…", "Search a creator…")} value={q} onChange={setQ} /></div>
              <button type="button" onClick={() => copy("invite", inviteText)}
                className="h-12 shrink-0 rounded-xl bg-cyan-400 px-4 text-[13.5px] font-black text-black">
                {copied === "invite" ? L("اننسخت الدعوة ✓", "Invite copied ✓") : L("نسخ دعوة الانضمام", "Copy invite")}
              </button>
            </div>
            {sort === "followed" && (
              <p className="mt-3 text-[12.5px] text-[#8fa3ba]">{L("الترتيب حسب نشاط الحساب على المنصة لحد ما تتوفر أعداد متابعين رسمية من TikTok.", "Ranked by platform activity until official TikTok follower counts are available.")}</p>
            )}
            {sort === "live" && (
              <p className="mt-3 text-[12.5px] text-[#8fa3ba]">{L("يظهر هون المبدعون اللي حافظين اسم قناتهم؛ حالة البث المباشرة وعدد المشاهدين بيوصلوا مع ربط TikTok الرسمي.", "Creators who saved their channel appear here; live status and viewer counts arrive with official TikTok linking.")}</p>
            )}
          </section>

          {featured ? (
            <>
              <div>
                <h3 className="text-[26px] font-black text-white">
                  {sort === "live" ? L("يبثّون الآن", "Live now") : sort === "followed" ? L("الأكثر نشاطاً", "Most active") : sort === "oldest" ? L("الأقدم معنا", "Oldest with us") : L("كل المبدعين", "All creators")}
                </h3>
                <p className="text-[13.5px] text-[#8fa3ba]">{L("يبدأ الترتيب بمن لديه أكبر نشاط على المنصة في هذه اللحظة.", "Ranking starts with the most platform activity right now.")}</p>
              </div>
              <section className="relative overflow-hidden rounded-[26px] border border-rose-300/20 bg-[linear-gradient(150deg,#2a0a16,#12060d_55%,#1a0b2e)] px-5 py-7 text-center">
                <div className="flex justify-center"><FramedAvatar name={featured.name} frame="rose" size={132} /></div>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1 text-[12px] font-black text-white">
                  <span className="pulse-dot h-2 w-2 rounded-full bg-white" /> {L("مباشر", "LIVE")}
                </span>
                <p className="mt-2 text-[30px] font-black text-white">
                  {featured.name} {featured.isMe && <span className="text-[14px] font-bold text-[#bfff3c]">({L("أنت", "You")})</span>}
                </p>
                <p className="text-[14px] font-bold text-cyan-200" dir="ltr">
                  {featured.tiktok ? `@${featured.tiktok}` : featured.kick ? `kick/${featured.kick}` : "Tik Fynum"}
                </p>
                <p className="mt-1 text-[13px] text-[#a8b6c8]">
                  {L("مشترك منذ", "Member since")} {new Date(featured.at).toLocaleDateString(ar ? "ar" : "en")}
                </p>
                {(featured.tiktok || featured.kick) && (
                  <a href={featured.tiktok ? `https://www.tiktok.com/@${featured.tiktok}` : `https://kick.com/${featured.kick}`}
                    target="_blank" rel="noreferrer"
                    className="mx-auto mt-4 block max-w-[520px] rounded-2xl bg-cyan-100 px-5 py-3.5 text-[15px] font-black text-black transition hover:brightness-105">
                    {L("شاهد البثّ على تيك توك", "Watch the stream on TikTok")}
                  </a>
                )}
                <p className="mt-3 text-[15px] font-bold text-white">
                  <span className="text-[22px] font-black" dir="ltr">{featured.events.toLocaleString()}</span>{" "}
                  {L("حدث على المنصة", "platform events")}
                </p>
              </section>
              <div className="space-y-2.5">
                {rest.map((c, i) => {
                  const hues = ["#1d4ed8", "#334155", "#92400e", "#6d28d9", "#0f766e", "#9d174d"];
                  const hue = hues[i % hues.length]!;
                  return (
                    <section key={`${c.name}-${c.at}`}
                      className="flex items-center gap-3 rounded-2xl border border-white/10 px-4 py-3"
                      style={{ background: `linear-gradient(120deg, ${hue}55, rgba(5,11,22,.92) 65%)` }}>
                      <Avatar name={c.name} size={52} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[16px] font-black text-white">
                          {c.name} {c.isMe && <span className="text-[12px] font-bold text-[#bfff3c]">({L("أنت", "You")})</span>}
                        </p>
                        <p className="truncate text-[12.5px] font-bold text-cyan-200" dir="ltr">
                          {c.tiktok ? `@${c.tiktok}` : c.kick ? `kick/${c.kick}` : "Tik Fynum"}
                        </p>
                        <p className="text-[11.5px] text-[#8fa3ba]">{L("مشترك منذ", "Member since")} {new Date(c.at).toLocaleDateString(ar ? "ar" : "en")}</p>
                      </div>
                      {(c.tiktok || c.kick) && (
                        <a href={c.tiktok ? `https://www.tiktok.com/@${c.tiktok}` : `https://kick.com/${c.kick}`}
                          target="_blank" rel="noreferrer" aria-label={`${L("زيارة قناة", "Visit channel")} ${c.name}`}
                          className="shrink-0 rounded-xl bg-white/10 px-3.5 py-2.5 text-[12.5px] font-black text-white transition hover:bg-white/20">
                          {L("زيارة القناة", "Visit")} ↗
                        </a>
                      )}
                      <div className="shrink-0 text-center">
                        <p className="text-[20px] font-black leading-none text-white" dir="ltr">{c.events.toLocaleString()}</p>
                        <p className="mt-1 text-[11px] font-bold text-[#8fa3ba]">{L("حدث", "events")}</p>
                      </div>
                    </section>
                  );
                })}
              </div>
            </>
          ) : (
            <section className={navyCard}><p className="text-[14.5px] text-[#8fa3ba]">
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
          <H title={L("محرر الأليرتات", "Alert editor")} sub={L("ضع فيديو الأليرت أو صورة، ونحن نزيل الخلفية ونعطيك ملفاً شفافاً جاهزاً للبث — مجاناً.", "Drop your alert video or image; we remove the background and give you a transparent file ready for stream — free.")} />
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
      const orient = scene.orient;
      const CATS = [
        { key: "all", ar: "الكل", en: "All" }, { key: "cute", ar: "لطيف", en: "Cute" },
        { key: "games", ar: "ألعاب", en: "Games" }, { key: "chat", ar: "دردشة", en: "Chat" },
        { key: "sport", ar: "رياضة", en: "Sport" }, { key: "challenges", ar: "تحديات", en: "Challenges" },
        { key: "seasonal", ar: "موسمي", en: "Seasonal" }, { key: "luxury", ar: "فخم", en: "Luxury" },
      ];
      const COLOR_DOTS = ["#a855f7", "#fbbf24", "#f472b6", "#38bdf8", "#22d3ee", "#ef4444", "#4ade80", "#ffffff", "#1f2937", "#fb923c"];
      const list = SCENES.filter((s) =>
        (orient === "all" || s.orient === orient) &&
        (scene.cat === "all" || s.cat === scene.cat) &&
        (!scene.colorFilter || s.colors.includes(scene.colorFilter)) &&
        (scene.motion !== "favorites" || scene.favorites.includes(s.key)) &&
        (!q || s.ar.includes(q) || s.en.toLowerCase().includes(q.toLowerCase())));
      const applied = SCENES.find((s) => s.key === scene.applied) ?? SCENES[0]!;
      const week = SCENES.find((s) => s.key === "violet-crown") ?? SCENES[0]!;
      const preview = (s: typeof SCENES[number], big = false) => (
        <div className={`relative mx-auto w-full overflow-hidden ${s.orient === "portrait" ? `aspect-[9/16] ${big ? "max-w-[240px]" : "max-w-[150px]"}` : s.orient === "square" ? "aspect-square" : "aspect-video"}`}
          style={{ background: s.grad, borderRadius: scene.radius }}>
          <span className="absolute inset-x-3 top-3 rounded-lg border-2 border-dashed border-white/35 bg-black/25 px-2 py-1 text-center text-[10px] font-bold text-white/85">
            {scene.title || props.displayName || "Tik Fynum"}
          </span>
          <span className="absolute start-3 top-12 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">LIVE</span>
          {scene.showViewers && <span className="absolute end-3 top-12 rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-bold text-white" dir="ltr">👁 0</span>}
          <span className="absolute inset-x-3 bottom-3 rounded-lg bg-black/50 px-2 py-1 text-center text-[10.5px] font-bold" style={{ color: s.accent }}>
            {ar ? s.ar : s.en}
          </span>
          <span aria-hidden="true" className="absolute inset-0 opacity-40"
            style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.35) 1px, transparent 1px)", backgroundSize: "16px 16px" }} />
        </div>
      );
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("رتّب بثك", "Arrange your stream")} sub={L("تصاميم كاملة للبث العمودي تتفاعل مع الهدايا، مع محرّر احترافي ورابط واحد — وكلها مجانية.", "Complete vertical-stream designs that react to gifts, with a pro editor and one link — all free.")} />
          <section className="relative overflow-hidden rounded-[26px] border border-purple-300/20 bg-[linear-gradient(160deg,#2e1065,#170b33_60%,#0b0618)] px-5 py-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/10 px-3.5 py-1.5 text-[12px] font-black text-amber-200">
              ✦ {L("كل التصاميم مشمولة مجاناً، بدون اشتراك", "All designs included free, no subscription")}
            </span>
            <h2 className="mt-3 text-[40px] font-black leading-tight text-amber-100">{L("رتّب بثك", "Arrange your stream")}</h2>
            <p className="mx-auto max-w-[520px] text-[14.5px] leading-relaxed text-purple-100/85">
              {L("تصاميم كاملة للبث العمودي تتفاعل مع الهدايا، مع محرّر احترافي ورابط واحد.", "Complete vertical designs that react to gifts, with a pro editor and one link.")}
            </p>
            <div className="relative mx-auto mt-5 w-fit">
              <span className="absolute -top-3 start-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-300 px-3.5 py-1 text-[12px] font-black text-black shadow-lg">
                👑 {L("تصميم الأسبوع", "Design of the week")}
              </span>
              {preview(week, true)}
              <p className="mt-2.5 text-[15px] font-black text-white">{ar ? week.ar : week.en}</p>
              <button type="button" onClick={() => setScene({ applied: week.key })}
                className="mt-2 rounded-xl bg-amber-300 px-5 py-2.5 text-[13.5px] font-black text-black transition hover:brightness-110">
                {scene.applied === week.key ? L("مطبّق ✓", "Applied ✓") : L("خصّص تصميم الأسبوع", "Customize design of the week")}
              </button>
            </div>
          </section>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label={L("تصنيف التصاميم", "Design categories")}>
            {CATS.map((c) => (
              <button key={c.key} type="button" role="tab" aria-selected={scene.cat === c.key}
                onClick={() => setScene({ cat: c.key })}
                className={`rounded-full px-4 py-2 text-[13.5px] font-black transition ${scene.cat === c.key ? "bg-purple-400 text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
                {ar ? c.ar : c.en}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5" role="group" aria-label={L("فلتر اللون", "Color filter")}>
              {COLOR_DOTS.map((c) => (
                <button key={c} type="button" aria-pressed={scene.colorFilter === c}
                  aria-label={`${L("لون", "Color")} ${c}`}
                  onClick={() => setScene({ colorFilter: scene.colorFilter === c ? "" : c })}
                  className={`h-7 w-7 rounded-full border-2 transition ${scene.colorFilter === c ? "scale-110 border-white" : "border-white/25"}`}
                  style={{ background: c }} />
              ))}
            </div>
            <div className="min-w-[200px] flex-1"><SearchBox label={L("ابحث عن تصميم", "Search a design")} value={q} onChange={setQ} /></div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-[13.5px] font-bold text-white">
              {L("شكل البث", "Stream shape")}
              <select aria-label={L("شكل البث", "Stream shape")} value={orient}
                onChange={(e) => setScene({ orient: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-[13.5px] font-black text-white">
                <option value="all">{L("الكل", "All")}</option>
                <option value="portrait">{L("عمودي 9:16", "Portrait 9:16")}</option>
                <option value="landscape">{L("أفقي 16:9", "Landscape 16:9")}</option>
                <option value="square">{L("مربع 1:1", "Square 1:1")}</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-[13.5px] font-bold text-white">
              {L("الحركة", "Motion")}
              <select aria-label={L("الحركة", "Motion")} value={scene.motion}
                onChange={(e) => setScene({ motion: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-[13.5px] font-black text-white">
                <option value="all">{L("الكل", "All")}</option>
                <option value="animated">{L("متحركة", "Animated")}</option>
                <option value="still">{L("ثابتة", "Still")}</option>
              </select>
            </label>
            <button type="button" aria-pressed={scene.motion === "favorites"}
              onClick={() => setScene({ motion: scene.motion === "favorites" ? "all" : "favorites" })}
              className={`rounded-xl px-4 py-2.5 text-[13.5px] font-black transition ${scene.motion === "favorites" ? "bg-rose-400 text-black" : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/10"}`}>
              ♥ {L("المفضلة", "Favorites")} ({scene.favorites.length})
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((s) => {
              const fav = scene.favorites.includes(s.key);
              return (
                <section key={s.key} className={`${navyCard} !p-3.5 ${scene.applied === s.key ? "!border-[#bfff3c]/70" : ""}`}>
                  <div className="relative">
                    {preview(s)}
                    <button type="button" aria-pressed={fav} aria-label={`${L("مفضلة", "Favorite")} ${ar ? s.ar : s.en}`}
                      onClick={() => setScene({ favorites: fav ? scene.favorites.filter((f) => f !== s.key) : [...scene.favorites, s.key] })}
                      className={`absolute start-1 top-1 flex h-9 w-9 items-center justify-center rounded-full text-[16px] backdrop-blur transition ${fav ? "bg-rose-500/80 text-white" : "bg-black/45 text-white/80 hover:bg-black/65"}`}>
                      {fav ? "♥" : "♡"}
                    </button>
                    <span className="absolute end-1 top-1 rounded-full bg-fuchsia-400 px-2.5 py-0.5 text-[11px] font-black text-black">{L("جديد", "New")}</span>
                  </div>
                  <p className="mt-2.5 text-[15px] font-black text-white">{ar ? s.ar : s.en}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1" aria-hidden="true">
                      {s.colors.map((c) => <span key={c} className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ background: c }} />)}
                    </span>
                    <span className="text-[11.5px] font-black text-emerald-300">{L("مجاني", "Free")}</span>
                  </div>
                  <button type="button" onClick={() => { setScene({ applied: s.key }); setModal("scene-customize"); }}
                    className={`mt-2.5 h-10 w-full rounded-xl text-[13.5px] font-black transition ${scene.applied === s.key ? "bg-emerald-400 text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
                    {scene.applied === s.key ? L("مطبّق ✓ · خصّص", "Applied ✓ · Customize") : `✎ ${L("خصّص", "Customize")}`}
                  </button>
                </section>
              );
            })}
          </div>
          {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في تصميم بهالفلاتر — جرّب تخففها.", "No design matches these filters — try loosening them.")}</p>}

          <section className={navyCard}>
            <h2 className="text-[16px] font-black text-white">{L("تخصيص المشهد المطبّق", "Customize applied scene")} · {ar ? applied.ar : applied.en}</h2>
            <div className="mt-3">{preview(applied, true)}</div>
            <TextIn label={L("عنوان المشهد", "Scene title")} value={scene.title} onChange={(v) => setScene({ title: v })} />
            <ColorIn label={L("لون التمييز", "Accent color")} value={scene.color} onChange={(v) => setScene({ color: v })} />
            <Slider label={L("استدارة الحواف", "Corner radius")} value={scene.radius} min={0} max={40} unit="px" onChange={(v) => setScene({ radius: v })} />
            <Toggle label={L("إظهار الدردشة", "Show chat")} on={scene.showChat} onChange={(v) => setScene({ showChat: v })} />
            <Toggle label={L("إظهار شريط الهدف", "Show goal bar")} on={scene.showGoal} onChange={(v) => setScene({ showGoal: v })} />
            <Toggle label={L("إظهار شارة السوشل", "Show social badge")} on={scene.showSocial} onChange={(v) => setScene({ showSocial: v })} />
            <Toggle label={L("إظهار عدّاد المشاهدين", "Show viewers counter")} on={scene.showViewers} onChange={(v) => setScene({ showViewers: v })} />
            <CopyRow link={widgetLink("frame", applied.key)} ar={ar} copiedKey="scene" copied={copied} onCopy={copy} />
          </section>
        </main>
      );
    }
    case "royalAlerts": {
      const cat = royal.cat;
      const ROYAL_CATS = [
        { key: "all", ar: "الكل", en: "All" }, { key: "support", ar: "دعم", en: "Support" },
        { key: "taps", ar: "تكبيس", en: "Taps" }, { key: "love", ar: "أحبني", en: "Love" },
        { key: "follow", ar: "متابعة", en: "Follow" }, { key: "donation", ar: "دونيشن", en: "Donation" },
        { key: "countries", ar: "دول", en: "Countries" },
        { key: "favorites", ar: "المفضلة", en: "Favorites" },
      ];
      const list = ROYAL_DESIGNS.filter((d) =>
        (cat === "all" || (cat === "favorites" ? royal.favorites.includes(d.id) : d.cat === cat)) &&
        (!q || d.ar.includes(q) || d.en.toLowerCase().includes(q.toLowerCase())));
      const selected = ROYAL_DESIGNS.find((d) => d.id === modal) ?? null;
      const hero = ROYAL_DESIGNS.find((d) => d.id === royal.selected) ?? ROYAL_DESIGNS[0]!;
      const gift = GIFTS.find((g) => g.name === input2) ?? GIFTS[14]!;
      const catLabel = (k: string) => { const c = ROYAL_CATS.find((x) => x.key === k); return c ? (ar ? c.ar : c.en) : k; };
      return (
        <main className="card-in space-y-4 pt-1">
          <section className="relative overflow-hidden rounded-[26px] border border-red-400/25 bg-[radial-gradient(90%_110%_at_50%_0%,#450a0a,#120202_65%,#000)] px-5 pb-6 pt-5 text-center">
            <p className="text-[15px] font-black tracking-wide text-red-200/80">{L("أليرتات ملكية", "Royal alerts")}</p>
            <div key={testKey} className="tpl-pop mx-auto mt-2 flex h-44 max-w-[420px] flex-col items-center justify-center rounded-3xl border px-4"
              style={{ background: hero.bg, borderColor: `${hero.color}aa`, boxShadow: `0 0 52px ${hero.color}44` }}>
              <span className="text-[54px] leading-none" aria-hidden="true">{hero.icon}</span>
              <span className="mt-1 text-[26px] font-black" style={{ color: hero.color }}>{ar ? hero.ar : hero.en}</span>
              <span className="text-[12.5px] font-bold text-white/70">{catLabel(hero.cat)} · {hero.seconds} {L("ثانية", "sec")}</span>
            </div>
            <p className="mx-auto mt-3 max-w-[520px] text-[14px] leading-relaxed text-red-100/85">
              {L("شاهد كل أليرت كاملاً كما يظهر على البث. الاستخدام عندنا مجاني للجميع، بدون اشتراك.", "Watch every alert in full as it appears on stream. Here it is free for everyone, no subscription.")}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => { setTestKey((n) => n + 1); if (royal.sound) beep(659, 0.3); }}
                className="rounded-xl bg-red-600 px-6 py-3 text-[15px] font-black text-white shadow-[0_12px_30px_-10px_rgba(220,38,38,.8)] transition hover:brightness-110">
                👑 {L("استخدم الأليرتات الملكية مجاناً", "Use royal alerts for free")}
              </button>
              <button type="button" onClick={() => setModal(hero.id)}
                className="rounded-xl border border-white/25 bg-black/40 px-6 py-3 text-[15px] font-black text-white transition hover:bg-white/10">
                ▶ {L("مشاهدة", "Watch")}
              </button>
            </div>
          </section>

          <section className={navyCard}>
            <Toggle label={L("الأليرتات الملكية مفعّلة", "Royal alerts enabled")} on={royal.enabled} onChange={(v) => setRoyal({ enabled: v })} />
            <Toggle label={L("الصوت", "Sound")} on={royal.sound} onChange={(v) => setRoyal({ sound: v })} />
            <Slider label={L("مستوى الصوت", "Volume")} value={royal.volume} min={0} max={100} unit="%" onChange={(v) => setRoyal({ volume: v })} />
            <NumIn label={L("الحد الأدنى للعملات للظهور", "Minimum coins to trigger")} value={royal.minCoins} min={1} max={100000}
              onChange={(v) => setRoyal({ minCoins: v })} />
          </section>

          <div className="flex flex-wrap items-center gap-1 border-b border-white/10 pb-2" role="tablist" aria-label={L("تصنيف الأليرتات الملكية", "Royal alert categories")}>
            {ROYAL_CATS.map((c) => (
              <button key={c.key} type="button" role="tab" aria-selected={cat === c.key}
                onClick={() => setRoyal({ cat: c.key })}
                className={`rounded-lg px-3.5 py-2 text-[14px] font-black transition ${cat === c.key ? "text-white underline decoration-red-500 decoration-[3px] underline-offset-8" : "text-[#9a9aa0] hover:text-white"}`}>
                {ar ? c.ar : c.en}
              </button>
            ))}
          </div>
          <SearchBox label={L("ابحث عن تصميم ملكي…", "Search a royal design…")} value={q} onChange={setQ} />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((d) => {
              const fav = royal.favorites.includes(d.id);
              return (
                <section key={d.id} className={royal.selected === d.id ? "rounded-[20px] border border-amber-300/60 bg-[#0a1322] p-2.5" : "rounded-[20px] border border-white/10 bg-[#0a1322] p-2.5"}>
                  <button type="button" onClick={() => { setModal(d.id); setRoyal({ selected: d.id }); }}
                    aria-label={`${L("مشاهدة", "Watch")} ${ar ? d.ar : d.en}`} className="relative block w-full text-start">
                    <span className="flex h-32 flex-col items-center justify-center rounded-2xl border px-3 text-center"
                      style={{ background: d.bg, borderColor: `${d.color}66`, boxShadow: `inset 0 0 34px ${d.color}26` }}>
                      <span className="text-[36px] leading-none" aria-hidden="true">{d.icon}</span>
                      <span className="mt-1.5 text-[15px] font-black" style={{ color: d.color }}>{ar ? d.ar : d.en}</span>
                    </span>
                    <span className="absolute end-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 text-[13px] text-white" aria-hidden="true">▶</span>
                  </button>
                  <div className="mt-2 flex items-center gap-2 px-1">
                    <p className="min-w-0 flex-1 truncate text-[14.5px] font-black text-white">{ar ? d.ar : d.en}</p>
                    <button type="button" aria-pressed={fav} aria-label={`${L("مفضلة", "Favorite")} ${ar ? d.ar : d.en}`}
                      onClick={() => setRoyal({ favorites: fav ? royal.favorites.filter((f) => f !== d.id) : [...royal.favorites, d.id] })}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] transition ${fav ? "bg-rose-500/25 text-rose-300" : "bg-white/10 text-white/60 hover:bg-white/20"}`}>
                      {fav ? "♥" : "♡"}
                    </button>
                  </div>
                  <p className="px-1 pb-1 text-[12px] font-bold text-[#8fa3ba]">
                    {catLabel(d.cat)} · {d.seconds} {L("ثانية", "sec")} · <span className="text-emerald-300">{L("مجاني", "Free")}</span>
                  </p>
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
      const view = tab || "canvas";
      const selectedWidgets = COLLECTOR_WIDGETS.filter((w) => collector.selected.includes(w.key));
      const link = base && selectedWidgets.length
        ? `${base}&elements=${selectedWidgets.map((w) => w.widget).join(",")}`
        : null;
      const list = COLLECTOR_WIDGETS.filter((w) => !q || w.ar.includes(q) || w.en.toLowerCase().includes(q.toLowerCase()));
      const layerOf = (key: string, i: number) =>
        collector.layers.find((x) => x.key === key) ?? { key, x: 8 + (i % 3) * 32, y: 8 + Math.floor(i / 3) * 30, scale: 100, visible: true };
      const setLayer = (key: string, patch: Partial<{ x: number; y: number; scale: number; visible: boolean }>, i: number) => {
        const cur = layerOf(key, i);
        const rest = collector.layers.filter((x) => x.key !== key);
        setCollector({ layers: [...rest, { ...cur, ...patch }] });
      };
      const toggleWidget = (key: string) =>
        setCollector({
          selected: collector.selected.includes(key)
            ? collector.selected.filter((k) => k !== key)
            : [...collector.selected, key],
          activeScene: "",
        });
      const [dw = 1920, dh = 1080] = collector.dims.split("x").map(Number);
      return (
        <main className="card-in space-y-4 pt-1">
          <FreeBanner ar={ar} />
          <H title={L("شاشة جمع الروابط", "Link collector screen")}
            sub={L("ابنِ مشهد بثك على اللوحة: أضف الودجت ورتّب طبقاتها، ثم انسخ رابطاً واحداً لبرنامج البث.", "Build your stream scene on the canvas: add widgets, arrange layers, then copy one link for your streaming app.")} />
          <Tabs label={L("تبويبات جمع الروابط", "Collector tabs")} value={view} onChange={setTab}
            options={[
              { key: "canvas", label: L("🎬 لوحة المشهد", "🎬 Scene canvas") },
              { key: "scenes", label: L("المشاهد", "Scenes") },
              { key: "widgets", label: `${L("الودجت", "Widgets")} (${COLLECTOR_WIDGETS.length})` },
            ]} />

          {view === "canvas" && (
            <section className="overflow-hidden rounded-[22px] border border-cyan-200/12 bg-[#081120]">
              <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-[13.5px] font-black text-white">
                  🎬 {L("مشهد", "Scene")} 1
                </span>
                <select aria-label={L("أبعاد اللوحة", "Canvas dimensions")} value={collector.dims}
                  onChange={(e) => setCollector({ dims: e.target.value })}
                  className="rounded-lg border border-white/15 bg-black/50 px-2.5 py-2 text-[12.5px] font-black text-white" dir="ltr">
                  <option value="1920x1080">1920 × 1080</option>
                  <option value="1080x1920">1080 × 1920</option>
                  <option value="1280x720">1280 × 720</option>
                  <option value="1080x1080">1080 × 1080</option>
                </select>
                <button type="button" onClick={() => copy("collector-top", link ?? "")} disabled={!link}
                  className="rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12.5px] font-black text-white transition hover:bg-white/10 disabled:opacity-40">
                  {copied === "collector-top" ? L("اننسخ ✓", "Copied ✓") : L("نسخ", "Copy")}
                </button>
                <button type="button" aria-label={L("تراجع", "Undo")}
                  onClick={() => setCollector({ layers: collector.layers.slice(0, -1) })}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-white transition hover:bg-white/10">↩</button>
                <button type="button" onClick={() => setCollector({ layers: [] })}
                  className="rounded-lg bg-cyan-400 px-4 py-2 text-[12.5px] font-black text-black transition hover:brightness-110">
                  {L("حفظ", "Save")} ✓
                </button>
                <span className="ms-auto hidden text-[12px] font-bold text-emerald-300 sm:block">
                  ● {L("جارٍ تفعيل المعاينة المباشرة…", "Live preview active…")}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
                <button type="button" aria-pressed={collector.snap} onClick={() => setCollector({ snap: !collector.snap })}
                  className={`rounded-lg px-3.5 py-2 text-[12.5px] font-black transition ${collector.snap ? "bg-cyan-400 text-black" : "border border-white/15 text-white hover:bg-white/10"}`}>
                  🧲 {L("الجذب المغناطيسي", "Magnetic snap")}
                </button>
                <button type="button" aria-pressed={collector.transparent} onClick={() => setCollector({ transparent: !collector.transparent })}
                  className={`rounded-lg px-3.5 py-2 text-[12.5px] font-black transition ${collector.transparent ? "bg-cyan-400 text-black" : "border border-white/15 text-white hover:bg-white/10"}`}>
                  {L("الشفافية", "Transparency")}
                </button>
                <span className="text-[12.5px] font-bold text-[#8fa3ba]">{L("الطبقات", "Layers")} · {selectedWidgets.length}</span>
                <span className="ms-auto text-[12px] font-bold text-[#8fa3ba]" dir="ltr">{dw}×{dh}</span>
              </div>
              <div className="grid lg:grid-cols-[1fr_250px]">
                <div className="relative min-h-[340px] overflow-hidden"
                  style={collector.transparent
                    ? { backgroundImage: "repeating-conic-gradient(#111827 0% 25%, #0a0f1a 0% 50%)", backgroundSize: "26px 26px" }
                    : { background: "radial-gradient(80% 100%_at_50%_0%,#13233d,#050b16)" }}>
                  {selectedWidgets.length ? selectedWidgets.map((w, i) => {
                    const ly = layerOf(w.key, i);
                    if (!ly.visible) return null;
                    return (
                      <div key={w.key} className="absolute rounded-2xl border border-cyan-300/40 bg-black/60 px-3.5 py-2.5 text-center backdrop-blur"
                        style={{ insetInlineStart: `${ly.x}%`, top: `${ly.y}%`, transform: `scale(${ly.scale / 100})`, transformOrigin: "top right" }}>
                        <p className="text-[22px] leading-none" aria-hidden="true">{w.icon}</p>
                        <p className="mt-1 whitespace-nowrap text-[12px] font-black text-white">{ar ? w.ar : w.en}</p>
                      </div>
                    );
                  }) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
                      <p className="text-[40px]" aria-hidden="true">🗂</p>
                      <p className="mt-1 text-[22px] font-black text-white">{L("ابنِ مشهد بثّك", "Build your stream scene")}</p>
                      <p className="mt-1 max-w-[380px] text-[13.5px] text-[#8fa3ba]">
                        {L("أضف الودجت ورتّبها، ثم استخدم رابط المشهد في برنامج البث.", "Add widgets and arrange them, then use the scene link in your streaming app.")}
                      </p>
                      <button type="button" onClick={() => setTab("widgets")}
                        className="mt-4 rounded-xl border border-cyan-300/50 px-5 py-2.5 text-[14px] font-black text-cyan-100 transition hover:bg-cyan-400/10">
                        + {L("إضافة ودجت", "Add widget")}
                      </button>
                    </div>
                  )}
                </div>
                <aside className="border-t border-white/10 bg-[#0a1626] p-3 lg:border-s lg:border-t-0" aria-label={L("الطبقات", "Layers")}>
                  <div className="flex items-center justify-between">
                    <p className="text-[14px] font-black text-white">🗂 {L("الطبقات", "Layers")} <span className="text-[#8fa3ba]">{selectedWidgets.length}</span></p>
                    <button type="button" onClick={() => setTab("widgets")} aria-label={L("إضافة ودجت", "Add widget")}
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400 text-[18px] font-black text-black">+</button>
                  </div>
                  <p className="mt-1 text-[11.5px] text-[#8fa3ba]">{L("الطبقة الأعلى تظهر في المقدمة", "The top layer appears in front")}</p>
                  <div className="mt-3 space-y-2">
                    {selectedWidgets.map((w, i) => {
                      const ly = layerOf(w.key, i);
                      return (
                        <div key={w.key} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                          <div className="flex items-center gap-2">
                            <span aria-hidden="true">{w.icon}</span>
                            <span className="min-w-0 flex-1 truncate text-[13px] font-black text-white">{ar ? w.ar : w.en}</span>
                            <button type="button" aria-pressed={ly.visible}
                              aria-label={`${L("إظهار", "Show")} ${ar ? w.ar : w.en}`}
                              onClick={() => setLayer(w.key, { visible: !ly.visible }, i)}
                              className={`rounded-lg px-2 py-1 text-[12px] font-black ${ly.visible ? "bg-cyan-400/20 text-cyan-100" : "bg-white/10 text-white/50"}`}>
                              {ly.visible ? "👁" : "—"}
                            </button>
                            <button type="button" aria-label={`${L("حذف", "Remove")} ${ar ? w.ar : w.en}`}
                              onClick={() => toggleWidget(w.key)}
                              className="rounded-lg bg-red-500/15 px-2 py-1 text-[12px] font-black text-red-300">✕</button>
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-1.5">
                            {([["x", L("أفقي", "X")], ["y", L("عمودي", "Y")], ["scale", L("حجم", "Size")]] as const).map(([field, label]) => (
                              <label key={field} className="block">
                                <span className="mb-0.5 block text-[10.5px] font-bold text-[#8fa3ba]">{label}</span>
                                <input type="range" aria-label={`${label} ${ar ? w.ar : w.en}`}
                                  value={ly[field]} min={field === "scale" ? 50 : 0} max={field === "scale" ? 200 : 85}
                                  onChange={(e) => {
                                    let v = Number(e.target.value);
                                    if (collector.snap && field !== "scale") v = Math.round(v / 5) * 5;
                                    setLayer(w.key, { [field]: v }, i);
                                  }}
                                  className="w-full accent-cyan-400" />
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {!selectedWidgets.length && (
                      <p className="text-[12.5px] text-[#8fa3ba]">{L("أضف أول ودجت من زر +", "Add your first widget from the + button")}</p>
                    )}
                  </div>
                </aside>
              </div>
              <div className="border-t border-white/10 px-4 py-3">
                <p className="text-[13.5px] font-bold text-white">
                  {L("رابط المشهد الواحد", "Your single scene link")} · {selectedWidgets.length} {L("عناصر مختارة", "elements selected")}
                </p>
                <CopyRow link={link} ar={ar} copiedKey="collector" copied={copied} onCopy={copy} />
                {!link && <p className="mt-2 text-[13px] text-[#8fa3ba]">{L("اختر عنصراً واحداً على الأقل ليظهر الرابط.", "Select at least one element to get the link.")}</p>}
              </div>
            </section>
          )}

          {view === "scenes" && (
            <section className={navyCard}>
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
              <CopyRow link={link} ar={ar} copiedKey="collector-scenes" copied={copied} onCopy={copy} />
            </section>
          )}

          {view === "widgets" && (
            <>
              <SearchBox label={L("ابحث عن ودجت…", "Search a widget…")} value={q} onChange={setQ} />
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {list.map((w) => {
                  const on = collector.selected.includes(w.key);
                  return (
                    <button key={w.key} type="button" aria-pressed={on} onClick={() => toggleWidget(w.key)}
                      className={`rounded-3xl border p-4 text-start transition ${on ? "border-cyan-300/60 bg-cyan-400/[0.08]" : "border-white/10 bg-[#0a1322] hover:bg-white/[0.05]"}`}>
                      <span className="flex items-start justify-between">
                        <span className="text-[30px]" aria-hidden="true">{w.icon}</span>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-black ${on ? "bg-cyan-400 text-black" : "bg-white/10 text-white/50"}`}>{on ? "✓" : "+"}</span>
                      </span>
                      <span className="mt-2 block text-[14.5px] font-black text-white">{ar ? w.ar : w.en}</span>
                      <span className="text-[11.5px] font-bold text-emerald-300">{L("مجاني", "Free")}</span>
                    </button>
                  );
                })}
              </div>
              {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في ودجت بهالبحث.", "No widget matches this search.")}</p>}
              <section className={navyCard}>
                <h2 className="text-[16px] font-black text-white">
                  {L("رابطك الواحد", "Your single link")} · {selectedWidgets.length} {L("عناصر مختارة", "elements selected")}
                </h2>
                <CopyRow link={link} ar={ar} copiedKey="collector-w" copied={copied} onCopy={copy} />
                <p className="mt-2 text-[12.5px] text-[#8fa3ba]">
                  {L("الرابط يحمل العناصر المختارة نفسها، وصفحة الأوفرلاي تعرضها مجتمعة بشاشة وحدة.", "The link carries the selected elements themselves; the overlay page renders them together on one screen.")}
                </p>
              </section>
            </>
          )}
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
      const hour = now.getHours();
      const activePeriod = hour >= 4 && hour < 12 ? "morning" : hour >= 15 && hour < 20 ? "evening" : "day";
      const PERIODS = [
        { key: "morning", icon: "☀", ar: "من الفجر حتى الظهر", en: "Fajr to noon", subAr: "أذكار الصباح", subEn: "Morning adhkar" },
        { key: "evening", icon: "🌇", ar: "من العصر حتى العشاء", en: "Asr to Isha", subAr: "أذكار المساء", subEn: "Evening adhkar" },
        { key: "day", icon: "🌙", ar: "باقي اليوم", en: "Rest of the day", subAr: "تسبيح وتحميد واستغفار", subEn: "Tasbih, tahmid and istighfar" },
        { key: "friday", icon: "🌙", ar: "من مغرب الخميس حتى مغرب الجمعة", en: "Thursday sunset to Friday sunset", subAr: "الصلاة على النبي ﷺ بين الأذكار", subEn: "Salawat between adhkar" },
      ];
      const enabledList = ADHKAR.filter((d) => ramadan.enabledDhikr[d] !== false);
      const shownDhikr = enabledList[testKey % Math.max(1, enabledList.length)] ?? ADHKAR[0]!;
      const SHAPES = [
        { key: "text", ar: "كتابة فقط", en: "Text only", icon: "ذِكر" },
        { key: "lanterns", ar: "ليلة الفوانيس", en: "Lantern night", icon: "🏮" },
        { key: "mihrab", ar: "المحراب", en: "Mihrab", icon: "🕌" },
        { key: "crescent", ar: "الهلال", en: "Crescent", icon: "🌙" },
      ];
      return (
        <main className="card-in space-y-4 pt-1">
          <FreeBanner ar={ar} />
          <section className="relative overflow-hidden rounded-[26px] border border-amber-300/20 bg-[radial-gradient(85%_110%_at_50%_0%,#2a1c05,#0d0903_70%)] px-5 py-6">
            <h1 className="flex items-center gap-3 text-[28px] font-black text-amber-100">
              <span aria-hidden="true">🌙</span> {L("رمضان والأذكار", "Ramadan & adhkar")}
            </h1>
            <p className="mt-1 text-[14.5px] text-amber-100/75">
              {L("أذكار تظهر على بثّك طوال السنة، وتنبيه الأذان، وإضافات رمضان، في مكان واحد — وكلها مجانية.",
                 "Adhkar on your stream all year, adhan alerts, and Ramadan extras in one place — all free.")}
            </p>
            <div className="mt-4 flex gap-5 border-b border-amber-200/15" role="tablist" aria-label={L("تبويبات رمضان", "Ramadan tabs")}>
              {[
                { key: "adhkar", label: L("أذكار البث", "Stream adhkar") },
                { key: "extras", label: L("إضافات رمضان", "Ramadan extras") },
              ].map((o) => (
                <button key={o.key} type="button" role="tab" aria-selected={ramadan.tab === o.key}
                  onClick={() => setRamadan({ tab: o.key })}
                  className={`pb-2.5 text-[15.5px] font-black transition ${ramadan.tab === o.key ? "text-amber-200 underline decoration-amber-400 decoration-[3px] underline-offset-8" : "text-amber-100/55 hover:text-amber-100"}`}>
                  {o.label}
                </button>
              ))}
            </div>

            {ramadan.tab === "adhkar" ? (
              <>
                <div className={`relative mt-4 overflow-hidden rounded-3xl border border-amber-200/20 ${ramadan.orient === "portrait" ? "mx-auto aspect-[9/16] max-w-[300px]" : "aspect-video"}`}
                  style={{ background: ramadan.bg === "light"
                    ? "linear-gradient(150deg,#fef3c7,#fde68a)"
                    : ramadan.bg === "camera"
                      ? "linear-gradient(150deg,#1e293b,#0f172a)"
                      : "radial-gradient(90%_120%_at_50%_20%,#14532d,#052e16_55%,#02120a)" }}>
                  <span className="absolute start-3 top-3 rounded-md bg-rose-500 px-2.5 py-1 text-[11.5px] font-black text-white">{L("مباشر", "LIVE")}</span>
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                    {ramadan.shape === "lanterns" && <p className="mb-2 text-[30px]" aria-hidden="true">🏮 🌙 🏮</p>}
                    {ramadan.shape === "crescent" && <p className="mb-2 text-[34px]" aria-hidden="true">🌙</p>}
                    {ramadan.shape === "mihrab" && <p className="mb-2 text-[30px]" aria-hidden="true">🕌</p>}
                    <p key={testKey} className="tpl-pop font-black leading-relaxed drop-shadow"
                      style={{ fontSize: Math.max(20, ramadan.fontSize + 8), color: ramadan.color }}>
                      {ramadan.showOnStream ? shownDhikr : L("تنبيه الأذان فقط", "Adhan alert only")}
                    </p>
                    {ramadan.dua && <p className="mt-2 text-[14px] font-bold text-amber-100/90">🤲 {ramadan.dua}</p>}
                  </div>
                </div>
                <p className="mt-2 text-center text-[12.5px] text-amber-100/60">
                  {L("مدة الظهور 6 ثوانٍ، ثم استراحة 20 ثانية. في المعاينة تقصر الاستراحة إلى ثانيتين.", "Shows for 6 seconds, then a 20-second break. In preview the break shortens to 2 seconds.")}
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {[
                    { key: "landscape", label: L("عرضي", "Landscape"), field: "orient" as const },
                    { key: "portrait", label: L("طولي", "Portrait"), field: "orient" as const },
                    { key: "game", label: L("بث لعبة", "Game stream"), field: "bg" as const },
                    { key: "camera", label: L("كاميرا", "Camera"), field: "bg" as const },
                    { key: "light", label: L("خلفية فاتحة", "Light background"), field: "bg" as const },
                  ].map((o) => {
                    const active = ramadan[o.field] === o.key;
                    return (
                      <button key={o.key} type="button" aria-pressed={active}
                        onClick={() => setRamadan({ [o.field]: o.key })}
                        className={`rounded-xl border px-4 py-2 text-[13px] font-black transition ${active ? "border-amber-300/70 bg-amber-400/15 text-amber-100" : "border-white/15 bg-white/[0.04] text-white/80 hover:bg-white/10"}`}>
                        {o.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <GoldToggle label={L("الصوت", "Sound")} on={ramadan.soundOn} onChange={(v) => setRamadan({ soundOn: v })} />
                  <span className="text-[14px] font-black text-white">🔊 {L("الصوت", "Sound")}</span>
                  <input type="range" aria-label={L("مستوى الصوت", "Volume")} value={ramadan.volume} min={0} max={100}
                    onChange={(e) => setRamadan({ volume: Number(e.target.value) })} className="flex-1 accent-amber-400" />
                  <span className="text-[12.5px] font-black text-amber-200" dir="ltr">{ramadan.volume}%</span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <button type="button" onClick={() => { setTestKey((n) => n + 1); if (ramadan.soundOn) beep(784, 0.25); }}
                    className="h-12 rounded-2xl bg-cyan-400 text-[14.5px] font-black text-black transition hover:brightness-110">
                    {L("شاهد الذكر التالي", "See next dhikr")}
                  </button>
                  <button type="button" onClick={() => { setTestKey((n) => n + 1); if (ramadan.soundOn) beep(587, 0.3); }}
                    className="h-12 rounded-2xl border border-white/20 bg-white/[0.05] text-[14.5px] font-black text-white transition hover:bg-white/10">
                    {L("جرّب العدّاد قبل الأذان", "Try pre-adhan countdown")}
                  </button>
                  <button type="button" onClick={() => { setTestKey((n) => n + 1); if (ramadan.soundOn) beep(523, 0.4); }}
                    className="h-12 rounded-2xl border border-white/20 bg-white/[0.05] text-[14.5px] font-black text-white transition hover:bg-white/10">
                    {L("جرّب لحظة الأذان", "Try adhan moment")}
                  </button>
                </div>
                <button type="button" disabled={!base}
                  onClick={() => { const l = widgetLink("hearts", "ramadan"); if (l) copy("ramadan-gold", l); }}
                  className="mt-2 h-13 w-full rounded-2xl bg-gradient-to-l from-amber-200 via-amber-400 to-amber-500 px-5 py-3.5 text-[16px] font-black text-black shadow-[0_14px_34px_-12px_rgba(251,191,36,.7)] transition hover:brightness-105 disabled:opacity-50">
                  {copied === "ramadan-gold" ? L("اننسخ رابط البث ✓", "Stream link copied ✓") : `⧉ ${L("انسخ رابط البث", "Copy stream link")}`}
                </button>
                <p className="mt-2 text-center text-[12.5px] text-amber-100/60">
                  {L("أضف الرابط مرة واحدة في OBS أو TikTok LIVE Studio كمصدر متصفح، وكل تعديل هنا يصل إليه وحده.",
                     "Add the link once in OBS or TikTok LIVE Studio as a browser source; every edit here reaches it automatically.")}
                </p>
              </>
            ) : (
              <div className="mt-4">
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
                <CopyRow link={widgetLink("hearts", "ramadan")} ar={ar} copiedKey="ramadan" copied={copied} onCopy={copy} />
              </div>
            )}
          </section>

          <section className={navyCard}>
            <h2 className="text-[18px] font-black text-white">{L("المحتوى", "Content")}</h2>
            <div className="mt-2 flex items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-black text-white">{L("إظهار الأذكار على البث", "Show adhkar on stream")}</p>
                <p className="text-[12.5px] text-[#8fa3ba]">{L("عند إيقافها يبقى تنبيه الأذان وحده", "When off, only the adhan alert remains")}</p>
              </div>
              <GoldToggle label={L("إظهار الأذكار على البث", "Show adhkar on stream")} on={ramadan.showOnStream}
                onChange={(v) => setRamadan({ showOnStream: v })} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2" role="tablist" aria-label={L("مصدر الأذكار", "Adhkar source")}>
              {[
                { key: "time", label: L("حسب الوقت", "By time") },
                { key: "general", label: L("أذكار عامة", "General adhkar") },
                { key: "mine", label: L("عباراتي", "My phrases") },
              ].map((o) => (
                <button key={o.key} type="button" role="tab" aria-selected={ramadan.mode === o.key}
                  onClick={() => setRamadan({ mode: o.key })}
                  className={`h-11 rounded-xl border text-[13.5px] font-black transition ${ramadan.mode === o.key ? "border-amber-300/70 bg-amber-400/15 text-amber-100" : "border-white/12 bg-white/[0.03] text-white/80 hover:bg-white/10"}`}>
                  {o.label}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#8fa3ba]">
              {L("تتغيّر الأذكار وحدها حسب ساعة جهازك، وتصبح أدق عندما تختار مدينتك. اضغط أي وقت لتشاهد أذكاره.",
                 "Adhkar change automatically with your device clock, and get more precise when you pick your city. Tap any period to see its adhkar.")}
            </p>
            <div className="mt-3 space-y-2">
              {PERIODS.map((p) => {
                const isNow = p.key === activePeriod || p.key === "friday";
                return (
                  <button key={p.key} type="button" aria-pressed={ramadan.period === p.key}
                    onClick={() => setRamadan({ period: p.key })}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-start transition ${ramadan.period === p.key ? "border-amber-300/50 bg-amber-400/[0.08]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                    <span className="text-[20px]" aria-hidden="true">{p.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-black text-white">{ar ? p.ar : p.en}</span>
                      <span className="block truncate text-[12px] text-[#8fa3ba]">{ar ? p.subAr : p.subEn}</span>
                    </span>
                    {isNow && <span className="shrink-0 rounded-full bg-amber-300 px-2.5 py-0.5 text-[11px] font-black text-black">{L("الآن", "Now")}</span>}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-[14.5px] font-black text-white">{L("شغّل الأذكار التي تريدها", "Enable the adhkar you want")}</p>
            <div className="mt-2 space-y-1.5">
              {ADHKAR.map((dhikr) => {
                const on = ramadan.enabledDhikr[dhikr] !== false;
                const count = ramadan.counts[dhikr] ?? 0;
                return (
                  <div key={dhikr} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-2.5">
                    <GoldToggle label={dhikr} on={on}
                      onChange={(v) => setRamadan({ enabledDhikr: { ...ramadan.enabledDhikr, [dhikr]: v } })} />
                    <p className="min-w-0 flex-1 font-black leading-relaxed" style={{ fontSize: ramadan.fontSize, color: on ? ramadan.color : "#64748b" }}>{dhikr}</p>
                    <button type="button" aria-label={`${L("عدّ", "Count")} ${dhikr}`}
                      onClick={() => {
                        const next = count + 1;
                        if (next === ramadan.target) beep(1175, 0.3);
                        setRamadan({ counts: { ...ramadan.counts, [dhikr]: next } });
                      }}
                      className="shrink-0 rounded-xl bg-amber-400/15 px-3.5 py-2 text-[12.5px] font-black text-amber-100 transition hover:bg-amber-400/25">
                      {L("سبّح", "Count")} · {count}/{ramadan.target}{count >= ramadan.target ? " ✓" : ""}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="flex-1 text-[14.5px] font-black text-white">
                {L("مجموع تسبيحك", "Your total dhikr")}: <span className="text-amber-300">{total.toLocaleString()}</span>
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

          <section className={navyCard}>
            <h2 className="text-[18px] font-black text-white">{L("الشكل", "Shape")}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SHAPES.map((s) => (
                <button key={s.key} type="button" aria-pressed={ramadan.shape === s.key}
                  onClick={() => setRamadan({ shape: s.key })}
                  className={`rounded-2xl border px-3 py-4 text-center transition ${ramadan.shape === s.key ? "border-amber-300/70 bg-amber-400/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <span className="block text-[26px] font-black text-amber-200" aria-hidden="true">{s.icon}</span>
                  <span className="mt-1.5 block text-[13px] font-black text-white">{ar ? s.ar : s.en}</span>
                </button>
              ))}
            </div>
            <CopyRow link={widgetLink("hearts", `ramadan-${ramadan.shape}`)} ar={ar} copiedKey="ramadan-shape" copied={copied} onCopy={copy} />
          </section>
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
      const stripGifts = GIFTS.slice(-8).reverse().slice(0, giftPrefs.visibleCount);
      const stripCounts = [10, 5, 0, 3, 1, 7, 2, 4];
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("معرض الهدايا", "Gift gallery")} sub={L("معرض صاحب البث الأصلي، بهداياه وداعميه من TikTok — مجاناً.", "The streamer's own gallery, with their TikTok gifts and supporters — free.")} />
          <FreeBanner ar={ar} />
          <section className="overflow-hidden rounded-[22px] border border-cyan-200/12 bg-[#081120]">
            <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3">
              <p className="flex items-center gap-2 text-[14.5px] font-black text-white">
                🎬 {L("معاينة شريط البث", "Stream strip preview")}
              </p>
              <div className="ms-auto flex rounded-xl border border-white/15 p-1" role="tablist" aria-label={L("اتجاه الشريط", "Strip orientation")}>
                {[
                  { key: "horizontal", label: L("أفقي", "Horizontal") },
                  { key: "vertical", label: L("عمودي", "Vertical") },
                ].map((o) => (
                  <button key={o.key} type="button" role="tab" aria-selected={giftPrefs.orient === o.key}
                    onClick={() => setGiftPrefs({ orient: o.key })}
                    className={`rounded-lg px-3.5 py-1.5 text-[13px] font-black transition ${giftPrefs.orient === o.key ? "bg-cyan-400/25 text-cyan-100" : "text-white/70 hover:text-white"}`}>
                    {o.label}
                  </button>
                ))}
              </div>
              <span className="rounded-full border border-amber-300/40 bg-amber-400/10 px-3 py-1 text-[11.5px] font-black text-amber-200">
                {L("معاينة تجريبية", "Demo preview")}
              </span>
            </div>
            <p className="px-4 pt-3 text-[13px] font-bold text-[#8fa3ba]">
              {L("معرض الهدايا متاح مجاناً بالكامل عندنا، بدون خطة مدفوعة.", "The gift gallery is fully free here — no paid plan.")}
            </p>
            {giftPrefs.showTitle && (
              <p className="px-4 pt-1 text-center text-[16px] font-black text-white">{L("معرض هدايا", "Gift gallery")} {props.displayName || "Tik Fynum"}</p>
            )}
            <div className={`flex gap-3 overflow-x-auto px-4 py-5 ${giftPrefs.orient === "vertical" ? "mx-auto max-w-[240px] flex-col items-center" : "justify-start sm:justify-center"}`}
              style={{ transform: `scale(${giftPrefs.barSize / 100})`, transformOrigin: "top center" }}>
              {stripGifts.map((g, i) => {
                const got = stripCounts[i] ?? 0;
                const target = [10, 10, 8, 3, 4, 10, 5, 6][i] ?? 10;
                return (
                  <div key={g.name} className="flex w-[104px] shrink-0 flex-col items-center text-center">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 text-[15px]"
                      style={{ borderColor: giftPrefs.glow, background: "rgba(0,0,0,.55)", boxShadow: `0 0 16px ${giftPrefs.glow}66` }} aria-hidden="true">
                      👤
                    </span>
                    <div className={`relative mt-1 flex h-24 w-full items-end justify-center ${giftPrefs.animated ? "widget-floaty" : ""}`}>
                      <span className="absolute inset-x-3 bottom-4 top-0 rounded-t-full opacity-70"
                        style={{ background: `radial-gradient(60% 90%_at_50%_100%, ${giftPrefs.glow}55, transparent 75%)` }} aria-hidden="true" />
                      <span className="relative pb-3 text-[46px] leading-none drop-shadow-[0_10px_18px_rgba(0,0,0,.7)]" aria-hidden="true">{g.icon}</span>
                    </div>
                    <span className="h-3 w-20 rounded-[50%] border border-white/20 bg-gradient-to-b from-slate-600 to-slate-900 shadow-lg" aria-hidden="true" />
                    <p className="mt-1.5 text-[13px] font-black text-white" dir="ltr">{got} / {target}</p>
                    <p className="text-[11.5px] font-bold text-[#8fa3ba]">{ar ? g.ar : g.name}</p>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-center gap-2 pb-4">
              <button type="button" aria-label={L("السابق", "Previous")} onClick={() => setTestKey((n) => n - 1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white transition hover:bg-white/10">‹</button>
              <button type="button" aria-label={giftPrefs.animated ? L("إيقاف الحركة", "Pause motion") : L("تشغيل الحركة", "Play motion")}
                onClick={() => setGiftPrefs({ animated: !giftPrefs.animated })}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white transition hover:bg-white/10">
                {giftPrefs.animated ? "⏸" : "▶"}
              </button>
              <button type="button" aria-label={L("التالي", "Next")} onClick={() => setTestKey((n) => n + 1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white transition hover:bg-white/10">›</button>
            </div>
            <p className="px-4 text-[12px] text-[#8fa3ba]">{L("بيانات تجريبية للتصميم — الأعداد الحقيقية توصل مع ربط TikTok الرسمي.", "Demo data for the design — real counts arrive with official TikTok linking.")}</p>
            <div className="px-4 pb-4"><CopyRow link={widgetLink("giftbar", "gallery")} ar={ar} copiedKey="giftbar" copied={copied} onCopy={copy} /></div>
          </section>

          <section className={navyCard}>
            <h2 className="text-[18px] font-black text-white">{L("تصميم الشريط", "Strip design")}</h2>
            <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.03] px-4 py-3">
              <input type="checkbox" checked={giftPrefs.showTitle} aria-label={L("إظهار عنوان المعرض", "Show gallery title")}
                onChange={(e) => setGiftPrefs({ showTitle: e.target.checked })} className="h-4.5 w-4.5 accent-cyan-400" />
              <span className="text-[14px] font-bold text-white">{L("إظهار عنوان المعرض", "Show gallery title")}</span>
            </label>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              <SelectIn label={L("طريقة الحركة", "Motion mode")} value={giftPrefs.motionMode}
                onChange={(v) => setGiftPrefs({ motionMode: v })}
                options={[
                  { key: "groups", label: L("مجموعات متتابعة", "Sequential groups") },
                  { key: "scroll", label: L("تمرير مستمر", "Continuous scroll") },
                  { key: "fade", label: L("تلاشي وتبديل", "Fade swap") },
                ]} />
              <SelectIn label={L("لون الإضاءة", "Light color")} value={giftPrefs.light}
                onChange={(v) => setGiftPrefs({ light: v, glow: v === "gold" ? "#edca83" : v === "cyan" ? "#67e8f9" : v === "rose" ? "#fda4af" : "#bfff3c" })}
                options={[
                  { key: "gold", label: L("ذهب ساتاني", "Satin gold") },
                  { key: "cyan", label: L("سماوي نيون", "Neon cyan") },
                  { key: "rose", label: L("وردي", "Rose") },
                  { key: "lime", label: L("ليموني فينوم", "Fynum lime") },
                ]} />
              <div>
                <ColorIn label={L("لون التوهّج", "Glow color")} value={giftPrefs.glow} onChange={(v) => setGiftPrefs({ glow: v })} />
                <button type="button" onClick={() => setGiftPrefs({ glow: "#edca83", light: "gold" })}
                  className="rounded-lg bg-white/10 px-3 py-1.5 text-[12px] font-black text-white transition hover:bg-white/20">
                  {L("لون النمط", "Pattern color")}
                </button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Slider label={L("سرعة الحركة", "Motion speed")} value={giftPrefs.speed} min={25} max={200} unit="%"
                onChange={(v) => setGiftPrefs({ speed: v })} />
              <SelectIn label={L("كل الهدايا", "Which gifts")} value={giftPrefs.which}
                onChange={(v) => setGiftPrefs({ which: v })}
                options={[
                  { key: "all", label: L("كل الهدايا", "All gifts") },
                  { key: "favorites", label: L("المفضلة فقط", "Favorites only") },
                  { key: "big", label: L("الكبيرة فقط", "Big gifts only") },
                ]} />
              <Slider label={L("الهدايا الظاهرة", "Visible gifts")} value={giftPrefs.visibleCount} min={3} max={8}
                onChange={(v) => setGiftPrefs({ visibleCount: v })} />
              <Slider label={L("مدة عرض المجموعة", "Group display seconds")} value={giftPrefs.groupSeconds} min={2} max={20} unit="s"
                onChange={(v) => setGiftPrefs({ groupSeconds: v })} />
              <Slider label={L("حجم الشريط", "Strip size")} value={giftPrefs.barSize} min={60} max={140} unit="%"
                onChange={(v) => setGiftPrefs({ barSize: v })} />
              <Toggle label={L("الحركة", "Motion")} on={giftPrefs.animated} onChange={(v) => setGiftPrefs({ animated: v })} />
            </div>
            <p className="mt-1 text-[12.5px] text-[#8fa3ba]">
              {L("سرعة الانتقال والمؤثرات، مستقلة عن مدة عرض الهدية.", "Transition and effect speed, independent of gift display duration.")}
            </p>
            <button type="button" onClick={() => copy("gift-save", widgetLink("giftbar", "gallery") ?? "")}
              className="mt-3 h-11 rounded-xl bg-cyan-400 px-6 text-[14px] font-black text-black transition hover:brightness-110">
              ✓ {copied === "gift-save" ? L("انحفظ واننسخ الرابط", "Saved & link copied") : L("حفظ التغييرات", "Save changes")}
            </button>
          </section>

          <SearchBox label={L("ابحث عن هدية…", "Search a gift…")} value={q} onChange={setQ} />
          <Tabs label={L("فلتر قيمة الهدية", "Gift value filter")} value={range} onChange={setTab}
            options={[
              { key: "all", label: L("الكل", "All") },
              { key: "low", label: "1–10 🪙" },
              { key: "mid", label: "11–100 🪙" },
              { key: "high", label: "101–1000 🪙" },
              { key: "mega", label: "+1000 🪙" },
            ]} />
          <section className={navyCard}>
            <Chips label={L("الترتيب", "Sort")} value={giftPrefs.sort} onChange={(v) => setGiftPrefs({ sort: v })}
              options={[{ key: "value", label: L("حسب القيمة", "By value") }, { key: "name", label: L("حسب الاسم", "By name") }]} />
          </section>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {list.map((g) => {
              const fav = giftPrefs.favorites.includes(g.name);
              return (
                <section key={g.name} className={`${navyCard} text-center`}>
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
      const manualRows = ranking.manual.map((m) => ({ name: m.name, points: m.points }));
      const allRows = [...sortedSupporters, ...manualRows].sort((a, b) => b.points - a.points);
      const shown = allRows.slice(0, ranking.count);
      const previewRows = shown.length ? shown : [
        { name: "—", points: 0 }, { name: "—", points: 0 }, { name: "—", points: 0 },
      ];
      const searchRows = allRows.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
      const defaults = { period: "all", design: "podium", sortType: "points", count: 3, color: "#ef4444", style: "all", font: "cairo", direction: "right", entrance: "current" };
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("تصنيف الداعمين", "Supporter ranking")}
            sub={L("فترات التصنيف وإعدادات عرض الداعمين — كلها مجانية.", "Ranking periods and supporter display settings — all free.")} />
          <FreeBanner ar={ar} />
          <section className={navyCard}>
            <h2 className="text-[16px] font-black text-white">{L("معاينة ورابط OBS", "Preview & OBS link")}</h2>
            <CopyRow link={widgetLink("podium", `ranking-${ranking.period}-${ranking.sortType}`)} ar={ar} copiedKey="ranking" copied={copied} onCopy={copy} />
            <div className="relative mt-4 overflow-hidden rounded-3xl border border-white/10 px-4 py-6"
              style={{ background: `radial-gradient(70%_100%_at_50%_40%, ${ranking.color}33, #050b16 75%)`, backgroundImage: `radial-gradient(70%_100%_at_50%_40%, ${ranking.color}33, transparent 75%), repeating-conic-gradient(#0d1524 0% 25%, #080f1c 0% 50%)`, backgroundSize: "auto, 26px 26px" }}>
              <div className="mx-auto max-w-[460px] space-y-2" style={{ transform: `scale(${ranking.size / 100})`, transformOrigin: "top center" }}>
                {previewRows.slice(0, Math.min(5, Math.max(3, ranking.count))).map((s, i) => (
                  <div key={`${s.name}-${i}`} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${ranking.direction === "left" ? "flex-row-reverse" : ""}`}
                    style={{ borderColor: `${ranking.color}55`, background: `linear-gradient(90deg, ${ranking.color}26, rgba(0,0,0,.55))`, marginInlineStart: `${i * 22}px` }}>
                    {ranking.showAvatar && <Avatar name={s.name === "—" ? "?" : s.name} size={34} />}
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-black"
                      style={{ background: i === 0 ? "#fbbf24" : i === 1 ? "#e5e7eb" : i === 2 ? "#d97706" : "#94a3b8" }}>{i + 1}</span>
                    {i === 0 && <span aria-hidden="true">👑</span>}
                    <span className="min-w-0 flex-1 truncate text-[14.5px] font-black text-white">{s.name}</span>
                    {ranking.showPoints && (
                      <span className="shrink-0 rounded-full border px-2.5 py-1 text-[12.5px] font-black text-white"
                        style={{ borderColor: `${ranking.color}88`, background: "rgba(0,0,0,.5)" }} dir="ltr">
                        🪙 {s.points.toLocaleString()}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              {!shown.length && (
                <p className="mt-3 text-center text-[12.5px] text-[#8fa3ba]">{L("معاينة توضيحية — الداعمون الحقيقيون بيظهروا بس توصل أحداث دعم.", "Illustrative preview — real supporters appear once support events arrive.")}</p>
              )}
            </div>
          </section>

          <section className={navyCard}>
            <h2 className="text-[18px] font-black text-white">{L("تصنيف الداعمين", "Supporter ranking")}</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#8fa3ba]">
              {L("تُجمع التفاعلات الحقيقية تلقائياً. الفترات اليومية والأسبوعية والشهرية بتوقيت UTC؛ الأسبوع يبدأ الاثنين.",
                 "Real interactions are collected automatically. Daily, weekly and monthly periods use UTC; the week starts Monday.")}
            </p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <SelectIn label={L("التصنيف", "Ranking")} value={ranking.sortType} onChange={(v) => setRanking({ sortType: v })}
                options={[
                  { key: "points", label: L("الدعم بالعملات", "Support by coins") },
                  { key: "gifts", label: L("الهدايا", "Gifts") },
                  { key: "likes", label: L("الإعجابات", "Likes") },
                  { key: "follows", label: L("المتابعات", "Follows") },
                ]} />
              <SelectIn label={L("الفترة", "Period")} value={ranking.period} onChange={(v) => setRanking({ period: v })}
                options={[
                  { key: "day", label: L("اليوم", "Today") }, { key: "week", label: L("الأسبوع", "Week") },
                  { key: "month", label: L("الشهر", "Month") }, { key: "all", label: L("كل الوقت", "All time") },
                ]} />
              <SelectIn label={L("عدد المراكز", "Number of places")} value={String(ranking.count)}
                onChange={(v) => setRanking({ count: Number(v) })}
                options={[3, 5, 10, 15, 20].map((n) => ({ key: String(n), label: String(n) }))} />
              <div className="py-1.5">
                <StyleFilter ar={ar} value={ranking.style} onChange={(v) => setRanking({ style: v })} />
              </div>
              <SelectIn label={L("التصميم", "Design")} value={ranking.design} onChange={(v) => setRanking({ design: v })}
                options={[
                  { key: "podium", label: L("افتراضي — منصة", "Default — podium") },
                  { key: "list", label: L("قائمة صفوف", "Row list") },
                  { key: "cards", label: L("بطاقات", "Cards") },
                ]} />
              <SelectIn label={L("الخط", "Font")} value={ranking.font} onChange={(v) => setRanking({ font: v })}
                options={[
                  { key: "cairo", label: L("القاهرة – عصري وعريض", "Cairo – modern bold") },
                  { key: "plex", label: "IBM Plex Sans Arabic" },
                  { key: "system", label: L("خط النظام", "System font") },
                ]} />
            </div>
            <ColorIn label={L("اللون", "Color")} value={ranking.color} onChange={(v) => setRanking({ color: v })} />
            <button type="button" onClick={() => setRanking({ color: "#ef4444" })}
              className="text-[13px] font-bold text-cyan-200 underline-offset-4 hover:underline">
              ↺ {L("استعادة ألوان التصميم الأصلية", "Restore original design colors")}
            </button>
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectIn label={L("اتجاه العرض", "Display direction")} value={ranking.direction}
                onChange={(v) => setRanking({ direction: v })}
                options={[
                  { key: "right", label: L("الصورة يمين", "Avatar right") },
                  { key: "left", label: L("الصورة يسار", "Avatar left") },
                ]} />
              <div>
                <SelectIn label={`${L("حركة الدخول", "Entrance motion")} · ${L("جديد", "New")}`} value={ranking.entrance}
                  onChange={(v) => setRanking({ entrance: v })}
                  options={[
                    { key: "current", label: L("العرض الحالي", "Current display") },
                    { key: "cascade", label: L("ظهور متتابع", "Cascade in") },
                    { key: "glow", label: L("لمعة محيطة", "Surrounding glow") },
                  ]} />
                <p className="text-[12px] leading-relaxed text-[#8fa3ba]">
                  {L("تظهر المراكز بالتتابع، ثم تبقى النتائج واضحة. اللمعة المحيطة جزء دائم من التصميم.",
                     "Places appear in sequence, then results stay clear. The surrounding glow is a permanent part of the design.")}
                </p>
              </div>
            </div>
            <Slider label={L("حجم العرض", "Display size")} value={ranking.size} min={60} max={160} unit="%" onChange={(v) => setRanking({ size: v })} />
            <Toggle label={L("إظهار النقاط", "Show points")} on={ranking.showPoints} onChange={(v) => setRanking({ showPoints: v })} />
            <Toggle label={L("إظهار الأفاتار", "Show avatar")} on={ranking.showAvatar} onChange={(v) => setRanking({ showAvatar: v })} />
            <SaveBar ar={ar}
              onSave={() => copy("ranking-save", widgetLink("podium", `ranking-${ranking.period}-${ranking.sortType}`) ?? "")}
              onCancel={() => setRanking({ ...defaults })}
              onReset={() => setRanking({ ...defaults, manual: ranking.manual })} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setModal("add-supporter")}
                className="h-11 rounded-xl border border-cyan-300/40 px-5 text-[13.5px] font-black text-cyan-100 transition hover:bg-cyan-400/10">
                + {L("إضافة داعم", "Add supporter")}
              </button>
              <button type="button" onClick={() => setRanking({ manual: [] })}
                className="h-11 rounded-xl border border-white/20 px-5 text-[13.5px] font-bold text-white transition hover:bg-white/10">
                ↺ {L("إعادة تعيين", "Reset")}
              </button>
            </div>
            <div className="mt-4">
              <SearchBox label={L("بحث بالاسم أو اليوزر أو المعرف", "Search by name, username or ID")} value={q} onChange={setQ} />
              <div className="mt-3 space-y-1.5">
                {searchRows.map((s, i) => (
                  <div key={`${s.name}-${i}`} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3.5 py-2.5">
                    <span className="w-7 text-center text-[14px] font-black" style={{ color: ranking.color }}>{i + 1}</span>
                    <Avatar name={s.name} size={34} />
                    <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-white">{s.name}</span>
                    <span className="text-[13.5px] font-black" style={{ color: ranking.color }} dir="ltr">🪙 {s.points.toLocaleString()}</span>
                  </div>
                ))}
                {!searchRows.length && (
                  <p className="py-3 text-center text-[13.5px] text-[#8fa3ba]">{L("لا توجد نتائج لهذه الفترة أو البحث.", "No results for this period or search.")}</p>
                )}
              </div>
            </div>
          </section>

          {modal === "add-supporter" && (
            <Modal title={L("إضافة داعم يدوياً", "Add a supporter manually")} onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              <TextIn label={L("اسم الداعم", "Supporter name")} value={input} onChange={setInput} />
              <NumIn label={L("النقاط / العملات", "Points / coins")} value={Number(input2) || 0} min={0} max={10000000}
                onChange={(v) => setInput2(String(v))} />
              <button type="button"
                onClick={() => {
                  if (!input.trim()) return;
                  setRanking({ manual: [...ranking.manual, { name: input.trim(), points: Number(input2) || 0 }] });
                  setInput(""); setInput2(""); setModal(null);
                }}
                className="mt-2 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">
                + {L("إضافة الداعم", "Add supporter")}
              </button>
              <p className="mt-2 text-[12.5px] text-[#8fa3ba]">{L("الداعمون اليدويون بينحفظوا بحسابك وبيظهروا بالتصنيف فوراً.", "Manual supporters are saved to your account and appear in the ranking immediately.")}</p>
            </Modal>
          )}
        </main>
      );
    }
    case "leaderboards": {
      const BOARD_DEFS = [
        { key: "likers", ar: "تصنيف الإعجابات", en: "Likes ranking", icon: "♥", color: "#f43f5e", frame: "skull" },
        { key: "gifters", ar: "تصنيف الهدايا", en: "Gifts ranking", icon: "🎁", color: "#fbbf24", frame: "gold" },
        { key: "sharers", ar: "تصنيف المشاركات", en: "Shares ranking", icon: "↗", color: "#fb923c", frame: "neon" },
        { key: "mixed", ar: "تصنيف اللايكات والهدايا", en: "Likes & gifts ranking", icon: "👑", color: "#fde68a", frame: "violet" },
        { key: "coins", ar: "تصنيف العملات", en: "Coins ranking", icon: "🪙", color: "#38bdf8", frame: "ice" },
      ];
      const FRAMES = ["royalcrown", "skull", "gold", "neon", "violet", "rose", "ice", "lime", "cloud"];
      const FRAME_NAMES: Record<string, { ar: string; en: string }> = { royalcrown: { ar: "إطار التاج الملكي", en: "Royal crown frame" }, skull: { ar: "جماجم", en: "Skulls" }, gold: { ar: "ذهب ملكي", en: "Royal gold" }, neon: { ar: "مدار النيون", en: "Neon orbit" }, violet: { ar: "بنفسجي", en: "Violet" }, rose: { ar: "وردي", en: "Rose" }, ice: { ar: "جليدي", en: "Icy" }, lime: { ar: "ليموني", en: "Lime" }, cloud: { ar: "سحاب", en: "Cloud" } };
      const defCfg = { enabled: true, period: "week", count: 5, color: "#fbbf24", size: 100, fontSize: 15, bgOpacity: 55, anim: "pop", sound: true, design: 0, title: "", showAvatars: true, showNumbers: true, position: "center", effectOn: true, effectSpeed: 1, effectPower: 1, orientation: "horizontal" as "horizontal" | "vertical" };
      const cfgOf = (key: string) => ({ ...defCfg, ...(boards.cfg[key] ?? {}) });
      const setCfgOf = (key: string, patch: Partial<typeof defCfg>) =>
        setBoards({ cfg: { ...boards.cfg, [key]: { ...cfgOf(key), ...patch } } });
      const activeDef = BOARD_DEFS.find((b) => b.key === boards.active) ?? BOARD_DEFS[0]!;
      const activeCfg = cfgOf(activeDef.key);
      const podiumNames = top3.length ? top3 : [
        { name: "—", points: 0 }, { name: "—", points: 0 }, { name: "—", points: 0 },
      ];
      const boardNames = (count: number) =>
        Array.from({ length: Math.max(3, Math.min(15, count)) }, (_, i) => sortedSupporters[i] ?? { name: "—", points: 0 });
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("لوحات الصدارة", "Leaderboards")}
            sub={L("خصّص عرض ترتيب جمهورك أثناء البث — كل اللوحات مفتوحة ومجانية.", "Customize how your audience ranking shows during the stream — every board open and free.")} />
          <FreeBanner ar={ar} />
          <StyleFilter ar={ar} value={boards.style} onChange={(v) => setBoards({ style: v })} />
          <div className="space-y-4">
            {BOARD_DEFS.map((b) => {
              const cfg = cfgOf(b.key);
              const frame = FRAMES[(FRAMES.indexOf(b.frame) + cfg.design + FRAMES.length) % FRAMES.length] ?? b.frame;
              return (
                <section key={b.key} className={`overflow-hidden rounded-[22px] border bg-[#081120] ${boards.active === b.key ? "border-cyan-300/40" : "border-cyan-200/10"}`}>
                  <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
                    <h2 className="flex items-center gap-2 text-[16.5px] font-black text-white">
                      <span style={{ color: b.color }} aria-hidden="true">{b.icon}</span> {cfg.title?.trim() ? cfg.title : (ar ? b.ar : b.en)}
                    </h2>
                    <span className="rounded-md bg-emerald-400/15 px-2 py-0.5 text-[11px] font-black text-emerald-300">{L("مجاني", "Free")}</span>
                    {!cfg.enabled && <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-black text-white/60">{L("موقوفة", "Disabled")}</span>}
                    <span className="ms-auto flex items-center gap-1.5" role="radiogroup" aria-label={`${L("اتجاه العرض", "Orientation")} ${ar ? b.ar : b.en}`}>
                      {([["horizontal", L("أفقي", "Horizontal")], ["vertical", L("عمودي", "Vertical")]] as const).map(([k, label]) => (
                        <button key={k} type="button" role="radio" aria-checked={cfg.orientation === k}
                          aria-label={`${label} ${ar ? b.ar : b.en}`}
                          onClick={() => setCfgOf(b.key, { orientation: k })}
                          className={`rounded-lg border px-3 py-1.5 text-[12px] font-black transition ${cfg.orientation === k ? "border-amber-300/70 bg-amber-400/15 text-amber-100" : "border-white/15 text-white/70 hover:bg-white/10"}`}>
                          {k === "horizontal" ? "▬" : "▮"} {label}
                        </button>
                      ))}
                    </span>
                    <button type="button" aria-label={`⚙ ${L("الإعدادات", "Settings")} ${ar ? b.ar : b.en}`}
                      onClick={() => { setBoards({ active: b.key }); setBoardModal({ key: b.key, draft: { ...cfg } }); }}
                      className="rounded-lg border border-cyan-300/40 bg-cyan-400/10 px-3 py-1.5 text-[12px] font-black text-cyan-100 transition hover:bg-cyan-400/20">
                      ⚙ {L("الإعدادات", "Settings")}
                    </button>
                  </div>
                  <div className="relative px-2 pb-2"
                    style={{ background: `radial-gradient(65%_95%_at_50%_45%, ${b.color}2e, transparent 75%)` }}>
                    <button type="button" aria-label={`${L("التصميم السابق", "Previous design")} ${ar ? b.ar : b.en}`}
                      onClick={() => setCfgOf(b.key, { design: cfg.design - 1 })}
                      className="absolute start-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl border border-white/15 bg-black/50 text-[18px] font-black text-white transition hover:bg-black/75">‹</button>
                    <button type="button" aria-label={`${L("التصميم التالي", "Next design")} ${ar ? b.ar : b.en}`}
                      onClick={() => setCfgOf(b.key, { design: cfg.design + 1 })}
                      className="absolute end-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl border border-white/15 bg-black/50 text-[18px] font-black text-white transition hover:bg-black/75">›</button>
                    <Podium3 names={cfg.orientation === "vertical" ? boardNames(cfg.count) : podiumNames} color={cfg.color === "#fbbf24" ? b.color : cfg.color} frame={frame} icon={b.icon} ar={ar} effectOn={cfg.effectOn} effectSpeed={cfg.effectSpeed} effectPower={cfg.effectPower} showAvatars={cfg.showAvatars} showNumbers={cfg.showNumbers} fontSize={cfg.fontSize} orientation={cfg.orientation} />
                    <p className="pb-1 text-center text-[12.5px] font-black text-amber-200">{ar ? FRAME_NAMES[frame]?.ar : FRAME_NAMES[frame]?.en}</p>
                  </div>
                  <div className="px-4 pb-4">
                    <LinkBar link={widgetLink("podium", `board-${b.key}`)} ar={ar}
                      copiedKey={`board-${b.key}`} copied={copied} onCopy={copy}
                      extra={(
                        <button type="button" onClick={() => setCfgOf(b.key, { ...defCfg })}
                          className="h-11 shrink-0 rounded-xl border border-white/15 px-3.5 text-[12.5px] font-black text-white transition hover:bg-white/10">
                          ↺ {L("إعادة تعيين", "Reset")}
                        </button>
                      )} />
                  </div>
                </section>
              );
            })}
          </div>

          {boardModal && (() => {
            const def = BOARD_DEFS.find((x) => x.key === boardModal.key) ?? BOARD_DEFS[0]!;
            const d = { ...defCfg, ...(boardModal.draft as Partial<typeof defCfg>) };
            const setD = (patch: Partial<typeof defCfg>) => setBoardModal({ key: def.key, draft: { ...d, ...patch } });
            const dFrame = FRAMES[(FRAMES.indexOf(def.frame) + d.design + FRAMES.length) % FRAMES.length] ?? def.frame;
            return (
              <Modal title={`⚙ ${d.title?.trim() ? d.title : (ar ? def.ar : def.en)} — ${L("الإعدادات", "Settings")}`}
                closeLabel={L("إغلاق", "Close")} onClose={() => setBoardModal(null)}>
                <div className={`relative flex min-h-[240px] flex-col overflow-hidden rounded-2xl border border-white/10 px-2 pb-2 ${d.position === "top" ? "justify-start" : d.position === "bottom" ? "justify-end" : "justify-center"}`}
                  style={{ background: `radial-gradient(65%_95%_at_50%_45%, ${d.color}2e, rgba(4,10,20,${((100 - d.bgOpacity) / 100) * 0.55}))` }}
                  aria-label={L("معاينة حية", "Live preview")}>
                  <div style={{ transform: `scale(${d.size / 100})`, transformOrigin: d.position === "top" ? "top center" : d.position === "bottom" ? "bottom center" : "center" }}>
                    {d.title?.trim() && <h3 className="pt-3 text-center text-[20px] font-black text-white">{d.title}</h3>}
                    <Podium3 names={d.orientation === "vertical" ? boardNames(d.count) : podiumNames} color={d.color === "#fbbf24" ? def.color : d.color} frame={dFrame} icon={def.icon} ar={ar}
                      effectOn={d.effectOn} effectSpeed={d.effectSpeed} effectPower={d.effectPower}
                      showAvatars={d.showAvatars} showNumbers={d.showNumbers} fontSize={d.fontSize} orientation={d.orientation} />
                    {d.orientation !== "vertical" && d.count > 3 && (
                      <ol className="mx-auto mt-2 max-w-[420px] space-y-1.5 px-2" aria-label={L("باقي المراكز", "Remaining places")}>
                        {Array.from({ length: Math.min(15, d.count) - 3 }, (_, i) => i + 3).map((idx) => (
                          <li key={idx} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/45 px-3.5 py-2">
                            {d.showNumbers && <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-[12px] font-black text-white">{idx + 1}</span>}
                            <span className="min-w-0 flex-1 truncate font-black text-white" style={{ fontSize: d.fontSize }} dir="auto">{sortedSupporters[idx]?.name ?? "—"}</span>
                            <span className="font-black" style={{ color: def.color, fontSize: d.fontSize }}>{def.icon} {(sortedSupporters[idx]?.points ?? 0).toLocaleString()}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                    <p className="pb-1 pt-1 text-center text-[12.5px] font-black text-amber-200">{ar ? FRAME_NAMES[dFrame]?.ar : FRAME_NAMES[dFrame]?.en}</p>
                  </div>
                </div>
                <p className="mt-4 text-[13.5px] font-black text-white">{L("اختر التصميم · المعاينات توضيحية", "Choose design · previews illustrative")}</p>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label={L("اختر التصميم", "Choose design")}>
                  {FRAMES.map((fr) => (
                    <button key={fr} type="button" role="radio" aria-checked={dFrame === fr}
                      aria-label={ar ? FRAME_NAMES[fr]?.ar : FRAME_NAMES[fr]?.en}
                      onClick={() => setD({ design: FRAMES.indexOf(fr) - FRAMES.indexOf(def.frame) })}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 transition ${dFrame === fr ? "border-amber-300/70 bg-amber-400/10" : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}>
                      <FramedAvatar name="—" frame={fr} size={54} effectOn={d.effectOn} effectSpeed={d.effectSpeed} effectPower={d.effectPower} />
                      <span className="text-center text-[11.5px] font-black leading-tight text-white">{ar ? FRAME_NAMES[fr]?.ar : FRAME_NAMES[fr]?.en}</span>
                      {fr === "royalcrown" && <span className="rounded-md bg-cyan-400 px-1.5 py-px text-[10px] font-black text-black">{L("جديد", "New")}</span>}
                    </button>
                  ))}
                </div>
                <TextIn label={L("عنوان اللوحة", "Board title")} value={d.title} placeholder={ar ? def.ar : def.en}
                  onChange={(v) => setD({ title: v })} />
                <Toggle label={L("اللوحة مفعّلة", "Board enabled")} on={d.enabled} onChange={(v) => setD({ enabled: v })} />
                <Slider label={L("عدد المراكز", "Places count")} value={d.count} min={3} max={15} onChange={(v) => setD({ count: v })} />
                <ColorIn label={L("لون اللوحة", "Board color")} value={d.color} onChange={(v) => setD({ color: v })} />
                <Slider label={L("حجم الخط", "Font size")} value={d.fontSize} min={11} max={24} unit="px" onChange={(v) => setD({ fontSize: v })} />
                <Slider label={L("شفافية الخلفية", "Background opacity")} value={d.bgOpacity} min={0} max={100} unit="%" onChange={(v) => setD({ bgOpacity: v })} />
                <Slider label={L("حجم اللوحة", "Board size")} value={d.size} min={60} max={160} unit="%" onChange={(v) => setD({ size: v })} />
                <Chips label={L("الموضع في البث", "Position on stream")} value={d.position} onChange={(v) => setD({ position: v })}
                  options={[{ key: "top", label: L("أعلى", "Top") }, { key: "center", label: L("الوسط", "Center") }, { key: "bottom", label: L("أسفل", "Bottom") }]} />
                <Chips label={L("اتجاه العرض", "Orientation")} value={d.orientation} onChange={(v) => setD({ orientation: v as "horizontal" | "vertical" })}
                  options={[{ key: "horizontal", label: `▬ ${L("أفقي", "Horizontal")}` }, { key: "vertical", label: `▮ ${L("عمودي 9:16", "Vertical 9:16")}` }]} />
                <Toggle label={L("إظهار الصور", "Show avatars")} on={d.showAvatars} onChange={(v) => setD({ showAvatars: v })} />
                <Toggle label={L("إظهار الأرقام", "Show rank numbers")} on={d.showNumbers} onChange={(v) => setD({ showNumbers: v })} />
                <Toggle label={L("تأثير الإطار المتحرك", "Animated frame effect")} on={d.effectOn} onChange={(v) => setD({ effectOn: v })} />
                <Slider label={L("سرعة التأثير", "Effect speed")} value={Math.round(d.effectSpeed * 100)} min={25} max={300} unit="%"
                  onChange={(v) => setD({ effectSpeed: v / 100 })} />
                <Slider label={L("قوة التأثير", "Effect power")} value={Math.round(d.effectPower * 100)} min={10} max={100} unit="%"
                  onChange={(v) => setD({ effectPower: v / 100 })} />
                <div className="sticky bottom-0 mt-5 flex gap-2 bg-[#0d1420] pb-1 pt-3">
                  <button type="button"
                    onClick={() => { setCfgOf(def.key, d); setBoardModal(null); }}
                    className="h-12 flex-1 rounded-xl bg-cyan-400 text-[15px] font-black text-black transition hover:brightness-110">
                    {L("حفظ", "Save")}
                  </button>
                  <button type="button" onClick={() => setBoardModal(null)}
                    className="h-12 flex-1 rounded-xl border border-white/20 text-[15px] font-bold text-white transition hover:bg-white/10">
                    {L("إلغاء", "Cancel")}
                  </button>
                </div>
              </Modal>
            );
          })()}

          <section className={navyCard}>
            <h2 className="text-[16px] font-black text-white">
              {activeDef.icon} {ar ? activeDef.ar : activeDef.en} — {L("الإعدادات", "Settings")}
            </h2>
            <Toggle label={L("اللوحة مفعّلة", "Board enabled")} on={activeCfg.enabled}
              onChange={(v) => setCfgOf(activeDef.key, { enabled: v })} />
            <p className="mt-4 text-[13.5px] font-black text-white">{L("اختر التصميم · المعاينات توضيحية", "Choose design · previews illustrative")}</p>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label={L("اختر التصميم", "Choose design")}>
              {FRAMES.map((fr) => {
                const cur = FRAMES[(FRAMES.indexOf(activeDef.frame) + activeCfg.design + FRAMES.length) % FRAMES.length];
                const active = cur === fr;
                return (
                  <button key={fr} type="button" role="radio" aria-checked={active}
                    aria-label={ar ? FRAME_NAMES[fr]?.ar : FRAME_NAMES[fr]?.en}
                    onClick={() => setCfgOf(activeDef.key, { design: FRAMES.indexOf(fr) - FRAMES.indexOf(activeDef.frame) })}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 transition ${active ? "border-amber-300/70 bg-amber-400/10" : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}>
                    <FramedAvatar name="—" frame={fr} size={54} />
                    <span className="text-center text-[11.5px] font-black leading-tight text-white">{ar ? FRAME_NAMES[fr]?.ar : FRAME_NAMES[fr]?.en}</span>
                    {fr === "royalcrown" && <span className="rounded-md bg-cyan-400 px-1.5 py-px text-[10px] font-black text-black">{L("جديد", "New")}</span>}
                  </button>
                );
              })}
            </div>
            <Chips label={L("الفترة", "Period")} value={activeCfg.period} onChange={(v) => setCfgOf(activeDef.key, { period: v })}
              options={[{ key: "day", label: L("اليوم", "Today") }, { key: "week", label: L("الأسبوع", "Week") }, { key: "month", label: L("الشهر", "Month") }, { key: "all", label: L("الكل", "All") }]} />
            <Slider label={L("عدد الأسماء", "Names count")} value={activeCfg.count} min={3} max={15}
              onChange={(v) => setCfgOf(activeDef.key, { count: v })} />
            <ColorIn label={L("لون اللوحة", "Board color")} value={activeCfg.color}
              onChange={(v) => setCfgOf(activeDef.key, { color: v })} />
            <details className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
              <summary className="cursor-pointer py-1.5 text-[14.5px] font-black text-white">{L("إعدادات متقدمة", "Advanced settings")}</summary>
              <Slider label={L("حجم اللوحة", "Board size")} value={activeCfg.size} min={60} max={160} unit="%"
                onChange={(v) => setCfgOf(activeDef.key, { size: v })} />
              <Slider label={L("حجم الخط", "Font size")} value={activeCfg.fontSize} min={11} max={24} unit="px"
                onChange={(v) => setCfgOf(activeDef.key, { fontSize: v })} />
              <Slider label={L("شفافية الخلفية", "Background opacity")} value={activeCfg.bgOpacity} min={0} max={100} unit="%"
                onChange={(v) => setCfgOf(activeDef.key, { bgOpacity: v })} />
              <Chips label={L("حركة الظهور", "Entrance animation")} value={activeCfg.anim}
                onChange={(v) => setCfgOf(activeDef.key, { anim: v })}
                options={[{ key: "pop", label: L("قفزة", "Pop") }, { key: "slide", label: L("انزلاق", "Slide") }, { key: "glow", label: L("توهج", "Glow") }, { key: "float", label: L("طفو", "Float") }]} />
              <Toggle label={L("صوت عند تغيّر الصدارة", "Sound on lead change")} on={activeCfg.sound}
                onChange={(v) => setCfgOf(activeDef.key, { sound: v })} />
            </details>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => { setTestKey((n) => n + 1); if (activeCfg.sound) beep(880); }}
                className="h-11 rounded-xl bg-[#bfff3c] px-5 text-[14px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
            </div>
            <CopyRow link={widgetLink("podium", `board-${activeDef.key}`)} ar={ar} copiedKey="board-active" copied={copied} onCopy={copy} />
            {!top3.length && (
              <p className="mt-2 text-[12.5px] text-[#8fa3ba]">{L("المنصات تعرض معاينة توضيحية — أسماء داعمينك الحقيقيين بتظهر بس توصل أحداث دعم.", "Podiums show an illustrative preview — your real supporters appear once support events arrive.")}</p>
            )}
          </section>
        </main>
      );
    }
    case "latestInteractions": {
      const CARDS = [
        { key: "like", widget: "lastlike", icon: "♥", ar: "آخر لايك", en: "Latest like", color: "#ff355b", frame: "skull", designs: ["جماجم", "لهب أحمر", "قلب نيون", "وردة نارية"] },
        { key: "follow", widget: "newfollower", icon: "👤", ar: "آخر متابعة", en: "Latest follow", color: "#38bdf8", frame: "cloud", designs: ["سحاب", "نجوم بيضاء", "هالة سماوية", "أجنحة نور"] },
        { key: "join", widget: "viewers", icon: "🚪", ar: "آخر دخول", en: "Latest join", color: "#34d399", frame: "neon", designs: ["مدار النيون", "بوابة خضراء", "موجة ضوئية", "حلقة زمرد"] },
        { key: "gift", widget: "lastgift", icon: "🎁", ar: "آخر هدية", en: "Latest gift", color: "#fbbf24", frame: "gold", designs: ["تاج ذهبي", "صندوق كنز", "شعلة ملكية", "جوهرة"] },
        { key: "share", widget: "giftbar", icon: "↗", ar: "آخر مشاركة", en: "Latest share", color: "#a78bfa", frame: "violet", designs: ["مدار بنفسجي", "سهم صاعد", "نجمة ليلية", "هالة ملكية"] },
        { key: "comment", widget: "chatbox", icon: "💬", ar: "آخر تعليق", en: "Latest comment", color: "#f472b6", frame: "rose", designs: ["فقاعة وردية", "سحابة كلام", "قلب صغير", "بتلات"] },
        { key: "donate", widget: "coinjar", icon: "💸", ar: "آخر تبرع", en: "Latest donation", color: "#bfff3c", frame: "lime", designs: ["حصالة ليمونية", "عملة ذهبية", "نافورة عملات", "كنز أخضر"] },
      ];
      const SHAPES = [
        { key: "original", ar: "البطاقة الأصلية", en: "Original card" },
        { key: "badge", ar: "الوسام", en: "Badge" },
        { key: "shield", ar: "الدرع", en: "Shield" },
        { key: "blade", ar: "النصل", en: "Blade" },
        { key: "star8", ar: "النجمة الثمانية", en: "Eight-point star" },
        { key: "framefit", ar: "الأنسب للإطار", en: "Frame fit" },
      ];
      const FRAME_THEMES = [
        { key: "skull", ar: "جماجم قوطية", en: "Gothic skulls" }, { key: "cloud", ar: "سحاب أبيض", en: "White cloud" },
        { key: "neon", ar: "مدار النيون", en: "Neon orbit" }, { key: "gold", ar: "ذهب ملكي", en: "Royal gold" },
        { key: "violet", ar: "بنفسجي ليلي", en: "Night violet" }, { key: "rose", ar: "وردي", en: "Rose" },
        { key: "ice", ar: "جليدي", en: "Icy" }, { key: "lime", ar: "ليموني فينوم", en: "Fynum lime" },
      ];
      const perOf = (c: typeof CARDS[number]) => ({
        design: 0, shape: "original", color: c.color, font: "cairo", nameSize: 113,
        nameAnim: "shine", frameTheme: c.frame, ...(latest.per[c.key] ?? {}),
      });
      const setPer = (c: typeof CARDS[number], patch: Partial<ReturnType<typeof perOf>>) =>
        setLatest({ per: { ...latest.per, [c.key]: { ...perOf(c), ...patch } } });
      const lastEvent = props.events.length ? props.events[props.events.length - 1]!.label : null;
      return (
        <main className="card-in space-y-4 pt-1">
          <FreeBanner ar={ar} />
          <section className={navyCard}>
            <h1 className="text-[28px] font-black text-white">{L("آخر الأحداث", "Latest events")}</h1>
            <p className="mt-1 text-[14.5px] font-bold text-[#a8b6c8]">{L("لكل حدث رابط مستقل تضيفه إلى OBS.", "Each event has its own link to add to OBS.")}</p>
            <p className="mt-2 flex items-center gap-2 text-[13.5px] font-bold text-emerald-300">
              ✓ {L("تصفّح الإعدادات والتصاميم وجرّب المعاينة، وشغّلها في البث وانسخ الروابط — كلها مجاناً.", "Browse settings and designs, try previews, run them on stream and copy links — all free.")}
            </p>
          </section>
          <p className="text-[13px] leading-relaxed text-[#8fa3ba]">
            {L("أحداث TikTok تُحدَّث من الحساب المتصل بالأعلى. التجارب باسم Test User للعرض فقط، وStreamlabs يحتاج رابطاً مستقلاً من قسمه.",
               "TikTok events update from the connected account above. Tests use Test User for display only; Streamlabs needs its own link from its section.")}
          </p>
          <StyleFilter ar={ar} value={styleFilter} onChange={setStyleFilter} />

          <div className="space-y-4">
            {CARDS.map((c) => {
              const per = perOf(c);
              const on = latest.enabled[c.key] !== false;
              const designName = c.designs[((per.design % c.designs.length) + c.designs.length) % c.designs.length] ?? c.designs[0]!;
              const popKey = (kind: string) => `${c.key}:${kind}`;
              const isPop = (kind: string) => pop === popKey(kind);
              return (
                <section key={c.key} className={`overflow-hidden rounded-[22px] border border-cyan-200/10 bg-[#081120] ${on ? "" : "opacity-60"}`}>
                  <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
                    <h2 className="flex items-center gap-2 text-[16.5px] font-black text-white">
                      <span style={{ color: per.color }} aria-hidden="true">{c.icon}</span> {ar ? c.ar : c.en}
                    </h2>
                    <span className="rounded-md bg-emerald-400/15 px-2 py-0.5 text-[11px] font-black text-emerald-300">{L("مجاني", "Free")}</span>
                    <label className="ms-auto flex cursor-pointer items-center gap-2 text-[12.5px] font-bold text-white/80">
                      <input type="checkbox" checked={on} aria-label={`${L("تفعيل", "Enable")} ${ar ? c.ar : c.en}`}
                        onChange={(e) => setLatest({ enabled: { ...latest.enabled, [c.key]: e.target.checked } })}
                        className="h-4.5 w-4.5 accent-cyan-400" />
                      {L("مفعّل", "On")}
                    </label>
                  </div>
                  <div className="relative flex flex-wrap gap-1.5 px-4 pt-3">
                    <button type="button" aria-expanded={isPop("shape")}
                      onClick={() => setPop(isPop("shape") ? null : popKey("shape"))}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-[12.5px] font-black text-white transition hover:bg-white/10">
                      🗂 {L("شكل البطاقة", "Card shape")}
                      <span className="rounded-md bg-cyan-400/20 px-1.5 py-0.5 text-[10px] font-black text-cyan-200">{L("جديد", "New")}</span>
                    </button>
                    <button type="button" aria-expanded={isPop("color")} aria-label={`${L("لون النص والظل", "Text & shadow color")} ${ar ? c.ar : c.en}`}
                      onClick={() => setPop(isPop("color") ? null : popKey("color"))}
                      className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-[12.5px] font-black text-white transition hover:bg-white/10">
                      🎨 <span className="h-4 w-4 rounded-full border border-white/40" style={{ background: per.color }} aria-hidden="true" />
                    </button>
                    <button type="button" aria-expanded={isPop("name")}
                      onClick={() => setPop(isPop("name") ? null : popKey("name"))}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-[12.5px] font-black text-white transition hover:bg-white/10">
                      ⚙ {L("ضبط الاسم والنص", "Name & text")}
                    </button>
                    <button type="button" aria-expanded={isPop("frame")}
                      onClick={() => setPop(isPop("frame") ? null : popKey("frame"))}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-[12.5px] font-black text-white transition hover:bg-white/10">
                      {L("ثيم الإطار", "Frame theme")} ▾
                    </button>
                    <button type="button" aria-label={`${L("تبديل التصميم", "Swap design")} ${ar ? c.ar : c.en}`}
                      onClick={() => setPer(c, { design: per.design + 1 })}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-white transition hover:bg-white/10">⇄</button>
                    <button type="button" onClick={() => { setTestKey((n) => n + 1); if (latest.sound) beep(1046); }}
                      className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-[12.5px] font-black text-white transition hover:bg-white/10">
                      {L("تجربة", "Test")} ▶
                    </button>

                    {isPop("shape") && (
                      <div className="absolute start-4 top-14 z-30 w-[min(420px,calc(100%-2rem))] rounded-2xl border border-cyan-200/20 bg-[#0b1626] p-3.5 shadow-2xl" role="dialog" aria-label={L("شكل البطاقة", "Card shape")}>
                        <p className="mb-2.5 text-[14.5px] font-black text-white">{L("شكل البطاقة", "Card shape")}</p>
                        <div className="grid grid-cols-2 gap-2">
                          {SHAPES.map((s) => (
                            <button key={s.key} type="button" aria-pressed={per.shape === s.key}
                              onClick={() => { setPer(c, { shape: s.key }); setPop(null); }}
                              className={`relative rounded-xl border px-3 py-3 text-center transition ${per.shape === s.key ? "border-cyan-300/70 bg-cyan-400/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]"}`}>
                              <span className="absolute end-2 top-2 rounded-md bg-cyan-400/20 px-1.5 py-0.5 text-[9.5px] font-black text-cyan-200">{L("جديد", "New")}</span>
                              <span className="mx-auto flex h-9 w-20 items-center justify-center gap-1.5" aria-hidden="true">
                                <span className="h-8 w-8 rounded-full border-2" style={{ borderColor: per.color }} />
                                <span className="h-2.5 flex-1 rounded-full" style={{ background: per.color }} />
                              </span>
                              <span className="mt-1 block text-[12.5px] font-black text-white">{ar ? s.ar : s.en}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {isPop("color") && (
                      <div className="absolute start-4 top-14 z-30 w-[min(340px,calc(100%-2rem))] rounded-2xl border border-cyan-200/20 bg-[#0b1626] p-3.5 shadow-2xl" role="dialog" aria-label={L("لون النص والظل", "Text & shadow color")}>
                        <p className="mb-2.5 text-[14.5px] font-black text-white">{L("لون النص والظل", "Text & shadow color")}</p>
                        <div className="flex items-center gap-2" dir="ltr">
                          <input type="color" aria-label={L("لون النص والظل", "Text & shadow color")} value={per.color}
                            onChange={(e) => setPer(c, { color: e.target.value })}
                            className="h-11 w-16 shrink-0 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
                          <input readOnly value={per.color} aria-label={L("رمز اللون", "Color code")}
                            className="h-11 min-w-0 flex-1 rounded-lg border border-white/15 bg-black/50 px-3 font-mono text-[13px] text-white" />
                        </div>
                        <div className="mt-3 flex gap-2">
                          {["#ff355b", "#38bdf8", "#34d399", "#fbbf24", "#e879f9", "#ffffff"].map((col) => (
                            <button key={col} type="button" aria-label={`${L("لون", "Color")} ${col}`}
                              onClick={() => setPer(c, { color: col })}
                              className={`h-9 w-9 rounded-full border-2 transition ${per.color === col ? "scale-110 border-white" : "border-white/25"}`}
                              style={{ background: col }} />
                          ))}
                        </div>
                        <button type="button" onClick={() => setPer(c, { color: c.color })}
                          className="mt-3 h-10 w-full rounded-xl border border-white/20 text-[13px] font-black text-white transition hover:bg-white/10">
                          ↺ {L("استعادة الألوان الأصلية", "Restore original colors")}
                        </button>
                      </div>
                    )}
                    {isPop("name") && (
                      <div className="absolute start-4 top-14 z-30 w-[min(360px,calc(100%-2rem))] rounded-2xl border border-cyan-200/20 bg-[#0b1626] p-3.5 shadow-2xl" role="dialog" aria-label={L("ضبط الاسم والنص", "Name & text settings")}>
                        <p className="mb-1 text-[14.5px] font-black text-white">{L("ضبط الاسم والنص", "Name & text")}</p>
                        <SelectIn label={L("خط الاسم", "Name font")} value={per.font}
                          onChange={(v) => setPer(c, { font: v })}
                          options={[
                            { key: "cairo", label: L("القاهرة – عصري عريض", "Cairo – modern bold") },
                            { key: "plex", label: "IBM Plex Sans Arabic" },
                            { key: "system", label: L("خط النظام", "System font") },
                          ]} />
                        <Slider label={L("حجم الاسم", "Name size")} value={per.nameSize} min={60} max={200} unit="%"
                          onChange={(v) => setPer(c, { nameSize: v })} />
                        <SelectIn label={L("حركة الاسم", "Name animation")} value={per.nameAnim}
                          onChange={(v) => setPer(c, { nameAnim: v })}
                          options={[
                            { key: "shine", label: L("لمعة متدرجة", "Gradient shine") },
                            { key: "pop", label: L("قفزة", "Pop") },
                            { key: "float", label: L("طفو", "Float") },
                            { key: "none", label: L("بدون حركة", "No motion") },
                          ]} />
                      </div>
                    )}
                    {isPop("frame") && (
                      <div className="absolute start-4 top-14 z-30 w-[min(440px,calc(100%-2rem))] rounded-2xl border border-cyan-200/20 bg-[#0b1626] p-3.5 shadow-2xl" role="dialog" aria-label={L("ثيم الإطار", "Frame theme")}>
                        <p className="text-[14.5px] font-black text-white">{L("ثيم الإطار", "Frame theme")}</p>
                        <p className="mt-0.5 text-[12px] text-[#8fa3ba]">{L("مرّر المؤشر أو حدّد الإطار لمعاينة حركته", "Hover or select a frame to preview its motion")}</p>
                        <div className="mt-2.5"><StyleFilter ar={ar} value={styleFilter} onChange={setStyleFilter} /></div>
                        <p className="mb-2 mt-3 text-[13px] font-black text-white">{L("مجموعة الإطارات الجديدة", "New frames collection")}</p>
                        <div className="grid grid-cols-4 gap-2">
                          {FRAME_THEMES.map((f) => (
                            <button key={f.key} type="button" aria-pressed={per.frameTheme === f.key}
                              onClick={() => { setPer(c, { frameTheme: f.key }); setPop(null); }}
                              className={`relative rounded-xl border px-1.5 py-2.5 text-center transition ${per.frameTheme === f.key ? "border-cyan-300/70 bg-cyan-400/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]"}`}>
                              <span className="absolute end-1 top-1 rounded bg-cyan-400/25 px-1 py-px text-[8.5px] font-black text-cyan-100">{L("جديد", "New")}</span>
                              <span className="flex justify-center"><FramedAvatar name="T" frame={f.key} size={52} /></span>
                              <span className="mt-1 block truncate text-[10.5px] font-black text-white">{ar ? f.ar : f.en}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="relative mx-4 mt-3 overflow-hidden rounded-3xl border border-white/8 px-4 py-6"
                    style={{ background: `radial-gradient(65%_100%_at_50%_50%, ${per.color}24, #050b16 78%)` }}>
                    <div key={testKey} className={`flex flex-wrap items-center justify-center gap-4 ${per.nameAnim === "pop" ? "tpl-pop" : per.nameAnim === "float" ? "tpl-float" : ""}`}>
                      <FramedAvatar name="Test User" frame={per.frameTheme} size={128} />
                      <div className="min-w-[180px] text-center sm:text-start">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[12.5px] font-black"
                          style={{ borderColor: `${per.color}88`, color: per.color, background: "rgba(0,0,0,.45)" }}>
                          {c.icon} {ar ? c.ar : c.en}
                        </span>
                        <p className={`mt-1.5 font-black leading-tight ${per.nameAnim === "shine" ? "tpl-glow" : ""}`}
                          style={{ color: per.color, fontSize: `${Math.round(34 * per.nameSize / 100)}px`, textShadow: `0 0 26px ${per.color}88`, fontFamily: per.font === "system" ? "system-ui, sans-serif" : undefined }}>
                          Test User
                        </p>
                        <p className="text-[12.5px] font-bold text-white/60">
                          {lastEvent ?? L("بيانات تجريبية للمعاينة", "Demo data for preview")}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="px-4 pb-4">
                    <DesignArrows ar={ar} name={designName}
                      onPrev={() => setPer(c, { design: per.design - 1 })}
                      onNext={() => setPer(c, { design: per.design + 1 })} />
                    <LinkBar link={widgetLink(c.widget, `latest-${c.key}-${per.frameTheme}`)} ar={ar}
                      copiedKey={`latest-${c.key}`} copied={copied} onCopy={copy} />
                  </div>
                </section>
              );
            })}
          </div>
          <section className={navyCard}>
            <Toggle label={L("صوت عند وصول حدث", "Sound on new event")} on={latest.sound} onChange={(v) => setLatest({ sound: v })} />
            <Slider label={L("مدة ظهور البطاقة", "Card duration")} value={latest.duration} min={1} max={15} unit="s"
              onChange={(v) => setLatest({ duration: v })} />
          </section>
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
        ctx.fillText(analytics.thanksMsg || analytics.thanksTitle || "شكراً لكم!", canvas.width / 2, 190);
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
      const countOpts = [3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ key: String(n), label: String(n) }));
      const phoneList = (title: string, icon: string, count: number, unit: string) => (
        <div className="mt-3">
          <p className="text-[12.5px] font-black text-white">{icon} {title}</p>
          <div className="mt-1.5 space-y-1">
            {Array.from({ length: count }, (_, i) => {
              const s = sortedSupporters[i];
              return (
                <div key={i} className="flex items-center gap-2 rounded-lg bg-black/35 px-2.5 py-1.5">
                  <span className="w-5 text-center text-[12px] font-black text-amber-300">{i + 1}</span>
                  <Avatar name={s?.name ?? "?"} size={24} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-white">{s?.name ?? "—"}</span>
                  {!analytics.hideCoins && (
                    <span className="text-[12px] font-black text-amber-200" dir="ltr">{(s?.points ?? 0).toLocaleString()} {unit}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
      return (
        <main className="card-in space-y-4 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <H title={L("الإحصائيات", "Statistics")} sub={L("تحليلات بثك ورسالة شكر لجمهورك، بأرقام حقيقية من منصتنا.", "Your stream analytics and an audience thank-you, with real platform numbers.")} />
            <span className="ms-auto flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[12.5px] font-black text-white">
              🕘 {L("وقت الجلسة", "Session time")} <span dir="ltr">{new Date().toLocaleTimeString(ar ? "ar" : "en", { hour: "numeric", minute: "2-digit" })}</span>
            </span>
          </div>
          <FreeBanner ar={ar} />
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("جلسة البث", "Stream session")}</h2>
            <p className="mt-1 text-[14px] font-bold text-[#a8b6c8]">{L("ملخص الجلسة", "Session summary")}</p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#8fa3ba]">
              {props.events.length
                ? `${L("عندك", "You have")} ${props.events.length.toLocaleString()} ${L("حدث مسجل بحسابك و", "recorded events and")} ${props.supporters.length.toLocaleString()} ${L("داعم. جلسات البث التفصيلية بتظهر بس يكتمل ربط TikTok الرسمي.", "supporters. Detailed sessions appear once official TikTok linking completes.")}`
                : L("لا توجد جلسات محفوظة بعد. جلسات البث التفصيلية بتظهر بس يكتمل ربط TikTok الرسمي.", "No saved sessions yet. Detailed sessions appear once official TikTok linking completes.")}
            </p>
            <button type="button" onClick={() => setTestKey((n) => n + 1)}
              className="mt-3 h-11 rounded-xl border border-cyan-300/40 px-5 text-[13.5px] font-black text-cyan-100 transition hover:bg-cyan-400/10">
              ▶ {L("تجربة التصميم", "Try the design")}
            </button>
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
          </section>

          <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
            <section className={navyCard}>
              <h2 className="text-[18px] font-black text-white">{L("رسالتك إلى جمهورك", "Your message to your audience")}</h2>
              <p className="mt-2 text-[14px] font-bold text-white">{L("خلفية صورة الشكر", "Thank-you image background")}</p>
              <div className="mt-2 flex items-center gap-3">
                <span className="h-16 w-24 shrink-0 rounded-2xl border border-white/20" style={{ background: THANKS_BGS[analytics.thanksBg] ?? THANKS_BGS[0] }} aria-hidden="true" />
                <div>
                  <p className="text-[14px] font-black text-white">
                    {[L("نيون بنفسجي وأزرق", "Purple & blue neon"), L("أخضر زمردي", "Emerald"), L("وردي ليلي", "Night rose"), L("أزرق محيطي", "Ocean blue"), L("ذهبي دافئ", "Warm gold"), L("رمادي استديو", "Studio gray"), L("أحمر مسرحي", "Stage red"), L("نعناعي", "Mint"), L("غروب بنفسجي", "Violet sunset"), L("عنبي ملكي", "Royal plum"), L("سماوي عميق", "Deep sky"), L("عنبري", "Amber")][analytics.thanksBg] ?? ""}
                  </p>
                  <button type="button" onClick={() => setAnalytics({ thanksBg: (analytics.thanksBg + 1) % THANKS_BGS.length })}
                    className="mt-1.5 rounded-lg border border-white/20 px-3.5 py-2 text-[12.5px] font-black text-white transition hover:bg-white/10">
                    {L("تغيير الخلفية", "Change background")}
                  </button>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {THANKS_BGS.map((bg, i) => (
                  <button key={i} type="button" aria-pressed={analytics.thanksBg === i}
                    aria-label={`${L("خلفية شكر", "Thank-you background")} ${i + 1}`}
                    onClick={() => setAnalytics({ thanksBg: i })}
                    className={`h-12 rounded-xl border-2 transition ${analytics.thanksBg === i ? "border-[#bfff3c]" : "border-transparent hover:border-white/40"}`}
                    style={{ background: bg }} />
                ))}
              </div>
              <label className="mt-3 block">
                <span className="mb-1.5 flex items-center justify-between text-[14.5px] font-bold text-white">
                  {L("رسالة الشكر", "Thank-you message")}
                  <span className="text-[12px] font-bold text-[#8fa3ba]" dir="ltr">{analytics.thanksMsg.length}/90</span>
                </span>
                <input aria-label={L("رسالة الشكر", "Thank-you message")} value={analytics.thanksMsg} maxLength={90}
                  onChange={(e) => setAnalytics({ thanksMsg: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
              </label>
              <TextIn label={L("عنوان الشكر", "Thank-you title")} value={analytics.thanksTitle} onChange={(v) => setAnalytics({ thanksTitle: v })} />
              <TextIn label={L("نص الشكر", "Thank-you text")} value={analytics.thanksSub} onChange={(v) => setAnalytics({ thanksSub: v })} />
              <p className="mt-3 text-[15px] font-black text-white">{L("من يظهر في الصورة؟", "Who appears in the image?")}</p>
              {([
                { key: "showSupporters" as const, countKey: "supportersCount" as const, label: L("أفضل الداعمين", "Top supporters") },
                { key: "showLikers" as const, countKey: "likersCount" as const, label: L("نجوم الإعجابات", "Like stars") },
                { key: "showSharers" as const, countKey: "sharersCount" as const, label: L("أبطال المشاركات", "Share champions") },
              ]).map((row) => (
                <div key={row.key} className="flex items-center gap-3 py-1">
                  <div className="min-w-0 flex-1">
                    <Toggle label={row.label} on={analytics[row.key]} onChange={(v) => setAnalytics({ [row.key]: v })} />
                  </div>
                  <select aria-label={`${L("عدد", "Count")} ${row.label}`} value={String(analytics[row.countKey])}
                    onChange={(e) => setAnalytics({ [row.countKey]: Number(e.target.value) })}
                    className="h-10 shrink-0 rounded-lg border border-white/15 bg-black/60 px-2.5 text-[13.5px] font-black text-white">
                    {countOpts.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                  </select>
                </div>
              ))}
              <Toggle label={L("إظهار إجمالي المشاهدات", "Show total views")} on={analytics.showViews}
                onChange={(v) => setAnalytics({ showViews: v })} />
              <Toggle label={L("إخفاء أرقام العملات", "Hide coin numbers")} on={analytics.hideCoins}
                onChange={(v) => setAnalytics({ hideCoins: v })} />
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-400/10 px-4 py-2.5 text-[13px] font-black text-emerald-300">
                ✓ {L("الإعدادات محفوظة", "Settings saved")}
              </div>
              <canvas ref={thanksCanvasRef} width={1080} height={540} className="hidden" aria-hidden="true" />
              <button type="button" onClick={drawThanks}
                className="mt-3 h-11 rounded-xl bg-[#bfff3c] px-5 text-[14.5px] font-black text-black">
                ⬇ {L("تنزيل صورة الشكر PNG", "Download thank-you PNG")}
              </button>
            </section>

            <section className={navyCard}>
              <h2 className="text-center text-[15px] font-black text-white">{L("معاينة الصورة", "Image preview")}</h2>
              <div key={testKey} className="tpl-pop mx-auto mt-3 w-full max-w-[300px] overflow-hidden rounded-[30px] border-4 border-black shadow-2xl"
                style={{ background: THANKS_BGS[analytics.thanksBg] ?? THANKS_BGS[0] }}>
                <div className="px-4 py-5">
                  <div className="flex flex-col items-center text-center">
                    <FramedAvatar name={props.displayName || "Tik Fynum"} frame="gold" size={84} />
                    <p className="mt-2 text-[19px] font-black text-white">{props.displayName || "Tik Fynum"}</p>
                    {props.tiktokUsername && <p className="text-[12.5px] font-bold text-white/75" dir="ltr">@{props.tiktokUsername}</p>}
                    {analytics.showViews && (
                      <p className="mt-2 text-[13px] font-bold text-white/85">
                        {L("إجمالي المشاهدات", "Total views")}{" "}
                        <span className="text-[17px] font-black text-white" dir="ltr">{props.events.length.toLocaleString()}</span>
                      </p>
                    )}
                    <p className="mt-2 text-[21px] font-black leading-snug text-white drop-shadow">{analytics.thanksMsg}</p>
                    <p className="text-[13px] font-bold text-white/85">{analytics.thanksSub}</p>
                  </div>
                  {analytics.showSupporters && phoneList(L("أفضل الداعمين", "Top supporters"), "👑", analytics.supportersCount, "🪙")}
                  {analytics.showLikers && phoneList(L("نجوم الإعجابات", "Like stars"), "♥", analytics.likersCount, "♥")}
                  {analytics.showSharers && phoneList(L("أبطال المشاركات", "Share champions"), "↗", analytics.sharersCount, "↗")}
                  {!sortedSupporters.length && (
                    <p className="mt-3 text-center text-[11.5px] text-white/65">{L("الأسماء الحقيقية بتظهر بس توصل أحداث دعم.", "Real names appear once support events arrive.")}</p>
                  )}
                </div>
              </div>
            </section>
          </div>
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
      const TEMPLATES = [
        { key: "supporters-vs", ar: "مواجهة الداعمين", en: "Supporters VS", models: 4, catAr: "مواجهة", catEn: "Versus", themeAr: "نيون", themeEn: "Neon", color: "#38bdf8", subAr: "داعم ضد داعم، والأقوى يكسب الجولة", subEn: "Supporter vs supporter, strongest wins" },
        { key: "quiz", ar: "تحدي الكويز", en: "Quiz challenge", models: 3, catAr: "أسئلة", catEn: "Quiz", themeAr: "ذهبي", themeEn: "Gold", color: "#fbbf24", subAr: "أسئلة سريعة ونقاط للجمهور", subEn: "Fast questions, points for chat" },
        { key: "team-score", ar: "سكور الفرق", en: "Team score", models: 5, catAr: "فرق", catEn: "Teams", themeAr: "ملعب", themeEn: "Arena", color: "#4ade80", subAr: "فريقان وسكور يتحرك مع كل هدية", subEn: "Two teams, score moves with gifts" },
        { key: "subathon", ar: "ساباتون", en: "Subathon", models: 3, catAr: "وقت", catEn: "Time", themeAr: "عدّاد", themeEn: "Timer", color: "#f472b6", subAr: "كل دعم يزيد وقت البث", subEn: "Every support adds stream time" },
        { key: "gift-race", ar: "سباق الهدايا", en: "Gift race", models: 4, catAr: "سباق", catEn: "Race", themeAr: "سرعة", themeEn: "Speed", color: "#fb923c", subAr: "هدايا تتسابق نحو خط النهاية", subEn: "Gifts race to the finish line" },
        { key: "last-gift", ar: "آخر هدية تفوز", en: "Last gift wins", models: 2, catAr: "حظ", catEn: "Luck", themeAr: "تشويق", themeEn: "Thrill", color: "#a78bfa", subAr: "آخر هدية قبل انتهاء الوقت تفوز", subEn: "Last gift before time ends wins" },
        { key: "top-sender", ar: "أفضل مرسل هدايا", en: "Top gift sender", models: 3, catAr: "تصنيف", catEn: "Ranking", themeAr: "تاج", themeEn: "Crown", color: "#fde68a", subAr: "من يرسل أكثر يتصدّر الشاشة", subEn: "Biggest sender tops the screen" },
        { key: "team-gift-battle", ar: "معركة هدايا الفرق", en: "Team gift battle", models: 4, catAr: "فرق", catEn: "Teams", themeAr: "معركة", themeEn: "Battle", color: "#ef4444", subAr: "معركة هدايا بين فريقين", subEn: "Gift battle between two teams" },
        { key: "gift-collection", ar: "مجموعة الهدايا", en: "Gift collection", models: 3, catAr: "تجميع", catEn: "Collect", themeAr: "ألبوم", themeEn: "Album", color: "#2dd4bf", subAr: "اجمع كل الهدايا واكمل المجموعة", subEn: "Collect every gift to complete the set" },
        { key: "boss-fight", ar: "قتال الزعيم", en: "Boss fight", models: 5, catAr: "ألعاب", catEn: "Games", themeAr: "وحش", themeEn: "Monster", color: "#bfff3c", subAr: "الجمهور يقاتل زعيماً بالهدايا", subEn: "Chat fights a boss with gifts" },
        { key: "multi-team", ar: "معركة متعددة الفرق", en: "Multi-team battle", models: 4, catAr: "فرق", catEn: "Teams", themeAr: "بطولة", themeEn: "Tournament", color: "#60a5fa", subAr: "أربع فرق بمعركة وحدة", subEn: "Four teams in one battle" },
      ];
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
      const filter = tab || "all";
      const list = TEMPLATES.filter((t) =>
        (filter === "all" || t.key === filter) &&
        (!q || t.ar.includes(q) || t.en.toLowerCase().includes(q.toLowerCase())));
      const activeTpl = TEMPLATES.find((t) => t.key === challenges.template) ?? TEMPLATES[0]!;
      const preview = (t: typeof TEMPLATES[number]) => (
        <div className="relative flex h-36 flex-col items-center justify-center overflow-hidden rounded-2xl border px-3 text-center"
          style={{ borderColor: `${t.color}55`, background: `radial-gradient(80%_110%_at_50%_0%, ${t.color}30, #050b16 78%)` }}>
          {t.key === "supporters-vs" || t.key === "team-score" || t.key === "team-gift-battle" ? (
            <div className="flex w-full items-center justify-center gap-3" dir="ltr">
              <div className="text-center">
                <Avatar name="A" size={44} />
                <p className="mt-1 text-[16px] font-black text-white">15,230</p>
              </div>
              <span className="rounded-lg bg-red-600 px-2.5 py-1 text-[14px] font-black italic text-white">VS</span>
              <div className="text-center">
                <Avatar name="B" size={44} />
                <p className="mt-1 text-[16px] font-black text-white">18,400</p>
              </div>
            </div>
          ) : t.key === "quiz" ? (
            <>
              <p className="text-[15px] font-black text-white">{L("ما هي عاصمة اليابان؟", "Capital of Japan?")}</p>
              <p className="mt-1 rounded-lg bg-black/50 px-3 py-1 text-[15px] font-black" style={{ color: t.color }} dir="ltr">00:45</p>
            </>
          ) : t.key === "subathon" ? (
            <>
              <p className="text-[30px] font-black tracking-wider text-white" dir="ltr">00:00:45</p>
              <p className="text-[12px] font-bold" style={{ color: t.color }}>+{L("وقت مع كل دعم", "time per support")}</p>
            </>
          ) : t.key === "gift-race" ? (
            <div className="w-full space-y-2 px-2">
              {[78, 55, 34].map((w, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span aria-hidden="true">{["🌹", "🦁", "🌌"][i]}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full" style={{ width: `${w}%`, background: t.color }} />
                  </div>
                </div>
              ))}
            </div>
          ) : t.key === "boss-fight" ? (
            <>
              <p className="text-[38px] leading-none" aria-hidden="true">👹</p>
              <div className="mt-2 h-3.5 w-4/5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full w-3/5 rounded-full bg-red-500" />
              </div>
              <p className="mt-1 text-[12px] font-black text-red-300" dir="ltr">HP 6,000 / 10,000</p>
            </>
          ) : (
            <>
              <p className="text-[34px] leading-none" aria-hidden="true">
                {t.key === "last-gift" ? "🎁" : t.key === "top-sender" ? "👑" : t.key === "gift-collection" ? "🧩" : "🏆"}
              </p>
              <p className="mt-1.5 text-[14px] font-black" style={{ color: t.color }}>{ar ? t.ar : t.en}</p>
            </>
          )}
          <span className="absolute end-2 top-2 rounded-full bg-cyan-400 px-2.5 py-0.5 text-[10.5px] font-black text-black">{L("جديد", "New")}</span>
        </div>
      );
      return (
        <main className="card-in space-y-4 pt-1">
          <div className="text-center">
            <h1 className="text-[34px] font-black leading-tight text-white sm:text-[42px]">
              {L("اختر تحدّيك.", "Pick your challenge.")} <span className="text-[#bfff3c]">{L("أشعل المنافسة.", "Ignite the competition.")}</span>
            </h1>
            <p className="mt-1.5 text-[15px] font-bold text-[#a8b6c8]">
              {TEMPLATES.length} {L("نوع تحدٍّ، كلها مجانية ومفتوحة بالكامل.", "challenge types, all free and fully open.")}
            </p>
          </div>
          <SearchBox label={L("ابحث عن قالب تحدٍّ…", "Search a challenge template…")} value={q} onChange={setQ} />
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={L("قوالب التحديات", "Challenge templates")}>
            <button type="button" role="tab" aria-selected={filter === "all"} onClick={() => setTab("all")}
              className={`rounded-full px-4 py-2 text-[13.5px] font-black transition ${filter === "all" ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
              {L("جميع القوالب", "All templates")} {TEMPLATES.length}
            </button>
            {TEMPLATES.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={filter === t.key} onClick={() => setTab(t.key)}
                className={`rounded-full px-4 py-2 text-[13.5px] font-black transition ${filter === t.key ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
                {ar ? t.ar : t.en}
                {t.key === "supporters-vs" && <span className="ms-1.5 rounded-md bg-cyan-400/25 px-1.5 py-0.5 text-[10px] font-black text-cyan-200">{L("جديد", "New")}</span>}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((t) => (
              <section key={t.key} className={`${navyCard} !p-3.5 ${challenges.template === t.key ? "!border-[#bfff3c]/70" : ""}`}>
                {preview(t)}
                <p className="mt-2.5 text-[12px] font-bold text-[#8fa3ba]">
                  {t.models} {L("موديلات داخل الإعدادات", "models in settings")} · {ar ? t.catAr : t.catEn} · {ar ? t.themeAr : t.themeEn}
                </p>
                <p className="text-[17px] font-black text-white">{ar ? t.ar : t.en}</p>
                <p className="text-[13px] leading-relaxed text-[#a8b6c8]">{ar ? t.subAr : t.subEn}</p>
                <button type="button" onClick={() => { setChallenges({ template: t.key, model: 0 }); setModal("challenge-model"); }}
                  className={`mt-3 h-11 w-full rounded-xl text-[13.5px] font-black transition ${challenges.template === t.key ? "bg-emerald-400 text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
                  {challenges.template === t.key ? L("المختار ✓ · اختيار الموديل وضبطه", "Selected ✓ · Choose model & tune") : L("اختيار الموديل وضبطه", "Choose model & tune")}
                </button>
                <CopyRow link={widgetLink("goalbar", `challenge-${t.key}`)} ar={ar} copiedKey={`tpl-${t.key}`} copied={copied} onCopy={copy} />
              </section>
            ))}
          </div>
          {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في قالب بهالبحث.", "No template matches this search.")}</p>}

          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("ضبط التحدي", "Challenge settings")} · {ar ? activeTpl.ar : activeTpl.en}</h2>
            <div className="mt-2 grid grid-cols-3 gap-2.5">
              {DEFS.map((d) => (
                <button key={d.key} type="button" aria-pressed={challenges.active === d.key}
                  onClick={() => setChallenges({ active: d.key })}
                  className={`rounded-2xl border p-3.5 text-center transition ${challenges.active === d.key ? "border-[#bfff3c]/70 bg-[#bfff3c]/[0.08]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <span className="text-[26px]" aria-hidden="true">{d.icon}</span>
                  <span className="mt-1 block text-[13.5px] font-black text-white">{ar ? d.ar : d.en}</span>
                </button>
              ))}
            </div>
            <Toggle label={L("التحدي مفعّل", "Challenge enabled")} on={cfg.enabled} onChange={(v) => setCfg({ enabled: v })} />
            <TextIn label={L("عنوان التحدي", "Challenge title")} value={cfg.title} onChange={(v) => setCfg({ title: v })}
              placeholder={ar ? activeTpl.ar : activeTpl.en} />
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
            <div key={testKey} className="tpl-pop mt-3 rounded-3xl bg-black/50 px-5 py-4 text-center">
              <p className="text-[16px] font-black text-white">{activeDef.icon} {cfg.title || (ar ? activeTpl.ar : activeTpl.en)}</p>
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
            <CopyRow link={widgetLink("goalbar", `challenge-${activeTpl.key}-${activeDef.key}`)} ar={ar} copiedKey="challenge" copied={copied} onCopy={copy} />
          </section>

          {modal === "challenge-model" && (
            <Modal title={`${L("اختيار الموديل", "Choose model")} · ${ar ? activeTpl.ar : activeTpl.en}`}
              onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              {preview(activeTpl)}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {Array.from({ length: activeTpl.models }, (_, i) => (
                  <button key={i} type="button" aria-pressed={challenges.model === i}
                    onClick={() => setChallenges({ model: i })}
                    className={`rounded-xl border px-3 py-3 text-[13.5px] font-black transition ${challenges.model === i ? "border-[#bfff3c]/70 bg-[#bfff3c]/10 text-white" : "border-white/12 bg-white/[0.03] text-white/80 hover:bg-white/[0.07]"}`}>
                    {L("موديل", "Model")} {i + 1}{challenges.model === i ? " ✓" : ""}
                  </button>
                ))}
              </div>
              <CopyRow link={widgetLink("goalbar", `challenge-${activeTpl.key}-m${challenges.model + 1}`)} ar={ar} copiedKey="challenge-model" copied={copied} onCopy={copy} />
              <button type="button" onClick={() => setModal(null)}
                className="mt-3 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">{L("تم، ضبطه من تحت", "Done, tune it below")}</button>
            </Modal>
          )}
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
      const SHAPES = [
        { key: "shell", ar: "صدف", en: "Shell", color: "#f9a8d4" },
        { key: "amber", ar: "كهرمان", en: "Amber", color: "#fbbf24" },
        { key: "message", ar: "رسالة", en: "Message", color: "#38bdf8" },
        { key: "titanium", ar: "تيتانيوم", en: "Titanium", color: "#cbd5e1" },
        { key: "neon", ar: "نيون", en: "Neon", color: "#34d399" },
        { key: "royal", ar: "ملكي", en: "Royal", color: "#a78bfa" },
        { key: "rose", ar: "وردي", en: "Rose", color: "#fb7185" },
        { key: "lime", ar: "ليموني", en: "Lime", color: "#bfff3c" },
      ];
      const shapeDef = SHAPES.find((s) => s.key === comments.shape) ?? SHAPES[0]!;
      const sample = [
        { name: "سارة", text: L("البث أسطوري اليوم 🔥", "Stream is legendary today 🔥") },
        { name: "Omar", text: L("أهلاً بالجميع، نورتم", "Hello everyone, welcome") },
        { name: "ليان", text: "🌹🌹🌹" },
        { name: "Karim", text: L("مين جاهز للتحدي؟", "Who is ready for the challenge?") },
      ];
      const shown = testMsg ? [{ name: props.displayName || "Test User", text: testMsg }, ...sample] : sample;
      const bubble = (m: { name: string; text: string }, i: number) => (
        <div key={`${m.name}-${i}`} className={`flex items-start gap-2 ${comments.mode === "flying" ? "tpl-float" : "tpl-slide"}`}
          style={{ animationDelay: `${i * 0.15}s` }}>
          {comments.showAvatar && <Avatar name={m.name} size={34} />}
          <div className="min-w-0 rounded-2xl border px-3.5 py-2.5 backdrop-blur"
            style={{
              borderColor: `${shapeDef.color}77`,
              background: comments.theme === "light" ? "rgba(255,255,255,.92)" : `rgba(0,0,0,${comments.bgOpacity / 100})`,
              boxShadow: `0 8px 24px -12px ${shapeDef.color}`,
              borderRadius: comments.shape === "shell" ? "20px 20px 20px 6px" : comments.shape === "message" ? "6px 20px 20px 20px" : "16px",
            }}>
            <p className="text-[12px] font-black" style={{ color: shapeDef.color }}>{m.name}</p>
            <p className={`font-bold leading-snug ${comments.theme === "light" ? "text-slate-900" : "text-white"}`}
              style={{ fontSize: comments.size }}>{m.text}</p>
          </div>
        </div>
      );
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("التعليقات", "Comments")} sub={L("تعليقات جمهورك على شاشة البث، قائمة أو طائرة — مجاناً.", "Your audience comments on the stream screen, list or flying — free.")} />
          <FreeBanner ar={ar} />
          <section className={navyCard}>
            <Toggle label={L("تفعيل التعليقات", "Enable comments")} on={comments.enabled}
              onChange={(v) => setComments({ enabled: v })} />
            <div className="mt-3 grid gap-3 sm:grid-cols-2" role="tablist" aria-label={L("وضع التعليقات", "Comments mode")}>
              {[
                { key: "list", icon: "☰", ar: "قائمة التعليقات", en: "Comments list", subAr: "فقاعات متراكمة بجانب البث", subEn: "Stacked bubbles beside the stream" },
                { key: "flying", icon: "✈", ar: "التعليقات الطائرة", en: "Flying comments", subAr: "تعليقات تطير عبر الشاشة", subEn: "Comments fly across the screen" },
              ].map((m) => (
                <button key={m.key} type="button" role="tab" aria-selected={comments.mode === m.key}
                  onClick={() => setComments({ mode: m.key, plane: m.key === "flying" })}
                  className={`rounded-3xl border p-5 text-start transition ${comments.mode === m.key ? "border-cyan-300/60 bg-cyan-400/[0.08]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <span className="flex items-center gap-2 text-[26px]" aria-hidden="true">{m.icon}
                    {m.key === "flying" && <span className="rounded-md bg-cyan-400/20 px-2 py-0.5 text-[11px] font-black text-cyan-200">{L("جديد", "New")}</span>}
                  </span>
                  <span className="mt-1.5 block text-[17px] font-black text-white">{ar ? m.ar : m.en}</span>
                  <span className="text-[13px] text-[#8fa3ba]">{ar ? m.subAr : m.subEn}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-cyan-200/15 bg-cyan-400/[0.06] px-4 py-3">
              <p className="min-w-0 flex-1 text-[13.5px] font-bold text-cyan-50">
                {L("معاينة التصميم الحالي على شاشة البث", "Preview of the current design on the stream screen")}
              </p>
              <button type="button" onClick={() => copy("comments-use", widgetLink("chatbox", `comments-${comments.mode}-${comments.shape}`) ?? "")}
                className="rounded-xl bg-cyan-400 px-4 py-2.5 text-[13px] font-black text-black transition hover:brightness-110">
                {copied === "comments-use" ? L("اننسخ الرابط ✓", "Link copied ✓") : `✓ ${L("استخدام هذا التصميم", "Use this design")}`}
              </button>
              <button type="button" onClick={() => setTestKey((n) => n + 1)}
                className="rounded-xl border border-white/20 px-4 py-2.5 text-[13px] font-black text-white transition hover:bg-white/10">
                {L("عرض تصميمي الحالي", "Show my current design")}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { key: "portrait", label: L("طولي", "Portrait"), field: "orient" as const },
                { key: "landscape", label: L("عرضي", "Landscape"), field: "orient" as const },
                { key: "dark", label: L("داكن", "Dark"), field: "theme" as const },
                { key: "light", label: L("فاتح", "Light"), field: "theme" as const },
              ].map((o) => {
                const active = comments[o.field] === o.key;
                return (
                  <button key={o.key} type="button" aria-pressed={active}
                    onClick={() => setComments({ [o.field]: o.key })}
                    className={`rounded-xl border px-4 py-2.5 text-[13.5px] font-black transition ${active ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-100" : "border-white/12 bg-white/[0.03] text-white/80 hover:bg-white/10"}`}>
                    {o.label}
                  </button>
                );
              })}
            </div>

            <div key={testKey} className={`relative mx-auto mt-4 overflow-hidden rounded-[30px] border-4 border-black shadow-2xl ${comments.orient === "portrait" ? "aspect-[9/16] max-w-[320px]" : "aspect-video w-full"}`}
              style={{ background: comments.theme === "light"
                ? "linear-gradient(160deg,#f8fafc,#e2e8f0)"
                : "radial-gradient(85%_100%_at_50%_0%,#13233d,#050b16 78%)" }}>
              <span className="absolute start-3 top-3 rounded-md bg-rose-500 px-2.5 py-1 text-[11px] font-black text-white">LIVE</span>
              <div className={`absolute inset-x-3 bottom-3 space-y-2 ${comments.enabled ? "" : "opacity-35"}`}>
                {shown.slice(0, comments.mode === "flying" ? 3 : 4).map(bubble)}
              </div>
              {!comments.enabled && (
                <p className="absolute inset-0 flex items-center justify-center text-[15px] font-black text-white/80">
                  {L("التعليقات موقوفة", "Comments off")}
                </p>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <input aria-label={L("اكتب تعليقاً وشاهده", "Write a comment and watch it")} value={input}
                onChange={(e) => setInput(e.target.value)} maxLength={200}
                placeholder={L("اكتب تعليقاً وشاهده…", "Write a comment and watch it…")}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[14.5px] text-white" />
              <button type="button" disabled={!input.trim()}
                onClick={() => { setTestMsg(input.trim()); setInput(""); setTestKey((n) => n + 1); }}
                className="shrink-0 rounded-xl bg-cyan-400 px-6 text-[14.5px] font-black text-black transition hover:brightness-110 disabled:opacity-40">
                {L("أرسل", "Send")}
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[
                { label: L("تعليق طويل", "Long comment"), text: L("هاد أجمل بث شفته من زمان، كمل هيك يا بطل وكلنا معك للآخر 🔥🔥🔥", "Best stream in ages, keep going champion, we are with you till the end 🔥🔥🔥") },
                { label: L("اسم طويل", "Long name"), text: L("أنا اسمي طويل كتير بالتعليقات", "My name is very long in comments") },
                { label: L("رموز فقط", "Emoji only"), text: "🔥🌹👑💗✨" },
                { label: L("حرف واحد", "One letter"), text: "أ" },
                { label: L("هدية", "Gift"), text: "🌹 " + L("أرسل وردة", "sent a rose") },
              ].map((chip) => (
                <button key={chip.label} type="button"
                  onClick={() => { setTestMsg(chip.text); setTestKey((n) => n + 1); }}
                  className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[12.5px] font-black text-white transition hover:bg-white/10">
                  {chip.label}
                </button>
              ))}
              <button type="button" onClick={() => { setTestMsg(""); setTestKey((n) => n + 1); }}
                className="rounded-full border border-red-400/40 bg-red-500/10 px-3.5 py-2 text-[12.5px] font-black text-red-200 transition hover:bg-red-500/20">
                {L("إيقاف التجربة", "Stop test")}
              </button>
            </div>
          </section>

          <section className={navyCard}>
            <h2 className="flex items-center gap-2 text-[18px] font-black text-white">
              {L("الشكل", "Shape")}
              <span className="rounded-md bg-cyan-400/20 px-2 py-0.5 text-[11px] font-black text-cyan-200">{L("جديد", "New")}</span>
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SHAPES.map((s) => (
                <button key={s.key} type="button" aria-pressed={comments.shape === s.key}
                  onClick={() => setComments({ shape: s.key, design: s.key })}
                  className={`rounded-2xl border px-3 py-3.5 text-center transition ${comments.shape === s.key ? "border-cyan-300/70 bg-cyan-400/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <span className="mx-auto block w-fit rounded-2xl border px-3 py-1.5 text-[12px] font-black"
                    style={{ borderColor: `${s.color}88`, color: s.color, background: "rgba(0,0,0,.45)" }} aria-hidden="true">
                    {L("تعليق", "Comment")}
                  </span>
                  <span className="mt-2 block text-[13px] font-black text-white">{ar ? s.ar : s.en}</span>
                  <span className="text-[11px] font-bold text-[#8fa3ba]">{L("معاينة", "Preview")}</span>
                </button>
              ))}
            </div>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <Slider label={L("حجم خط التعليق", "Comment font size")} value={comments.size} min={12} max={26} unit="px"
                onChange={(v) => setComments({ size: v })} />
              <Slider label={L("سرعة الطيران", "Flying speed")} value={comments.speed} min={3} max={30} unit="s"
                onChange={(v) => setComments({ speed: v })} />
              <Slider label={L("شفافية الخلفية", "Background opacity")} value={comments.bgOpacity} min={0} max={100} unit="%"
                onChange={(v) => setComments({ bgOpacity: v })} />
              <ColorIn label={L("لون التعليقات", "Comments color")} value={comments.color}
                onChange={(v) => setComments({ color: v })} />
            </div>
            <Toggle label={L("إظهار صورة المعلّق", "Show commenter avatar")} on={comments.showAvatar}
              onChange={(v) => setComments({ showAvatar: v })} />
            <Chips label={L("فلتر التعليقات", "Comment filter")} value={comments.filter}
              onChange={(v) => setComments({ filter: v })}
              options={[
                { key: "all", label: L("الكل", "All") },
                { key: "followers", label: L("المتابعون فقط", "Followers only") },
                { key: "supporters", label: L("الداعمون فقط", "Supporters only") },
              ]} />
            <CopyRow link={widgetLink("chatbox", `comments-${comments.mode}-${comments.shape}`)} ar={ar} copiedKey="comments" copied={copied} onCopy={copy} />
          </section>
          <SaveBar ar={ar}
            onSave={() => copy("comments-save", widgetLink("chatbox", `comments-${comments.mode}-${comments.shape}`) ?? "")}
            onCancel={() => setComments({ mode: "list", shape: "shell", orient: "portrait", theme: "dark" })}
            onReset={() => setComments({ enabled: true, mode: "list", plane: false, shape: "shell", design: "shell", orient: "portrait", theme: "dark", size: 16, speed: 10, bgOpacity: 55, color: "#bfff3c", showAvatar: true, filter: "all" })} />
        </main>
      );
    }
    case "donationAlerts": {
      const DESIGNS = [
        { key: "classic", ar: "كلاسيك", en: "Classic", color: "#bfff3c", icon: "💸" },
        { key: "royal", ar: "ملكي", en: "Royal", color: "#fbbf24", icon: "👑" },
        { key: "neon", ar: "نيون", en: "Neon", color: "#22d3ee", icon: "✨" },
        { key: "rose", ar: "وردي", en: "Rose", color: "#f472b6", icon: "🌹" },
        { key: "fire", ar: "ناري", en: "Fire", color: "#fb923c", icon: "🔥" },
        { key: "galaxy", ar: "مجرة", en: "Galaxy", color: "#a78bfa", icon: "🌌" },
      ];
      const design = DESIGNS.find((d) => d.key === donations.active) ?? DESIGNS[0]!;
      const enabledCount = donations.alerts.filter((a) => a.enabled).length;
      const createAlert = () => {
        if (donations.alerts.length >= 40) return;
        const n = donations.alerts.length + 1;
        setDonations({
          alerts: [...donations.alerts, {
            id: `don-${Date.now()}`, name: `${L("تنبيه تبرع", "Donation alert")} ${n}`,
            design: donations.active, minAmount: donations.minAmount, enabled: true,
          }],
        });
      };
      return (
        <main className="card-in space-y-4 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <H title={L("تنبيهات التبرعات", "Donation alerts")} sub={L("تنبيهات تبرع بتصاميمك، بدون أي نسبة من تبرعاتك.", "Donation alerts in your designs, with zero cut of your donations.")} />
            <button type="button" onClick={createAlert} disabled={donations.alerts.length >= 40}
              className="ms-auto h-12 rounded-2xl bg-[#bfff3c] px-5 text-[14.5px] font-black text-black transition hover:brightness-110 disabled:opacity-40">
              + {L("إنشاء تنبيه تبرع", "Create donation alert")}
            </button>
          </div>
          <p className="text-[14px] font-black text-white">
            {L("تنبيهات التبرعات", "Donation alerts")} <span dir="ltr" className="text-cyan-200">{donations.alerts.length}/40</span>
          </p>
          <section className="flex items-center gap-4 rounded-[22px] border border-emerald-300/25 bg-emerald-400/[0.07] px-5 py-4">
            <span className="text-[40px] font-black leading-none text-emerald-300" dir="ltr">0%</span>
            <p className="text-[14.5px] font-bold leading-relaxed text-emerald-50">
              {L("Tik Fynum لا يأخذ أي نسبة من تبرعاتك. كل قرش يصلك كاملاً، والتنبيهات مجانية.", "Tik Fynum takes no cut of your donations. Every cent reaches you in full, and alerts are free.")}
            </p>
          </section>

          <section className={navyCard}>
            <h2 className="text-[16.5px] font-black text-white">Streamlabs</h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[#8fa3ba]">
              {L("اربط حساب Streamlabs لتظهر تبرعاته بتنبيهاتك. الربط الكامل بيحتاج حسابك عندهم؛ احفظ اسم حسابك هون ورابط العرض تحت بيجمع كل شي.",
                 "Link your Streamlabs account so its donations show in your alerts. Full linking needs your account there; save your username here and the display link below gathers everything.")}
            </p>
            <TextIn label={L("اسم حساب Streamlabs", "Streamlabs username")} value={donations.streamlabs}
              onChange={(v) => setDonations({ streamlabs: v })} dir="ltr" placeholder="username" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copy("streamlabs", donations.streamlabs || "Tik Fynum")}
                className="h-11 rounded-xl bg-cyan-400 px-5 text-[13.5px] font-black text-black transition hover:brightness-110">
                {copied === "streamlabs" ? L("انحفظ الربط ✓", "Link saved ✓") : L("ربط Streamlabs", "Link Streamlabs")}
              </button>
              <button type="button" onClick={() => setDonations({ streamlabs: "" })}
                className="h-11 rounded-xl border border-white/20 px-4 text-[13.5px] font-bold text-white transition hover:bg-white/10">
                {L("تبديل الحساب", "Switch account")}
              </button>
              <details className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
                <summary className="cursor-pointer py-1.5 text-[14px] font-black text-white">{L("خيارات الربط", "Linking options")}</summary>
                <Toggle label={L("تنبيهات التبرعات مفعّلة", "Donation alerts enabled")} on={donations.enabled}
                  onChange={(v) => setDonations({ enabled: v })} />
                <Toggle label={L("قراءة رسالة المتبرع صوتياً", "Read donor message aloud")} on={donations.ttsMessage}
                  onChange={(v) => setDonations({ ttsMessage: v })} />
              </details>
            </div>
          </section>

          <details className={`${navyCard}`} open>
            <summary className="cursor-pointer text-[16px] font-black text-white">{L("رابط عرض التنبيهات", "Alerts display link")}</summary>
            <p className="mt-1.5 text-[13px] text-[#8fa3ba]">{L("بانتظار فتح الرابط في OBS — انسخه وحطه كمصدر متصفح.", "Waiting for the link to open in OBS — copy it and add it as a browser source.")}</p>
            <CopyRow link={widgetLink("coinjar", `donations-${donations.active}`)} ar={ar} copiedKey="donations-link" copied={copied} onCopy={copy} />
          </details>
          <details className={navyCard}>
            <summary className="cursor-pointer text-[16px] font-black text-white">
              {L("طابور التنبيهات", "Alerts queue")} <span dir="ltr" className="text-cyan-200">0</span>
            </summary>
            <p className="mt-1.5 text-[13.5px] text-[#8fa3ba]">{L("ما في تنبيهات بالطابور هلق.", "No alerts in the queue right now.")}</p>
          </details>
          <details className={navyCard}>
            <summary className="cursor-pointer text-[16px] font-black text-white">{L("سجل التبرعات", "Donations log")}</summary>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#8fa3ba]">
              {L("آخر 50 تبرعاً حقيقياً بيظهروا هون. لم تصل تبرعات حقيقية بعد — السجل بيعبّى فور وصول أول تبرع.",
                 "The last 50 real donations appear here. No real donations yet — the log fills as soon as the first one arrives.")}
            </p>
          </details>

          <details className={navyCard} open>
            <summary className="cursor-pointer text-[16px] font-black text-white">
              {L("إعدادات التبرعات", "Donation settings")} · {L("تنبيهاتك", "Your alerts")} {enabledCount} {L("مفعّل", "enabled")}
            </summary>
            {donations.alerts.length ? (
              <div className="mt-3 space-y-2">
                {donations.alerts.map((a) => {
                  const d = DESIGNS.find((x) => x.key === a.design) ?? DESIGNS[0]!;
                  return (
                    <div key={a.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl text-[20px]"
                        style={{ background: `${d.color}26`, border: `1px solid ${d.color}66` }} aria-hidden="true">{d.icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-black text-white">{a.name}</p>
                        <p className="text-[12px] font-bold text-[#8fa3ba]">{ar ? d.ar : d.en} · {L("من", "from")} {a.minAmount}$</p>
                      </div>
                      <Toggle label={`${L("تفعيل", "Enable")} ${a.name}`} on={a.enabled}
                        onChange={(v) => setDonations({ alerts: donations.alerts.map((x) => x.id === a.id ? { ...x, enabled: v } : x) })} />
                      <button type="button" aria-label={`${L("حذف", "Delete")} ${a.name}`}
                        onClick={() => setDonations({ alerts: donations.alerts.filter((x) => x.id !== a.id) })}
                        className="rounded-xl border border-red-500/40 px-3.5 py-2 text-[13px] font-bold text-red-300">{L("حذف", "Delete")}</button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-3xl border border-dashed border-white/15 px-5 py-8 text-center">
                <p className="text-[36px]" aria-hidden="true">💸</p>
                <p className="mt-1 text-[16px] font-black text-white">{L("أنشئ أول تنبيه للتبرعات", "Create your first donation alert")}</p>
                <p className="mx-auto mt-1 max-w-[420px] text-[13.5px] text-[#8fa3ba]">
                  {L("اختر تصميماً من تحت واضغط إنشاء، وبيظهر تنبيهك هون جاهزاً للبث.", "Pick a design below and hit create — your alert appears here ready for stream.")}
                </p>
                <button type="button" onClick={createAlert}
                  className="mt-4 h-11 rounded-xl bg-[#bfff3c] px-6 text-[14px] font-black text-black transition hover:brightness-110">
                  + {L("إنشاء أول تنبيه", "Create first alert")}
                </button>
              </div>
            )}
            <p className="mb-2 mt-4 text-[14.5px] font-bold text-white">{L("تصميم التنبيه", "Alert design")}</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {DESIGNS.map((d) => (
                <button key={d.key} type="button" aria-pressed={donations.active === d.key}
                  onClick={() => setDonations({ active: d.key })}
                  className={`rounded-2xl border px-3 py-4 text-center transition ${donations.active === d.key ? "border-[#bfff3c]/70 bg-[#bfff3c]/[0.07]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <span className="block text-[28px]" aria-hidden="true">{d.icon}</span>
                  <span className="mt-1 block text-[13.5px] font-black" style={{ color: d.color }}>{ar ? d.ar : d.en}</span>
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <NumIn label={L("الحد الأدنى للتبرع ($)", "Minimum donation ($)")} value={donations.minAmount} min={1} max={10000}
                onChange={(v) => setDonations({ minAmount: v })} />
              <TextIn label={L("نص التنبيه ({name} و{amount})", "Alert text ({name} and {amount})")} value={donations.text}
                onChange={(v) => setDonations({ text: v })} placeholder={L("شكراً {name} على {amount}!", "Thanks {name} for {amount}!")} />
            </div>
            <details className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
              <summary className="cursor-pointer py-1.5 text-[14.5px] font-black text-white">{L("إعدادات متقدمة", "Advanced settings")}</summary>
              <Slider label={L("مدة الظهور", "Duration")} value={donations.duration} min={2} max={20} unit="s"
                onChange={(v) => setDonations({ duration: v })} />
              <Slider label={L("حجم التنبيه", "Alert size")} value={donations.size} min={60} max={180} unit="%"
                onChange={(v) => setDonations({ size: v })} />
              <Chips label={L("الحركة", "Animation")} value={donations.anim} onChange={(v) => setDonations({ anim: v })}
                options={[{ key: "pop", label: L("قفزة", "Pop") }, { key: "slide", label: L("انزلاق", "Slide") }, { key: "glow", label: L("توهج", "Glow") }, { key: "float", label: L("طفو", "Float") }]} />
              <Toggle label={L("الصوت", "Sound")} on={donations.sound} onChange={(v) => setDonations({ sound: v })} />
              <Slider label={L("مستوى الصوت", "Volume")} value={donations.volume} min={0} max={100} unit="%"
                onChange={(v) => setDonations({ volume: v })} />
            </details>
          </details>

          <section className={navyCard}>
            <h2 className="text-[16.5px] font-black text-white">{L("معاينة التنبيه", "Alert preview")}</h2>
            <div className="mt-3 flex h-52 items-center justify-center overflow-hidden rounded-3xl bg-[radial-gradient(70%_100%_at_50%_0%,#1e293b,#020617)] px-4">
              <div key={testKey} className={`tpl-${donations.anim} rounded-3xl border px-7 py-5 text-center backdrop-blur`}
                style={{ borderColor: design.color, background: "rgba(0,0,0,.6)", boxShadow: `0 0 38px ${design.color}55`, transform: `scale(${donations.size / 100})` }}>
                <p className="text-[40px] leading-none" aria-hidden="true">{design.icon}</p>
                <p className="mt-1.5 text-[19px] font-black" style={{ color: design.color }}>
                  {(donations.text || L("شكراً {name} على {amount}!", "Thanks {name} for {amount}!"))
                    .replace("{name}", input || "Test User").replace("{amount}", `${input2 || "25"}$`)}
                </p>
                <p className="text-[13px] font-bold text-white/75">{input || "Test User"} · {input2 || "25"}$</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextIn label={L("اسم المتبرع للتجربة", "Test donor name")} value={input} onChange={setInput} placeholder="Test User" />
              <NumIn label={L("مبلغ التجربة ($)", "Test amount ($)")} value={Number(input2) || 25} min={1} max={100000}
                onChange={(v) => setInput2(String(v))} />
            </div>
            <button type="button" onClick={() => { setTestKey((n) => n + 1); if (donations.sound) beep(1175, 0.3); }}
              className="mt-2 h-11 rounded-xl bg-[#bfff3c] px-6 text-[14.5px] font-black text-black">{L("تشغيل تجربة", "Play test")}</button>
            <CopyRow link={widgetLink("coinjar", `donations-${donations.active}`)} ar={ar} copiedKey="donations" copied={copied} onCopy={copy} />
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
      const enabledCount = actionsStudio.list.filter((a) => a.enabled).length;
      const visible = actionsStudio.list.filter((a) => !q || a.name.toLowerCase().includes(q.toLowerCase()));
      const createAction = () => {
        if (!draft.name.trim()) return;
        setActionsStudio({
          list: [...actionsStudio.list, { ...draft, id: `a${Date.now()}`, enabled: true, group: "" }],
          draft: { ...draft, name: "", text: "" },
          log: [`${L("أُنشئ إجراء", "Created action")}: ${draft.name.trim()}`, ...actionsStudio.log].slice(0, 30),
        });
        setModal(null);
      };
      const stopAll = () => setActionsStudio({
        list: actionsStudio.list.map((a) => ({ ...a, enabled: false })),
        log: [L("أُوقف كل الإجراءات", "Stopped all actions"), ...actionsStudio.log].slice(0, 30),
      });
      const stopCurrent = () => {
        const first = actionsStudio.list.find((a) => a.enabled);
        if (!first) return;
        setActionsStudio({
          list: actionsStudio.list.map((a) => a.id === first.id ? { ...a, enabled: false } : a),
          log: [`${L("أُوقف الحالي", "Stopped current")}: ${first.name}`, ...actionsStudio.log].slice(0, 30),
        });
      };
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("الإجراءات", "Actions")} sub={L("اربط تفاعل جمهورك بإجراء على شاشة البث — كلها مجانية.", "Link audience interactions to an on-screen action — all free.")} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={stopCurrent}
              className="flex h-11 items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/10 px-4 text-[13.5px] font-black text-rose-200 transition hover:bg-rose-500/20">
              ⏹ {L("إيقاف الحالي", "Stop current")}
            </button>
            <button type="button" onClick={stopAll}
              className="flex h-11 items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-400/10 px-4 text-[13.5px] font-black text-amber-200 transition hover:bg-amber-400/20">
              ⏸ {L("إيقاف الكل", "Stop all")}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-[13.5px] font-bold text-white">
              {L("الحركة", "Motion")}
              <select aria-label={L("الحركة", "Motion")} value={actionsStudio.motion}
                onChange={(e) => setActionsStudio({ motion: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-[13.5px] font-black text-white">
                <option value="normal">{L("عادية", "Normal")}</option>
                <option value="fast">{L("سريعة", "Fast")}</option>
                <option value="calm">{L("هادئة", "Calm")}</option>
              </select>
            </label>
            <button type="button" onClick={() => setModal("actions-assistant")}
              className="flex h-11 items-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-400/10 px-4 text-[13.5px] font-black text-cyan-100 transition hover:bg-cyan-400/20">
              ✦ {L("مساعد الإجراءات", "Actions assistant")}
            </button>
            <button type="button" onClick={() => setTab("log")}
              className="flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-[13.5px] font-black text-white transition hover:bg-white/10">
              📈 {L("سجل الإجراءات", "Actions log")}
            </button>
          </div>
          <details className={navyCard}>
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 text-[15.5px] font-black text-white">
              🎬 {L("روابط شاشات البث", "Stream screen links")}
              <span className="rounded-lg border border-cyan-300/40 px-3 py-1.5 text-[12.5px] font-black text-cyan-100">{L("اضغط لعرض الشاشات", "Tap to show screens")}</span>
              <span className="ms-auto text-[12px] font-bold text-[#8fa3ba]">5 {L("شاشات", "screens")} · OBS / TikTok LIVE Studio</span>
            </summary>
            <div className="mt-2 space-y-1">
              {[
                { key: "actions", ar: "شاشة الإجراءات", en: "Actions screen", widget: "fireworks" },
                { key: "alerts", ar: "شاشة التنبيهات", en: "Alerts screen", widget: "topgift" },
                { key: "chat", ar: "شاشة التعليقات", en: "Comments screen", widget: "chatbox" },
                { key: "goals", ar: "شاشة الأهداف", en: "Goals screen", widget: "goalbar" },
                { key: "podium", ar: "شاشة الصدارة", en: "Leaderboard screen", widget: "podium" },
              ].map((s) => (
                <div key={s.key}>
                  <p className="mt-2 text-[13.5px] font-black text-white">{ar ? s.ar : s.en}</p>
                  <CopyRow link={widgetLink(s.widget, `screen-${s.key}`)} ar={ar} copiedKey={`screen-${s.key}`} copied={copied} onCopy={copy} />
                </div>
              ))}
            </div>
          </details>
          <SearchBox label={L("ابحث عن إجراء أو مجموعة…", "Search an action or group…")} value={q} onChange={setQ} />
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-2 text-[16px] font-black text-white">
              ⚡ {L("قائمة الإجراءات", "Actions list")}
              <span className="text-[13px] font-bold text-[#8fa3ba]">{enabledCount} {L("مفعّل", "enabled")} · {actionsStudio.list.length}</span>
            </p>
            <div className="ms-auto flex flex-wrap gap-2">
              <button type="button" onClick={() => setModal("create-action")}
                className="h-11 rounded-xl bg-cyan-400 px-5 text-[13.5px] font-black text-black transition hover:brightness-110">
                + {L("إنشاء إجراء جديد", "Create new action")}
              </button>
              <button type="button"
                onClick={() => setActionsStudio({ groups: [...actionsStudio.groups, `${L("مجموعة", "Group")} ${actionsStudio.groups.length + 1}`] })}
                className="h-11 rounded-xl border border-white/20 px-4 text-[13.5px] font-black text-white transition hover:bg-white/10">
                🗂 {L("مجموعة جديدة", "New group")}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={L("تبويبات الإجراءات", "Actions tabs")}>
            {[
              { key: "actions", label: `${L("الكل", "All")} ${actionsStudio.list.length}` },
              { key: "nogroup", label: `● ${L("بدون مجموعة", "No group")}` },
              { key: "events", label: L("الأحداث", "Events") },
              { key: "sounds", label: L("مكتبة الأصوات", "Sound library") },
              { key: "log", label: L("السجل", "Log") },
            ].map((o) => (
              <button key={o.key} type="button" role="tab" aria-selected={view === o.key} onClick={() => setTab(o.key)}
                className={`rounded-xl px-4 py-2.5 text-[13.5px] font-black transition ${view === o.key ? "bg-cyan-400/20 text-cyan-100 underline decoration-cyan-300 decoration-2 underline-offset-4" : "border border-white/12 bg-white/[0.03] text-white/80 hover:bg-white/10"}`}>
                {o.label}
              </button>
            ))}
          </div>

          {(view === "actions" || view === "nogroup") && (
            <section className={navyCard}>
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <p className="flex items-center gap-2 text-[15px] font-black text-white">
                  🗂 {L("بدون مجموعة", "No group")}
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-[12px] font-black text-white/80">{visible.length}</span>
                </p>
                <span aria-hidden="true" className="text-white/50">▾</span>
              </div>
              {actionsStudio.groups.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {actionsStudio.groups.map((g) => (
                    <span key={g} className="rounded-full bg-white/10 px-3 py-1.5 text-[12.5px] font-black text-white">🗂 {g}</span>
                  ))}
                </div>
              )}
              <div className="mt-3 space-y-2">
                {visible.map((a) => (
                  <div key={a.id} className={`rounded-2xl px-4 py-3 ${a.enabled ? "bg-white/[0.05]" : "bg-white/[0.02] opacity-60"}`}>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="min-w-0 flex-1 truncate text-[15px] font-black text-white">{a.name}</span>
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-bold text-white/80">
                        {EVENT_OPTS.find((e) => e.key === a.event)?.label ?? a.event}
                      </span>
                      <button type="button" aria-label={`${L("تجربة الإجراء", "Test action")} ${a.name}`}
                        onClick={() => {
                          beep(SOUNDS.find((s) => s.key === a.sound)?.freq ?? 880, 0.3);
                          setActionsStudio({ log: [`${L("تجربة", "Tested")}: ${a.name}`, ...actionsStudio.log].slice(0, 30) });
                        }}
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
                {!visible.length && (
                  <div className="py-6 text-center">
                    <p className="text-[15px] font-bold text-[#a8b6c8]">{L("أنشئ أول لحظة لجمهورك", "Create your audience's first moment")}</p>
                    <button type="button" onClick={() => setModal("create-action")}
                      className="mt-3 h-11 rounded-xl border border-cyan-300/40 px-6 text-[14px] font-black text-cyan-100 transition hover:bg-cyan-400/10">
                      + {L("إنشاء تنبيه", "Create alert")}
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}
          {view === "events" && (
            <section className={navyCard}>
              <p className="mb-2 text-[14.5px] font-bold text-white">{L("الأحداث اللي بتشغّل إجراءاتك", "Events that trigger your actions")}</p>
              {EVENT_OPTS.map((e) => (
                <div key={e.key} className="flex items-center justify-between border-b border-white/5 py-2.5 last:border-0">
                  <span className="text-[14.5px] font-bold text-white">{e.label}</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-black text-white/80">
                    {actionsStudio.list.filter((a) => a.event === e.key).length} {L("إجراء", "actions")}
                  </span>
                </div>
              ))}
              <p className="mt-2 text-[12.5px] text-[#8fa3ba]">{L("الأحداث الحقيقية توصل مع ربط TikTok الرسمي؛ التجارب شغالة هلق.", "Real events arrive with official TikTok linking; tests work now.")}</p>
            </section>
          )}
          {view === "sounds" && (
            <section className={navyCard}>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {SOUNDS.map((s) => (
                  <button key={s.key} type="button" onClick={() => beep(s.freq, 0.3)}
                    aria-label={`${L("تشغيل صوت", "Play sound")} ${ar ? s.ar : s.en}`}
                    className={`rounded-2xl border px-3 py-4 text-center transition ${draft.sound === s.key ? "border-[#bfff3c]/70 bg-[#bfff3c]/[0.07]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                    <span className="block text-[28px]" aria-hidden="true">{s.icon}</span>
                    <span className="mt-1 block text-[13.5px] font-black text-white">{ar ? s.ar : s.en}</span>
                    <span className="text-[11.5px] font-bold text-cyan-200">▶ {L("اسمع", "Play")}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {view === "log" && (
            <section className={navyCard}>
              {actionsStudio.log.length ? (
                <ul className="space-y-1.5">
                  {actionsStudio.log.map((entry, i) => (
                    <li key={i} className="rounded-xl bg-white/[0.04] px-4 py-2.5 text-[13.5px] font-bold text-white">{entry}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-[#8fa3ba]">{L("السجل فاضي — أنشئ أو جرّب إجراء وبيظهر هون.", "Log is empty — create or test an action and it appears here.")}</p>
              )}
            </section>
          )}

          {modal === "actions-assistant" && (
            <Modal title={L("مساعد الإجراءات", "Actions assistant")} onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              <p className="text-[14px] leading-relaxed text-[#a8b6c8]">
                {L("اختر قالباً جاهزاً وبنعبّي الإجراء عنك، وبعدين عدّله براحتك:", "Pick a ready template and we fill the action for you, then tweak it freely:")}
              </p>
              <div className="mt-3 grid gap-2">
                {[
                  { name: L("احتفال هدية كبيرة", "Big gift celebration"), event: "gift", sound: "fanfare", text: L("شكراً {name} على الهدية الأسطورية!", "Thanks {name} for the legendary gift!") },
                  { name: L("ترحيب متابع جديد", "New follower welcome"), event: "follow", sound: "heart", text: L("أهلاً {name} بعيلتنا!", "Welcome {name} to the family!") },
                  { name: L("موجة إعجاب", "Like wave"), event: "like", sound: "sparkle", text: L("تكبيس تكبيس يا أبطال!", "Tap tap, champions!") },
                ].map((tpl) => (
                  <button key={tpl.name} type="button"
                    onClick={() => { setDraft({ name: tpl.name, event: tpl.event, sound: tpl.sound, text: tpl.text }); setModal("create-action"); }}
                    className="rounded-2xl border border-white/12 bg-white/[0.03] px-4 py-3.5 text-start transition hover:bg-white/[0.07]">
                    <span className="block text-[15px] font-black text-white">{tpl.name}</span>
                    <span className="text-[12.5px] text-[#8fa3ba]">{EVENT_OPTS.find((e) => e.key === tpl.event)?.label}</span>
                  </button>
                ))}
              </div>
            </Modal>
          )}
          {modal === "create-action" && (
            <Modal title={L("إنشاء إجراء جديد", "Create new action")} onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              <TextIn label={L("اسم الإجراء", "Action name")} value={draft.name} onChange={(v) => setDraft({ name: v })}
                placeholder={L("مثلاً: احتفال الوردة", "e.g. Rose celebration")} />
              <SelectIn label={L("الحدث المشغّل", "Trigger event")} value={draft.event}
                onChange={(v) => setDraft({ event: v })} options={EVENT_OPTS} />
              <SelectIn label={L("الصوت", "Sound")} value={draft.sound} onChange={(v) => setDraft({ sound: v })}
                options={SOUNDS.map((s) => ({ key: s.key, label: `${s.icon} ${ar ? s.ar : s.en}` }))} />
              <TextIn label={L("النص ({name} و{gift})", "Text ({name} and {gift})")} value={draft.text}
                onChange={(v) => setDraft({ text: v })} placeholder={L("شكراً {name}!", "Thanks {name}!")} />
              <div className="grid gap-3 sm:grid-cols-2">
                <NumIn label={L("التأخير (ثوانٍ)", "Delay (seconds)")} value={draft.delay} min={0} max={60} onChange={(v) => setDraft({ delay: v })} />
                <NumIn label={L("التبريد (ثوانٍ)", "Cooldown (seconds)")} value={draft.cooldown} min={0} max={600} onChange={(v) => setDraft({ cooldown: v })} />
                <NumIn label={L("التكرار", "Repeat")} value={draft.repeat} min={1} max={10} onChange={(v) => setDraft({ repeat: v })} />
                <NumIn label={L("الحد الأدنى للعملات", "Minimum coins")} value={draft.minCoins} min={0} max={100000} onChange={(v) => setDraft({ minCoins: v })} />
              </div>
              <SelectIn label={L("الموضع", "Position")} value={draft.position} onChange={(v) => setDraft({ position: v })}
                options={[
                  { key: "center", label: L("الوسط", "Center") }, { key: "top", label: L("الأعلى", "Top") },
                  { key: "bottom", label: L("الأسفل", "Bottom") }, { key: "corner", label: L("الزاوية", "Corner") },
                ]} />
              <Slider label={L("الحجم", "Size")} value={draft.size} min={50} max={200} unit="%" onChange={(v) => setDraft({ size: v })} />
              <Slider label={L("مستوى الصوت", "Volume")} value={draft.volume} min={0} max={100} unit="%" onChange={(v) => setDraft({ volume: v })} />
              <Toggle label={L("طابور الإجراءات", "Action queue")} on={draft.queue} onChange={(v) => setDraft({ queue: v })} />
              <Toggle label={L("للمتابعين فقط", "Followers only")} on={draft.followersOnly} onChange={(v) => setDraft({ followersOnly: v })} />
              <Toggle label={L("للداعمين فقط", "Supporters only")} on={draft.supportersOnly} onChange={(v) => setDraft({ supportersOnly: v })} />
              <button type="button" disabled={!draft.name.trim()} onClick={createAction}
                className="mt-3 h-12 w-full rounded-xl bg-cyan-400 text-[15px] font-black text-black transition hover:brightness-110 disabled:opacity-40">
                + {L("إنشاء الإجراء", "Create action")}
              </button>
              {!draft.name.trim() && (
                <p className="mt-2 text-center text-[12.5px] font-bold text-amber-200">{L("اكتب اسم الإجراء أولاً.", "Write the action name first.")}</p>
              )}
            </Modal>
          )}
        </main>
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
    case "finTools": {
      const listEditor = (
        title: string, items: string[], field: "gifts" | "sounds" | "images" | "videos" | "banned", placeholder: string,
      ) => (
        <section className={navyCard}>
          <h2 className="text-[16px] font-black text-white">{title} <span className="text-[#8fa3ba]">({items.length})</span></h2>
          <div className="mt-3 flex gap-2">
            <input aria-label={title} value={pop === field ? input : ""} placeholder={placeholder}
              onFocus={() => { setPop(field); setInput(""); }}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && input.trim()) {
                  setFinTools({ [field]: [...items, input.trim()] });
                  setInput("");
                }
              }}
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px] text-white" />
            <button type="button" disabled={pop !== field || !input.trim()}
              onClick={() => { setFinTools({ [field]: [...items, input.trim()] }); setInput(""); }}
              className="shrink-0 rounded-xl bg-[#bfff3c] px-4 text-[13.5px] font-black text-black disabled:opacity-40">
              + {L("إضافة", "Add")}
            </button>
          </div>
          <div className="mt-3 space-y-1.5">
            {items.map((item, i) => (
              <div key={`${item}-${i}`} className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3.5 py-2.5">
                <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-white">{item}</span>
                <button type="button" aria-label={`${L("حذف", "Delete")} ${item}`}
                  onClick={() => setFinTools({ [field]: items.filter((_, j) => j !== i) })}
                  className="rounded-lg border border-red-500/40 px-3 py-1.5 text-[12.5px] font-bold text-red-300">{L("حذف", "Delete")}</button>
              </div>
            ))}
            {!items.length && <p className="text-[13.5px] text-[#8fa3ba]">{L("فاضية هلق — أضف أول عنصر من فوق.", "Empty for now — add the first item above.")}</p>}
          </div>
        </section>
      );
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("أدوات إضافية", "Extra tools")} sub={L("بداية سريعة وإعدادات متقدمة لبثك — كلها مجانية.", "Quick start and advanced setup for your stream — all free.")} />
          <FreeBanner ar={ar} />
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("البداية والوصول السريع", "Start & quick access")}</h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[24px]" aria-hidden="true">🎵</p>
                <p className="mt-1 text-[15px] font-black text-white">{L("اتصال TikTok", "TikTok connection")}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#8fa3ba]">
                  {props.tiktokUsername
                    ? `${L("حسابك المحفوظ", "Saved account")}: @${props.tiktokUsername}`
                    : L("احفظ اسم قناتك من الرئيسية لربط حسابك.", "Save your channel name on Home to link your account.")}
                </p>
                <p className="mt-1.5 text-[12px] font-bold text-amber-200">{L("الربط الرسمي الكامل بانتظار موافقة TikTok.", "Full official linking awaits TikTok approval.")}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[24px]" aria-hidden="true">🔴</p>
                <p className="mt-1 text-[15px] font-black text-white">{L("قنوات مباشرة", "Live channels")}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#8fa3ba]">
                  {L("شوف المبدعين اللي حافظين قنواتهم من قسم المبدعون.", "See creators who saved their channels in the Creators section.")}
                </p>
                <p className="mt-1.5 text-[13px] font-black text-cyan-200">
                  {(props.stats?.creators ?? []).filter((c) => c.tiktok || c.kick).length} {L("قناة محفوظة", "saved channels")}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[24px]" aria-hidden="true">❓</p>
                <p className="mt-1 text-[15px] font-black text-white">{L("أسئلة شائعة", "FAQ")}</p>
                <details className="mt-1 text-[12.5px] leading-relaxed text-[#a8b6c8]">
                  <summary className="cursor-pointer font-bold text-white">{L("كيف أضيف رابط OBS؟", "How do I add an OBS link?")}</summary>
                  {L("انسخ رابط أي ودجت وحطه ببرنامج البث كمصدر متصفح (Browser Source).", "Copy any widget link and add it in your streaming app as a Browser Source.")}
                </details>
                <details className="mt-1 text-[12.5px] leading-relaxed text-[#a8b6c8]">
                  <summary className="cursor-pointer font-bold text-white">{L("هل كل شي مجاني فعلاً؟", "Is everything really free?")}</summary>
                  {L("إي، كل الأدوات والروابط والتصاميم مفتوحة بدون اشتراك.", "Yes — every tool, link and design is open with no subscription.")}
                </details>
                <details className="mt-1 text-[12.5px] leading-relaxed text-[#a8b6c8]">
                  <summary className="cursor-pointer font-bold text-white">{L("ليش الأحداث تجريبية؟", "Why are events demo?")}</summary>
                  {L("أحداث TikTok الحقيقية بتحتاج موافقة رسمية؛ لوقتها المعاينات والمحاكي شغالين.", "Real TikTok events need official approval; until then previews and the simulator work.")}
                </details>
              </div>
            </div>
          </section>
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("الإعداد", "Setup")}</h2>
            <TextIn label={L("حساب بوت الشات (@)", "Chat bot account (@)")} value={finTools.botAccount}
              onChange={(v) => setFinTools({ botAccount: v })} dir="ltr" placeholder="@tikfynum.bot" />
            <TextIn label={L("ويب هوك ديسكورد (رابط)", "Discord webhook (URL)")} value={finTools.webhook}
              onChange={(v) => setFinTools({ webhook: v })} dir="ltr" placeholder="https://discord.com/api/webhooks/…" />
            <TextIn label={L("Streamer.bot (عنوان الاتصال)", "Streamer.bot (connection address)")} value={finTools.streamerBot}
              onChange={(v) => setFinTools({ streamerBot: v })} dir="ltr" placeholder="ws://127.0.0.1:8080" />
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#8fa3ba]">
              {L("بينحفظوا بحسابك. الإرسال الفعلي لديسكورد وStreamer.bot بيشتغل مع اكتمال ربط الأحداث الرسمي — ما منبعت شي بدون إذنك.",
                 "Saved to your account. Actual sending to Discord and Streamer.bot activates with official event linking — nothing is sent without your say.")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-red-400/25 bg-red-500/[0.06] px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-black text-white">{L("تصفير نقاط الولاء", "Reset loyalty points")}</p>
                <p className="text-[12.5px] text-[#a8b6c8]">
                  {finTools.pointsResetAt
                    ? `${L("آخر تصفير", "Last reset")}: ${new Date(finTools.pointsResetAt).toLocaleString(ar ? "ar" : "en")}`
                    : L("بيصفّر أرصدة نقاط جمهورك كلها.", "Zeroes all your audience point balances.")}
                </p>
              </div>
              <button type="button" onClick={() => setModal("reset-points")}
                className="h-11 shrink-0 rounded-xl border border-red-400/50 px-5 text-[13.5px] font-black text-red-200 transition hover:bg-red-500/15">
                {L("تصفير النقاط", "Reset points")}
              </button>
            </div>
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            {listEditor(L("هداياي", "My gifts"), finTools.gifts, "gifts", L("اسم هدية مخصصة…", "Custom gift name…"))}
            {listEditor(L("أصواتي", "My sounds"), finTools.sounds, "sounds", L("اسم صوت أو رابطه…", "Sound name or URL…"))}
            {listEditor(L("صوري", "My images"), finTools.images, "images", L("اسم صورة أو رابطها…", "Image name or URL…"))}
            {listEditor(L("فيديوهاتي", "My videos"), finTools.videos, "videos", L("اسم فيديو أو رابطه…", "Video name or URL…"))}
          </div>
          {listEditor(L("المحظورون", "Banned users"), finTools.banned, "banned", L("@اسم المستخدم المحظور…", "@banned username…"))}
          {modal === "reset-points" && (
            <Modal title={L("تصفير نقاط الولاء؟", "Reset loyalty points?")} onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              <p className="text-[14.5px] leading-relaxed text-[#a8b6c8]">
                {L("رح تتصفّر أرصدة نقاط كل جمهورك، وسجل المعاملات بيضل محفوظ. متأكد؟", "All audience point balances will be zeroed; the transaction log stays. Are you sure?")}
              </p>
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => {
                  props.set("sec:finPoints", JSON.stringify({ perGift: 10, perLike: 1, perFollow: 25, perMinute: 5, balances: {}, tx: [] }));
                  setFinTools({ pointsResetAt: Date.now() });
                  setModal(null);
                }} className="h-11 flex-1 rounded-xl bg-red-500 text-[14.5px] font-black text-white">
                  {L("إي، صفّر النقاط", "Yes, reset points")}
                </button>
                <button type="button" onClick={() => setModal(null)}
                  className="h-11 flex-1 rounded-xl border border-white/20 text-[14.5px] font-bold text-white">{L("إلغاء", "Cancel")}</button>
              </div>
            </Modal>
          )}
        </main>
      );
    }
    case "finWidgets": {
      const WIDGETS30: { key: string; widget: string; ar: string; en: string; icon: string; color: string }[] = [
        { key: "alerts", widget: "topgift", ar: "التنبيهات", en: "Alerts", icon: "🔔", color: "#fbbf24" },
        { key: "chatbox", widget: "chatbox", ar: "صندوق التعليقات", en: "Chat box", icon: "💬", color: "#38bdf8" },
        { key: "top-gifters", widget: "podium", ar: "أفضل مهدين", en: "Top gifters", icon: "🎁", color: "#f472b6" },
        { key: "top-commenters", widget: "podium", ar: "أفضل معلقين", en: "Top commenters", icon: "🗨", color: "#a78bfa" },
        { key: "top-likers", widget: "likescolumn", ar: "أفضل إعجاب", en: "Top likers", icon: "♥", color: "#fb7185" },
        { key: "top-viewers", widget: "viewers", ar: "أفضل مشاهدين", en: "Top viewers", icon: "👁", color: "#2dd4bf" },
        { key: "points-week", widget: "podium", ar: "نقاط أسبوعي", en: "Weekly points", icon: "📅", color: "#4ade80" },
        { key: "points-month", widget: "podium", ar: "نقاط شهري", en: "Monthly points", icon: "🗓", color: "#60a5fa" },
        { key: "gift-counter", widget: "giftbar", ar: "عدّاد هدايا", en: "Gift counter", icon: "🎀", color: "#fda4af" },
        { key: "like-counter", widget: "likescolumn", ar: "عدّاد إعجاب", en: "Like counter", icon: "💗", color: "#ff355b" },
        { key: "share-counter", widget: "giftbar", ar: "عدّاد مشاركة", en: "Share counter", icon: "↗", color: "#818cf8" },
        { key: "follow-counter", widget: "followerscount", ar: "عدّاد متابعة", en: "Follow counter", icon: "👤", color: "#34d399" },
        { key: "viewer-counter", widget: "viewers", ar: "عدّاد مشاهدين", en: "Viewer counter", icon: "👥", color: "#22d3ee" },
        { key: "sub-counter", widget: "followerscount", ar: "عدّاد مشتركين", en: "Subscriber counter", icon: "⭐", color: "#fde68a" },
        { key: "coin-counter", widget: "coinjar", ar: "عدّاد عملات", en: "Coin counter", icon: "🪙", color: "#f59e0b" },
        { key: "comment-counter", widget: "chatbox", ar: "عدّاد تعليقات", en: "Comment counter", icon: "💭", color: "#93c5fd" },
        { key: "points-counter", widget: "coinjar", ar: "عدّاد نقاط", en: "Points counter", icon: "🏅", color: "#bfff3c" },
        { key: "gift-wall", widget: "giftbar", ar: "جدار هدايا", en: "Gift wall", icon: "🧱", color: "#fb923c" },
        { key: "gift-gallery", widget: "giftbar", ar: "معرض هدايا", en: "Gift gallery", icon: "🏛", color: "#edca83" },
        { key: "event-feed", widget: "chatbox", ar: "تغذية أحداث", en: "Event feed", icon: "📡", color: "#67e8f9" },
        { key: "emoji-rain", widget: "fireworks", ar: "مطر إيموجي", en: "Emoji rain", icon: "🌧", color: "#facc15" },
        { key: "emoji-jar", widget: "coinjar", ar: "جرة إيموجي", en: "Emoji jar", icon: "🫙", color: "#fbbf24" },
        { key: "emoji-cannon", widget: "fireworks", ar: "مدفع إيموجي", en: "Emoji cannon", icon: "🎉", color: "#e879f9" },
        { key: "emote-wall", widget: "chatbox", ar: "جدار إيموت", en: "Emote wall", icon: "😀", color: "#fde047" },
        { key: "heart-rain", widget: "hearts", ar: "مطر قلوب", en: "Heart rain", icon: "💕", color: "#f43f5e" },
        { key: "team-hearts", widget: "heartsfountain", ar: "قلوب الفريق", en: "Team hearts", icon: "💞", color: "#ec4899" },
        { key: "ranking", widget: "podium", ar: "تصنيف", en: "Ranking", icon: "🏆", color: "#fbbf24" },
        { key: "battle-arena", widget: "goalbar", ar: "ساحة معركة", en: "Battle arena", icon: "⚔", color: "#ef4444" },
        { key: "wheel", widget: "wheel", ar: "عجلة الحظ", en: "Prize wheel", icon: "🎡", color: "#a855f7" },
        { key: "tree", widget: "tree", ar: "شجرة الداعمين", en: "Supporters tree", icon: "🌳", color: "#22c55e" },
      ];
      const defCfg = { enabled: true, color: "#bfff3c", size: 100, duration: 6, sound: true };
      const cfgOf = (key: string) => ({ ...defCfg, ...(finWidgets.cfg[key] ?? {}) });
      const setCfgOf = (key: string, patch: Partial<typeof defCfg>) =>
        setFinWidgets({ cfg: { ...finWidgets.cfg, [key]: { ...cfgOf(key), ...patch } } });
      const list = WIDGETS30.filter((w) => !q || w.ar.includes(q) || w.en.toLowerCase().includes(q.toLowerCase()));
      const selected = WIDGETS30.find((w) => w.key === modal) ?? null;
      const followerPct = Math.min(100, Math.round((finWidgets.followerCurrent / Math.max(1, finWidgets.followerGoal)) * 100));
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("معرض التركيبات", "Widget gallery")}
            sub={`${WIDGETS30.length} ${L("ودجت بروابط شغالة، كل واحد مع اختبار وتخصيص — مجاناً.", "widgets with working links, each with test and customization — free.")}`} />
          <FreeBanner ar={ar} />
          <SearchBox label={L("ابحث عن ودجت…", "Search a widget…")} value={q} onChange={setQ} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {list.map((w) => {
              const cfg = cfgOf(w.key);
              return (
                <section key={w.key} className={`rounded-[20px] border bg-[#0a1322] p-3 ${cfg.enabled ? "border-cyan-200/10" : "border-white/5 opacity-55"}`}>
                  <div className="flex h-24 flex-col items-center justify-center rounded-2xl border px-2 text-center"
                    style={{ borderColor: `${w.color}55`, background: `radial-gradient(80%_110%_at_50%_0%, ${w.color}2b, #050b16 80%)` }}>
                    <span className="text-[32px] leading-none" aria-hidden="true">{w.icon}</span>
                    <span className="mt-1.5 text-[13px] font-black text-white">{ar ? w.ar : w.en}</span>
                  </div>
                  <div className="mt-2.5 flex gap-1.5">
                    <button type="button" aria-label={`${L("اختبار", "Test")} ${ar ? w.ar : w.en}`}
                      onClick={() => { setTestKey((n) => n + 1); if (cfg.sound) beep(990); }}
                      className="h-10 flex-1 rounded-lg bg-white/10 text-[12.5px] font-black text-white transition hover:bg-white/20">
                      ▶ {L("اختبار", "Test")}
                    </button>
                    <button type="button" onClick={() => setModal(w.key)}
                      className="h-10 flex-1 rounded-lg bg-cyan-400/15 text-[12.5px] font-black text-cyan-100 transition hover:bg-cyan-400/25">
                      ⚙ {L("تخصيص", "Customize")}
                    </button>
                  </div>
                  <LinkBar link={widgetLink(w.widget, `fin-${w.key}`)} ar={ar}
                    copiedKey={`fin-${w.key}`} copied={copied} onCopy={copy} />
                </section>
              );
            })}
          </div>
          {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في ودجت بهالبحث.", "No widget matches this search.")}</p>}

          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("أهداف التركيبات", "Widget goals")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[14.5px] font-bold text-white">{L("هدف عدّ تنازلي", "Countdown goal")}</p>
                <input type="datetime-local" aria-label={L("هدف عدّ تنازلي", "Countdown goal")} value={finWidgets.countdownTarget}
                  onChange={(e) => setFinWidgets({ countdownTarget: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
                {finWidgets.countdownTarget && (
                  <p className="mt-1.5 text-[13px] font-bold text-cyan-200">
                    {L("المتبقي", "Remaining")}: {Math.max(0, Math.floor((new Date(finWidgets.countdownTarget).getTime() - Date.now()) / 3600000))} {L("ساعة", "hours")}
                  </p>
                )}
                <CopyRow link={widgetLink("waiting", "countdown-goal")} ar={ar} copiedKey="cd-goal" copied={copied} onCopy={copy} />
              </div>
              <div>
                <NumIn label={L("هدف عدد المتابعين", "Follower count goal")} value={finWidgets.followerGoal} min={1}
                  onChange={(v) => setFinWidgets({ followerGoal: v })} />
                <NumIn label={L("المتابعون الحاليون", "Current followers")} value={finWidgets.followerCurrent} min={0}
                  onChange={(v) => setFinWidgets({ followerCurrent: v })} />
                <div className="mt-1 h-3.5 overflow-hidden rounded-full bg-white/12" role="progressbar" aria-valuenow={followerPct} aria-valuemin={0} aria-valuemax={100} aria-label={L("هدف المتابعين", "Follower goal")}>
                  <div className="h-full rounded-full bg-gradient-to-l from-cyan-300 to-[#bfff3c] transition-all" style={{ width: `${followerPct}%` }} />
                </div>
                <p className="mt-1 text-[12.5px] font-bold text-white/80" dir="ltr">
                  {finWidgets.followerCurrent.toLocaleString()} / {finWidgets.followerGoal.toLocaleString()} · {followerPct}%
                </p>
                <CopyRow link={widgetLink("followerscount", "follower-goal")} ar={ar} copiedKey="fol-goal" copied={copied} onCopy={copy} />
              </div>
            </div>
          </section>

          <section className={navyCard}>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="flex-1 text-[17px] font-black text-white">
                {L("شاشات التركيب", "Setup screens")} <span className="text-[#8fa3ba]">({finWidgets.screens.length}/8)</span>
              </h2>
              <button type="button" disabled={finWidgets.screens.length >= 8}
                onClick={() => setFinWidgets({
                  screens: [...finWidgets.screens, {
                    name: `${L("شاشة", "Screen")} ${finWidgets.screens.length + 1}`,
                    widgets: WIDGETS30.slice(0, 3).map((w) => w.widget),
                  }],
                })}
                className="h-11 rounded-xl bg-[#bfff3c] px-5 text-[13.5px] font-black text-black disabled:opacity-40">
                + {L("شاشة جديدة", "New screen")}
              </button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {finWidgets.screens.map((sc, i) => (
                <div key={`${sc.name}-${i}`} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-[15px] font-black text-white">🎬 {sc.name}</p>
                  <p className="mt-0.5 text-[12.5px] text-[#8fa3ba]">{sc.widgets.length} {L("ودجت بالشاشة", "widgets on screen")}</p>
                  <CopyRow link={base ? `${base}&elements=${sc.widgets.join(",")}` : null} ar={ar}
                    copiedKey={`fin-screen-${i}`} copied={copied} onCopy={copy} />
                  <button type="button" aria-label={`${L("حذف", "Delete")} ${sc.name}`}
                    onClick={() => setFinWidgets({ screens: finWidgets.screens.filter((_, j) => j !== i) })}
                    className="mt-2 rounded-lg border border-red-500/40 px-3.5 py-1.5 text-[12.5px] font-bold text-red-300">{L("حذف الشاشة", "Delete screen")}</button>
                </div>
              ))}
              {!finWidgets.screens.length && (
                <p className="text-[13.5px] text-[#8fa3ba]">{L("لسا ما عندك شاشات تركيب — أنشئ أول شاشة واجمع فيها ودجتاتك برابط واحد.", "No setup screens yet — create your first and gather widgets in one link.")}</p>
              )}
            </div>
          </section>

          {selected && (
            <Modal title={`${L("تخصيص", "Customize")} · ${ar ? selected.ar : selected.en}`}
              onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              {(() => {
                const cfg = cfgOf(selected.key);
                return (
                  <>
                    <div key={testKey} className="tpl-pop flex h-40 flex-col items-center justify-center rounded-3xl border text-center"
                      style={{ borderColor: `${cfg.color}88`, background: `radial-gradient(80%_110%_at_50%_0%, ${cfg.color}33, #050b16 80%)`, transform: `scale(${cfg.size / 100})` }}>
                      <span className="text-[44px] leading-none" aria-hidden="true">{selected.icon}</span>
                      <span className="mt-1.5 text-[17px] font-black" style={{ color: cfg.color }}>{ar ? selected.ar : selected.en}</span>
                      <span className="text-[12.5px] font-bold text-white/70">Test User</span>
                    </div>
                    <Toggle label={L("الودجت مفعّل", "Widget enabled")} on={cfg.enabled}
                      onChange={(v) => setCfgOf(selected.key, { enabled: v })} />
                    <ColorIn label={L("لون الودجت", "Widget color")} value={cfg.color}
                      onChange={(v) => setCfgOf(selected.key, { color: v })} />
                    <Slider label={L("الحجم", "Size")} value={cfg.size} min={50} max={200} unit="%"
                      onChange={(v) => setCfgOf(selected.key, { size: v })} />
                    <Slider label={L("مدة الظهور", "Duration")} value={cfg.duration} min={2} max={30} unit="s"
                      onChange={(v) => setCfgOf(selected.key, { duration: v })} />
                    <Toggle label={L("الصوت", "Sound")} on={cfg.sound}
                      onChange={(v) => setCfgOf(selected.key, { sound: v })} />
                    <button type="button" onClick={() => { setTestKey((n) => n + 1); if (cfg.sound) beep(990); }}
                      className="mt-2 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">
                      ▶ {L("اختبار الودجت", "Test widget")}
                    </button>
                    <CopyRow link={widgetLink(selected.widget, `fin-${selected.key}`)} ar={ar} copiedKey="fin-modal" copied={copied} onCopy={copy} />
                  </>
                );
              })()}
            </Modal>
          )}
        </main>
      );
    }
    case "finSimulator": {
      const KINDS = [
        { key: "follow", icon: "👤", ar: "متابعة", en: "Follow", text: L("تابع البث", "followed the stream") },
        { key: "share", icon: "↗", ar: "مشاركة", en: "Share", text: L("شارك البث", "shared the stream") },
        { key: "subscribe", icon: "⭐", ar: "اشتراك", en: "Subscribe", text: L("اشترك بالقناة", "subscribed") },
        { key: "gift", icon: "🎁", ar: "هدية", en: "Gift", text: L("أرسل وردة 🌹", "sent a rose 🌹") },
        { key: "like", icon: "♥", ar: "إعجاب", en: "Like", text: L("أعجب بالبث ×100", "liked ×100") },
        { key: "command", icon: "⌨", ar: "أمر", en: "Command", text: "!points" },
        { key: "join", icon: "🚪", ar: "انضمام", en: "Join", text: L("دخل البث", "joined the stream") },
        { key: "raid", icon: "🚀", ar: "غارة", en: "Raid", text: L("غارة بـ50 مشاهد", "raided with 50 viewers") },
        { key: "emote", icon: "😀", ar: "إيموت", en: "Emote", text: "🔥🔥🔥" },
        { key: "envelope", icon: "🧧", ar: "مظروف", en: "Envelope", text: L("فتح مظروف عملات", "opened a coin envelope") },
        { key: "purchase", icon: "🛒", ar: "شراء", en: "Purchase", text: L("اشترى من المتجر", "bought from the shop") },
        { key: "superfan", icon: "👑", ar: "معجب خارق", en: "Super fan", text: L("صار معجباً خارقاً", "became a super fan") },
      ];
      const fire = (kind: typeof KINDS[number]) => {
        const name = input.trim() || "Test User";
        setFinSim({
          log: [{ kind: kind.key, text: `${kind.icon} ${name} ${kind.text}`, at: Date.now() }, ...finSim.log].slice(0, 40),
        });
        setTestKey((n) => n + 1);
        if (finSim.soundAlerts) beep(880 + KINDS.indexOf(kind) * 40, 0.22);
      };
      const COMMANDS = [
        { cmd: "!points", ar: "يعرض نقاط المشاهد", en: "Shows viewer points" },
        { cmd: "!top", ar: "أعلى الداعمين", en: "Top supporters" },
        { cmd: "!rank", ar: "مرتبة المشاهد", en: "Viewer rank" },
        { cmd: "!song", ar: "الأغنية الحالية", en: "Current song" },
        { cmd: "!skip", ar: "تصويت تخطي الأغنية", en: "Vote to skip song" },
        { cmd: "!queue", ar: "قائمة الأغاني", en: "Song queue" },
        { cmd: "!like", ar: "عدّاد الإعجاب", en: "Like counter" },
        { cmd: "!follow", ar: "رابط المتابعة", en: "Follow link" },
        { cmd: "!share", ar: "دعوة مشاركة", en: "Share invite" },
        { cmd: "!uptime", ar: "مدة البث", en: "Stream uptime" },
      ];
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("محاكي الأحداث", "Event simulator")}
            sub={L("جرّب كل حدث على ودجتاتك قبل البث الحقيقي — مجاناً.", "Test every event on your widgets before going live — free.")} />
          <FreeBanner ar={ar} />
          <section className={navyCard}>
            <TextIn label={L("اسم المستخدم التجريبي", "Test username")} value={input} onChange={setInput} placeholder="Test User" />
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              {KINDS.map((k) => (
                <button key={k.key} type="button" onClick={() => fire(k)}
                  aria-label={`${L("محاكاة", "Simulate")} ${ar ? k.ar : k.en}`}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-4 text-center transition hover:border-cyan-300/50 hover:bg-cyan-400/[0.07]">
                  <span className="block text-[28px]" aria-hidden="true">{k.icon}</span>
                  <span className="mt-1 block text-[14px] font-black text-white">{ar ? k.ar : k.en}</span>
                </button>
              ))}
            </div>
            <div key={testKey} className="tpl-pop mt-4 rounded-3xl border border-cyan-200/15 bg-black/45 px-5 py-4 text-center">
              <p className="text-[16px] font-black text-white">
                {finSim.log[0]?.text ?? L("اضغط أي حدث لتشوفه هون", "Tap any event to see it here")}
              </p>
              <p className="mt-0.5 text-[12px] font-bold text-[#8fa3ba]">{L("معاينة تنبيه تجريبية", "Demo alert preview")}</p>
            </div>
          </section>
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("التنبيهات الصوتية", "Sound alerts")}</h2>
            <Toggle label={L("أصوات التنبيهات", "Alert sounds")} on={finSim.soundAlerts}
              onChange={(v) => setFinSim({ soundAlerts: v })} />
            <Slider label={L("مستوى الصوت", "Volume")} value={finSim.volume} min={0} max={100} unit="%"
              onChange={(v) => setFinSim({ volume: v })} />
            <div className="flex flex-wrap gap-2">
              {[
                { label: L("جرس", "Bell"), freq: 1175 }, { label: L("عملة", "Coin"), freq: 1568 },
                { label: L("نفير", "Fanfare"), freq: 880 }, { label: L("بريق", "Sparkle"), freq: 1760 },
              ].map((s) => (
                <button key={s.label} type="button" onClick={() => beep(s.freq, 0.3)}
                  className="rounded-xl bg-white/10 px-4 py-2.5 text-[13px] font-black text-white transition hover:bg-white/20">
                  ▶ {s.label}
                </button>
              ))}
            </div>
          </section>
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("الأوامر المدمجة", "Built-in commands")}</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {COMMANDS.map((c) => (
                <div key={c.cmd} className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-4 py-3">
                  <code className="shrink-0 rounded-lg bg-black/55 px-2.5 py-1 font-mono text-[13.5px] font-black text-[#bfff3c]" dir="ltr">{c.cmd}</code>
                  <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-white">{ar ? c.ar : c.en}</span>
                  <button type="button" aria-label={`${L("تجربة الأمر", "Test command")} ${c.cmd}`}
                    onClick={() => {
                      setFinSim({ log: [{ kind: "command", text: `⌨ ${input.trim() || "Test User"}: ${c.cmd}`, at: Date.now() }, ...finSim.log].slice(0, 40) });
                      if (finSim.soundAlerts) beep(1046, 0.2);
                    }}
                    className="shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-[12px] font-black text-white transition hover:bg-white/20">
                    {L("تجربة", "Test")}
                  </button>
                </div>
              ))}
            </div>
          </section>
          <section className={navyCard}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[17px] font-black text-white">{L("سجل المحاكاة", "Simulation log")} <span className="text-[#8fa3ba]">({finSim.log.length})</span></h2>
              <button type="button" onClick={() => setFinSim({ log: [] })}
                className="rounded-xl border border-white/20 px-4 py-2 text-[12.5px] font-bold text-white transition hover:bg-white/10">
                {L("مسح السجل", "Clear log")}
              </button>
            </div>
            <div className="mt-3 space-y-1.5">
              {finSim.log.map((entry, i) => (
                <p key={`${entry.at}-${i}`} className="rounded-xl bg-white/[0.04] px-4 py-2.5 text-[13.5px] font-bold text-white">
                  {entry.text}
                  <span className="ms-2 text-[11.5px] font-bold text-[#8fa3ba]">{new Date(entry.at).toLocaleTimeString(ar ? "ar" : "en")}</span>
                </p>
              ))}
              {!finSim.log.length && <p className="text-[13.5px] text-[#8fa3ba]">{L("ما في أحداث محاكاة بعد.", "No simulated events yet.")}</p>}
            </div>
            <CopyRow link={widgetLink("fireworks", "simulator")} ar={ar} copiedKey="simulator" copied={copied} onCopy={copy} />
          </section>
        </main>
      );
    }
    case "finPoints": {
      const rows = Object.entries(finPoints.balances)
        .map(([name, points]) => ({ name, points }))
        .sort((a, b) => b.points - a.points);
      const filtered = rows.filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()));
      const adjust = (delta: number, reason: string) => {
        const name = input.trim();
        if (!name || !delta) return;
        setFinPoints({
          balances: { ...finPoints.balances, [name]: Math.max(0, (finPoints.balances[name] ?? 0) + delta) },
          tx: [{ name, delta, reason, at: Date.now() }, ...finPoints.tx].slice(0, 100),
        });
      };
      const exportCsv = () => {
        const csv = ["name,points", ...rows.map((r) => `${JSON.stringify(r.name)},${r.points}`)].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "tik-fynum-points.csv";
        a.click();
        URL.revokeObjectURL(url);
      };
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("النقاط والولاء", "Points & loyalty")}
            sub={L("نقاط جمهورك وجدولها ومعاملاتها — مجاناً.", "Your audience points, table and transactions — free.")} />
          <FreeBanner ar={ar} />
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("قواعد كسب النقاط", "Point earning rules")}</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <NumIn label={L("نقاط لكل هدية", "Points per gift")} value={finPoints.perGift} min={0} max={10000}
                onChange={(v) => setFinPoints({ perGift: v })} />
              <NumIn label={L("نقاط لكل إعجاب", "Points per like")} value={finPoints.perLike} min={0} max={1000}
                onChange={(v) => setFinPoints({ perLike: v })} />
              <NumIn label={L("نقاط للمتابعة", "Points per follow")} value={finPoints.perFollow} min={0} max={10000}
                onChange={(v) => setFinPoints({ perFollow: v })} />
              <NumIn label={L("نقاط لكل دقيقة مشاهدة", "Points per watch minute")} value={finPoints.perMinute} min={0} max={1000}
                onChange={(v) => setFinPoints({ perMinute: v })} />
            </div>
            <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <TextIn label={L("اسم المشاهد", "Viewer name")} value={input} onChange={setInput} placeholder="Test User" />
              <div className="flex items-end gap-2 pb-1.5">
                <button type="button" disabled={!input.trim()} onClick={() => adjust(finPoints.perGift, L("هدية", "Gift"))}
                  className="h-11 rounded-xl bg-[#bfff3c] px-4 text-[13.5px] font-black text-black disabled:opacity-40">
                  +{finPoints.perGift} {L("هدية", "gift")}
                </button>
                <button type="button" disabled={!input.trim()} onClick={() => adjust(finPoints.perFollow, L("متابعة", "Follow"))}
                  className="h-11 rounded-xl bg-cyan-400 px-4 text-[13.5px] font-black text-black disabled:opacity-40">
                  +{finPoints.perFollow} {L("متابعة", "follow")}
                </button>
                <button type="button" disabled={!input.trim()} onClick={() => adjust(-10, L("خصم يدوي", "Manual deduct"))}
                  className="h-11 rounded-xl border border-red-400/50 px-4 text-[13.5px] font-black text-red-200 disabled:opacity-40">
                  −10
                </button>
              </div>
            </div>
          </section>
          <section className={navyCard}>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="flex-1 text-[17px] font-black text-white">
                {L("جدول النقاط", "Points table")} <span className="text-[#8fa3ba]">({rows.length})</span>
              </h2>
              <button type="button" onClick={exportCsv} disabled={!rows.length}
                className="h-11 rounded-xl bg-cyan-400 px-5 text-[13.5px] font-black text-black transition hover:brightness-110 disabled:opacity-40">
                ⬇ {L("تصدير CSV", "Export CSV")}
              </button>
            </div>
            <div className="mt-3"><SearchBox label={L("ابحث عن مشاهد…", "Search a viewer…")} value={q} onChange={setQ} /></div>
            <div className="mt-3 space-y-1.5">
              {filtered.map((r, i) => (
                <div key={r.name} className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-4 py-2.5">
                  <span className="w-7 text-center text-[14px] font-black text-amber-300">{i + 1}</span>
                  <Avatar name={r.name} size={34} />
                  <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-white">{r.name}</span>
                  <span className="text-[14.5px] font-black text-[#bfff3c]" dir="ltr">{r.points.toLocaleString()} {L("نقطة", "pts")}</span>
                </div>
              ))}
              {!filtered.length && (
                <p className="py-3 text-center text-[13.5px] text-[#8fa3ba]">
                  {L("ما في أرصدة بعد — أضف نقاطاً من فوق أو جرّب المحاكي.", "No balances yet — add points above or try the simulator.")}
                </p>
              )}
            </div>
            <CopyRow link={widgetLink("coinjar", "points")} ar={ar} copiedKey="points" copied={copied} onCopy={copy} />
          </section>
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("المعاملات", "Transactions")} <span className="text-[#8fa3ba]">({finPoints.tx.length})</span></h2>
            <div className="mt-3 space-y-1.5">
              {finPoints.tx.slice(0, 30).map((t, i) => (
                <div key={`${t.at}-${i}`} className="flex flex-wrap items-center gap-3 rounded-xl bg-white/[0.04] px-4 py-2.5">
                  <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-white">{t.name}</span>
                  <span className="text-[12.5px] font-bold text-[#8fa3ba]">{t.reason} · {new Date(t.at).toLocaleString(ar ? "ar" : "en")}</span>
                  <span className={`text-[14px] font-black ${t.delta >= 0 ? "text-emerald-300" : "text-red-300"}`} dir="ltr">
                    {t.delta >= 0 ? "+" : ""}{t.delta.toLocaleString()}
                  </span>
                </div>
              ))}
              {!finPoints.tx.length && <p className="text-[13.5px] text-[#8fa3ba]">{L("ما في معاملات بعد.", "No transactions yet.")}</p>}
            </div>
          </section>
        </main>
      );
    }
    case "finSongs": {
      const addSong = () => {
        if (!input.trim()) return;
        setFinSongs({ queue: [...finSongs.queue, { title: input.trim(), by: input2.trim() || "Test User" }] });
        setInput("");
      };
      const nextSong = () => {
        const [first, ...rest] = finSongs.queue;
        setFinSongs({ playing: first?.title ?? "", queue: rest, skipVotes: 0 });
      };
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("طلبات الأغاني", "Song requests")}
            sub={L("جمهورك يطلب الأغاني وانت تتحكم بالقائمة — مجاناً.", "Your audience requests songs, you control the queue — free.")} />
          <FreeBanner ar={ar} />
          <section className={navyCard}>
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-fuchsia-500 to-cyan-400 text-[30px]" aria-hidden="true">🎵</span>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-black text-[#8fa3ba]">{L("يُشغَّل الآن", "Now playing")}</p>
                <p className="truncate text-[20px] font-black text-white">{finSongs.playing || L("ما في أغنية شغالة", "Nothing playing")}</p>
              </div>
              <button type="button" onClick={nextSong} disabled={!finSongs.queue.length}
                className="h-12 shrink-0 rounded-2xl bg-[#bfff3c] px-6 text-[14.5px] font-black text-black transition hover:brightness-110 disabled:opacity-40">
                ⏭ {L("الأغنية التالية", "Next song")}
              </button>
            </div>
            <Slider label={L("مستوى الصوت", "Volume")} value={finSongs.volume} min={0} max={100} unit="%"
              onChange={(v) => setFinSongs({ volume: v })} />
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <p className="text-[13.5px] font-bold text-white">
                {L("أصوات التخطي", "Skip votes")}: <span dir="ltr" className="font-black text-cyan-200">{finSongs.skipVotes}/{finSongs.skipNeeded}</span>
              </p>
              <button type="button" onClick={() => {
                const votes = finSongs.skipVotes + 1;
                if (votes >= finSongs.skipNeeded) nextSong();
                else setFinSongs({ skipVotes: votes });
              }} className="rounded-xl bg-white/10 px-4 py-2.5 text-[13px] font-black text-white transition hover:bg-white/20">
                !skip {L("صوّت للتخطي", "Vote skip")}
              </button>
            </div>
          </section>
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("إعدادات الطلبات", "Request settings")}</h2>
            <Toggle label={L("طلبات الأغاني مفتوحة", "Song requests open")} on={finSongs.requestsOn}
              onChange={(v) => setFinSongs({ requestsOn: v })} />
            <Toggle label={L("للمتابعين فقط", "Followers only")} on={finSongs.followersOnly}
              onChange={(v) => setFinSongs({ followersOnly: v })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <NumIn label={L("الحد الأقصى لكل مشاهد", "Max per viewer")} value={finSongs.maxPerUser} min={1} max={20}
                onChange={(v) => setFinSongs({ maxPerUser: v })} />
              <NumIn label={L("أصوات التخطي اللازمة", "Skip votes needed")} value={finSongs.skipNeeded} min={1} max={100}
                onChange={(v) => setFinSongs({ skipNeeded: v })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <TextIn label={L("اسم الأغنية أو رابطها", "Song name or link")} value={input} onChange={setInput}
                placeholder={L("اسم الأغنية…", "Song name…")} />
              <TextIn label={L("طلبها", "Requested by")} value={input2} onChange={setInput2} placeholder="Test User" />
              <div className="flex items-end pb-1.5">
                <button type="button" disabled={!input.trim() || !finSongs.requestsOn} onClick={addSong}
                  className="h-11 rounded-xl bg-cyan-400 px-5 text-[13.5px] font-black text-black transition hover:brightness-110 disabled:opacity-40">
                  + {L("إضافة للقائمة", "Add to queue")}
                </button>
              </div>
            </div>
            {!finSongs.requestsOn && (
              <p className="text-[12.5px] font-bold text-amber-200">{L("الطلبات مقفلة هلق — فعّلها من فوق لتضيف أغاني.", "Requests are closed — enable them above to add songs.")}</p>
            )}
          </section>
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("قائمة الانتظار", "Queue")} <span className="text-[#8fa3ba]">({finSongs.queue.length})</span></h2>
            <div className="mt-3 space-y-1.5">
              {finSongs.queue.map((s, i) => (
                <div key={`${s.title}-${i}`} className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-4 py-2.5">
                  <span className="w-7 text-center text-[14px] font-black text-cyan-200">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-white">🎵 {s.title}</span>
                  <span className="shrink-0 text-[12.5px] font-bold text-[#8fa3ba]">{s.by}</span>
                  <button type="button" aria-label={`${L("حذف", "Remove")} ${s.title}`}
                    onClick={() => setFinSongs({ queue: finSongs.queue.filter((_, j) => j !== i) })}
                    className="shrink-0 rounded-lg border border-red-500/40 px-3 py-1.5 text-[12.5px] font-bold text-red-300">{L("حذف", "Remove")}</button>
                </div>
              ))}
              {!finSongs.queue.length && <p className="text-[13.5px] text-[#8fa3ba]">{L("القائمة فاضية — أضف أول طلب أغنية.", "Queue is empty — add the first song request.")}</p>}
            </div>
            <CopyRow link={widgetLink("chatbox", "song-requests")} ar={ar} copiedKey="songs" copied={copied} onCopy={copy} />
          </section>
        </main>
      );
    }
    case "finStreamTools": {
      const t = finStreamTools;
      const pollTotal = Object.values(t.pollVotes).reduce((a, b) => a + b, 0);
      const countdownMs = t.countdownTo ? new Date(t.countdownTo).getTime() - Date.now() : 0;
      const toolCard = (icon: string, title: string, color: string, children: React.ReactNode) => (
        <section className="rounded-[22px] border bg-[#0a1322] p-5" style={{ borderColor: `${color}44` }}>
          <h2 className="flex items-center gap-2 text-[17px] font-black text-white">
            <span aria-hidden="true">{icon}</span> {title}
          </h2>
          <div className="mt-2">{children}</div>
        </section>
      );
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("أدوات البث", "Stream tools")}
            sub={L("لايكاثون ومؤقّت وعدّ تنازلي وسحب وتصويت وعجلة حظ — كلها مجانية.", "Likeathon, timer, countdown, giveaway, poll and prize wheel — all free.")} />
          <FreeBanner ar={ar} />
          <div className="grid gap-4 lg:grid-cols-2">
            {toolCard("♥", L("لايكاثون", "Likeathon"), "#fb7185", (
              <>
                <NumIn label={L("مدة اللايكاثون (دقائق)", "Likeathon length (minutes)")} value={t.likeathonMinutes} min={1} max={600}
                  onChange={(v) => setFinStreamTools({ likeathonMinutes: v })} />
                <NumIn label={L("هدف الإعجابات", "Like goal")} value={t.likeathonGoal ?? 10000} min={100} max={10000000}
                  onChange={(v) => setFinStreamTools({ likeathonGoal: v })} />
                <NumIn label={L("ثوانٍ تُضاف لكل إعجاب", "Seconds added per like")} value={t.likeathonSecPerLike ?? 1} min={0} max={60}
                  onChange={(v) => setFinStreamTools({ likeathonSecPerLike: v })} />
                <p className="text-center text-[40px] font-black tracking-wider text-white" dir="ltr">
                  {(() => { const total = t.likeathonMinutes * 60 + t.likeathonLikes * (t.likeathonSecPerLike ?? 1);
                    return `${String(Math.floor(total / 3600)).padStart(2, "0")}:${String(Math.floor((total % 3600) / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`; })()}
                </p>
                <p className="text-center text-[12.5px] font-bold text-[#8fa3ba]">
                  {L("الوقت الكلي مع الإعجابات المضافة", "Total time incl. added likes")}
                </p>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/12">
                  <div className="h-full rounded-full bg-gradient-to-l from-rose-400 to-pink-500 transition-all"
                    style={{ width: `${Math.min(100, (t.likeathonLikes / Math.max(1, t.likeathonGoal ?? 10000)) * 100)}%` }} />
                </div>
                <p className="text-[15px] font-black text-white">
                  {L("إعجابات الجلسة", "Session likes")}: <span dir="ltr" className="text-rose-300">{t.likeathonLikes.toLocaleString()} / {(t.likeathonGoal ?? 10000).toLocaleString()}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[100, 1000].map((n) => (
                    <button key={n} type="button" onClick={() => setFinStreamTools({ likeathonLikes: t.likeathonLikes + n })}
                      className="rounded-xl bg-rose-500/20 px-4 py-2.5 text-[13px] font-black text-rose-100 transition hover:bg-rose-500/30" dir="ltr">+{n} ♥</button>
                  ))}
                  <button type="button" onClick={() => setFinStreamTools({ likeathonLikes: 0 })}
                    className="rounded-xl border border-white/20 px-4 py-2.5 text-[13px] font-bold text-white">{L("تصفير", "Reset")}</button>
                </div>
                <CopyRow link={widgetLink("likescolumn", "likeathon")} ar={ar} copiedKey="likeathon" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("⏱", L("المؤقّت", "Timer"), "#38bdf8", (
              <>
                <NumIn label={L("مدة المؤقّت (دقائق)", "Timer length (minutes)")} value={t.timerMinutes} min={1} max={600}
                  onChange={(v) => setFinStreamTools({ timerMinutes: v, timerLeft: v * 60 })} />
                <p className="text-center text-[38px] font-black tracking-wider text-white" dir="ltr">
                  {String(Math.floor((t.timerLeft || t.timerMinutes * 60) / 60)).padStart(2, "0")}:{String((t.timerLeft || t.timerMinutes * 60) % 60).padStart(2, "0")}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={() => setFinStreamTools({ timerLeft: Math.max(0, (t.timerLeft || t.timerMinutes * 60) - 60) })}
                    className="rounded-xl bg-white/10 px-4 py-2.5 text-[13px] font-black text-white" dir="ltr">−1:00</button>
                  <button type="button" onClick={() => { setTestKey((n) => n + 1); beep(1175, 0.3); }}
                    className="rounded-xl bg-cyan-400 px-5 py-2.5 text-[13.5px] font-black text-black">▶ {L("تشغيل تجربة", "Play test")}</button>
                  <button type="button" onClick={() => setFinStreamTools({ timerLeft: t.timerMinutes * 60 })}
                    className="rounded-xl border border-white/20 px-4 py-2.5 text-[13px] font-bold text-white">{L("إعادة", "Reset")}</button>
                </div>
                <CopyRow link={widgetLink("waiting", "timer")} ar={ar} copiedKey="timer" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("⏳", L("العدّ التنازلي", "Countdown"), "#a78bfa", (
              <>
                <label className="block py-1.5">
                  <span className="mb-1.5 block text-[14.5px] font-bold text-white">{L("ينتهي العدّ في", "Countdown ends at")}</span>
                  <input type="datetime-local" aria-label={L("ينتهي العدّ في", "Countdown ends at")} value={t.countdownTo}
                    onChange={(e) => setFinStreamTools({ countdownTo: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
                </label>
                <p className="text-center text-[26px] font-black text-white" dir="ltr">
                  {t.countdownTo
                    ? `${Math.max(0, Math.floor(countdownMs / 3600000))}h ${Math.max(0, Math.floor((countdownMs % 3600000) / 60000))}m`
                    : "--:--"}
                </p>
                <CopyRow link={widgetLink("waiting", "countdown")} ar={ar} copiedKey="countdown" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("🎁", L("سحب الجوائز", "Giveaway"), "#fbbf24", (
              <>
                <TextIn label={L("الجائزة", "Prize")} value={t.giveawayPrize}
                  onChange={(v) => setFinStreamTools({ giveawayPrize: v })} placeholder={L("مثلاً: اشتراك شهر", "e.g. one-month sub")} />
                <div className="flex gap-2">
                  <input aria-label={L("اسم المشارك", "Entrant name")} value={pop === "giveaway" ? input : ""}
                    onFocus={() => { setPop("giveaway"); setInput(""); }}
                    onChange={(e) => setInput(e.target.value)} placeholder={L("اسم مشارك…", "Entrant name…")}
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px] text-white" />
                  <button type="button" disabled={pop !== "giveaway" || !input.trim()}
                    onClick={() => { setFinStreamTools({ giveawayEntries: [...t.giveawayEntries, input.trim()] }); setInput(""); }}
                    className="shrink-0 rounded-xl bg-amber-400 px-4 text-[13.5px] font-black text-black disabled:opacity-40">
                    + {L("مشارك", "Enter")}
                  </button>
                </div>
                <p className="mt-2 text-[13.5px] font-bold text-white">
                  {t.giveawayEntries.length} {L("مشارك", "entrants")}
                  {t.giveawayWinner && <span className="ms-2 text-amber-300">🏆 {L("الفائز", "Winner")}: {t.giveawayWinner}</span>}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" disabled={!t.giveawayEntries.length}
                    onClick={() => {
                      const winner = t.giveawayEntries[Math.floor(Math.random() * t.giveawayEntries.length)] ?? "";
                      setFinStreamTools({ giveawayWinner: winner });
                      beep(1318, 0.35);
                    }}
                    className="rounded-xl bg-amber-400 px-5 py-2.5 text-[13.5px] font-black text-black disabled:opacity-40">
                    🎲 {L("اسحب الفائز", "Draw winner")}
                  </button>
                  <button type="button" onClick={() => setFinStreamTools({ giveawayEntries: [], giveawayWinner: "" })}
                    className="rounded-xl border border-white/20 px-4 py-2.5 text-[13px] font-bold text-white">{L("تصفير السحب", "Reset draw")}</button>
                </div>
                <CopyRow link={widgetLink("wheel", "giveaway")} ar={ar} copiedKey="giveaway" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("🗳", L("التصويت", "Poll"), "#34d399", (
              <>
                <TextIn label={L("سؤال التصويت", "Poll question")} value={t.pollQuestion}
                  onChange={(v) => setFinStreamTools({ pollQuestion: v })} placeholder={L("شو نلعب بعدين؟", "What next?")} />
                {t.pollOptions.map((opt, i) => {
                  const votes = t.pollVotes[String(i)] ?? 0;
                  const pct = pollTotal ? Math.round((votes / pollTotal) * 100) : 0;
                  return (
                    <div key={i} className="mt-2">
                      <div className="flex gap-2">
                        <input aria-label={`${L("خيار", "Option")} ${i + 1}`} value={opt}
                          onChange={(e) => setFinStreamTools({ pollOptions: t.pollOptions.map((o, j) => j === i ? e.target.value : o) })}
                          placeholder={`${L("خيار", "Option")} ${i + 1}`}
                          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px] text-white" />
                        <button type="button" aria-label={`${L("صوّت", "Vote")} ${opt || i + 1}`}
                          onClick={() => setFinStreamTools({ pollVotes: { ...t.pollVotes, [String(i)]: votes + 1 } })}
                          className="shrink-0 rounded-xl bg-emerald-400 px-4 text-[13px] font-black text-black">
                          {L("صوّت", "Vote")} · {votes}
                        </button>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/12">
                        <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-0.5 text-[11.5px] font-bold text-[#8fa3ba]" dir="ltr">{pct}%</p>
                    </div>
                  );
                })}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" disabled={t.pollOptions.length >= 6}
                    onClick={() => setFinStreamTools({ pollOptions: [...t.pollOptions, ""] })}
                    className="rounded-xl bg-white/10 px-4 py-2.5 text-[13px] font-black text-white disabled:opacity-40">
                    + {L("خيار", "Option")}
                  </button>
                  <button type="button" onClick={() => setFinStreamTools({ pollVotes: {} })}
                    className="rounded-xl border border-white/20 px-4 py-2.5 text-[13px] font-bold text-white">{L("تصفير الأصوات", "Reset votes")}</button>
                </div>
                <CopyRow link={widgetLink("chatbox", "poll")} ar={ar} copiedKey="poll" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("🎡", L("عجلة الحظ", "Prize wheel"), "#a855f7", (
              <>
                <div className="flex gap-2">
                  <input aria-label={L("عنصر العجلة", "Wheel item")} value={pop === "wheel" ? input : ""}
                    onFocus={() => { setPop("wheel"); setInput(""); }}
                    onChange={(e) => setInput(e.target.value)} placeholder={L("جائزة أو اسم…", "Prize or name…")}
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px] text-white" />
                  <button type="button" disabled={pop !== "wheel" || !input.trim()}
                    onClick={() => { setFinStreamTools({ wheelItems: [...t.wheelItems, input.trim()] }); setInput(""); }}
                    className="shrink-0 rounded-xl bg-purple-400 px-4 text-[13.5px] font-black text-black disabled:opacity-40">
                    + {L("عنصر", "Item")}
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {t.wheelItems.map((item, i) => (
                    <button key={`${item}-${i}`} type="button" aria-label={`${L("حذف", "Remove")} ${item}`}
                      onClick={() => setFinStreamTools({ wheelItems: t.wheelItems.filter((_, j) => j !== i) })}
                      className={`rounded-full px-3 py-1.5 text-[12.5px] font-black transition ${t.wheelResult === item ? "bg-purple-400 text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>
                      {item} ✕
                    </button>
                  ))}
                  {!t.wheelItems.length && <p className="text-[13px] text-[#8fa3ba]">{L("أضف عناصر للعجلة أولاً.", "Add wheel items first.")}</p>}
                </div>
                {t.wheelResult && (
                  <p className="mt-3 text-center text-[20px] font-black text-purple-200">🎉 {t.wheelResult}</p>
                )}
                <button type="button" disabled={t.wheelItems.length < 2}
                  onClick={() => {
                    const result = t.wheelItems[Math.floor(Math.random() * t.wheelItems.length)] ?? "";
                    setFinStreamTools({ wheelResult: result });
                    beep(1568, 0.35);
                  }}
                  className="mt-3 h-11 w-full rounded-xl bg-purple-400 text-[14.5px] font-black text-black transition hover:brightness-110 disabled:opacity-40">
                  🎡 {L("دوّر العجلة", "Spin the wheel")}
                </button>
                <CopyRow link={widgetLink("wheel", "prize-wheel")} ar={ar} copiedKey="wheel" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("⬇", L("إسقاط النقاط", "Points drop"), "#38bdf8", (
              <>
                <NumIn label={L("نقاط كل إسقاط", "Points per drop")} value={t.dropPoints ?? 100} min={1} max={100000}
                  onChange={(v) => setFinStreamTools({ dropPoints: v })} />
                <TextIn label={L("كلمة المشاركة بالشات", "Chat keyword")} value={t.dropKeyword ?? "!drop"}
                  onChange={(v) => setFinStreamTools({ dropKeyword: v })} placeholder="!drop" />
                <button type="button" onClick={() => { beep(880, 0.25); setTestMsg(L("تم إسقاط النقاط تجريبياً", "Test points drop sent")); }}
                  className="rounded-xl bg-sky-400 px-5 py-2.5 text-[13.5px] font-black text-black">{L("إسقاط تجريبي", "Test drop")}</button>
                <CopyRow link={widgetLink("chatbox", "points-drop")} ar={ar} copiedKey="points-drop" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("🏁", L("تحدٍّ", "Challenge"), "#f59e0b", (
              <>
                <NumIn label={L("هدف التحدي", "Challenge goal")} value={t.challengeGoal ?? 500} min={1} max={1000000}
                  onChange={(v) => setFinStreamTools({ challengeGoal: v })} />
                <div className="h-3 overflow-hidden rounded-full bg-white/12">
                  <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${Math.min(100, ((t.challengeCurrent ?? 0) / Math.max(1, t.challengeGoal ?? 500)) * 100)}%` }} />
                </div>
                <p className="text-[14px] font-black text-white" dir="ltr">{(t.challengeCurrent ?? 0).toLocaleString()} / {(t.challengeGoal ?? 500).toLocaleString()}</p>
                <div className="flex flex-wrap gap-2">
                  {[10, 50].map((n) => (
                    <button key={n} type="button" onClick={() => setFinStreamTools({ challengeCurrent: (t.challengeCurrent ?? 0) + n })}
                      className="rounded-xl bg-amber-400/20 px-4 py-2.5 text-[13px] font-black text-amber-100" dir="ltr">+{n}</button>
                  ))}
                  <button type="button" onClick={() => setFinStreamTools({ challengeCurrent: 0 })}
                    className="rounded-xl border border-white/20 px-4 py-2.5 text-[13px] font-bold text-white">{L("تصفير", "Reset")}</button>
                </div>
                <CopyRow link={widgetLink("goalbar", "challenge")} ar={ar} copiedKey="challenge" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("½", L("التنصيف", "Halving"), "#a78bfa", (
              <>
                <NumIn label={L("تنصيف كل (إعجاب)", "Halve every (likes)")} value={t.halvingEvery ?? 100} min={10} max={100000}
                  onChange={(v) => setFinStreamTools({ halvingEvery: v })} />
                <p className="text-[13.5px] leading-relaxed text-[#c9d6e8]">
                  {L("كل ما وصلت الإعجابات لهالعدد، بينتصف الوقت المتبقي باللايكاثون.", "Each time likes hit this count, the likeathon time left is halved.")}
                </p>
                <CopyRow link={widgetLink("likescolumn", "halving")} ar={ar} copiedKey="halving" copied={copied} onCopy={copy} />
              </>
            ))}
            {toolCard("{}", "Event API", "#34d399", (
              <>
                <TextIn label={L("رابط الويب هوك", "Webhook URL")} value={t.eventWebhook ?? ""}
                  onChange={(v) => setFinStreamTools({ eventWebhook: v })} placeholder="https://…" />
                <pre className="overflow-x-auto rounded-xl bg-black/50 p-3 text-[11.5px] text-emerald-200" dir="ltr">{`{ "event": "gift", "user": "@name", "coins": 100 }`}</pre>
                <button type="button" disabled={!t.eventWebhook}
                  onClick={async () => {
                    try { await fetch(t.eventWebhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "test", source: "Tik Fynum" }) }); setTestMsg(L("انبعت حدث الاختبار", "Test event sent")); }
                    catch { setTestMsg(L("ما وصل — تأكد من الرابط", "Not delivered — check the URL")); }
                  }}
                  className="rounded-xl bg-emerald-400 px-5 py-2.5 text-[13.5px] font-black text-black disabled:opacity-40">{L("إرسال حدث اختبار", "Send test event")}</button>
                {testMsg && <p className="text-[13px] font-bold text-[#bfff3c]" role="status">{testMsg}</p>}
              </>
            ))}
          </div>
          <section className={navyCard}>
            <h2 className="text-[17px] font-black text-white">{L("أهداف البث", "Stream goals")}</h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[#8fa3ba]">
              {L("أهداف الهدايا والمتابعة والإعجابات بتصاميمها وروابطها موجودة بقسم أهداف البث بالقائمة الجانبية.",
                 "Gift, follow and like goals with their designs and links live in the Stream goals section in the sidebar.")}
            </p>
            <CopyRow link={widgetLink("goalbar", "stream-goals")} ar={ar} copiedKey="stream-goals" copied={copied} onCopy={copy} />
          </section>
        </main>
      );
    }
    case "finAgencies": {
      const COUNTRIES = [
        { key: "all", ar: "كل الدول", en: "All countries" },
        { key: "sa", ar: "السعودية", en: "Saudi Arabia" },
        { key: "eg", ar: "مصر", en: "Egypt" },
        { key: "jo", ar: "الأردن", en: "Jordan" },
        { key: "sy", ar: "سوريا", en: "Syria" },
        { key: "lb", ar: "لبنان", en: "Lebanon" },
        { key: "iq", ar: "العراق", en: "Iraq" },
        { key: "ma", ar: "المغرب", en: "Morocco" },
        { key: "other", ar: "أخرى", en: "Other" },
      ];
      const countryLabel = (k: string) => { const c = COUNTRIES.find((x) => x.key === k); return c ? (ar ? c.ar : c.en) : k; };
      const list = finAgencies.mine.filter((a) =>
        (finAgencies.country === "all" || a.country === finAgencies.country) &&
        (!q || a.name.toLowerCase().includes(q.toLowerCase())));
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("سجل الوكالات", "Agency directory")}
            sub={L("وكالات صناع المحتوى ببحث ومرشحات، وطلباتي المسجلة — سجّل وكالتك مجاناً.", "Creator agencies with search and filters, plus my registered requests — register yours free.")} />
          <FreeBanner ar={ar} />
          <div className="flex flex-wrap gap-2">
            <div className="min-w-[220px] flex-1"><SearchBox label={L("ابحث عن وكالة…", "Search an agency…")} value={q} onChange={setQ} /></div>
            <select aria-label={L("فلتر الدولة", "Country filter")} value={finAgencies.country}
              onChange={(e) => setFinAgencies({ country: e.target.value })}
              className="h-12 rounded-xl border border-white/15 bg-black/60 px-3.5 text-[14px] font-black text-white">
              {COUNTRIES.map((c) => <option key={c.key} value={c.key}>{ar ? c.ar : c.en}</option>)}
            </select>
            <button type="button" onClick={() => setModal("add-agency")}
              className="h-12 rounded-xl bg-[#bfff3c] px-5 text-[14px] font-black text-black transition hover:brightness-110">
              + {L("تسجيل وكالة", "Register agency")}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((a, i) => (
              <section key={`${a.name}-${i}`} className={navyCard}>
                <div className="flex items-center gap-3">
                  <Avatar name={a.name} size={52} />
                  <div className="min-w-0">
                    <p className="truncate text-[16px] font-black text-white">{a.name}</p>
                    <p className="text-[12.5px] font-bold text-cyan-200">{countryLabel(a.country)} · {a.members.toLocaleString()} {L("عضو", "members")}</p>
                  </div>
                </div>
                {a.note && <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#a8b6c8]">{a.note}</p>}
                <button type="button" aria-label={`${L("حذف وكالة", "Delete agency")} ${a.name}`}
                  onClick={() => setFinAgencies({ mine: finAgencies.mine.filter((_, j) => j !== i) })}
                  className="mt-3 rounded-lg border border-red-500/40 px-3.5 py-1.5 text-[12.5px] font-bold text-red-300">{L("حذف", "Delete")}</button>
              </section>
            ))}
          </div>
          {!list.length && (
            <section className={navyCard}>
              <p className="text-[14.5px] leading-relaxed text-[#8fa3ba]">
                {L("ما في وكالات مسجلة بهالبحث بعد. سجل الوكالات بيعبّى من تسجيلات المستخدمين الحقيقية — سجّل وكالتك وبتظهر هون فوراً.",
                   "No agencies match yet. The directory fills from real user registrations — register yours and it appears here immediately.")}
              </p>
            </section>
          )}
          {modal === "add-agency" && (
            <Modal title={L("تسجيل وكالة", "Register agency")} onClose={() => setModal(null)} closeLabel={L("إغلاق", "Close")}>
              <TextIn label={L("اسم الوكالة", "Agency name")} value={input} onChange={setInput} />
              <SelectIn label={L("الدولة", "Country")} value={input2 || "sa"} onChange={setInput2}
                options={COUNTRIES.filter((c) => c.key !== "all").map((c) => ({ key: c.key, label: ar ? c.ar : c.en }))} />
              <button type="button" disabled={!input.trim()}
                onClick={() => {
                  setFinAgencies({
                    mine: [...finAgencies.mine, { name: input.trim(), country: input2 || "sa", members: 1, note: "" }],
                  });
                  setInput(""); setModal(null);
                }}
                className="mt-3 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black disabled:opacity-40">
                + {L("تسجيل الوكالة", "Register agency")}
              </button>
            </Modal>
          )}
        </main>
      );
    }
    default:
      return null;
  }
}


export const EXTRA_SECTIONS = [
  "creators", "alertEditor", "sceneSetup", "royalAlerts", "linkCollector",
  "ramadan", "giftGallery", "supporterRanking", "leaderboards",
  "latestInteractions", "analytics", "streamRoom", "challenges",
  "musicPlayer", "chatBot", "commentsScreen", "donationAlerts",
  "pricing", "actionsExtra", "ttsExtra", "actionsStudio", "gamesExtra", "socialExtra",
  "finTools", "finWidgets", "finSimulator", "finPoints", "finSongs",
  "finStreamTools", "finAgencies",
] as const;
