
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
function TfSelect({ value, onChange, options, ariaLabel, className }: {
  value: string; onChange: (v: string) => void;
  options: [string, string][]; ariaLabel: string; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [popPos, setPopPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const current = options.find(([v]) => v === value)?.[1] ?? value;
  const toggleOpen = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      const estH = Math.min(264, options.length * 46 + 12);
      const top = r.bottom + 6 + estH > window.innerHeight && r.top - estH - 6 > 0
        ? r.top - estH - 6 : r.bottom + 6;
      setPopPos({ top, left: r.left, width: r.width });
    }
    setOpen(!open);
  };
  return (
    <span className="relative block min-w-[118px] flex-1" data-tf-select={className ? "1" : undefined}>
      <button ref={btnRef} type="button" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open}
        onClick={toggleOpen}
        className="tf-select-btn flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-start text-[14px] font-bold text-white">
        <span className="truncate">{current}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          className={`shrink-0 text-violet-300 transition-transform ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && createPortal(
        <>
          <span className="fixed inset-0" style={{ zIndex: 9998 }} onClick={() => setOpen(false)} aria-hidden="true" />
          <span role="listbox" aria-label={ariaLabel}
            className="tf-select-pop fixed block max-h-[264px] overflow-y-auto rounded-2xl p-1.5"
            style={{ zIndex: 9999, top: popPos?.top ?? 0, left: popPos?.left ?? 0, width: popPos?.width ?? 200 }}>
            {options.map(([v, label]) => (
              <button key={v} type="button" role="option" aria-selected={v === value}
                onClick={() => { onChange(v); setOpen(false); }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-start text-[14px] font-bold ${v === value ? "bg-gradient-to-l from-violet-500/45 to-fuchsia-500/30 text-white" : "text-zinc-200 hover:bg-white/10"}`}>
                <span className="truncate">{label}</span>
                {v === value && (
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-fuchsia-300"><path d="M20 6 9 17l-5-5" /></svg>
                )}
              </button>
            ))}
          </span>
        </>, document.body)}
    </span>
  );
}

import logoImg from "./assets/logo";
import coverImg from "./assets/dashboard-cover";
import frameHibiscus from "./assets/frame-hibiscus";
import frameGothicRoses from "./assets/frame-gothic-roses";
import frameSkull from "./assets/frame-skull";
import frameCrownWings from "./assets/frame-crown-wings";
import frameRoyalWings from "./assets/frame-royal-wings";

const USER_FRAMES = [
  { src: frameHibiscus, ratio: 1, ar: "ورد وقلوب", en: "Hibiscus hearts", cx: 49, cy: 50, d: 84 },
  { src: frameGothicRoses, ratio: 0.97, ar: "ورود قوطية", en: "Gothic roses", cx: 55, cy: 46, d: 80 },
  { src: frameSkull, ratio: 0.78, ar: "جمجمة أسطورية", en: "Legendary skull", cx: 50, cy: 60, d: 82 },
  { src: frameCrownWings, ratio: 1.41, ar: "تاج وأجنحة ذهبية", en: "Crown & golden wings", cx: 50, cy: 54, d: 50 },
  { src: frameRoyalWings, ratio: 1.01, ar: "أجنحة ملكية حمراء", en: "Royal red wings", cx: 50, cy: 50, d: 66 },
];

type Lang = "ar" | "en";
type Session = { name: string; email: string; token: string };

const DEFAULT_DATA = {
  tiktokUsername: "", kickUsername: "",
  alerts: { enabled: true, style: "neon" as const, sound: true, volume: 70 },
  overlays: { chat: true, goals: true, followers: true, accent: "lime" as const },
  goal: { title: "", target: 1000, current: 0 },
  commentator: { enabled: false, voice: "energetic" as const, frequency: 5 },
  bio: { username: "", displayName: "", bio: "", links: [] as { title: string; url: string }[] },
  toolTexts: {} as Record<string, string>,
  tools: {} as Record<string, boolean>,
};
type Data = typeof DEFAULT_DATA & Record<string, unknown>;

const GAMES = ["دافع عملات","مدفع هدايا","برج","سباق","ساحة معركة","كنز","سلوت","عجلة حظ","نرد","بطاقات","صيد","تعدين","مزرعة","قلعة","فضاء","زومبي","تنين","قراصنة","سيارات","كرة قدم","كرة سلة","ملاكمة","نينجا","ساحر"];
const FLAGS = ["🇸🇦","🇪🇬","🇯🇴","🇸🇾","🇱🇧","🇮🇶","🇲🇦","🇩🇿","🇹🇳","🇰🇼","🇶🇦","🇦🇪","🇵🇸","🇾🇪","🇱🇾","🇸🇩"];
const WIDGETS = ["قائمة داعمين","تلاوة قرآن","طلبات أغاني","سوشل ميديا دوّار","مشاهد روابط"];
const ALERT_TYPES = ["انضمام","VIP","سوبرفان","متابعة","هدية","تنبيه تعليقات"];

type Page = { id: string; ar: string; en: string; icon: string; designs?: number };
const GROUPS: { ar: string; en: string; pages: Page[] }[] = [
  { ar: "عام", en: "General", pages: [
    { id: "home", ar: "لوحة التحكم", en: "Dashboard", icon: "⌂" },
    { id: "kick", ar: "Kick", en: "Kick", icon: "K" },
  ]},
  { ar: "مباشر", en: "Live", pages: [
    { id: "live-viewers", ar: "مشاهدون مباشر", en: "Live viewers", icon: "👁" },
    { id: "live-room", ar: "غرفة مباشر", en: "Live room", icon: "●" },
    { id: "live-summaries", ar: "ملخصات بث", en: "Stream summaries", icon: "☰" },
    { id: "live-start-alerts", ar: "تنبيهات بدء بث", en: "Stream-start alerts", icon: "🔔" },
    { id: "song-requests", ar: "طلبات أغاني", en: "Song requests", icon: "♪" },
    { id: "tts", ar: "بوت TTS", en: "TTS bot", icon: "🔊" },
    { id: "chatbot", ar: "بوت شات", en: "Chat bot", icon: "🤖" },
    { id: "sound-alerts", ar: "تنبيهات صوتية", en: "Sound alerts", icon: "♫" },
  ]},
  { ar: "تركيبات وودجت", en: "Overlays & widgets", pages: [
    { id: "leaderboards", ar: "قوائم الأوائل", en: "Leaderboards", icon: "♛", designs: 38 },
    { id: "goals", ar: "أهداف", en: "Goals", icon: "◎", designs: 12 },
    { id: "recent-events", ar: "آخر الأحداث", en: "Recent events", icon: "☰", designs: 10 },
    { id: "gift-video", ar: "إجراءات فيديو الهدايا", en: "Gift video actions", icon: "▶" },
    { id: "alerts", ar: "تنبيهات", en: "Alerts", icon: "🔔", designs: 18 },
    { id: "widgets", ar: "ودجت", en: "Widgets", icon: "▦", designs: 7 },
  ]},
  { ar: "تركيبات وألعاب", en: "Games", pages: [
    { id: "games", ar: "ألعاب بث", en: "Stream games", icon: "🎮", designs: 24 },
    { id: "country-pride", ar: "فخر الدول", en: "Country pride", icon: "⚑" },
    { id: "games-store", ar: "متجر ألعاب", en: "Games store", icon: "🛒" },
    { id: "game-keys", ar: "مفاتيح ألعاب", en: "Game keys", icon: "🔑" },
  ]},
  { ar: "تخصيص", en: "Customize", pages: [
    { id: "comments", ar: "تعليقات", en: "Comments", icon: "💬", designs: 8 },
    { id: "stream-design", ar: "تصميم البث", en: "Stream design", icon: "🎨", designs: 14 },
  ]},
  { ar: "حساب", en: "Account", pages: [
    { id: "donations", ar: "تبرعات", en: "Donations", icon: "♥" },
    { id: "bio", ar: "صفحة بايو", en: "Bio page", icon: "🔗" },
    { id: "rewards", ar: "مكافآت", en: "Rewards", icon: "★" },
    { id: "desktop", ar: "تطبيق سطح مكتب", en: "Desktop app", icon: "🖥" },
  ]},
];
const ALL_PAGES = GROUPS.flatMap((g) => g.pages);
const COLORS = ["#0F172A","#FFFFFF","#F59E0B","#38BDF8","#22D3EE","#A78BFA","#FB7185","#34D399"];

type ToolCfg = { design: number; font: number; opacity: number; color: string; showAvatar: boolean; showNumber: boolean; duration: number; sound: boolean; confetti: boolean; title: string; rows: number };
const CFG0: ToolCfg = { design: 0, font: 18, opacity: 90, color: "#F59E0B", showAvatar: true, showNumber: true, duration: 5, sound: true, confetti: true, title: "", rows: 5 };
// Inspected per-page defaults (rows / font / opacity / duration / colors).
const PAGE_DEFAULTS: Record<string, Partial<ToolCfg>> = {
  leaderboards: { rows: 5, font: 16, opacity: 80, color: "#F59E0B" },
  "recent-events": { font: 18, opacity: 85 },
  alerts: { duration: 4, font: 20, opacity: 80 },
  goals: { font: 18, opacity: 85 },
  widgets: { font: 16, opacity: 85 },
  "stream-design": { font: 16, opacity: 90 },
  comments: { font: 16, opacity: 85 },
};
const cfgDefault = (id: string): ToolCfg => ({ ...CFG0, ...(PAGE_DEFAULTS[id] ?? {}) });


const ICON_PATHS: Record<string, string> = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  kick: "M6 3v18M6 12l7-9M8 10l8 11",
  "live-viewers": "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  "live-room": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  "live-summaries": "M5 4h14v16H5zM9 9h6M9 13h6M9 17h4",
  "live-start-alerts": "M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15zM10 21a2 2 0 0 0 4 0",
  "song-requests": "M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  tts: "M4 10v4h4l6 5V5L8 10H4zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11",
  chatbot: "M5 8h14v10H5zM12 8V4M8 4h8M9 13h.01M15 13h.01M9 16h6",
  "sound-alerts": "M4 10v4h4l6 5V5L8 10H4zM17 9a4 4 0 0 1 0 6",
  leaderboards: "M4 18h16M5 18l-1-9 5 4 3-7 3 7 5-4-1 9",
  goals: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  "recent-events": "M4 6h16M4 12h16M4 18h10",
  "gift-video": "M5 5h14v14H5zM10 9l5 3-5 3z",
  alerts: "M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15zM10 21a2 2 0 0 0 4 0",
  widgets: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  games: "M7 8h10a5 5 0 0 1 5 5c0 2.8-2.2 5-5 5-1.4 0-2.6-.6-3.5-1.5h-3C9.6 17.4 8.4 18 7 18a5 5 0 0 1-5-5c0-2.8 2.2-5 5-5zM8 11v4M6 13h4M16 11h.01M18.5 14h.01",
  "country-pride": "M5 21V4m0 1h11l-2.5 3.5L16 12H5",
  "games-store": "M4 5h2l2.4 11h9.4L20 8H7M10 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  "game-keys": "M14 10a5 5 0 1 0-4.9 6L3 22v-4h4v-4h4l1.6-1.6A5 5 0 0 0 14 10zM16 8h.01",
  comments: "M4 5h16v11H9l-5 4zM8 9h8M8 12.5h5",
  "stream-design": "M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2s-.6-1.6-.6-2.6c0-1 .8-1.4 2-1.4H18a3 3 0 0 0 3-3c0-4.4-4-8-9-8zM7.5 10h.01M11 7.5h.01M15.5 9h.01",
  donations: "M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z",
  bio: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 1 0-6-6l-1.5 1.5M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 1 0 6 6L12.5 17.5",
  rewards: "M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z",
  desktop: "M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM7 12l3-3 2.5 2.5L16 8M9 20h6M12 16v4",
};
const ICON_HUES = [199, 43, 265, 340, 160, 24, 190, 300];
function PageIcon({ id, size = 34 }: { id: string; size?: number }) {
  const hue = ICON_HUES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % ICON_HUES.length]!;
  return (
    <span className="tf-icon" style={{ width: size, height: size, ["--h" as string]: hue }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={ICON_PATHS[id] ?? ICON_PATHS.widgets} />
      </svg>
    </span>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-sky-400" : "bg-white/15"}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
    </button>
  );
}

export function Dashboard({ session, lang, onSwitchLang, onLogout, onSupport }: {
  session: Session; lang: Lang; onSwitchLang: () => void; onLogout: () => void; onSupport?: () => void;
}) {
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const [page, setPage] = useState("home");
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState("");
  const [testKey, setTestKey] = useState(0);
  const [local, setLocal] = useState<Data | null>(null);
  const saveTimer = useRef<number | undefined>(undefined);

  const settingsQ = useQuery({
    queryKey: ["ov-settings", session.email],
    queryFn: () => api.getDashboardSettings({ sessionToken: session.token }),
  });
  const tokenQ = useQuery({
    queryKey: ["ov-token", session.email],
    queryFn: () => api.getOverlayToken({ sessionToken: session.token }),
  });
  const statsQ = useQuery({
    queryKey: ["platform-stats", session.email],
    queryFn: () => api.platformActivity({ sessionToken: session.token }),
    enabled: page === "kick",
    refetchInterval: page === "kick" ? 60000 : false,
  });
  const saveM = useMutation({
    mutationFn: (data: Data) => api.saveDashboardSettings({ sessionToken: session.token, data: data as never }),
  });

  const data: Data = local ?? { ...DEFAULT_DATA, ...((settingsQ.data?.data as Data | null) ?? {}) } as Data;
  const patch = (next: Data) => {
    setLocal(next);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => saveM.mutate(next), 600);
  };
  const cfgOf = (id: string): ToolCfg => {
    try { return { ...cfgDefault(id), ...JSON.parse(data.toolTexts?.[`sec:ov-${id}`] ?? "{}") }; }
    catch { return cfgDefault(id); }
  };
  const setCfg = (id: string, part: Partial<ToolCfg>) =>
    patch({ ...data, toolTexts: { ...(data.toolTexts ?? {}), [`sec:ov-${id}`]: JSON.stringify({ ...cfgOf(id), ...part }) } });

  const listOf = (id: string): string[] => {
    try { const v = JSON.parse(data.toolTexts?.[`sec:ov-${id}-list`] ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; }
    catch { return []; }
  };
  const setList = (id: string, list: string[]) =>
    patch({ ...data, toolTexts: { ...(data.toolTexts ?? {}), [`sec:ov-${id}-list`]: JSON.stringify(list.slice(0, 30)) } });
  const setLists = (entries: [string, string[]][]) => {
    const toolTexts = { ...(data.toolTexts ?? {}) };
    for (const [id, list] of entries) toolTexts[`sec:ov-${id}-list`] = JSON.stringify(list.slice(0, 30));
    patch({ ...data, toolTexts });
  };
  const [draft, setDraft] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [light, setLight] = useState(false);
  const [previewHidden, setPreviewHidden] = useState(false);
  const [tab, setTab] = useState<"design" | "settings">("design");
  const [doctorOpen, setDoctorOpen] = useState(false);
  const [conn, setConn] = useState<{ tiktok?: string; kick?: string; kickLive?: boolean;
    kickInfo?: { username: string | null; followers: number | null; viewers: number | null;
      title: string | null; verified: boolean; category: string | null; startedAt: string | null } }>({});
  const [kickTest, setKickTest] = useState(0);
  const [kickCheckedAt, setKickCheckedAt] = useState(0);
  const [connecting, setConnecting] = useState("");
  const [connError, setConnError] = useState("");
  const connChecked = useRef(false);
  const token = tokenQ.data?.token ?? "";
  const linkFor = (id: string) =>
    `${window.location.origin}${window.location.pathname}#overlay=${token}&tool=${id}`;
  const copy = async (id: string) => {
    try { await navigator.clipboard.writeText(linkFor(id)); } catch { /* clipboard may be blocked */ }
    setCopied(id); window.setTimeout(() => setCopied(""), 1600);
  };
  const go = (id: string) => { setPage(id); setDrawer(false); window.scrollTo({ top: 0 }); };

  const sidebar = (
    <div className="flex h-full flex-col overflow-y-auto px-3 pb-5 pt-5">
      <div className="flex items-center gap-3 px-2">
        <img src={logoImg} alt="Tik Fynum" className="h-11 w-11 rounded-full object-cover" />
        <p className="text-[18px] font-black" dir="ltr">Tik Fynum</p>
        <span className="ms-auto rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-black text-amber-300">{L("مجاني", "Free")}</span>
      </div>
      <input value={search} onChange={(e) => setSearch(e.target.value)}
        aria-label={L("بحث في الأقسام", "Search sections")} placeholder={L("بحث…", "Search…")}
        className="mt-4 h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 text-[13.5px] text-white placeholder:text-zinc-500 outline-none focus:border-sky-400/50" />
      <nav aria-label={L("الأقسام", "Sections")} className="mt-2">
        {GROUPS.map((g) => {
          const pages = g.pages.filter((p) => !search.trim() || p.ar.includes(search.trim()) || p.en.toLowerCase().includes(search.trim().toLowerCase()));
          if (!pages.length) return null;
          return (
            <div key={g.en} className="mt-4">
              <p className="px-2 text-[11.5px] font-black tracking-wide text-zinc-500">{L(g.ar, g.en)}</p>
              <div className="mt-1.5 space-y-1">
                {pages.map((p) => (
                  <button key={p.id} type="button" onClick={() => go(p.id)} aria-current={page === p.id ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[14.5px] transition ${page === p.id ? "bg-sky-400/15 font-black text-white" : "font-medium text-zinc-300 hover:bg-white/[0.05]"}`}>
                    <PageIcon id={p.id} size={p.id === "desktop" ? 40 : 34} />
                    <span className="truncate">{L(p.ar, p.en)}</span>
                    {p.id === "desktop" && <span className="ms-auto rounded-full bg-violet-400/25 px-2.5 py-1 text-[10.5px] font-black text-violet-200 shadow-[0_0_18px_rgba(167,139,250,.55)]">{L("قريباً", "Soon")}</span>}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="mt-auto space-y-2.5 pt-6">
        <div className="tf-usercard flex items-center gap-3 rounded-[22px] px-4 py-3.5">
          <span className="tf-avatar">{session.name.slice(0, 1)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-black">{session.name}</p>
            <p className="truncate text-[11.5px] text-zinc-400" dir="ltr">{session.email}</p>
          </div>
          <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[10.5px] font-black text-amber-300">{L("مجاني", "Free")}</span>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onSwitchLang} className="tf-footbtn h-12 flex-1 rounded-2xl text-[13.5px] font-black">{ar ? "English" : "العربية"}</button>
          <button type="button" onClick={() => onSupport?.()} className="tf-footbtn h-12 flex-1 rounded-2xl text-[13.5px] font-black">{L("الدعم", "Support")}</button>
          <button type="button" onClick={onLogout} className="tf-logout h-12 flex-1 rounded-2xl text-[13.5px] font-black text-white">{L("خروج", "Log out")}</button>
        </div>
      </div>
    </div>
  );

  const linkRow = (id: string) => (
    <div className="mt-4 flex gap-2">
      <input readOnly value={token ? linkFor(id) : L("عم يتجهز الرابط…", "Preparing link…")} aria-label={L("رابط التركيبة", "Overlay link")} dir="ltr"
        className="min-w-0 flex-1 rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 text-[12px] text-zinc-300" />
      <button type="button" disabled={!token} onClick={() => copy(id)}
        className="shrink-0 rounded-xl bg-sky-400 px-4 text-[13px] font-black text-black disabled:opacity-40">
        {copied === id ? L("اننسخ ✓", "Copied ✓") : L("نسخ الرابط", "Copy link")}
      </button>
      <a href={token ? linkFor(id) : undefined} target="_blank" rel="noreferrer" aria-label={L("فتح التركيبة", "Open overlay")}
        className="flex shrink-0 items-center rounded-xl border border-white/20 px-4 text-[13px] font-bold text-white">
        {L("فتح", "Open")}
      </a>
    </div>
  );

  const preview = (p: Page, cfg: ToolCfg) => (
    <div key={testKey} className="relative overflow-hidden rounded-2xl border border-white/10 bg-[repeating-conic-gradient(#1a1a1e_0%_25%,#121215_0%_50%)] bg-[length:24px_24px] p-5">
      <div className="mx-auto max-w-[380px] border p-4 text-center shadow-2xl transition-all"
        style={{ borderColor: cfg.color, borderWidth: 1 + (cfg.design % 3), borderRadius: [16, 28, 6, 999][cfg.design % 4],
          background: cfg.design % 4 === 1 ? `linear-gradient(135deg, ${cfg.color}44, rgba(10,10,14,${cfg.opacity / 100}))` : `rgba(10,10,14,${cfg.opacity / 100})`,
          fontSize: cfg.font, boxShadow: cfg.design % 2 ? `0 0 34px ${cfg.color}66` : undefined }}>
        <p className="font-black" style={{ color: cfg.color }}>{cfg.title || L(p.ar, p.en)}</p>
        {p.id === "leaderboards" || p.id === "recent-events" ? (
          <div className="mt-3 space-y-1.5 text-start">
            {Array.from({ length: cfg.rows }, (_, i) => i + 1).map((n) => (
              <div key={n} className="flex items-center gap-2.5 px-3 py-2"
                style={{ background: cfg.design % 3 === 0 ? "rgba(255,255,255,.06)" : cfg.design % 3 === 1 ? `linear-gradient(90deg, ${cfg.color}33, transparent)` : "transparent",
                  borderRadius: [12, 999, 4][cfg.design % 3], border: cfg.design % 3 === 2 ? `1px solid ${cfg.color}66` : undefined }}>
                {cfg.showNumber && <span className="flex h-7 w-7 items-center justify-center font-black"
                  style={{ color: cfg.design % 2 ? "#000" : cfg.color, background: cfg.design % 2 ? cfg.color : "transparent", borderRadius: cfg.design % 2 ? 999 : 6 }}>{n}</span>}
                {cfg.showAvatar && <span className="flex h-8 w-8 items-center justify-center bg-white/15 text-[13px] font-black"
                  style={{ borderRadius: [999, 8, 2][cfg.design % 3] }}>T</span>}
                <span className="font-bold text-white">Test User</span>
                <span className="ms-auto text-zinc-400" dir="ltr">{Math.max(0, (cfg.rows + 1 - n)) * 1250} ♥</span>
              </div>
            ))}
          </div>
        ) : p.id === "goals" ? (() => {
          const g = (((data as { goalList?: { title: string; current: number; target: number; color: string }[] }).goalList) ?? [])[0];
          const cur = g?.current ?? 0; const tgt = g?.target ?? 1000;
          return (
            <div className="mt-3">
              <p className="font-black text-white">{g?.title ?? L("هدفك الأول", "Your first goal")}</p>
              <div className="mt-2 h-4 overflow-hidden rounded-full bg-white/12">
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (cur / Math.max(1, tgt)) * 100)}%`, background: g?.color ?? cfg.color }} />
              </div>
              <p className="mt-2 font-black text-white" dir="ltr">{cur.toLocaleString()} / {tgt.toLocaleString()}</p>
            </div>
          );
        })() : p.id === "country-pride" ? (
          <p className="mt-2 text-[34px] leading-relaxed">{FLAGS.slice(0, 8).join(" ")}</p>
        ) : (
          <p className="mt-2 font-bold text-white">{L("معاينة توضيحية — بتشتغل شفافة فوق بثك", "Demo preview — runs transparent over your stream")}</p>
        )}
      </div>
    </div>
  );

  const toolPage = (p: Page) => {
    const cfg = cfgOf(p.id);
    const designs = p.designs ?? 6;
    return (
      <main className="tf-stagger space-y-4 pt-1">
        <div className="flex items-center gap-3">
          <PageIcon id={p.id} size={52} />
          <div>
            <h1 className="text-[26px] font-black italic tracking-tight sm:text-[32px]">{L(p.ar, p.en)}</h1>
            <p className="text-[13px] text-zinc-400">{L("كل شي مجاني — بدون اشتراك.", "Everything free — no subscription.")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPreviewHidden((v) => !v)} className="h-9 rounded-full border border-white/15 px-4 text-[12.5px] font-bold">
            {previewHidden ? L("إظهار المعاينة", "Show preview") : L("إخفاء المعاينة", "Hide preview")}
          </button>
          <button type="button" onClick={() => { const el = document.getElementById("ov-preview"); el?.requestFullscreen?.().catch(() => {}); }}
            className="flex h-9 items-center rounded-full border border-white/15 px-4 text-[12.5px] font-bold">{L("ملء الشاشة", "Fullscreen")}</button>
        </div>
        {!previewHidden && <div id="ov-preview" className="bg-transparent">{preview(p, cfg)}</div>}
        <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("الإعدادات", "Settings")}>
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-black italic">{L("الإعدادات", "Settings")}</h2>
            <div className="ms-auto flex gap-1.5" role="tablist" aria-label={L("تبويبات الإعدادات", "Settings tabs")}>
              {([["design", L("التصميم", "Design")], ["settings", L("التحكم", "Controls")]] as ["design" | "settings", string][]).map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                  className={`rounded-full px-4 py-2 text-[12.5px] font-black ${tab === k ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{label}</button>
              ))}
            </div>
          </div>
          {p.id === "alerts" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {ALERT_TYPES.map((t) => (
                <button key={t} type="button" onClick={() => setList(`${p.id}-cat`, [t])}
                  className={`rounded-full px-4 py-2 text-[13px] font-black ${cfg.title === t ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{t}</button>
              ))}
            </div>
          )}
          {p.id === "widgets" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {WIDGETS.map((t) => (
                <button key={t} type="button" onClick={() => setList(`${p.id}-cat`, [t])}
                  className={`rounded-full px-4 py-2 text-[13px] font-black ${cfg.title === t ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{t}</button>
              ))}
            </div>
          )}

          {p.id === "stream-design" && (
            <div className="mt-4 space-y-3">
              <p className="text-[13px] font-bold text-zinc-300">{L("براندنغ — 7 تصاميم", "Branding — 7 designs")}</p>
              <div className="flex flex-wrap gap-2">
                {[L("مداري ثلاثي","Orbital 3D"),L("قائمة مكدسة","Stacked menu"),L("انزلاق","Slide"),L("لوحة بث","Stream panel"),L("سكة نيون","Neon rail"),L("عدّاد","Counter"),L("بسيط","Minimal")].map((t, i) => (
                  <button key={t} type="button" onClick={() => setCfg(p.id, { design: i, title: t })}
                    className={`rounded-full px-4 py-2 text-[13px] font-black ${cfg.design === i ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{t}</button>
                ))}
              </div>
              <p className="text-[13px] font-bold text-zinc-300">{L("عناصر القائمة (حتى 10)", "Menu items (up to 10)")}</p>
              <div className="flex flex-wrap gap-2">
                {listOf(p.id).map((item, i) => (
                  <span key={`${item}-${i}`} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-bold">
                    {item}
                    <button type="button" aria-label={`${L("حذف", "Remove")} ${item}`} onClick={() => setList(p.id, listOf(p.id).filter((_, j) => j !== i))} className="text-red-300">✕</button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={L("عنصر قائمة جديد", "New menu item")}
                  placeholder={L("عنصر جديد…", "New item…")}
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
                <button type="button" disabled={!draft.trim() || listOf(p.id).length >= 10}
                  onClick={() => { setList(p.id, [...listOf(p.id), draft.trim()]); setDraft(""); }}
                  className="shrink-0 rounded-xl bg-sky-400 px-4 text-[13px] font-black text-black disabled:opacity-40">+ {L("إضافة", "Add")}</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {[L("خلفيات","Backgrounds"),L("ملاحظات بث","Stream notes"),L("قلوب صاعدة","Rising hearts"),L("قلوب أعلام","Flag hearts"),L("تأثيرات شاشة","Screen effects"),L("شاشات انتظار","Waiting screens")].map((t) => (
                  <button key={t} type="button" onClick={() => setList(`${p.id}-cat`, [t])}
                    className={`rounded-full px-4 py-2 text-[13px] font-bold ${listOf(`${p.id}-cat`)[0] === t ? "bg-sky-400 text-black" : "border border-white/20 text-white"}`}>{t}</button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {([[L("الكثافة", "Density"), "font"], [L("السرعة", "Speed"), "duration"], [L("الحجم / الشدة", "Size / intensity"), "opacity"]] as [string, "font" | "duration" | "opacity"][]).map(([label, key]) => (
                  <label key={key} className="block">
                    <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{label}: {cfg[key]}</span>
                    <input type="range" min={key === "opacity" ? 0 : 2} max={key === "opacity" ? 100 : 40} value={cfg[key]} aria-label={label}
                      onChange={(e) => setCfg(p.id, { [key]: Number(e.target.value) })} className="w-full accent-sky-400" />
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5" aria-label={L("اختيار علم", "Pick a flag")}>
                {FLAGS.map((f) => (
                  <button key={f} type="button" aria-label={`${L("علم", "Flag")} ${f}`} onClick={() => setList(`${p.id}-flag`, [f])}
                    className={`rounded-xl px-2.5 py-1.5 text-[20px] ${listOf(`${p.id}-flag`)[0] === f ? "bg-sky-400/25 ring-1 ring-sky-300" : "bg-white/[0.04]"}`}>{f}</button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-bold text-zinc-300">{L("جانب الشاشة", "Screen side")}:</span>
                {[L("يمين", "Right"), L("يسار", "Left"), L("أعلى", "Top"), L("أسفل", "Bottom")].map((t) => (
                  <button key={t} type="button" onClick={() => setList(`${p.id}-side`, [t])}
                    className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-black ${listOf(`${p.id}-side`)[0] === t ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{t}</button>
                ))}
                <span className="ms-2 text-[13px] font-bold text-zinc-300">{L("تدرج", "Gradient")}:</span>
                <Toggle label={L("تدرج", "Gradient")} on={listOf(`${p.id}-gradient`)[0] === "on"} onChange={(v) => setList(`${p.id}-gradient`, v ? ["on"] : [])} />
              </div>
            </div>
          )}
          {(p.id === "song-requests" || p.id === "chatbot" || p.id === "moderators" || p.id === "rewards" || p.id === "sound-alerts") && (
            <div className="mt-4 space-y-2">
              <p className="text-[13px] font-bold text-zinc-300">
                {p.id === "song-requests" ? L("قائمة الانتظار", "Queue") : p.id === "chatbot" ? L("أوامر الشات", "Chat commands") : p.id === "sound-alerts" ? L("أوامر التنبيهات الصوتية", "Sound alert commands") : p.id === "rewards" ? L("المكافآت", "Rewards") : L("المشرفون", "Moderators")}
              </p>
              {listOf(p.id).map((item, i) => (
                <div key={`${item}-${i}`} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <span className="font-bold">{item}</span>
                  <button type="button" aria-label={`${L("حذف", "Remove")} ${item}`} onClick={() => setList(p.id, listOf(p.id).filter((_, j) => j !== i))}
                    className="ms-auto rounded-lg bg-red-500/15 px-3 py-1.5 text-[12px] font-black text-red-300">{L("حذف", "Remove")}</button>
                </div>
              ))}
              <div className="flex gap-2">
                <input value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={L("إضافة جديد", "Add new")}
                  placeholder={p.id === "chatbot" || p.id === "sound-alerts" ? "!command" : L("اسم جديد…", "New name…")} dir="auto"
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
                <button type="button" disabled={!draft.trim()}
                  onClick={() => { setList(p.id, [...listOf(p.id), draft.trim()]); setDraft(""); }}
                  className="shrink-0 rounded-xl bg-sky-400 px-4 text-[13px] font-black text-black disabled:opacity-40">+ {L("إضافة", "Add")}</button>
              </div>
            </div>
          )}
          {(p.id === "live-summaries" || p.id === "live-start-alerts") && (
            <div className="mt-4 space-y-2">
              <p className="text-[13.5px] leading-relaxed text-zinc-400">
                {p.id === "live-summaries"
                  ? L("ملخص كل بث (مشاهدون، هدايا، متابعون جدد) بيظهر هون بعد أول بث مربوط.", "Each stream summary (viewers, gifts, new followers) appears here after your first connected stream.")
                  : L("تنبيه بينبعت لمتابعيك عند بدء البث. فعّله وخصّص نصه.", "An alert sent to followers when you go live. Enable it and customize its text.")}
              </p>
              <input value={cfg.title} onChange={(e) => setCfg(p.id, { title: e.target.value })}
                aria-label={L("نص التنبيه", "Alert text")} placeholder={L("نص التنبيه…", "Alert text…")}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
            </div>
          )}
          {p.id === "tts" && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => {
                try { const u = new SpeechSynthesisUtterance(ar ? "أهلاً فيك في بث Tik Fynum" : "Welcome to the Tik Fynum stream"); u.lang = ar ? "ar-SA" : "en-US"; speechSynthesis.speak(u); } catch { /* no speech */ }
              }} className="h-11 rounded-xl bg-sky-400 px-6 text-[14px] font-black text-black">🔊 {L("جرّب الصوت", "Test voice")}</button>
            </div>
          )}
          {p.id === "gift-video" && (
            <ol className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {[L("١. اختر الهدية", "1. Pick the gift"), L("٢. ارفع فيديو أو اختر تصميماً", "2. Upload a video or pick a design"), L("٣. احفظ وانسخ الرابط", "3. Save and copy the link")].map((t) => (
                <li key={t} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[13.5px] font-bold">{t}</li>
              ))}
            </ol>
          )}
          {p.id === "bio" && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("اسم المستخدم", "Username")}</span>
                <input value={data.bio.username} dir="ltr" aria-label={L("اسم المستخدم", "Username")}
                  onChange={(e) => patch({ ...data, bio: { ...data.bio, username: e.target.value.replace(/^@/, "") } })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" /></label>
              <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("الاسم المعروض", "Display name")}</span>
                <input value={data.bio.displayName} aria-label={L("الاسم المعروض", "Display name")}
                  onChange={(e) => patch({ ...data, bio: { ...data.bio, displayName: e.target.value } })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" /></label>
              <label className="block sm:col-span-2"><span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("نبذة", "Bio")}</span>
                <input value={data.bio.bio} aria-label={L("نبذة", "Bio")}
                  onChange={(e) => patch({ ...data, bio: { ...data.bio, bio: e.target.value } })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" /></label>
            </div>
          )}
          {(p.id === "kick" || p.id === "live-room" || p.id === "live-viewers") && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-zinc-300">TikTok @</span>
                <input value={data.tiktokUsername} dir="ltr" aria-label="TikTok username"
                  onChange={(e) => patch({ ...data, tiktokUsername: e.target.value.replace(/^@/, "") })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" /></label>
              <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-zinc-300">Kick @</span>
                <input value={data.kickUsername} dir="ltr" aria-label="Kick username"
                  onChange={(e) => patch({ ...data, kickUsername: e.target.value.replace(/^@/, "") })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" /></label>
              <p className="text-[12.5px] text-zinc-400 sm:col-span-2">{L("بينحفظ تلقائياً. حالة Kick الحية بتظهر بعد الربط؛ أحداث TikTok ناطرة الموافقة الرسمية.", "Saved automatically. Kick live status shows after linking; TikTok events await official approval.")}</p>
            </div>
          )}
          {p.id === "goals" && (
            <div className="mt-4 space-y-2">
              {(((data as { goalList?: { id: string; type: string; title: string; current: number; target: number; style: string; color: string }[] }).goalList) ?? []).map((g) => (
                <div key={g.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-black">{g.title}</span>
                    <span className="flex items-center gap-1 text-[12px] text-zinc-400" dir="ltr">
                      <input type="number" aria-label={L("القيمة الحالية", "Current value")} value={g.current} min={0}
                        onChange={(e) => patch({ ...data, goalList: (((data as { goalList?: { id: string }[] }).goalList) ?? []).map((x) => x.id === g.id ? { ...x, current: Math.max(0, Number(e.target.value) || 0) } : x) } as Data)}
                        className="w-20 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-white" />
                      /
                      <input type="number" aria-label={L("قيمة الهدف", "Goal target")} value={g.target} min={1}
                        onChange={(e) => patch({ ...data, goalList: (((data as { goalList?: { id: string }[] }).goalList) ?? []).map((x) => x.id === g.id ? { ...x, target: Math.max(1, Number(e.target.value) || 1) } : x) } as Data)}
                        className="w-20 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-white" />
                    </span>
                    <button type="button" aria-label={L("حذف الهدف", "Delete goal")}
                      onClick={() => patch({ ...data, goalList: (((data as { goalList?: unknown[] }).goalList) ?? []).filter((x) => (x as { id: string }).id !== g.id) } as Data)}
                      className="ms-auto rounded-lg bg-red-500/15 px-3 py-1.5 text-[12px] font-black text-red-300">{L("حذف", "Delete")}</button>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/12">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, (g.current / Math.max(1, g.target)) * 100)}%`, background: g.color }} />
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                {([["followers", L("هدف متابعة", "Follow goal")], ["likes", L("هدف إعجاب", "Like goal")], ["gifts", L("هدف ألماس", "Diamond goal")], ["custom", L("هدف مشاركة", "Share goal")]] as [string, string][]).map(([type, label]) => (
                  <button key={type} type="button"
                    onClick={() => patch({ ...data, goalList: [...(((data as { goalList?: unknown[] }).goalList) ?? []), { id: `g${Date.now()}`, type, title: label, current: 0, target: 1000, style: "neon", color: cfg.color }] } as Data)}
                    className="rounded-xl bg-white/10 px-4 py-2.5 text-[13px] font-black text-white">+ {label}</button>
                ))}
              </div>
            </div>
          )}
          {tab === "design" && (<>
          <p className="mt-4 text-[13px] font-bold text-zinc-300">{L("اختر التصميم", "Choose design")} · {designs}</p>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {Array.from({ length: designs }, (_, i) => (
              <button key={i} type="button" aria-label={`${L("تصميم", "Design")} ${i + 1}`} aria-pressed={cfg.design === i}
                onClick={() => setCfg(p.id, { design: i })}
                className={`h-12 rounded-xl border text-[13px] font-black transition ${cfg.design === i ? "border-sky-400 bg-sky-400/15 text-white" : "border-white/12 bg-white/[0.03] text-zinc-400"}`}
                style={{ boxShadow: cfg.design === i ? `inset 0 -3px 0 ${COLORS[i % COLORS.length]}` : undefined }}>
                {i + 1}
              </button>
            ))}
          </div>
          </>)}
          {tab === "settings" && (<>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("حجم الخط", "Font size")}: {cfg.font}</span>
              <input type="range" min={12} max={36} value={cfg.font} aria-label={L("حجم الخط", "Font size")}
                onChange={(e) => setCfg(p.id, { font: Number(e.target.value) })} className="w-full accent-sky-400" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("شفافية الخلفية", "Background opacity")}: {cfg.opacity}%</span>
              <input type="range" min={0} max={100} value={cfg.opacity} aria-label={L("شفافية الخلفية", "Background opacity")}
                onChange={(e) => setCfg(p.id, { opacity: Number(e.target.value) })} className="w-full accent-sky-400" />
            </label>
            {(p.id === "leaderboards" || p.id === "recent-events") && (
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("عدد الصفوف", "Rows")}: {cfg.rows}</span>
              <input type="range" min={1} max={10} value={cfg.rows} aria-label={L("عدد الصفوف", "Rows")}
                onChange={(e) => setCfg(p.id, { rows: Number(e.target.value) })} className="w-full accent-sky-400" />
            </label>)}
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("المدة (ثوانٍ)", "Duration (sec)")}: {cfg.duration}</span>
              <input type="range" min={2} max={30} value={cfg.duration} aria-label={L("المدة", "Duration")}
                onChange={(e) => setCfg(p.id, { duration: Number(e.target.value) })} className="w-full accent-sky-400" />
            </label>
          </div>
          </>)}
          {tab === "design" && (<>
          <p className="mt-4 text-[13px] font-bold text-zinc-300">{L("اللون", "Color")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button key={c} type="button" aria-label={`${L("لون", "Color")} ${c}`} aria-pressed={cfg.color === c}
                onClick={() => setCfg(p.id, { color: c })}
                className={`h-10 w-10 rounded-full border-2 ${cfg.color === c ? "border-white" : "border-transparent"}`}
                style={{ background: c }} />
            ))}
          </div>
          </>)}
          {tab === "settings" && (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {([
              [L("إظهار الصورة", "Show avatar"), cfg.showAvatar, (v: boolean) => setCfg(p.id, { showAvatar: v })],
              [L("إظهار الرقم", "Show number"), cfg.showNumber, (v: boolean) => setCfg(p.id, { showNumber: v })],
              [L("صوت", "Sound"), cfg.sound, (v: boolean) => setCfg(p.id, { sound: v })],
              [L("كونفيتي", "Confetti"), cfg.confetti, (v: boolean) => setCfg(p.id, { confetti: v })],
            ] as [string, boolean, (v: boolean) => void][]).map(([label, on, fn]) => (
              <div key={label} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                <span className="text-[13.5px] font-bold">{label}</span>
                <Toggle label={label} on={on} onChange={fn} />
              </div>
            ))}
          </div>)}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setTestKey((n) => n + 1)}
              className="h-11 rounded-xl bg-sky-400 px-6 text-[14px] font-black text-black">{L("▶ تجربة", "▶ Test")}</button>
            <span className="flex items-center text-[12.5px] font-bold text-zinc-400" role="status">
              {saveM.isPending ? L("عم ينحفظ…", "Saving…") : L("بينحفظ تلقائياً ✓", "Saved automatically ✓")}
            </span>
          </div>
          {linkRow(p.id)}
        </section>
      </main>
    );
  };

  const gamesPage = (p: Page) => {
    const cfg = cfgOf(p.id);
    const q = search.trim();
    const list = GAMES.filter((g) => !q || g.includes(q));
    return (
      <main className="card-in space-y-4 pt-1">
        <h1 className="text-[26px] font-black italic tracking-tight sm:text-[32px]">{L(p.ar, p.en)}</h1>
        <p className="text-[13.5px] text-zinc-400">{L("24 لعبة بث تفاعلية — كلها مجانية برابط شفاف.", "24 interactive stream games — all free with a transparent link.")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((g, i) => (
            <div key={g} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex h-20 items-center justify-center rounded-xl text-[34px]"
                style={{ background: `linear-gradient(135deg, ${COLORS[i % COLORS.length]}33, transparent)` }} aria-hidden="true">🎮</div>
              <p className="mt-3 text-[15px] font-black">{g}</p>
              <div className="mt-2.5 flex gap-2">
                <button type="button" onClick={() => { setCfg(p.id, { title: g }); setTestKey((n) => n + 1); }}
                  className="h-9 flex-1 rounded-lg bg-sky-400 text-[12.5px] font-black text-black">{L("استخدام", "Use")}</button>
                <button type="button" disabled={!token} onClick={() => copy(`${p.id}-${i}`)}
                  className="h-9 flex-1 rounded-lg border border-white/20 text-[12.5px] font-bold disabled:opacity-40">
                  {copied === `${p.id}-${i}` ? "✓" : L("نسخ الرابط", "Copy link")}
                </button>
              </div>
            </div>
          ))}
        </div>
        {cfg.title && <p className="text-[13.5px] font-bold text-sky-300">{L("اللعبة المختارة", "Selected game")}: {cfg.title}</p>}
        {linkRow(p.id)}
      </main>
    );
  };

  // ===== Goals section (rebuilt) =====
  const GOAL_CARDS = [
    { id: "love", ar: "هدف هدية أحبني", en: "Love gift goal", shape: "heart", color: "#F59E0B" },
    { id: "follow", ar: "هدف المتابعة", en: "Follow goal", shape: "star", color: "#38BDF8" },
    { id: "likes", ar: "هدف الإعجابات", en: "Likes goal", shape: "crescent", color: "#A78BFA" },
    { id: "gifts", ar: "هدف الهدايا", en: "Gifts goal", shape: "flask", color: "#34D399" },
    { id: "donations", ar: "هدف التبرعات بالدولار", en: "Donations goal ($)", shape: "orb", color: "#FB7185" },
  ];
  const GOAL_SHAPES: Record<string, string> = {
    heart: "M50 88S14 62 14 36A18 18 0 0 1 50 26a18 18 0 0 1 36 10c0 26-36 52-36 52z",
    star: "M50 6l12 26 28 3-21 19 6 28-25-15-25 15 6-28L10 35l28-3z",
    crescent: "M68 8a38 38 0 1 0 24 58A44 44 0 0 1 68 8z",
    crown: "M14 78h72M18 78L12 34l24 18L50 22l14 30 24-18-6 44z",
    shield: "M50 6l34 12v26c0 24-15 38-34 48C31 82 16 68 16 44V18z",
    rocket: "M50 4c14 12 20 30 18 48l14 14-18-4c-4 8-8 14-14 20-6-6-10-12-14-20l-18 4 14-14C30 34 36 16 50 4z",
    butterfly: "M50 30C38 10 14 8 14 30c0 16 20 20 34 22-14 2-30 8-26 22 4 16 24 8 28-12 4 20 24 28 28 12 4-14-12-20-26-22 14-2 34-6 34-22 0-22-24-20-36 0z",
    ring: "M50 92a34 34 0 1 0 0-68 34 34 0 0 0 0 68zM50 74a16 16 0 1 0 0-32 16 16 0 0 0 0 32z",
    flask: "M42 6h16M46 6v26L24 78a10 10 0 0 0 9 14h34a10 10 0 0 0 9-14L54 32V6",
    orb: "M50 92a42 42 0 1 0 0-84 42 42 0 0 0 0 84z",
    diamond: "M28 14h44l16 24-38 52L12 38zM12 38h76M38 14l12 24 12-24M50 90L38 38M50 90l12-52",
    trophy: "M30 8h40v26a20 20 0 0 1-40 0zM30 14H14a16 16 0 0 0 18 16M70 14h16a16 16 0 0 1-18 16M50 54v14M34 84h32M42 68h16l4 16H38z",
  };
  const GOAL_FONTS = ["IBM Plex Sans Arabic", "Cairo", "Tajawal", "Almarai", "Rubik", "Changa", "El Messiri", "Amiri", "Aref Ruqaa", "Lemonada", "Mada", "Harmattan", "Markazi Text", "Noto Kufi Arabic", "Readex Pro", "Vazirmatn"];
  type GoalDesign = { shape: string; title: string; target: number; font: string; fontPct: number; color: string; speed: number; glow: number; counting: string };
  const goalDesignOf = (card: typeof GOAL_CARDS[number]): GoalDesign => {
    const base: GoalDesign = { shape: card.shape, title: L(card.ar, card.en), target: 100, font: GOAL_FONTS[0]!, fontPct: 100, color: card.color, speed: 50, glow: 50, counting: "total" };
    try { return { ...base, ...JSON.parse(listOf(`goals-${card.id}`)[0] ?? "{}") }; } catch { return base; }
  };
  const setGoalDesign = (id: string, d: GoalDesign) => setList(`goals-${id}`, [JSON.stringify(d)]);
  const [goalPct, setGoalPct] = useState(0);
  const [goalPlaying, setGoalPlaying] = useState(false);
  const [goalLiveData, setGoalLiveData] = useState(false);
  const [goalChecker, setGoalChecker] = useState(true);
  const [goalVibe, setGoalVibe] = useState("all");
  const [goalModal, setGoalModal] = useState<string | null>(null);
  const [goalDraft, setGoalDraft] = useState<GoalDesign | null>(null);
  useEffect(() => {
    if (!goalPlaying) return;
    const t = window.setInterval(() => setGoalPct((v) => (v >= 100 ? 0 : v + 1)), Math.max(25, 190 - (goalDraft?.speed ?? (GOAL_CARDS.reduce((a, c) => a + goalDesignOf(c).speed, 0) / GOAL_CARDS.length)) * 1.6));
    return () => window.clearInterval(t);
  }, [goalPlaying, goalDraft?.speed]);
  const goalShapeSvg = (shape: string, pct: number, color: string, glow: number, size = 150, uid = "", speed = 50) => (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true"
      style={{ filter: `drop-shadow(0 0 ${glow / 2.2}px ${color})` }}>
      <defs>
        <clipPath id={`gc-${shape}-${size}-${uid}-${color.replace("#", "")}`}><path d={GOAL_SHAPES[shape] ?? GOAL_SHAPES.heart} /></clipPath>
        <linearGradient id={`gg-${shape}-${size}-${uid}-${color.replace("#", "")}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={color} /><stop offset="100%" stopColor="#ffffff" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <path d={GOAL_SHAPES[shape] ?? GOAL_SHAPES.heart} fill="rgba(255,255,255,0.07)" stroke={color} strokeWidth="2.5" />
      <g clipPath={`url(#gc-${shape}-${size}-${uid}-${color.replace("#", "")})`}>
        <rect x="0" y={100 - pct} width="100" height={pct} fill={`url(#gg-${shape}-${size}-${uid}-${color.replace("#", "")})`} opacity="0.92"
          style={{ transition: `y ${Math.max(0.05, 0.6 - speed / 200)}s ease, height ${Math.max(0.05, 0.6 - speed / 200)}s ease` }} />
        <ellipse cx="50" cy={100 - pct} rx="52" ry="5" fill="#ffffff" opacity="0.55" />
      </g>
    </svg>
  );
  const goalsPage = () => {
    const custom = (((data as { goalList?: { id: string; title: string; current: number; target: number; color: string }[] }).goalList) ?? []);
    const modalCard = GOAL_CARDS.find((c) => c.id === goalModal);
    return (
      <main className="card-in space-y-4 pt-1">
        <section className="rounded-[28px] border border-white/10 p-6" aria-label={L("أهداف البث", "Stream goals")}>
          <div className="flex flex-wrap items-center gap-4">
            <PageIcon id="goals" size={56} />
            <div className="min-w-[220px] flex-1">
              <h1 className="text-[28px] font-black italic tracking-tight sm:text-[34px]">{L("أهداف البث", "Stream goals")}</h1>
              <p className="mt-1 text-[14px] text-zinc-400">{L("إطارات متوهجة تمتلئ مع تقدم هدفك — كل التصاميم مفتوحة مجاناً.", "Glowing frames that fill with your goal progress — every design free.")}</p>
            </div>
            <span className="rounded-full bg-amber-400/20 px-3 py-1.5 text-[11.5px] font-black text-amber-300">{L("مجاني", "Free")}</span>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label={L("طابع التصميم", "Design vibe")}>
            <span className="text-[13px] font-black text-zinc-300">{L("طابع التصميم", "Design vibe")}:</span>
            {([["all", L("الكل", "All")], ["youth", L("شبابي", "Youthful")], ["feminine", L("أنثوي", "Feminine")]] as [string, string][]).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setGoalVibe(k)} aria-pressed={goalVibe === k}
                className={`rounded-full px-4 py-2 text-[12.5px] font-black ${goalVibe === k ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{label}</button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
            <button type="button" onClick={() => setGoalPlaying((v) => !v)} aria-label={goalPlaying ? L("إيقاف تقدم المعاينة", "Pause preview progress") : L("تشغيل تقدم المعاينة", "Play preview progress")}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-400 text-[16px] font-black text-black">{goalPlaying ? "❚❚" : "▶"}</button>
            <label className="min-w-[180px] flex-1">
              <span className="mb-1 block text-[12.5px] font-bold text-zinc-300">{L("تقدم تجريبي", "Preview progress")}: {goalPct}%</span>
              <input type="range" min={0} max={100} value={goalPct} aria-label={L("منزلق تقدم تجريبي", "Preview progress slider")}
                onChange={(e) => setGoalPct(Number(e.target.value))} className="w-full accent-sky-400" />
            </label>
            <span className="flex items-center gap-2 text-[12.5px] font-bold text-zinc-300">{L("بيانات البث", "Live data")}
              <Toggle label={L("بيانات البث", "Live data")} on={goalLiveData} onChange={setGoalLiveData} /></span>
            <span className="flex items-center gap-2 text-[12.5px] font-bold text-zinc-300">{L("فحص الشفافية", "Transparency check")}
              <Toggle label={L("فحص الشفافية", "Transparency check")} on={goalChecker} onChange={setGoalChecker} /></span>
            <button type="button" onClick={() => patch({ ...data, goalList: [...custom, { id: `g${Date.now()}`, type: "custom", title: L("هدف جديد", "New goal"), current: 0, target: 100, style: "glow", color: "#F59E0B" }] } as Data)}
              className="h-11 rounded-full bg-amber-400 px-5 text-[13.5px] font-black text-black">+ {L("إنشاء هدف", "Create goal")}</button>
          </div>
          {goalLiveData && <p className="mt-3 text-[13px] text-zinc-400">{L("بيانات البث الحية بتظهر بعد ربط القناة؛ أحداث TikTok ناطرة الموافقة الرسمية.", "Live stream data appears after connecting your channel; TikTok events await official approval.")}</p>}
        </section>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {GOAL_CARDS.filter((card) => goalVibe === "all" || (goalVibe === "feminine" ? ["love", "likes", "donations"].includes(card.id) : ["follow", "gifts"].includes(card.id))).map((card) => {
            const d = goalDesignOf(card);
            const shapeKeys = Object.keys(GOAL_SHAPES);
            const idx = Math.max(0, shapeKeys.indexOf(d.shape));
            const shown = Math.round((goalPct / 100) * d.target);
            return (
              <section key={card.id} className="rounded-[26px] border border-white/10 p-5" aria-label={d.title}>
                <div className="relative flex items-center justify-center rounded-2xl py-5"
                  style={goalChecker ? { background: "repeating-conic-gradient(#1a1a1e 0% 25%,#121215 0% 50%)", backgroundSize: "24px 24px" } : undefined}>
                  {goalShapeSvg(d.shape, goalPct, d.color, d.glow, 150, card.id, d.speed)}
                  <button type="button" aria-label={L("التصميم السابق", "Previous design")}
                    onClick={() => setGoalDesign(card.id, { ...d, shape: shapeKeys[(idx + shapeKeys.length - 1) % shapeKeys.length]! })}
                    className="absolute start-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-[18px] font-black">‹</button>
                  <button type="button" aria-label={L("التصميم التالي", "Next design")}
                    onClick={() => setGoalDesign(card.id, { ...d, shape: shapeKeys[(idx + 1) % shapeKeys.length]! })}
                    className="absolute end-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-[18px] font-black">›</button>
                </div>
                <h2 className="mt-4 text-center text-[19px] font-black" style={{ fontFamily: d.font, fontSize: `${19 * d.fontPct / 100}px` }}>{d.title}</h2>
                <p className="mt-1 text-center text-[22px] font-black" dir="ltr" style={{ color: d.color }}>{shown}<span className="text-zinc-500">/{d.target}</span></p>
                {linkRow("goals")}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setGoalPct(0)} className="h-10 flex-1 rounded-xl border border-white/15 text-[12.5px] font-black">{L("إعادة تعيين", "Reset")}</button>
                  <button type="button" onClick={() => { setGoalPct(0); setGoalPlaying(true); }} className="h-10 flex-1 rounded-xl border border-white/15 text-[12.5px] font-black">{L("تجربة", "Test")}</button>
                  <button type="button" onClick={() => { setGoalModal(card.id); setGoalDraft(d); }}
                    className="h-10 flex-[1.4] rounded-xl bg-sky-400 text-[12.5px] font-black text-black">{L("معاينة التصاميم", "View designs")}</button>
                </div>
              </section>
            );
          })}
          {custom.map((g) => (
            <section key={g.id} className="rounded-[26px] border border-white/10 p-5" aria-label={g.title}>
              <div className="flex items-center justify-center rounded-2xl py-5"
                style={goalChecker ? { background: "repeating-conic-gradient(#1a1a1e 0% 25%,#121215 0% 50%)", backgroundSize: "24px 24px" } : undefined}>
                {goalShapeSvg("heart", Math.min(100, (g.current / Math.max(1, g.target)) * 100), g.color, 50, 150, g.id)}
              </div>
              <input value={g.title} aria-label={L("عنوان الهدف", "Goal title")}
                onChange={(e) => patch({ ...data, goalList: custom.map((x) => x.id === g.id ? { ...x, title: e.target.value } : x) } as Data)}
                className="mt-4 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-center text-[16px] font-black text-white" />
              <p className="mt-2 text-center text-[20px] font-black" dir="ltr" style={{ color: g.color }}>{g.current}<span className="text-zinc-500">/{g.target}</span></p>
              <div className="mt-3 flex items-center justify-center gap-2" dir="ltr">
                <input type="number" aria-label={L("القيمة الحالية", "Current value")} value={g.current} min={0}
                  onChange={(e) => patch({ ...data, goalList: custom.map((x) => x.id === g.id ? { ...x, current: Math.max(0, Number(e.target.value) || 0) } : x) } as Data)}
                  className="w-24 rounded-lg border border-white/15 bg-black/40 px-2 py-2 text-center text-white" />
                <span className="text-zinc-500">/</span>
                <input type="number" aria-label={L("قيمة الهدف", "Goal target")} value={g.target} min={1}
                  onChange={(e) => patch({ ...data, goalList: custom.map((x) => x.id === g.id ? { ...x, target: Math.max(1, Number(e.target.value) || 1) } : x) } as Data)}
                  className="w-24 rounded-lg border border-white/15 bg-black/40 px-2 py-2 text-center text-white" />
              </div>
              {linkRow("goals")}
              <button type="button" onClick={() => patch({ ...data, goalList: custom.filter((x) => x.id !== g.id) } as Data)}
                className="mt-3 h-10 w-full rounded-xl bg-red-500/15 text-[12.5px] font-black text-red-300">{L("حذف الهدف", "Delete goal")}</button>
            </section>
          ))}
        </div>

        {modalCard && goalDraft && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={L("مكتبة تصاميم الأهداف", "Goal design library")}>
            <div className="card-in max-h-[92dvh] w-full max-w-[880px] overflow-y-auto rounded-[28px] border border-sky-400/30 bg-[#0a1122] p-5 shadow-2xl">
              <div className="flex items-center gap-3">
                <h2 className="flex-1 text-[20px] font-black italic">{L("تصاميم", "Designs")} · {goalDraft.title}</h2>
                <button type="button" aria-label={L("إغلاق", "Close")} onClick={() => { setGoalModal(null); setGoalDraft(null); }}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-[16px] font-black">✕</button>
              </div>
              <div className="mt-4 grid gap-5 lg:grid-cols-2">
                <div>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={L("طابع التصميم", "Design vibe")}>
                    {([["all", L("الكل", "All")], ["youth", L("شبابي", "Youthful")], ["feminine", L("أنثوي", "Feminine")]] as [string, string][]).map(([k, label]) => (
                      <button key={k} type="button" onClick={() => setGoalVibe(k)} aria-pressed={goalVibe === k}
                        className={`rounded-full px-4 py-2 text-[12.5px] font-black ${goalVibe === k ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{label}</button>
                    ))}
                  </div>
                  {([[L("مجسمات فاخرة", "Luxury figures"), ["heart", "star", "crown", "trophy", "diamond", "orb"]],
                     [L("إطارات", "Frames"), ["crescent", "shield", "rocket", "butterfly", "ring", "flask"]]] as [string, string[]][]).map(([group, shapes]) => (
                    <div key={group} className="mt-4">
                      <h3 className="text-[14px] font-black text-zinc-300">{group}</h3>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {shapes.filter((shape) => goalVibe === "all" || (goalVibe === "feminine" ? ["heart", "butterfly", "ring", "crescent", "diamond", "orb"].includes(shape) : ["star", "crown", "trophy", "shield", "rocket", "flask"].includes(shape))).map((shape) => (
                          <button key={shape} type="button" aria-label={`${L("تصميم", "Design")} ${shape}`} aria-pressed={goalDraft.shape === shape}
                            onClick={() => setGoalDraft({ ...goalDraft, shape })}
                            className={`flex items-center justify-center rounded-2xl border py-2 ${goalDraft.shape === shape ? "border-sky-400 bg-sky-400/15" : "border-white/10 bg-white/[0.03]"}`}>
                            {goalShapeSvg(shape, goalPct, goalDraft.color, goalDraft.glow, 64, shape, goalDraft.speed)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex flex-col items-center rounded-2xl py-5"
                    style={goalChecker ? { background: "repeating-conic-gradient(#1a1a1e 0% 25%,#121215 0% 50%)", backgroundSize: "24px 24px" } : undefined}>
                    {goalShapeSvg(goalDraft.shape, goalPct, goalDraft.color, goalDraft.glow, 170, "modal", goalDraft.speed)}
                    <p className="mt-2 font-black" style={{ fontFamily: goalDraft.font, fontSize: `${20 * goalDraft.fontPct / 100}px` }}>{goalDraft.title}</p>
                    <p className="text-[20px] font-black" dir="ltr" style={{ color: goalDraft.color }}>{Math.round((goalPct / 100) * goalDraft.target)}<span className="text-zinc-500">/{goalDraft.target}</span></p>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button type="button" onClick={() => setGoalPlaying((v) => !v)} aria-label={goalPlaying ? L("إيقاف المعاينة", "Pause preview") : L("تشغيل المعاينة", "Play preview")}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-400 font-black text-black">{goalPlaying ? "❚❚" : "▶"}</button>
                    <button type="button" onClick={() => setGoalPct(0)} className="h-10 rounded-full border border-white/15 px-4 text-[12.5px] font-black">{L("إعادة", "Restart")}</button>
                    <input type="range" min={0} max={100} value={goalPct} aria-label={L("منزلق المعاينة", "Preview slider")}
                      onChange={(e) => setGoalPct(Number(e.target.value))} className="min-w-0 flex-1 accent-sky-400" />
                    <span className="text-[12.5px] font-black" dir="ltr">{goalPct}%</span>
                  </div>
                  <div className="mt-4 space-y-3">
                    <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("قيمة الهدف", "Goal target")}</span>
                      <input type="number" min={1} value={goalDraft.target} aria-label={L("قيمة الهدف", "Goal target")}
                        onChange={(e) => setGoalDraft({ ...goalDraft, target: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white" /></label>
                    <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("عنوان الهدف", "Goal title")}</span>
                      <input value={goalDraft.title} aria-label={L("عنوان الهدف", "Goal title")}
                        onChange={(e) => setGoalDraft({ ...goalDraft, title: e.target.value })}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white" /></label>
                    <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("الخط", "Font")}</span>
                      <TfSelect value={goalDraft.font} ariaLabel={L("الخط", "Font")} onChange={(v) => setGoalDraft({ ...goalDraft, font: v })} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={GOAL_FONTS.map((f) => [f, f] as [string, string])} /></label>
                    <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("حجم الخط", "Font size")}: {goalDraft.fontPct}%</span>
                      <input type="range" min={0} max={250} value={goalDraft.fontPct} aria-label={L("حجم الخط", "Font size")}
                        onChange={(e) => setGoalDraft({ ...goalDraft, fontPct: Number(e.target.value) })} className="w-full accent-sky-400" /></label>
                    {modalCard.id === "follow" && (
                      <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("طريقة العد", "Counting method")}</span>
                        <TfSelect value={goalDraft.counting} ariaLabel={L("طريقة العد", "Counting method")} onChange={(v) => setGoalDraft({ ...goalDraft, counting: v })} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["total", L("إجمالي متابعي القناة", "Total channel followers")], ["session", L("متابعو هذا البث", "This stream's followers")]] as [string, string][]} /></label>
                    )}
                    <details className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                      <summary className="cursor-pointer text-[13.5px] font-black">{L("متقدم", "Advanced")}</summary>
                      <div className="mt-3 space-y-3">
                        <div>
                          <p className="mb-2 text-[13px] font-bold text-zinc-300">{L("لون الهدف", "Goal color")}</p>
                          <div className="flex flex-wrap gap-2">
                            {COLORS.map((c) => (
                              <button key={c} type="button" aria-label={`${L("لون", "Color")} ${c}`} aria-pressed={goalDraft.color === c}
                                onClick={() => setGoalDraft({ ...goalDraft, color: c })}
                                className={`h-9 w-9 rounded-full border-2 ${goalDraft.color === c ? "border-white" : "border-transparent"}`} style={{ background: c }} />
                            ))}
                            <button type="button" onClick={() => setGoalDraft({ ...goalDraft, color: modalCard.color })}
                              className="h-9 rounded-full border border-white/20 px-3.5 text-[12px] font-black">{L("استعادة الألوان", "Restore colors")}</button>
                          </div>
                        </div>
                        <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("سرعة الحركة", "Animation speed")}: {goalDraft.speed}%</span>
                          <input type="range" min={0} max={100} value={goalDraft.speed} aria-label={L("سرعة الحركة", "Animation speed")}
                            onChange={(e) => setGoalDraft({ ...goalDraft, speed: Number(e.target.value) })} className="w-full accent-sky-400" /></label>
                        <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("قوة التوهج", "Glow strength")}: {goalDraft.glow}%</span>
                          <input type="range" min={0} max={100} value={goalDraft.glow} aria-label={L("قوة التوهج", "Glow strength")}
                            onChange={(e) => setGoalDraft({ ...goalDraft, glow: Number(e.target.value) })} className="w-full accent-sky-400" /></label>
                      </div>
                    </details>
                  </div>
                  <div className="mt-5 flex gap-2">
                    <button type="button" onClick={() => { setGoalDesign(modalCard.id, goalDraft); setGoalModal(null); setGoalDraft(null); }}
                      className="h-12 flex-[1.6] rounded-2xl bg-sky-400 text-[14px] font-black text-black">{L("استخدام هذا التصميم", "Use this design")}</button>
                    <button type="button" onClick={() => { setGoalModal(null); setGoalDraft(null); }}
                      className="h-12 flex-1 rounded-2xl border border-white/20 text-[14px] font-black">{L("إلغاء", "Cancel")}</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  };

  // ===== Leaderboards section (rebuilt) =====
  const LB_CARDS = [
    { id: "likes", ar: "تصنيف الإعجابات", en: "Likes ranking", color: "#FB7185", icon: "♥", wide: false },
    { id: "gifts", ar: "تصنيف الهدايا", en: "Gifts ranking", color: "#F59E0B", icon: "◆", wide: false },
    { id: "shares", ar: "تصنيف المشاركات", en: "Shares ranking", color: "#38BDF8", icon: "➤", wide: false },
    { id: "likes-gifts", ar: "اللايكات والهدايا", en: "Likes & gifts", color: "#A78BFA", icon: "✦", wide: false },
    { id: "top10", ar: "أفضل 10 داعمين", en: "Top 10 supporters", color: "#34D399", icon: "♛", wide: true },
  ];
  const LB_FONTS = ["IBM Plex Sans Arabic", "Cairo", "Tajawal", "Almarai", "Rubik", "Changa", "El Messiri", "Amiri", "Lemonada", "Readex Pro"];
  const LB_CLASSIC: [string, string][] = [
    [L("ذهبي", "Gold"), "#F59E0B"], [L("فضي", "Silver"), "#CBD5E1"], [L("برونزي", "Bronze"), "#D97706"],
    [L("أزرق", "Blue"), "#38BDF8"], [L("أخضر", "Green"), "#34D399"], [L("بنفسجي", "Purple"), "#A78BFA"], [L("وردي", "Pink"), "#F472B6"],
  ];
  type LbDesign = { frame: number; layout: string; showRank: boolean; anim: string; font: string; places: number; dir: string; color: string; speed: number; glow: number };
  const lbDesignOf = (card: typeof LB_CARDS[number]): LbDesign => {
    const base: LbDesign = { frame: 0, layout: "podium", showRank: true, anim: "fade", font: LB_FONTS[0]!, places: card.id === "top10" ? 10 : 3, dir: "rtl", color: card.color, speed: 50, glow: 50 };
    try { return { ...base, ...JSON.parse(listOf(`lb-${card.id}`)[0] ?? "{}") }; } catch { return base; }
  };
  const setLbDesign = (id: string, d: LbDesign) => setList(`lb-${id}`, [JSON.stringify(d)]);
  const [lbVibe, setLbVibe] = useState("all");
  const [lbModal, setLbModal] = useState<string | null>(null);
  const [lbDraft, setLbDraft] = useState<LbDesign | null>(null);
  const [lbSwap, setLbSwap] = useState(false);
  const [supCriterion, setSupCriterion] = useState("giftValue");
  const [supPeriod, setSupPeriod] = useState("all");
  const [supColor, setSupColor] = useState("#F59E0B");
  const [supName, setSupName] = useState("");
  const [supValue, setSupValue] = useState("");
  const [supLayout, setSupLayout] = useState("podium");
  const [supLoaded, setSupLoaded] = useState(false);
  useEffect(() => {
    if (supLoaded || !data.toolTexts) return;
    try { const v = JSON.parse(listOf("lb-sup-settings")[0] ?? "{}");
      if (v.criterion) setSupCriterion(v.criterion);
      if (v.period) setSupPeriod(v.period);
      if (v.color) setSupColor(v.color);
      if (v.layout) setSupLayout(v.layout);
    } catch { /* defaults */ }
    setSupLoaded(true);
  }, [data.toolTexts, supLoaded]);
  useEffect(() => {
    const t = window.setInterval(() => setLbSwap((v) => !v), 7000);
    return () => window.clearInterval(t);
  }, []);
  const lbPodium = (card: typeof LB_CARDS[number], d: LbDesign, demo = true) => {
    const names = demo ? ["Test User", "Test User", "Test User"] : ["—", "—", "—"];
    const scores = [6250, 5000, 3750];
    const order = [1, 0, 2];
    const frameStyles = Array.from({ length: 36 }, (_, i) => ({
      borderRadius: [999, 18, 6, 999, 24, 999, 30, 12, 999, 20, 8, 999][i % 12],
      border: `${3 + (i % 3)}px ${i % 4 === 2 ? "double" : i % 4 === 3 ? "dashed" : "solid"} ${d.color}`,
      transform: i % 6 === 4 ? "rotate(45deg)" : undefined,
      outline: i % 3 === 2 ? `2px solid ${d.color}55` : undefined, outlineOffset: 3,
    }));
    const animCls = d.anim === "slide" ? "lb-slide" : d.anim === "zoom" ? "lb-zoom" : d.anim === "bounce" ? "lb-bounce" : d.anim === "fade" ? "lb-fade" : "";
    const ornament = (big: boolean) => {
      const kind = d.frame % 6;
      const c = d.color;
      const wing = (flip: boolean) => (
        <svg aria-hidden="true" viewBox="0 0 40 24" className="absolute top-1/2 -translate-y-1/2" width={big ? 44 : 32} height={big ? 27 : 20}
          style={{ [flip ? "right" : "left"]: big ? -34 : -24, transform: `translateY(-50%) scaleX(${flip ? -1 : 1})`, filter: `drop-shadow(0 0 6px ${c})` } as React.CSSProperties}>
          <path d="M38 12 C26 2 12 0 2 4 C10 7 14 10 16 13 C10 12 5 13 1 16 C12 20 28 20 38 15 Z" fill={c} opacity="0.9" />
          <path d="M36 13 C27 7 17 5 9 7 C16 9 20 11 22 13 C17 12 12 13 8 15 C18 17 29 17 36 15 Z" fill="#fff" opacity="0.55" />
        </svg>
      );
      const glyph = (path: string, style: React.CSSProperties, size = 18) => (
        <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} className="absolute" style={{ ...style, filter: `drop-shadow(0 0 5px ${c})` }}>
          <path d={path} fill={c} />
        </svg>
      );
      const star = "M12 1l2.7 6.9L22 9l-5.4 4.8L18.2 21 12 17.3 5.8 21l1.6-7.2L2 9l7.3-1.1Z";
      const heart = "M12 21C6 16.5 2.5 13 2.5 8.8 2.5 5.6 5 3.5 7.7 3.5c1.7 0 3.3.9 4.3 2.3 1-1.4 2.6-2.3 4.3-2.3 2.7 0 5.2 2.1 5.2 5.3C21.5 13 18 16.5 12 21Z";
      const flame = "M12 1c1 4-3 6-3 10a5 5 0 0 0 10 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C15.5 5.5 14 2.5 12 1Zm0 20a3.5 3.5 0 0 1-3.5-3.5C8.5 14 11 12.5 12 10c1 2.5 3.5 4 3.5 7.5A3.5 3.5 0 0 1 12 21Z";
      const gem = "M6 3h12l4 6-10 12L2 9Z";
      const crown = "M3 18h18l-1.5-9L14 13l-2-7-2 7-5.5-4Z";
      return (
        <>
          {(kind === 0 || kind === 5) && <>{wing(false)}{wing(true)}</>}
          {(kind === 0 || big) && glyph(crown, { top: big ? -26 : -20, left: "50%", transform: "translateX(-50%)" }, big ? 34 : 26)}
          {kind === 1 && <>{glyph(star, { top: -8, left: -10 })}{glyph(star, { top: -8, right: -10 })}{glyph(star, { bottom: -6, left: "50%", transform: "translateX(-50%)" }, 14)}</>}
          {kind === 2 && <>{glyph(heart, { top: -8, left: -10 })}{glyph(heart, { top: -8, right: -10 })}{glyph(heart, { bottom: -6, left: "50%", transform: "translateX(-50%)" }, 14)}</>}
          {kind === 3 && <>{glyph(flame, { top: -10, left: -8 }, 20)}{glyph(flame, { top: -10, right: -8 }, 20)}</>}
          {kind === 4 && <>{glyph(gem, { top: -9, left: -9 })}{glyph(gem, { top: -9, right: -9 })}{glyph(gem, { bottom: -7, left: "50%", transform: "translateX(-50%)" }, 15)}</>}
          {kind === 5 && <>{glyph(star, { top: -10, left: "50%", transform: "translateX(-50%)" }, 20)}</>}
        </>
      );
    };
    const person = (rank: number) => {
      const big = rank === 0;
      const medal = rank === 0 ? "linear-gradient(145deg,#FDE68A,#F59E0B)" : rank === 1 ? "linear-gradient(145deg,#F1F5F9,#94A3B8)" : "linear-gradient(145deg,#FDBA74,#B45309)";
      const frame = d.frame >= 36 ? (() => {
        const uf = USER_FRAMES[(d.frame - 36) % USER_FRAMES.length]!;
        const w = big ? "min(157px, 27vw)" : "min(132px, 22.5vw)";
        return (
          <span className="relative block shrink-0" style={{ width: w, aspectRatio: String(uf.ratio), filter: `drop-shadow(0 0 ${d.glow / 2.2}px ${d.color}88)` }}>
            <span className="absolute flex items-center justify-center rounded-full bg-gradient-to-br from-white/25 to-white/8 font-black text-white"
              style={{ width: `${uf.d}%`, aspectRatio: "1", left: `${uf.cx}%`, top: `${uf.cy}%`, transform: "translate(-50%, -50%)", fontSize: big ? 28 : 20 }}>
              T
            </span>
            <img src={uf.src} alt={L(uf.ar, uf.en)} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
            {d.showRank && <span className="absolute -bottom-1 left-1/2 z-10 flex -translate-x-1/2 items-center justify-center rounded-full font-black text-black ring-2 ring-black/50"
              style={{ width: 27, height: 27, fontSize: 13, background: medal, boxShadow: "0 8px 20px rgba(0,0,0,.5)" }}>{rank + 1}</span>}
          </span>
        );
      })() : (
        <span className="relative flex shrink-0 items-center justify-center bg-white/12 font-black text-white"
          style={{ width: big ? "min(157px, 27vw)" : "min(132px, 22.5vw)", height: big ? "min(157px, 27vw)" : "min(132px, 22.5vw)", fontSize: big ? 34 : 28, boxShadow: `0 0 ${d.glow / 1.4}px ${d.color}99, inset 0 0 18px ${d.color}44`, ...frameStyles[d.frame % frameStyles.length] }}>
          {ornament(big)}
          <span style={d.frame % 6 === 4 ? { transform: "rotate(-45deg)" } : undefined}>T</span>
          {d.showRank && <span className="absolute -bottom-2 z-10 flex items-center justify-center rounded-full font-black text-black ring-2 ring-black/50"
            style={{ width: 27, height: 27, fontSize: 13, background: medal, boxShadow: "0 8px 20px rgba(0,0,0,.5)" }}>{rank + 1}</span>}
        </span>
      );
      return (
        <div key={rank} className={`flex flex-col items-center ${animCls}`} style={{ animationDelay: `${rank * (0.35 - d.speed / 400)}s`, fontFamily: d.font }}>
          {frame}
          <div className="tf-lb-bar mt-3 flex flex-col items-center justify-center gap-0.5"
            style={{ width: big ? "min(146px, 25vw)" : "min(138px, 23.6vw)", aspectRatio: "2.1", borderRadius: 18,
              background: `linear-gradient(180deg, ${d.color}, ${d.color}99 55%, rgba(0,0,0,.55))`,
              border: `1px solid ${d.color}`, boxShadow: `0 16px 38px rgba(0,0,0,.5), 0 0 ${d.glow / 1.6}px ${d.color}77, inset 0 1px 0 rgba(255,255,255,.45)` }}>
            <span className="max-w-full truncate font-black text-white" style={{ fontSize: big ? 15 : 14, textShadow: "0 2px 10px rgba(0,0,0,.55)" }}>{names[rank]}</span>
            <span className="flex shrink-0 items-center gap-1.5 font-black text-white" dir="ltr" style={{ fontSize: big ? 14 : 13, textShadow: "0 2px 10px rgba(0,0,0,.55)" }}>
              <svg viewBox="0 0 24 24" width={big ? 16 : 14} height={big ? 16 : 14} aria-hidden="true" style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,.5))" }}>
                <path d="M12 21C6 16.5 2.5 13 2.5 8.8 2.5 5.6 5 3.5 7.7 3.5c1.7 0 3.3.9 4.3 2.3 1-1.4 2.6-2.3 4.3-2.3 2.7 0 5.2 2.1 5.2 5.3C21.5 13 18 16.5 12 21Z" fill="#fff" />
              </svg>
              {scores[rank]?.toLocaleString("en-US")}
            </span>
          </div>
        </div>
      );
    };
    return (
      <div dir={d.dir === "rtl" ? "rtl" : "ltr"}>
        <div dir="ltr" className="flex items-end justify-center gap-[13px] px-2 pt-8">
          {order.map(person)}
        </div>
        {d.places > 3 && (
          <div className="mt-4 space-y-1.5">
            {Array.from({ length: d.places - 3 }, (_, i) => i + 4).map((rank) => (
              <div key={rank} className="flex items-center gap-2.5 rounded-xl bg-white/[0.05] px-3 py-1.5 text-[12.5px]" style={{ fontFamily: d.font }}>
                {d.showRank && <span className="font-black" style={{ color: d.color }}>{rank}</span>}
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/12 text-[11px] font-black">T</span>
                <span className="font-bold text-white">Test User</span>
                <span className="ms-auto font-black" dir="ltr" style={{ color: d.color }}>{card.icon} {Math.max(0, 3750 - (rank - 3) * 450)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const leaderboardsPage = () => {
    const supporters = listOf("lb-supporters").map((x) => { try { return JSON.parse(x) as { name: string; value: number }; } catch { return null; } })
      .filter((x): x is { name: string; value: number } => !!x).sort((a, b) => b.value - a.value);
    const modalCard = LB_CARDS.find((c) => c.id === lbModal);
    return (
      <main className="card-in space-y-4 pt-1">
        <section className="rounded-[28px] border border-white/10 p-6" aria-label={L("لوحات الصدارة", "Leaderboards")}>
          <div className="flex flex-wrap items-center gap-4">
            <PageIcon id="leaderboards" size={56} />
            <div className="min-w-[220px] flex-1">
              <h1 className="text-[28px] font-black italic tracking-tight sm:text-[34px]">{L("لوحات الصدارة", "Leaderboards")}</h1>
              <p className="mt-1 text-[14px] text-zinc-400">{L("منصات تتويج حية لأوائل بثك — كل التصاميم مفتوحة مجاناً.", "Live podiums for your stream's top — every design free.")}</p>
            </div>
            <span className="rounded-full bg-amber-400/20 px-3 py-1.5 text-[11.5px] font-black text-amber-300">{L("مجاني", "Free")}</span>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label={L("طابع التصميم", "Design vibe")}>
            <span className="text-[13px] font-black text-zinc-300">{L("طابع التصميم", "Design vibe")}:</span>
            {([["all", L("الكل", "All")], ["youth", L("شبابي", "Youthful")], ["feminine", L("أنثوي", "Feminine")]] as [string, string][]).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setLbVibe(k)} aria-pressed={lbVibe === k}
                className={`rounded-full px-4 py-2 text-[12.5px] font-black ${lbVibe === k ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{label}</button>
            ))}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          {LB_CARDS.map((card) => {
            const d = lbDesignOf(card);
            const shownCard = card.id === "likes-gifts" && lbSwap ? { ...card, ar: "تصنيف الهدايا", en: "Gifts ranking", icon: "◆" } : card;
            return (
              <section key={card.id} className={`rounded-[26px] border border-white/10 p-5 ${card.wide ? "lg:col-span-2" : ""}`} aria-label={L(card.ar, card.en)}>
                <h2 className="text-center text-[19px] font-black italic">{L(shownCard.ar, shownCard.en)}</h2>
                {card.id === "likes-gifts" && <p className="mt-1 text-center text-[12px] text-zinc-400">{L("تتناوب اللايكات والهدايا كل 7 ثوانٍ", "Likes and gifts alternate every 7 seconds")}</p>}
                <div className="relative mt-4 rounded-2xl px-3 py-5"
                  style={{ background: "repeating-conic-gradient(#1a1a1e 0% 25%,#121215 0% 50%)", backgroundSize: "24px 24px" }}>
                  {lbPodium(shownCard, d)}
                  <button type="button" aria-label={L("التصميم السابق", "Previous design")}
                    onClick={() => setLbDesign(card.id, { ...d, frame: (d.frame + 40) % 41 })}
                    className="absolute start-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-[18px] font-black">‹</button>
                  <button type="button" aria-label={L("التصميم التالي", "Next design")}
                    onClick={() => setLbDesign(card.id, { ...d, frame: (d.frame + 1) % 41 })}
                    className="absolute end-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-[18px] font-black">›</button>
                </div>
                {linkRow(`leaderboards-${card.id}`)}
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => setLbDesign(card.id, { frame: 0, layout: "podium", showRank: true, anim: "fade", font: LB_FONTS[0]!, places: card.id === "top10" ? 10 : 3, dir: "rtl", color: card.color, speed: 50, glow: 50 })}
                    className="h-10 flex-1 rounded-xl border border-white/15 text-[12.5px] font-black">{L("إعادة تعيين", "Reset")}</button>
                  <button type="button" onClick={() => { setLbModal(card.id); setLbDraft(d); }}
                    className="h-10 flex-[1.4] rounded-xl bg-sky-400 text-[12.5px] font-black text-black">⚙ {L("الإعدادات", "Settings")}</button>
                </div>
              </section>
            );
          })}
        </div>

        <section className="rounded-[26px] border border-white/10 p-5" aria-label={L("تصنيف الداعمين", "Supporters ranking")}>
          <h2 className="text-[20px] font-black italic">{L("تصنيف الداعمين", "Supporters ranking")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("المعيار", "Criterion")}</span>
              <TfSelect value={supCriterion} ariaLabel={L("المعيار", "Criterion")} onChange={(v) => setSupCriterion(v)} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["giftValue", L("قيمة الهدايا", "Gift value")], ["giftCount", L("عدد الهدايا", "Gift count")], ["likes", L("الإعجابات", "Likes")], ["shares", L("المشاركات", "Shares")], ["comments", L("التعليقات", "Comments")]] as [string, string][]} /></label>
            <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("الفترة", "Period")}</span>
              <TfSelect value={supPeriod} ariaLabel={L("الفترة", "Period")} onChange={(v) => setSupPeriod(v)} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["all", L("منذ البداية", "All time")], ["week", L("أسبوع", "Week")], ["month", L("شهر", "Month")]] as [string, string][]} /></label>
          </div>
          <label className="mt-3 block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("وضع العرض", "Display mode")}</span>
            <TfSelect value={supLayout} ariaLabel={L("وضع عرض الداعمين", "Supporters display mode")} onChange={(v) => setSupLayout(v)} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["podium", L("أفقي — منصة تتويج", "Horizontal — podium")], ["side", L("عمودي — الاسم بجانب الصورة", "Vertical — name beside photo")], ["below", L("عمودي — الاسم تحت الصورة", "Vertical — name below photo")]] as [string, string][]} /></label>
          <p className="mt-4 text-[13px] font-bold text-zinc-300">{L("تصاميم كلاسيكية", "Classic designs")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {LB_CLASSIC.map(([label, c]) => (
              <button key={c} type="button" onClick={() => setSupColor(c)} aria-pressed={supColor === c}
                className={`rounded-full px-4 py-2 text-[12.5px] font-black ${supColor === c ? "text-black" : "text-white"}`}
                style={{ background: supColor === c ? c : `${c}33`, border: `1px solid ${c}` }}>{label}</button>
            ))}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_140px_auto]">
            <input value={supName} onChange={(e) => setSupName(e.target.value)} aria-label={L("اسم الداعم", "Supporter name")}
              placeholder={L("اسم الداعم", "Supporter name")} className="rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white" />
            <input value={supValue} onChange={(e) => setSupValue(e.target.value)} type="number" min={0} aria-label={L("القيمة", "Value")}
              placeholder={L("القيمة", "Value")} className="rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white" />
            <button type="button" onClick={() => {
              if (!supName.trim()) return;
              setList("lb-supporters", [...listOf("lb-supporters"), JSON.stringify({ name: supName.trim(), value: Math.max(0, Number(supValue) || 0) })]);
              setSupName(""); setSupValue("");
            }} className="h-11 rounded-xl bg-sky-400 px-5 text-[13px] font-black text-black">{L("إضافة داعم", "Add supporter")}</button>
          </div>
          <div className={`mt-4 ${supLayout === "podium" ? "grid gap-2 sm:grid-cols-3" : "space-y-1.5"}`}>
            {supporters.length === 0 && <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-center text-[13.5px] text-zinc-400">{L("لسا ما في داعمين — أضف أول داعم يدوياً أو اربط قناتك.", "No supporters yet — add one manually or connect your channel.")}</p>}
            {supporters.map((s, i) => (
              <div key={`${s.name}-${i}`} className="flex items-center gap-2.5 rounded-xl bg-white/[0.05] px-3 py-2 text-[13.5px]">
                <span className="font-black" style={{ color: supColor }}>{i + 1}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/12 text-[12px] font-black">{s.name.slice(0, 1)}</span>
                <span className="font-bold text-white">{s.name}</span>
                <span className="ms-auto font-black" dir="ltr" style={{ color: supColor }}>{s.value}</span>
                <button type="button" aria-label={`${L("حذف", "Delete")} ${s.name}`}
                  onClick={() => setList("lb-supporters", listOf("lb-supporters").filter((_, j) => j !== listOf("lb-supporters").findIndex((x) => { try { const v = JSON.parse(x); return v.name === s.name && v.value === s.value; } catch { return false; } })))}
                  className="rounded-lg bg-red-500/15 px-2.5 py-1 text-[11.5px] font-black text-red-300">{L("حذف", "Delete")}</button>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setList("lb-sup-settings", [JSON.stringify({ criterion: supCriterion, period: supPeriod, color: supColor, layout: supLayout })])}
              className="h-11 flex-1 rounded-xl bg-sky-400 text-[13px] font-black text-black">{L("حفظ التغييرات", "Save changes")}</button>
            <button type="button" onClick={() => { try { const v = JSON.parse(listOf("lb-sup-settings")[0] ?? "{}"); setSupCriterion(v.criterion ?? "giftValue"); setSupPeriod(v.period ?? "all"); setSupColor(v.color ?? "#F59E0B"); setSupLayout(v.layout ?? "podium"); } catch { /* keep */ } }}
              className="h-11 flex-1 rounded-xl border border-white/20 text-[13px] font-black">{L("إلغاء", "Cancel")}</button>
          </div>
          {linkRow("leaderboards-supporters")}
        </section>

        {modalCard && lbDraft && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={L("إعدادات لوحة الصدارة", "Leaderboard settings")}>
            <div className="card-in max-h-[92dvh] w-full max-w-[880px] overflow-y-auto rounded-[28px] border border-sky-400/30 bg-[#0a1122] p-5 shadow-2xl">
              <div className="flex items-center gap-3">
                <h2 className="flex-1 text-[20px] font-black italic">⚙ {L(modalCard.ar, modalCard.en)}</h2>
                <button type="button" aria-label={L("إغلاق", "Close")} onClick={() => { setLbModal(null); setLbDraft(null); }}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 font-black">✕</button>
              </div>
              <div className="mt-4 grid gap-5 lg:grid-cols-2">
                <div>
                  <div className="rounded-2xl px-3 py-5" style={{ background: "repeating-conic-gradient(#1a1a1e 0% 25%,#121215 0% 50%)", backgroundSize: "24px 24px" }}>
                    {lbPodium(modalCard, lbDraft)}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={L("طابع التصميم", "Design vibe")}>
                    {([["all", L("الكل", "All")], ["youth", L("شبابي", "Youthful")], ["feminine", L("أنثوي", "Feminine")]] as [string, string][]).map(([k, label]) => (
                      <button key={k} type="button" onClick={() => setLbVibe(k)} aria-pressed={lbVibe === k}
                        className={`rounded-full px-4 py-2 text-[12.5px] font-black ${lbVibe === k ? "bg-sky-400 text-black" : "bg-white/10 text-white"}`}>{label}</button>
                    ))}
                  </div>
                  <h3 className="mt-4 text-[14px] font-black text-zinc-300">{L("مكتبة الإطارات", "Frame library")} (41)</h3>
                  {([[L("إطارات دائرية", "Round frames"), 0], [L("إطارات مربعة", "Square frames"), 12], [L("إطارات ماسية وملكية", "Diamond & royal frames"), 24]] as [string, number][]).map(([glabel, base]) => (
                    <div key={glabel}>
                      <p className="mb-1.5 mt-3 text-[12.5px] font-black text-sky-300">{glabel}</p>
                      <div className="grid grid-cols-4 gap-2">
                        {Array.from({ length: 12 }, (_, i) => base + i).filter((f) => lbVibe === "all" || (lbVibe === "feminine" ? f % 2 === 0 : f % 2 === 1)).map((f) => (
                          <button key={f} type="button" aria-label={`${L("إطار", "Frame")} ${f + 1}`} aria-pressed={lbDraft.frame === f}
                            onClick={() => setLbDraft({ ...lbDraft, frame: f })}
                            className={`flex items-center justify-center rounded-2xl border py-3 ${lbDraft.frame === f ? "border-sky-400 bg-sky-400/15" : "border-white/10 bg-white/[0.03]"}`}>
                            <span className="flex h-12 w-12 items-center justify-center bg-white/12 font-black"
                              style={{ borderRadius: [999, 18, 6, 999, 24, 999, 30, 12, 999, 20, 8, 999][f % 12], border: `${3 + (f % 3)}px ${f % 4 === 2 ? "double" : f % 4 === 3 ? "dashed" : "solid"} ${lbDraft.color}`, transform: f % 6 === 4 ? "rotate(45deg)" : undefined, boxShadow: `0 0 ${lbDraft.glow / 2}px ${lbDraft.color}88` }}>
                              <span style={f % 6 === 4 ? { transform: "rotate(-45deg)" } : undefined}>T</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <p className="mb-1.5 mt-3 text-[12.5px] font-black text-amber-300">{L("إطاراتي الأسطورية", "My legendary frames")}</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {USER_FRAMES.map((uf, i) => (
                      <button key={uf.en} type="button" aria-label={L(uf.ar, uf.en)} aria-pressed={lbDraft.frame === 36 + i}
                        onClick={() => setLbDraft({ ...lbDraft, frame: 36 + i })}
                        className={`flex flex-col items-center justify-center rounded-2xl border px-1 py-2 ${lbDraft.frame === 36 + i ? "border-amber-300 bg-amber-400/15" : "border-white/10 bg-white/[0.03]"}`}>
                        <span className="relative block h-16 w-16">
                          <span className="absolute flex items-center justify-center rounded-full bg-white/15 text-[13px] font-black text-white"
                            style={{ width: `${uf.d}%`, aspectRatio: "1", left: `${uf.cx}%`, top: `${uf.cy}%`, transform: "translate(-50%, -50%)" }}>T</span>
                          <img src={uf.src} alt="" className="absolute inset-0 h-full w-full object-contain" draggable={false} />
                        </span>
                        <span className="mt-1 text-center text-[10.5px] font-black leading-tight text-zinc-200">{L(uf.ar, uf.en)}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("وضع العرض", "Display mode")}</span>
                    <TfSelect value={lbDraft.layout} ariaLabel={L("وضع العرض", "Display mode")} onChange={(v) => setLbDraft({ ...lbDraft, layout: v })} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["podium", L("أفقي — منصة تتويج", "Horizontal — podium")], ["side", L("عمودي — الاسم بجانب الصورة", "Vertical — name beside photo")], ["below", L("عمودي — الاسم تحت الصورة", "Vertical — name below photo")]] as [string, string][]} /></label>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                    <span className="text-[13.5px] font-bold">{L("لوحة الرقم", "Rank badge")}</span>
                    <Toggle label={L("لوحة الرقم", "Rank badge")} on={lbDraft.showRank} onChange={(v) => setLbDraft({ ...lbDraft, showRank: v })} />
                  </div>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("حركة الدخول", "Entry animation")}</span>
                    <TfSelect value={lbDraft.anim} ariaLabel={L("حركة الدخول", "Entry animation")} onChange={(v) => setLbDraft({ ...lbDraft, anim: v })} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["fade", L("تدريجي", "Fade")], ["slide", L("انزلاق", "Slide")], ["zoom", L("تكبير", "Zoom")], ["bounce", L("ارتداد", "Bounce")], ["none", L("بدون", "None")]] as [string, string][]} /></label>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("الخط", "Font")}</span>
                    <TfSelect value={lbDraft.font} ariaLabel={L("الخط", "Font")} onChange={(v) => setLbDraft({ ...lbDraft, font: v })} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={LB_FONTS.map((f) => [f, f] as [string, string])} /></label>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("عدد المراكز", "Places")}: {lbDraft.places}</span>
                    <input type="range" min={3} max={10} value={lbDraft.places} aria-label={L("عدد المراكز", "Places")}
                      onChange={(e) => setLbDraft({ ...lbDraft, places: Number(e.target.value) })} className="w-full accent-sky-400" /></label>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("الاتجاه", "Direction")}</span>
                    <TfSelect value={lbDraft.dir} ariaLabel={L("الاتجاه", "Direction")} onChange={(v) => setLbDraft({ ...lbDraft, dir: v })} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["rtl", L("يمين ← يسار", "Right to left")], ["ltr", L("يسار → يمين", "Left to right")]] as [string, string][]} /></label>
                  <details className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                    <summary className="cursor-pointer text-[13.5px] font-black">{L("متقدم", "Advanced")}</summary>
                    <div className="mt-3 space-y-3">
                      <div>
                        <p className="mb-2 text-[13px] font-bold text-zinc-300">{L("اللون", "Color")}</p>
                        <div className="flex flex-wrap gap-2">
                          {COLORS.map((c) => (
                            <button key={c} type="button" aria-label={`${L("لون", "Color")} ${c}`} aria-pressed={lbDraft.color === c}
                              onClick={() => setLbDraft({ ...lbDraft, color: c })}
                              className={`h-9 w-9 rounded-full border-2 ${lbDraft.color === c ? "border-white" : "border-transparent"}`} style={{ background: c }} />
                          ))}
                          <button type="button" onClick={() => setLbDraft({ ...lbDraft, color: modalCard.color })}
                            className="h-9 rounded-full border border-white/20 px-3.5 text-[12px] font-black">{L("استعادة الألوان", "Restore colors")}</button>
                        </div>
                      </div>
                      <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("سرعة الحركة", "Animation speed")}: {lbDraft.speed}%</span>
                        <input type="range" min={0} max={100} value={lbDraft.speed} aria-label={L("سرعة الحركة", "Animation speed")}
                          onChange={(e) => setLbDraft({ ...lbDraft, speed: Number(e.target.value) })} className="w-full accent-sky-400" /></label>
                      <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("توهج الإطار", "Frame glow")}: {lbDraft.glow}%</span>
                        <input type="range" min={0} max={100} value={lbDraft.glow} aria-label={L("توهج الإطار", "Frame glow")}
                          onChange={(e) => setLbDraft({ ...lbDraft, glow: Number(e.target.value) })} className="w-full accent-sky-400" /></label>
                    </div>
                  </details>
                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={() => { setLbDesign(modalCard.id, lbDraft); setLbModal(null); setLbDraft(null); }}
                      className="h-12 flex-[1.6] rounded-2xl bg-sky-400 text-[14px] font-black text-black">{L("حفظ", "Save")}</button>
                    <button type="button" onClick={() => { setLbModal(null); setLbDraft(null); }}
                      className="h-12 flex-1 rounded-2xl border border-white/20 text-[14px] font-black">{L("إلغاء", "Cancel")}</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  };

  const isLinked = (platform: "tiktok" | "kick") => {
    const saved = data.toolTexts?.[`conn:${platform}`];
    if (saved !== undefined) return saved === "1";
    return Boolean((platform === "tiktok" ? data.tiktokUsername : data.kickUsername).trim());
  };
  const disconnect = (platform: "tiktok" | "kick") => {
    setConnError("");
    setConn((prev) => ({ ...prev, [platform]: undefined, ...(platform === "kick" ? { kickLive: false, kickInfo: undefined } : {}) }));
    patch({ ...data, toolTexts: { ...(data.toolTexts ?? {}), [`conn:${platform}`]: "0" } });
  };
  const checkConn = async (platform: "tiktok" | "kick" | "both") => {
    const tt = data.tiktokUsername.trim().replace(/^@/, "");
    const kk = data.kickUsername.trim().replace(/^@/, "");
    if (platform === "tiktok" && !tt) { setConnError(L("اكتب اسم مستخدم TikTok أولاً", "Enter your TikTok username first")); return; }
    if (platform === "kick" && !kk) { setConnError(L("اكتب اسم مستخدم Kick أولاً", "Enter your Kick username first")); return; }
    setConnError("");
    setConnecting(platform);
    try {
      const r = await api.checkChannels({
        sessionToken: session.token,
        tiktokUsername: platform === "kick" || (platform === "both" && !isLinked("tiktok")) ? "" : tt,
        kickUsername: platform === "tiktok" || (platform === "both" && !isLinked("kick")) ? "" : kk,
      });
      setConn((prev) => ({
        ...prev,
        ...(r.tiktok ? { tiktok: r.tiktok.status } : {}),
        ...(r.kick ? { kick: r.kick.status, kickLive: r.kick.live,
          kickInfo: { username: r.kick.username, followers: r.kick.followers, viewers: r.kick.viewers,
            title: r.kick.title, verified: r.kick.verified, category: r.kick.category, startedAt: r.kick.startedAt } } : {}),
      }));
      if (r.kick) setKickCheckedAt(Date.now());
      if (platform !== "both") {
        const ok = platform === "tiktok" ? r.tiktok?.status === "ok" : r.kick?.status === "ok";
        patch({ ...data, tiktokUsername: tt, kickUsername: kk,
          toolTexts: { ...(data.toolTexts ?? {}), [`conn:${platform}`]: ok ? "1" : "0" } });
      }
    } catch {
      setConn((prev) => ({ ...prev, ...(platform !== "kick" ? { tiktok: "error" } : {}), ...(platform !== "tiktok" ? { kick: "error" } : {}) }));
    } finally { setConnecting(""); }
  };
  useEffect(() => {
    if (!settingsQ.data || connChecked.current) return;
    connChecked.current = true;
    if (isLinked("tiktok") || isLinked("kick")) void checkConn("both");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsQ.data]);
  const refreshKick = async () => {
    const kk = data.kickUsername.trim().replace(/^@/, "");
    if (!kk) return;
    try {
      const r = await api.checkChannels({ sessionToken: session.token, tiktokUsername: "", kickUsername: kk });
      if (r.kick) {
        setConn((prev) => ({ ...prev, kick: r.kick!.status, kickLive: r.kick!.live,
          kickInfo: { username: r.kick!.username, followers: r.kick!.followers, viewers: r.kick!.viewers,
            title: r.kick!.title, verified: r.kick!.verified, category: r.kick!.category, startedAt: r.kick!.startedAt } }));
        setKickCheckedAt(Date.now());
      }
    } catch { /* keep last known state */ }
  };
  const [viewerSamples, setViewerSamples] = useState<{ at: number; viewers: number }[]>([]);
  const [viewerSearch, setViewerSearch] = useState("");
  const [viewerFilter, setViewerFilter] = useState("all");
  const [viewerPlatform, setViewerPlatform] = useState("all");
  const [viewerEntryPlatform, setViewerEntryPlatform] = useState("kick");
  const [roomTab, setRoomTab] = useState("all");
  const [chatSearch, setChatSearch] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [chatPlatform, setChatPlatform] = useState("kick");
  const [noteDraft, setNoteDraft] = useState("");
  const [notePriority, setNotePriority] = useState("normal");
  const [testTaps, setTestTaps] = useState(0);
  const [heartBurst, setHeartBurst] = useState(0);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [treasureOpen, setTreasureOpen] = useState(false);
  const [alertToast, setAlertToast] = useState("");
  const [alertCopied, setAlertCopied] = useState(false);
  const [smartDraft, setSmartDraft] = useState("");
  const [smartEvery, setSmartEvery] = useState(15);
  const [smartPlatform, setSmartPlatform] = useState("kick");
  const [songQuery, setSongQuery] = useState("");
  const [songBy, setSongBy] = useState("");
  const [songPlatform, setSongPlatform] = useState("tiktok");
  const [songMsg, setSongMsg] = useState("");
  const [songPlaying, setSongPlaying] = useState(true);
  const [songBlockDraft, setSongBlockDraft] = useState("");
  const ytRef = useRef<HTMLIFrameElement | null>(null);
  const [songResults, setSongResults] = useState<{ videoId: string; title: string }[]>([]);
  const [songRole, setSongRole] = useState("everyone");
  const [ttsTest, setTtsTest] = useState("");
  const [ttsName, setTtsName] = useState("");
  const [ttsPlatform, setTtsPlatform] = useState("tiktok");
  const [ttsRole, setTtsRole] = useState("everyone");
  const [ttsMsg, setTtsMsg] = useState("");
  const [ttsVoiceQuery, setTtsVoiceQuery] = useState("");
  const [ttsLangFilter, setTtsLangFilter] = useState("all");
  const [ttsGenderFilter, setTtsGenderFilter] = useState("all");
  const [ttsTierFilter, setTtsTierFilter] = useState("all");
  const [ttsWordDraft, setTtsWordDraft] = useState("");
  const [ttsUserDraft, setTtsUserDraft] = useState("");
  const ttsCooldownRef = useRef<Record<string, number>>({});
  const ttsQueueRef = useRef<{ id: number; text: string; by: string; platform: string }[]>([]);
  const [ttsDeviceVoices, setTtsDeviceVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const load = () => { try { setTtsDeviceVoices(speechSynthesis.getVoices()); } catch { /* no speech */ } };
    load();
    try { speechSynthesis.addEventListener("voiceschanged", load); } catch { /* noop */ }
    const t = window.setTimeout(load, 600);
    return () => { window.clearTimeout(t); try { speechSynthesis.removeEventListener("voiceschanged", load); } catch { /* noop */ } };
  }, []);
  const prevKickLiveRef = useRef<boolean | null>(null);
  const smartFiredRef = useRef<Record<number, number>>({});
  const [summaryResetArm, setSummaryResetArm] = useState(false);
  const thanksCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [roomStartedAt, setRoomStartedAt] = useState(0);
  const [roomNow, setRoomNow] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const roomStartRef = useRef(0);
  useEffect(() => {
    if (page !== "live-room") {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraOn(false);
      return;
    }
    if (!roomStartRef.current) roomStartRef.current = Date.now();
    setRoomStartedAt(roomStartRef.current);
    setRoomNow(Date.now());
    let raf = 0;
    let last = Date.now();
    const tick = () => {
      const now = Date.now();
      if (now - last >= 1000) { last = now; setRoomNow(now); }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    const t = window.setInterval(() => setRoomNow(Date.now()), 1000);
    return () => { window.cancelAnimationFrame(raf); window.clearInterval(t); };
  }, [page]);
  const [viewerSort, setViewerSort] = useState("newest");
  const [viewerDraft, setViewerDraft] = useState("");
  const [viewerTag, setViewerTag] = useState("viewer");
  useEffect(() => {
    if (page !== "live-viewers" || !conn.kickLive || typeof conn.kickInfo?.viewers !== "number" || !kickCheckedAt) return;
    setViewerSamples((prev) => prev.some((s) => s.at === kickCheckedAt)
      ? prev : [...prev.slice(-119), { at: kickCheckedAt, viewers: conn.kickInfo!.viewers! }]);
  }, [page, kickCheckedAt, conn.kickLive, conn.kickInfo?.viewers]);
  // Thank-you image (9:16) drawn on canvas with our own gradient backgrounds.
  useEffect(() => {
    if (page !== "live-summaries") return;
    const canvas = thanksCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    type Cfg = { bg: number; msg: string; showSupporters: boolean; showLikes: boolean;
      showShares: boolean; topN: number; showViews: boolean; hideCoins: boolean };
    let cfg: Cfg = { bg: 0, msg: "", showSupporters: true, showLikes: true, showShares: true, topN: 5, showViews: true, hideCoins: false };
    try { cfg = { ...cfg, ...JSON.parse(listOf("summary-settings")[0] ?? "{}") }; } catch { /* defaults */ }
    const palettes: [string, string, string][] = [
      ["#7c3aed", "#db2777", "#f59e0b"],
      ["#0ea5e9", "#6366f1", "#22d3ee"],
      ["#059669", "#84cc16", "#facc15"],
      ["#f59e0b", "#ef4444", "#ec4899"],
    ];
    const [c1, c2, c3] = palettes[cfg.bg % palettes.length] ?? palettes[0]!;
    const W = 540, H = 960;
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, c1); grad.addColorStop(0.55, "#0b0b1e"); grad.addColorStop(1, c2);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    // Decorative glowing orbs + stars (our own artwork).
    const orb = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    orb(90, 130, 190, c3 + "66"); orb(470, 300, 220, c2 + "55"); orb(270, 880, 260, c1 + "66");
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (let i = 0; i < 70; i++) {
      const x = (i * 137) % W, y = (i * 211) % H, r = (i % 3) * 0.7 + 0.8;
      ctx.globalAlpha = 0.25 + ((i * 29) % 70) / 100;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px 'IBM Plex Sans Arabic', sans-serif";
    ctx.fillText("شكراً لكم", W / 2, 120);
    ctx.font = "700 25px 'IBM Plex Sans Arabic', sans-serif";
    ctx.fillStyle = "rgba(255,255,255,.92)";
    const words = (cfg.msg || "شكراً من القلب لكل من حضر ودعم البث").split(" ");
    const lines: string[] = [];
    let line = "";
    words.forEach((w) => {
      if ((line + " " + w).trim().length > 30) { lines.push(line.trim()); line = w; }
      else line += " " + w;
    });
    if (line.trim()) lines.push(line.trim());
    lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, W / 2, 172 + i * 36));
    const peak = Math.max(0, Number(listOf("viewers-peak")[0]) || 0);
    type ChatEntry = { name: string; kind: string };
    const chat: ChatEntry[] = listOf("room-chat")
      .map((x) => { try { return JSON.parse(x) as ChatEntry; } catch { return null; } })
      .filter((x): x is ChatEntry => !!x && typeof x.name === "string");
    const giftNames = chat.filter((e) => e.kind === "gift").map((e) => e.name);
    const counts = new Map<string, number>();
    giftNames.forEach((n) => counts.set(n, (counts.get(n) ?? 0) + 1));
    const realTop = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
    const demo = realTop.length === 0;
    const top = (demo
      ? ["داعم توضيحي ١", "داعم توضيحي ٢", "داعم توضيحي ٣", "داعم توضيحي ٤", "داعم توضيحي ٥",
         "داعم توضيحي ٦", "داعم توضيحي ٧", "داعم توضيحي ٨", "داعم توضيحي ٩", "داعم توضيحي ١٠"]
      : realTop).slice(0, Math.max(3, Math.min(10, cfg.topN)));
    const totalLines = (cfg.showSupporters ? 1 + top.length : 0)
      + (cfg.showLikes ? 4 : 0) + (cfg.showShares ? 4 : 0)
      + (cfg.showViews ? 1 : 0) + (!cfg.hideCoins ? 1 : 0);
    const unit = Math.max(24, Math.min(40, Math.floor(500 / Math.max(1, totalLines))));
    const nameFont = Math.max(17, Math.min(26, unit - 10));
    let y = 292;
    const sectionTitle = (t: string) => {
      ctx.font = `900 ${Math.max(20, Math.min(30, unit))}px 'IBM Plex Sans Arabic', sans-serif`;
      ctx.fillStyle = c3;
      ctx.fillText(t, W / 2, y); y += unit + 6;
    };
    if (cfg.showSupporters) {
      sectionTitle("أفضل الداعمين");
      const lh = unit;
      ctx.font = `700 ${nameFont}px 'IBM Plex Sans Arabic', sans-serif`;
      ctx.fillStyle = "#ffffff";
      top.forEach((n, i) => { ctx.fillText(`${i + 1}. ${n}`, W / 2, y); y += lh; });
      y += 8;
    }
    const commentCounts = new Map<string, number>();
    chat.filter((e) => e.kind === "comment" || e.kind === "question")
      .forEach((e) => commentCounts.set(e.name, (commentCounts.get(e.name) ?? 0) + 1));
    const likeTop = [...commentCounts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n).slice(0, 3);
    if (cfg.showLikes) {
      sectionTitle("نجوم الإعجاب");
      ctx.font = `700 ${nameFont}px 'IBM Plex Sans Arabic', sans-serif`;
      ctx.fillStyle = "#ffffff";
      (likeTop.length ? likeTop : ["نجم إعجاب توضيحي ١", "نجم إعجاب توضيحي ٢", "نجم إعجاب توضيحي ٣"])
        .forEach((n, i) => { ctx.fillText(`${i + 1}. ${n}`, W / 2, y); y += unit; });
      y += 8;
    }
    if (cfg.showShares) {
      sectionTitle("أبطال المشاركات");
      ctx.font = `700 ${nameFont}px 'IBM Plex Sans Arabic', sans-serif`;
      ctx.fillStyle = "#ffffff";
      (demo
        ? ["بطل مشاركات توضيحي ١", "بطل مشاركات توضيحي ٢", "بطل مشاركات توضيحي ٣"]
        : ["تظهر بعد الربط الرسمي للمنصات"])
        .forEach((n, i) => { ctx.fillText(demo ? `${i + 1}. ${n}` : n, W / 2, y); y += unit; });
      y += 8;
    }
    ctx.font = `800 ${Math.max(19, nameFont + 1)}px 'IBM Plex Sans Arabic', sans-serif`;
    ctx.fillStyle = "#ffffff";
    if (cfg.showViews) { ctx.fillText(`المشاهدات: ${demo ? "—" : peak}`, W / 2, y); y += unit + 4; }
    if (!cfg.hideCoins) { ctx.fillText(`العملات: ${demo ? "—" : giftNames.length * 100}`, W / 2, y); y += unit + 4; }
    if (demo) {
      ctx.font = "700 20px 'IBM Plex Sans Arabic', sans-serif";
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.fillText("(بيانات توضيحية)", W / 2, H - 96);
    }
    ctx.font = "900 30px 'IBM Plex Sans Arabic', sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(session.name, W / 2, H - 52);
    ctx.font = "700 20px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,.8)";
    ctx.fillText("Tik Fynum", W / 2, H - 20);
  }, [page, data.toolTexts, session.name]);
  // Kick section: refresh real channel state every 60s while open.
  useEffect(() => {
    if (!isLinked("kick") || !data.kickUsername.trim()) return;
    void refreshKick();
    const t = window.setInterval(() => void refreshKick(), 60000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // Live-start alerts: log real Kick live-start transitions + fire smart periodic alerts.
  useEffect(() => {
    const liveNow = Boolean(conn.kickLive);
    let cfg: { kickOn?: boolean; msg?: string; inApp?: boolean } = {};
    try { cfg = JSON.parse(listOf("start-alert-settings")[0] ?? "{}"); } catch { cfg = {}; }
    if (prevKickLiveRef.current === false && liveNow && cfg.kickOn !== false) {
      const text = (cfg.msg || "بدأ بث {name} الآن على {platform}!")
        .replaceAll("{name}", session.name).replaceAll("{platform}", "Kick")
        .replaceAll("{title}", conn.kickInfo?.title || "بث مباشر جديد")
        .replaceAll("{viewers}", String(conn.kickInfo?.viewers ?? 0));
      if (cfg.inApp !== false) { setAlertToast(text); window.setTimeout(() => setAlertToast(""), 8000); }
      const prev = listOf("start-log");
      setList("start-log", [JSON.stringify({ text, platform: "kick", kind: "live", at: Date.now() }), ...prev].slice(0, 30));
    }
    prevKickLiveRef.current = liveNow;
    const tick = () => {
      if (!conn.kickLive) return;
      const entries = listOf("start-smart")
        .map((x) => { try { return JSON.parse(x); } catch { return null; } })
        .filter((x) => x && x.on && (x.platform === "kick" || x.platform === "both"));
      for (const e of entries) {
        const last = smartFiredRef.current[e.id] ?? 0;
        if (Date.now() - last >= Math.max(1, e.every) * 60000) {
          smartFiredRef.current[e.id] = Date.now();
          if (last > 0) {
            setAlertToast(e.text);
            window.setTimeout(() => setAlertToast(""), 8000);
            const prev = listOf("start-log");
            setList("start-log", [JSON.stringify({ text: e.text, platform: "kick", kind: "smart", at: Date.now() }), ...prev].slice(0, 30));
          }
        }
      }
    };
    const t = window.setInterval(tick, 30000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conn.kickLive]);

  // Song requests: auto-advance when the YouTube video ends.
  useEffect(() => {
    if (page !== "song-requests") return;
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== "https://www.youtube.com") return;
      if (e.source !== ytRef.current?.contentWindow) return;
      if (typeof e.data !== "string") return;
      try {
        const d = JSON.parse(e.data) as { event?: string; info?: number };
        if (d.event === "onStateChange" && d.info === 0) {
          const q = listOf("song-queue");
          if (q.length > 0) setList("song-queue", q.slice(1));
        }
      } catch { /* ignore */ }
    };
    window.addEventListener("message", onMsg);
    const t = window.setInterval(() => {
      ytRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening" }), "*");
    }, 2000);
    return () => { window.removeEventListener("message", onMsg); window.clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, data.toolTexts]);

  // ===== Kick section (rebuilt) =====
  type KickCfg = { chat: boolean; follows: boolean; subs: boolean; gifts: boolean; minKicks: number;
    giftAction: string; viewersWidget: boolean; showTitle: boolean; sound: boolean; volume: number;
    font: number; opacity: number; color: string };
  const KICK_CFG0: KickCfg = { chat: true, follows: true, subs: true, gifts: true, minKicks: 1,
    giftAction: "alert", viewersWidget: true, showTitle: true, sound: true, volume: 70,
    font: 18, opacity: 90, color: "#53FC18" };
  const kickCfgOf = (): KickCfg => {
    try { return { ...KICK_CFG0, ...JSON.parse(listOf("kick-settings")[0] ?? "{}") }; } catch { return KICK_CFG0; }
  };
  const setKickCfg = (part: Partial<KickCfg>) =>
    setList("kick-settings", [JSON.stringify({ ...kickCfgOf(), ...part })]);
  type KickEvCfg = { design: number; color: string; size: number; duration: number; sound: boolean; volume: number };
  const KICK_EVENTS = [
    { id: "like", ar: "أحدث تكبيس", en: "Latest like", verbAr: "كبّس على البث", verbEn: "liked the stream", color: "#FB7185",
      path: "M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z" },
    { id: "gift", ar: "أحدث هدية", en: "Latest gift", verbAr: "أرسل هدية Kick", verbEn: "sent a Kick gift", color: "#F59E0B",
      path: "M4 10h16v4H4zM6 14v7h12v-7M12 10v11M12 10s-4 0-4-2.5S12 4 12 10zM12 10s4 0 4-2.5S12 4 12 10z" },
    { id: "follower", ar: "أحدث متابع", en: "Latest follower", verbAr: "تابع القناة", verbEn: "followed the channel", color: "#53FC18",
      path: "M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.7-3.4 3.6-5 7-5s6.3 1.6 7 5M18.5 4.5v5M16 7h5" },
    { id: "share", ar: "أحدث مشاركة", en: "Latest share", verbAr: "شارك البث", verbEn: "shared the stream", color: "#38BDF8",
      path: "M13 5.5A8 8 0 1 1 5 13M13 2v7h-7" },
  ];
  const kickEvCfgOf = (id: string, color: string): KickEvCfg => {
    const base: KickEvCfg = { design: 0, color, size: 100, duration: 5, sound: true, volume: 70 };
    try { return { ...base, ...JSON.parse(listOf(`kick-ev-${id}`)[0] ?? "{}") }; } catch { return base; }
  };
  const setKickEvCfg = (id: string, color: string, part: Partial<KickEvCfg>) =>
    setList(`kick-ev-${id}`, [JSON.stringify({ ...kickEvCfgOf(id, color), ...part })]);
  const [kickEvModal, setKickEvModal] = useState<string | null>(null);
  const [kickEvDraft, setKickEvDraft] = useState<KickEvCfg | null>(null);
  const [kickEvTest, setKickEvTest] = useState<Record<string, number>>({});
  const kickBeep = (volume: number) => {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = "sine"; o.frequency.value = 880;
      g.gain.setValueAtTime(Math.max(0.001, volume / 100) * 0.25, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.5);
    } catch { /* audio unavailable */ }
  };
  const kickEvPreview = (ev: typeof KICK_EVENTS[number], cfg: KickEvCfg, replay: number) => (
    <div key={replay} className="tf-kick-ev mx-auto flex items-center gap-3 px-4 py-3"
      style={{ maxWidth: 340, transform: `scale(${cfg.size / 100})`,
        border: `1.5px solid ${cfg.color}`, boxShadow: `0 0 34px ${cfg.color}66, inset 0 1px 0 rgba(255,255,255,.25)`,
        borderRadius: [22, 999, 10, 30][cfg.design % 4],
        background: cfg.design % 4 === 1 ? `linear-gradient(120deg, ${cfg.color}40, rgba(5,20,8,.92))`
          : cfg.design % 4 === 2 ? "rgba(5,20,8,.92)"
          : cfg.design % 4 === 3 ? `linear-gradient(160deg, rgba(255,255,255,.14), ${cfg.color}30)`
          : "linear-gradient(150deg, rgba(255,255,255,.08), rgba(5,20,8,.9))",
        animationDuration: `${Math.max(0.4, cfg.duration / 6)}s` }}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[17px] font-black text-black"
        style={{ background: `radial-gradient(circle at 32% 28%, #ffffff, ${cfg.color} 60%)`, boxShadow: `0 0 22px ${cfg.color}99` }} aria-hidden="true">K</span>
      <span className="min-w-0 flex-1 text-start">
        <span className="block truncate text-[15px] font-black text-white">Test User
          <span className="ms-2 rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-black text-amber-300">{L("تجريبي", "Demo")}</span></span>
        <span className="block truncate text-[12.5px] font-bold" style={{ color: cfg.color }}>{L(ev.verbAr, ev.verbEn)}</span>
      </span>
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke={cfg.color} strokeWidth="1.9"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        style={{ filter: `drop-shadow(0 0 8px ${cfg.color})` }}><path d={ev.path} /></svg>
    </div>
  );

  const songPage = () => {
    type SongCfg = { volume: number; design: number; color: string; perUser: number; skipVotes: number;
      permEveryone: boolean; permFollowers: boolean; permSubs: boolean; permMods: boolean;
      cmdSr: boolean; cmdSkip: boolean; cmdQueue: boolean; cmdSong: boolean };
    const cfg0: SongCfg = { volume: 70, design: 0, color: "#A78BFA", perUser: 3, skipVotes: 3,
      permEveryone: true, permFollowers: true, permSubs: true, permMods: true,
      cmdSr: true, cmdSkip: true, cmdQueue: true, cmdSong: true };
    let cfg = cfg0;
    try { cfg = { ...cfg0, ...JSON.parse(listOf("song-settings")[0] ?? "{}") }; } catch { /* defaults */ }
    const setCfg = (part: Partial<SongCfg>) =>
      setList("song-settings", [JSON.stringify({ ...cfg, ...part })]);
    type SongEntry = { id: number; videoId: string; title: string; by: string; platform: string; votes: number };
    const queue: SongEntry[] = listOf("song-queue")
      .map((x) => { try { return JSON.parse(x) as SongEntry; } catch { return null; } })
      .filter((x): x is SongEntry => !!x && typeof x.title === "string");
    const saveQueue = (entries: SongEntry[]) =>
      setList("song-queue", entries.slice(0, 30).map((e) => JSON.stringify(e)));
    const blocklist = listOf("song-block");
    const current = queue[0];
    const ytCmd = (func: string, args: unknown[] = []) => {
      ytRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func, args }), "*");
    };
    const extractId = (input: string): string | null => {
      const t = input.trim();
      const m = t.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
      if (m?.[1]) return m[1];
      if (/^[A-Za-z0-9_-]{11}$/.test(t)) return t;
      return null;
    };
    const roleAllowed = songRole === "everyone" ? cfg.permEveryone
      : songRole === "follower" ? cfg.permFollowers
      : songRole === "sub" ? cfg.permSubs : cfg.permMods;
    const addEntry = (videoId: string, title: string): boolean => {
      const by = songBy.trim() || session.name;
      if (!cfg.cmdSr && songRole !== "mod") {
        setSongMsg(L("أمر طلب الأغاني !sr معطّل حالياً.", "The !sr request command is currently disabled.")); return false;
      }
      if (!roleAllowed) {
        setSongMsg(L("صلاحيات الطلب لا تسمح لهذه الفئة حالياً.", "Request permissions do not allow this group right now.")); return false;
      }
      if (blocklist.some((b) => b.toLowerCase() === by.toLowerCase())) {
        setSongMsg(L("هذا المستخدم في قائمة الحظر.", "This user is on the blocklist.")); return false;
      }
      const mine = queue.filter((q) => q.by.toLowerCase() === by.toLowerCase()).length;
      if (mine >= cfg.perUser) {
        setSongMsg(L(`وصل ${by} لحد ${cfg.perUser} طلبات في القائمة.`, `${by} reached the limit of ${cfg.perUser} queued requests.`)); return false;
      }
      saveQueue([...queue, { id: Date.now(), videoId, title: title.slice(0, 140), by: by.slice(0, 60), platform: songPlatform, votes: 0 }]);
      setSongMsg(L("انضاف الطلب للقائمة ✓", "Request added to the queue ✓"));
      return true;
    };
    const searchSongs = async () => {
      const q = songQuery.trim();
      if (!q) return;
      const id = extractId(q);
      if (id) { void addSong(); return; }
      setSongMsg(L("عم نبحث على YouTube…", "Searching YouTube…"));
      try {
        const r = await api.youtubeSearch({ sessionToken: session.token, query: q });
        setSongResults(r.results);
        setSongMsg(r.results.length ? L("اختر أغنية من النتائج:", "Pick a song from the results:")
          : L("ما لقينا نتائج، جرّب كلمات ثانية.", "No results, try different words."));
      } catch {
        setSongMsg(L("صار خطأ بالبحث، جرّب مرة ثانية.", "Search error, try again."));
      }
    };
    const addSong = async () => {
      const by = songBy.trim() || session.name;
      if (blocklist.some((b) => b.toLowerCase() === by.toLowerCase())) {
        setSongMsg(L("هذا المستخدم في قائمة الحظر.", "This user is on the blocklist.")); return;
      }
      const mine = queue.filter((q) => q.by.toLowerCase() === by.toLowerCase()).length;
      if (mine >= cfg.perUser) {
        setSongMsg(L(`وصل ${by} لحد ${cfg.perUser} طلبات في القائمة.`, `${by} reached the limit of ${cfg.perUser} queued requests.`)); return;
      }
      const videoId = extractId(songQuery);
      if (!videoId) {
        setSongMsg(L("الصق رابط YouTube أو معرّف الفيديو، أو ابحث ثم الصق الرابط.", "Paste a YouTube link or video id, or search then paste the link.")); return;
      }
      setSongMsg(L("عم نتحقق من الفيديو…", "Checking the video…"));
      try {
        const info = await api.youtubeInfo({ sessionToken: session.token, videoId });
        if (info.error || !info.title) {
          setSongMsg(L("ما لقينا هالفيديو على YouTube.", "We could not find that video on YouTube.")); return;
        }
        if (addEntry(videoId, info.title)) setSongQuery("");
      } catch {
        setSongMsg(L("صار خطأ بالاتصال، جرّب مرة ثانية.", "Connection error, try again."));
      }
    };
    const skipCurrent = () => { saveQueue(queue.slice(1)); setSongPlaying(true); };
    const voteSkip = () => {
      if (!current) return;
      const votes = current.votes + 1;
      if (votes >= cfg.skipVotes) { skipCurrent(); return; }
      saveQueue(queue.map((q, i) => i === 0 ? { ...q, votes } : q));
    };
    const toggle = (label: string, on: boolean, flip: () => void) => (
      <button type="button" onClick={flip} aria-pressed={on}
        className="tf-song-row flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-start">
        <span className="text-[14px] font-bold">{label}</span>
        <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-gradient-to-l from-violet-500 to-fuchsia-500" : "bg-white/15"}`} aria-hidden="true">
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
        </span>
      </button>
    );
    const commands: [string, string, string, boolean, () => void][] = [
      ["!sr <رابط>", "طلب أغنية", "Request a song", cfg.cmdSr, () => setCfg({ cmdSr: !cfg.cmdSr })],
      ["!skip", "تصويت لتخطي الأغنية الحالية", "Vote to skip the current song", cfg.cmdSkip, () => setCfg({ cmdSkip: !cfg.cmdSkip })],
      ["!queue", "عرض قائمة الانتظار", "Show the queue", cfg.cmdQueue, () => setCfg({ cmdQueue: !cfg.cmdQueue })],
      ["!song", "الأغنية الحالية", "Current song", cfg.cmdSong, () => setCfg({ cmdSong: !cfg.cmdSong })],
    ];
    return (
      <main className="tf-stagger space-y-4 pt-1">
        <section className="tf-song-hero rounded-[28px] border border-violet-300/35 p-6" aria-label={L("طلبات أغاني", "Song requests")}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="tf-icon" style={{ width: 68, height: 68, ["--h" as string]: 265 }} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" /></svg>
            </span>
            <div className="min-w-[220px] flex-1">
              <h1 className="text-[30px] font-black italic tracking-tight sm:text-[36px]">{L("طلبات أغاني", "Song requests")}</h1>
              <p className="mt-1 text-[14px] leading-relaxed text-zinc-300">
                {L("مشغل YouTube حقيقي وقائمة انتظار لطلبات جمهور TikTok وKick، مع تصويت تخطٍّ وصلاحيات وأوامر شات — كل شي مجاني ومحفوظ.",
                  "A real YouTube player and queue for your TikTok and Kick audience requests, with skip voting, permissions and chat commands — all free and saved.")}
              </p>
            </div>
            <span className="rounded-full bg-violet-400 px-3.5 py-1.5 text-[11.5px] font-black text-black shadow-[0_0_26px_rgba(167,139,250,.55)]">{L("مجاني بالكامل", "Fully free")}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="tf-eq" aria-hidden="true"><i /><i /><i /><i /><i /></span>
            <span className="rounded-full border border-violet-300/40 bg-violet-500/15 px-3 py-1 text-xs font-black text-violet-100">{L("بالقائمة", "In queue")}: {queue.length}</span>
            <span className="rounded-full border border-fuchsia-300/40 bg-fuchsia-500/15 px-3 py-1 text-xs font-black text-fuchsia-100">{current ? L("عم تشتغل أغنية", "Now playing") : L("المشغل جاهز", "Player ready")}</span>
            <span className="rounded-full border border-sky-300/40 bg-sky-500/15 px-3 py-1 text-xs font-black text-sky-100">{L("طلب لكل مستخدم", "Per user")}: {cfg.perUser}</span>
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="tf-song-card rounded-[26px] p-5" aria-label={L("المشغل الحالي", "Now playing")}>
            <h2 className="tf-song-h text-[19px] font-black">{L("التشغيل الحالي", "Now playing")}</h2>
            {current ? (
              <>
                <div className="mt-3 overflow-hidden rounded-[20px] border border-violet-300/30 bg-black shadow-[0_20px_50px_rgba(0,0,0,.5),0_0_36px_rgba(167,139,250,.25)]">
                  <iframe ref={ytRef} key={current.videoId} title={current.title}
                    onLoad={() => { ytCmd("setVolume", [cfg.volume]); window.setTimeout(() => ytCmd("setVolume", [cfg.volume]), 1200); }}
                    src={`https://www.youtube.com/embed/${current.videoId}?enablejsapi=1&autoplay=1&rel=0`}
                    className="aspect-video w-full" allow="autoplay; encrypted-media" allowFullScreen />
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <span className={`tf-vinyl ${songPlaying ? "tf-vinyl-spin" : ""}`} aria-hidden="true"><i /></span>
                  <p className="min-w-0 flex-1 text-[16px] font-black leading-relaxed">{current.title}</p>
                </div>
                <p className="mt-1 text-[12px] font-bold text-zinc-400">
                  {L("طلبها", "Requested by")} {current.by} • {current.platform === "kick" ? "Kick" : "TikTok"} • {L("أصوات التخطي", "Skip votes")} {current.votes}/{cfg.skipVotes}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => { ytCmd(songPlaying ? "pauseVideo" : "playVideo"); setSongPlaying(!songPlaying); }}
                    className="tf-btn rounded-2xl bg-gradient-to-l from-violet-500 to-fuchsia-500 px-5 py-3 font-black text-white">
                    {songPlaying ? L("إيقاف مؤقت", "Pause") : L("تشغيل", "Play")}
                  </button>
                  <button type="button" onClick={skipCurrent} className="rounded-2xl bg-white/10 px-5 py-3 font-black text-zinc-100">{L("تخطي", "Skip")}</button>
                  <button type="button" onClick={voteSkip} disabled={!cfg.cmdSkip} className="rounded-2xl bg-white/10 px-5 py-3 font-black text-zinc-100 disabled:opacity-40">{L("تصويت تخطٍّ", "Vote skip")} ({current.votes}/{cfg.skipVotes})</button>
                </div>
              </>
            ) : (
              <div className="mt-3 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-violet-300/30 bg-violet-500/[0.07] p-6 text-center">
                <span className="tf-eq tf-eq-lg" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
                <p className="text-[14px] text-zinc-300">{L("لا أغنية تعمل الآن — أضف أول طلب من الأسفل وسيبدأ التشغيل فوراً.", "Nothing playing — add the first request below and playback starts instantly.")}</p>
              </div>
            )}
            <label className="mt-4 block text-[13px] font-bold">
              {L("الصوت", "Volume")}: {cfg.volume}
              <input type="range" min={0} max={100} value={cfg.volume} aria-label={L("صوت المشغل", "Player volume")}
                onChange={(e) => { const v = Number(e.target.value); setCfg({ volume: v }); ytCmd("setVolume", [v]); }}
                className="mt-1 w-full accent-violet-400" />
            </label>
            <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); void searchSongs(); }}>
              <div className="flex gap-2">
                <input maxLength={120} value={songQuery} onChange={(e) => setSongQuery(e.target.value)}
                  placeholder={L("ابحث أو الصق رابط YouTube…", "Search or paste a YouTube link…")} aria-label={L("بحث YouTube أو رابط", "YouTube search or link")}
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none" />
                <button type="submit" className="shrink-0 rounded-xl bg-white/10 px-4 py-2.5 font-black text-zinc-100">{L("بحث YouTube", "Search YouTube")}</button>
              </div>
              <div className="flex flex-wrap gap-2">
                <input value={songBy} onChange={(e) => setSongBy(e.target.value)} placeholder={L("اسم الطالب", "Requester name")} aria-label={L("اسم الطالب", "Requester name")}
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none" />
                <TfSelect value={songPlatform} ariaLabel={L("المنصة", "Platform")} onChange={(v) => setSongPlatform(v)} className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] font-bold" options={[["tiktok", "TikTok"], ["kick", "Kick"]] as [string, string][]} />
                <TfSelect value={songRole} ariaLabel={L("فئة الطالب", "Requester group")} onChange={(v) => setSongRole(v)} className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] font-bold" options={[["everyone", L("مشاهد", "Viewer")], ["follower", L("متابع", "Follower")], ["sub", L("مشترك", "Subscriber")], ["mod", L("مشرف", "Moderator")]] as [string, string][]} />
                <button type="button" onClick={() => void addSong()} className="rounded-xl bg-gradient-to-l from-violet-500 to-fuchsia-500 px-4 py-2.5 font-black text-white">{L("إضافة طلب", "Add request")}</button>
              </div>
              {songMsg && <p role="status" className="text-[13px] font-bold text-violet-200">{songMsg}</p>}
              {songResults.length > 0 && (
                <div className="space-y-1.5">
                  {songResults.map((r) => (
                    <div key={r.videoId} className="tf-song-row flex items-center gap-2 rounded-xl px-3 py-2">
                      <p className="min-w-0 flex-1 truncate text-[13px] font-bold">{r.title}</p>
                      <button type="button" aria-label={`${L("إضافة", "Add")} ${r.title}`}
                        onClick={() => { if (addEntry(r.videoId, r.title)) setSongResults([]); }}
                        className="shrink-0 rounded-full bg-violet-500/25 px-3 py-1.5 text-[11px] font-black text-violet-100">{L("إضافة", "Add")}</button>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </section>

          <section className="tf-song-card rounded-[26px] p-5" aria-label={L("قائمة الانتظار", "Queue")}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="tf-song-h text-[19px] font-black">{L("قائمة الانتظار", "Queue")} ({queue.length})</h2>
              {queue.length > 0 && (
                <button type="button" onClick={() => saveQueue([])} className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-zinc-300">{L("مسح القائمة", "Clear queue")}</button>
              )}
            </div>
            <div className="mt-3 space-y-2 overflow-y-auto pe-1" style={{ maxHeight: 460 }}>
              {queue.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-violet-300/30 bg-violet-500/[0.07] p-5 text-center text-[13px] text-zinc-300">{L("القائمة فارغة — طلبات الجمهور تظهر هنا.", "Queue is empty — audience requests appear here.")}</p>
              ) : queue.map((q, i) => (
                <div key={q.id} className={`tf-song-row flex items-center gap-3 rounded-2xl p-3 ${i === 0 ? "tf-song-row-live" : ""}`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-[14px] font-black text-white shadow-[0_10px_26px_rgba(192,38,211,.55),inset_0_1px_0_rgba(255,255,255,.4)]" aria-hidden="true">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold">{q.title}</p>
                    <p className="text-[11px] font-bold text-zinc-400">{q.by} • {q.platform === "kick" ? "Kick" : "TikTok"}{i === 0 ? ` • ${L("تعمل الآن", "Now playing")}` : ""}</p>
                  </div>
                  <button type="button" aria-label={`${L("حذف", "Remove")} ${q.title}`}
                    onClick={() => saveQueue(queue.filter((x) => x.id !== q.id))}
                    className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-zinc-300">{L("حذف", "Remove")}</button>
                </div>
              ))}
            </div>
            <h3 className="tf-song-h mt-5 text-[16px] font-black">{L("ودجت المشغل الشفاف", "Transparent player widget")}</h3>
            {linkRow("song-player")}
            <p className="mt-3 text-[13px] font-bold text-zinc-300">{L("مكتبة التصاميم", "Design library")}</p>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((d) => (
                <button key={d} type="button" aria-pressed={cfg.design === d} aria-label={`${L("تصميم", "Design")} ${d + 1}`}
                  onClick={() => setCfg({ design: d })}
                  className="flex h-14 items-center justify-center border-2 px-2 text-[11px] font-black text-white"
                  style={{ borderRadius: [16, 999, 6, 26][d], borderColor: cfg.design === d ? "#fff" : cfg.color,
                    background: d === 1 ? `linear-gradient(135deg, ${cfg.color}55, rgba(0,0,0,.6))` : d === 3 ? `linear-gradient(160deg, rgba(255,255,255,.16), ${cfg.color}33)` : "rgba(0,0,0,.45)" }}>
                  {L("الآن يعزف", "Now playing")}
                </button>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 text-[13px] font-bold">
              {L("لون الودجت", "Widget color")}
              <input type="color" value={cfg.color} aria-label={L("لون ودجت المشغل", "Player widget color")}
                onChange={(e) => setCfg({ color: e.target.value })} className="h-10 w-14 cursor-pointer rounded-xl bg-transparent" />
            </label>
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="tf-song-card rounded-[26px] p-5" aria-label={L("الحدود والصلاحيات والحظر", "Limits, permissions and blocklist")}>
            <h2 className="tf-song-h text-[19px] font-black">{L("الحدود والصلاحيات", "Limits & permissions")}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="text-[13px] font-bold">
                {L("حد الطلبات لكل مستخدم", "Requests per user")}
                <input type="number" min={1} max={10} value={cfg.perUser} aria-label={L("حد الطلبات لكل مستخدم", "Requests per user")}
                  onChange={(e) => setCfg({ perUser: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-center text-[15px] outline-none" />
              </label>
              <label className="text-[13px] font-bold">
                {L("أصوات التخطي المطلوبة", "Skip votes needed")}
                <input type="number" min={1} max={20} value={cfg.skipVotes} aria-label={L("أصوات التخطي المطلوبة", "Skip votes needed")}
                  onChange={(e) => setCfg({ skipVotes: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-center text-[15px] outline-none" />
              </label>
            </div>
            <div className="mt-3 space-y-2">
              {toggle(L("الكل يطلب أغاني", "Everyone can request"), cfg.permEveryone, () => setCfg({ permEveryone: !cfg.permEveryone }))}
              {toggle(L("المتابعون يطلبون", "Followers can request"), cfg.permFollowers, () => setCfg({ permFollowers: !cfg.permFollowers }))}
              {toggle(L("المشتركون يطلبون", "Subscribers can request"), cfg.permSubs, () => setCfg({ permSubs: !cfg.permSubs }))}
              {toggle(L("المشرفون يطلبون ويتخطون", "Moderators can request & skip"), cfg.permMods, () => setCfg({ permMods: !cfg.permMods }))}
            </div>
            <h3 className="tf-song-h mt-5 text-[16px] font-black">{L("قائمة الحظر", "Blocklist")}</h3>
            <form className="mt-2 flex gap-2" onSubmit={(e) => {
              e.preventDefault();
              const name = songBlockDraft.trim().slice(0, 60);
              if (!name || blocklist.some((b) => b.toLowerCase() === name.toLowerCase())) return;
              setList("song-block", [name, ...blocklist].slice(0, 30));
              setSongBlockDraft("");
            }}>
              <input value={songBlockDraft} onChange={(e) => setSongBlockDraft(e.target.value)} placeholder={L("اسم مستخدم للحظر", "Username to block")} aria-label={L("اسم مستخدم للحظر", "Username to block")}
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none" />
              <button type="submit" className="rounded-xl bg-rose-500/85 px-4 py-2.5 font-black text-white">{L("حظر", "Block")}</button>
            </form>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {blocklist.length === 0
                ? <p className="text-[12px] text-zinc-500">{L("لا محظورين بعد.", "Nobody blocked yet.")}</p>
                : blocklist.map((b) => (
                  <span key={b} className="flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1.5 text-[12px] font-black text-rose-200">
                    {b}
                    <button type="button" aria-label={`${L("إلغاء حظر", "Unblock")} ${b}`}
                      onClick={() => setList("song-block", blocklist.filter((x) => x !== b))}
                      className="text-rose-300">×</button>
                  </span>
                ))}
            </div>
          </section>

          <section className="tf-song-card rounded-[26px] p-5" aria-label={L("أوامر الشات", "Chat commands")}>
            <h2 className="tf-song-h text-[19px] font-black">{L("أوامر تعليقات الشات", "Chat comment commands")}</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">{L("فعّل أو عطّل كل أمر؛ الأوامر تعمل مع ربط الشات الرسمي، وتُدار الطلبات من هنا الآن.", "Enable or disable each command; commands activate with official chat linking, and requests are managed here now.")}</p>
            <div className="mt-3 space-y-2">
              {commands.map(([cmd, ar, en, on, flip]) => (
                <div key={cmd} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
                  <code dir="ltr" className="shrink-0 rounded-lg bg-violet-500/18 px-2.5 py-1 text-[13px] font-black text-violet-200">{cmd}</code>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold">{ar}</p>
                    <p className="text-[11.5px] font-bold text-zinc-500" dir="ltr">{en}</p>
                  </div>
                  <button type="button" aria-pressed={on} aria-label={`${L("تفعيل أمر", "Toggle command")} ${cmd}`} onClick={flip}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black ${on ? "bg-emerald-500/25 text-emerald-200" : "bg-white/10 text-zinc-400"}`}>
                    {on ? L("مسموح", "Allowed") : L("معطّل", "Off")}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    );
  };

  const ttsPage = () => {
    type TtsCfg = { enabled: boolean; voiceId: string; rate: number; pitch: number; volume: number; mood: string;
      filterProfanity: boolean; filterLinks: boolean; filterEmoji: boolean;
      permEveryone: boolean; permFollowers: boolean; permSubs: boolean; permMods: boolean;
      commentType: string; prefix: string; command: string;
      evGift: boolean; evFollow: boolean; evShare: boolean; evLike: boolean;
      maxChars: number; cooldown: number; antiRepeat: boolean; template: string };
    const cfg0: TtsCfg = { enabled: true, voiceId: "layla", rate: 100, pitch: 100, volume: 90, mood: "natural",
      filterProfanity: true, filterLinks: true, filterEmoji: false,
      permEveryone: true, permFollowers: true, permSubs: true, permMods: true,
      commentType: "any", prefix: ".", command: "!tts",
      evGift: true, evFollow: true, evShare: false, evLike: false,
      maxChars: 200, cooldown: 5, antiRepeat: true, template: "{name} يقول: {text}" };
    let cfg = cfg0;
    try { cfg = { ...cfg0, ...JSON.parse(listOf("tts-settings")[0] ?? "{}") }; } catch { /* defaults */ }
    const setCfg = (part: Partial<TtsCfg>) => setList("tts-settings", [JSON.stringify({ ...cfg, ...part })]);
    type Voice = { id: string; name: string; lang: string; langLabel: [string, string]; gender: string; tier: string; pitch: number; rate: number; sample: string; quality: number };
    const qualityOf = (name: string) => {
      const n = name.toLowerCase();
      let q = 0;
      if (/natural|neural/.test(n)) q += 50;
      if (/premium|enhanced|wavenet|studio/.test(n)) q += 40;
      if (/google/.test(n)) q += 30;
      if (/microsoft/.test(n)) q += 25;
      if (/siri|apple/.test(n)) q += 20;
      if (/online/.test(n)) q += 15;
      return q;
    };
    const femaleHints = /female|woman|zira|aria|jenny|samantha|karen|moira|fiona|veena|lekha|amira|salma|laila|layla|hoda|mariam|fatima|aisha|elif|zeynep|filiz|katja|petra|anna|helena|lucia|paulina|monica|alice|elsa|yuki|kyoko|mei|ting|xiaoxiao|huihui|yaoyao/i;
    const maleHints = /male|man|david|daniel|alex|fred|jorge|diego|thomas|yannick|emre|ahmet|mustafa|hamid|tariq|maged|naayf|shakir|finn|conrad|stefan|otoya|ichiro|yunyang|kangkang/i;
    const langNames: Record<string, [string, string]> = {
      ar: ["عربي", "Arabic"], en: ["إنجليزي", "English"], tr: ["تركي", "Turkish"], de: ["ألماني", "German"],
      fr: ["فرنسي", "French"], es: ["إسباني", "Spanish"], it: ["إيطالي", "Italian"], pt: ["برتغالي", "Portuguese"],
      ru: ["روسي", "Russian"], ja: ["ياباني", "Japanese"], ko: ["كوري", "Korean"], zh: ["صيني", "Chinese"],
      hi: ["هندي", "Hindi"], nl: ["هولندي", "Dutch"], pl: ["بولندي", "Polish"], sv: ["سويدي", "Swedish"],
    };
    const sampleFor = (lang: string) => lang.startsWith("ar") ? "أهلاً فيكم ببث Tik Fynum، هذا صوتي الحقيقي من جهازك"
      : lang.startsWith("tr") ? "Tik Fynum yayınına hoş geldiniz, bu cihazınızdaki gerçek sesim"
      : lang.startsWith("de") ? "Willkommen im Tik Fynum Stream, das ist meine echte Stimme von deinem Gerät"
      : lang.startsWith("fr") ? "Bienvenue sur le stream Tik Fynum, voici ma vraie voix"
      : lang.startsWith("es") ? "Bienvenidos al stream de Tik Fynum, esta es mi voz real"
      : "Welcome to the Tik Fynum stream, this is my real voice from your device";
    const voices: Voice[] = ttsDeviceVoices
      .map((dv) => {
        const q = qualityOf(dv.name);
        const code = dv.lang.slice(0, 2).toLowerCase();
        return {
          id: dv.voiceURI, name: dv.name, lang: dv.lang,
          langLabel: langNames[code] ?? [dv.lang, dv.lang],
          gender: femaleHints.test(dv.name) ? "female" : maleHints.test(dv.name) ? "male" : "unknown",
          tier: q >= 40 ? "legendary" : "free",
          pitch: 1, rate: 1, sample: sampleFor(dv.lang), quality: q,
        };
      })
      .sort((a, b) => b.quality - a.quality || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
    const voice: Voice = voices.find((v) => v.id === cfg.voiceId) ?? voices[0]
      ?? { id: "", name: L("صوت الجهاز الافتراضي", "Default device voice"), lang: ar ? "ar-SA" : "en-US",
        langLabel: ["", ""], gender: "unknown", tier: "free", pitch: 1, rate: 1, sample: sampleFor(ar ? "ar" : "en"), quality: 0 };
    const moodMul: Record<string, { rate: number; pitch: number }> = {
      natural: { rate: 1, pitch: 1 }, excited: { rate: 1.15, pitch: 1.2 },
      calm: { rate: 0.85, pitch: 0.9 }, funny: { rate: 1.05, pitch: 1.45 },
    };
    const speak = (text: string, v: Voice = voice, onDone?: () => void) => {
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = v.lang;
        const m = moodMul[cfg.mood] ?? moodMul.natural!;
        u.rate = Math.min(2, Math.max(0.5, (cfg.rate / 100) * v.rate * m.rate));
        u.pitch = Math.min(2, Math.max(0, (cfg.pitch / 100) * v.pitch * m.pitch));
        u.volume = Math.min(1, Math.max(0, cfg.volume / 100));
        const dev = speechSynthesis.getVoices().find((x) => x.voiceURI === v.id)
          ?? speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(v.lang.slice(0, 2)));
        if (dev) u.voice = dev;
        if (onDone) { u.onend = onDone; u.onerror = onDone; }
        speechSynthesis.speak(u);
      } catch { onDone?.(); }
    };
    type QEntry = { id: number; text: string; by: string; platform: string };
    const queue: QEntry[] = listOf("tts-queue")
      .map((x) => { try { return JSON.parse(x) as QEntry; } catch { return null; } })
      .filter((x): x is QEntry => !!x && typeof x.text === "string");
    ttsQueueRef.current = queue;
    const saveQueue = (entries: QEntry[]) => { ttsQueueRef.current = entries; setList("tts-queue", entries.slice(0, 30).map((e) => JSON.stringify(e))); };
    const blockWords = listOf("tts-block-words");
    const blockUsers = listOf("tts-block-users");
    const renderTemplate = (name: string, text: string, platform: string) =>
      cfg.template.replaceAll("{name}", name).replaceAll("{text}", text)
        .replaceAll("{platform}", platform === "kick" ? "Kick" : "TikTok");
    const enqueueTest = () => {
      const name = ttsName.trim() || L("مشاهد", "Viewer");
      let text = ttsTest.trim();
      if (!cfg.enabled) { setTtsMsg(L("البوت مطفي — فعّله من الأعلى أولاً.", "The bot is off — enable it above first.")); return; }
      if (!text) { setTtsMsg(L("اكتب نصاً للتجربة أولاً.", "Write a test text first.")); return; }
      const allowed = ttsRole === "everyone" ? cfg.permEveryone : ttsRole === "follower" ? cfg.permFollowers
        : ttsRole === "sub" ? cfg.permSubs : cfg.permMods;
      if (!allowed) { setTtsMsg(L("هذه الفئة غير مسموح لها بالنطق حسب الصلاحيات.", "This group is not allowed to speak per permissions.")); return; }
      if (cfg.commentType === "prefix") {
        if (!text.startsWith(cfg.prefix)) { setTtsMsg(L(`التعليق لازم يبدأ بـ ${cfg.prefix}`, `The comment must start with ${cfg.prefix}`)); return; }
        text = text.slice(cfg.prefix.length).trim();
      } else if (cfg.commentType === "command") {
        if (!text.toLowerCase().startsWith(cfg.command.toLowerCase())) { setTtsMsg(L(`التعليق لازم يبدأ بـ ${cfg.command}`, `The comment must start with ${cfg.command}`)); return; }
        text = text.slice(cfg.command.length).trim();
      }
      if (blockUsers.some((u) => u.toLowerCase() === name.toLowerCase())) {
        setTtsMsg(L("هذا المستخدم محظور من النطق.", "This user is blocked from TTS.")); return;
      }
      if (cfg.filterLinks) text = text.replace(/https?:\/\/\S+|www\.\S+/gi, "").trim();
      if (cfg.filterEmoji) text = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
      if (cfg.filterProfanity && blockWords.some((w) => w && text.toLowerCase().includes(w.toLowerCase()))) {
        setTtsMsg(L("النص فيه كلمة محظورة — ما انقرأ.", "The text contains a blocked word — not read.")); return;
      }
      if (!text) { setTtsMsg(L("النص صار فارغ بعد الفلاتر.", "The text became empty after filters.")); return; }
      if (text.length > cfg.maxChars) text = text.slice(0, cfg.maxChars);
      if (cfg.antiRepeat && queue.some((q) => q.text === text && q.by === name)) {
        setTtsMsg(L("نفس النص بالطابور — منع التكرار شغال.", "Same text already queued — anti-repeat is on.")); return;
      }
      const lastAt = ttsCooldownRef.current[name.toLowerCase()] ?? 0;
      if (cfg.cooldown > 0 && Date.now() - lastAt < cfg.cooldown * 1000) {
        setTtsMsg(L(`تهدئة: انتظر ${cfg.cooldown} ثواني بين قراءات نفس المستخدم.`, `Cooldown: wait ${cfg.cooldown}s between reads for the same user.`)); return;
      }
      ttsCooldownRef.current[name.toLowerCase()] = Date.now();
      const entry: QEntry = { id: Date.now(), text, by: name, platform: ttsPlatform };
      saveQueue([...queue, entry]);
      speak(renderTemplate(name, text, ttsPlatform), voice, () => saveQueue(ttsQueueRef.current.filter((q) => q.id !== entry.id)));
      setTtsMsg(L("انضاف للطابور وعم ينقرأ بصوت", "Queued and speaking in") + ` ${voice.name}`);
      setTtsTest("");
    };
    const filteredVoices = voices.filter((v) =>
      (ttsLangFilter === "all" || v.lang.startsWith(ttsLangFilter)) &&
      (ttsGenderFilter === "all" || v.gender === ttsGenderFilter) &&
      (ttsTierFilter === "all" || v.tier === ttsTierFilter) &&
      (!ttsVoiceQuery.trim() || v.name.toLowerCase().includes(ttsVoiceQuery.trim().toLowerCase())));
    const toggle = (label: string, on: boolean, flip: () => void) => (
      <button type="button" onClick={flip} aria-pressed={on}
        className="tf-tts-row flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-start">
        <span className="text-[14px] font-bold">{label}</span>
        <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-gradient-to-l from-cyan-400 to-emerald-400" : "bg-white/15"}`} aria-hidden="true">
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
        </span>
      </button>
    );
    const slider = (label: string, value: number, min: number, max: number, onChange: (v: number) => void, suffix = "") => (
      <label className="block text-[13px] font-bold">
        {label}: {value}{suffix}
        <input type="range" min={min} max={max} value={value} aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-cyan-300" />
      </label>
    );
    const inputCls = "min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none";
    return (
      <main className="tf-stagger space-y-4 pt-1">
        <section className="tf-tts-hero rounded-[28px] border border-cyan-300/35 p-6" aria-label={L("بوت TTS", "TTS bot")}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="tf-icon" style={{ width: 68, height: 68, ["--h" as string]: 185 }} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10v4h4l6 5V5L8 10H4zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11" /></svg>
            </span>
            <div className="min-w-[220px] flex-1">
              <h1 className="text-[30px] font-black italic tracking-tight sm:text-[36px]">{L("بوت TTS", "TTS bot")}</h1>
              <p className="mt-1 text-[14px] leading-relaxed text-zinc-300">
                {L("يقرأ تعليقات جمهور TikTok وKick بصوت عالٍ عند ربط الشات، بأصوات عربية وإنجليزية وتركية وألمانية — بلا رصيد أحرف، كل شي مجاني ومحفوظ.",
                  "Reads your TikTok and Kick chat aloud in Arabic, English, Turkish and German voices — no character credits, all free and saved.")}
              </p>
            </div>
            <span className="rounded-full bg-cyan-300 px-3.5 py-1.5 text-[11.5px] font-black text-black shadow-[0_0_26px_rgba(103,232,249,.55)]">{L("مجاني بلا حدود", "Free, unlimited")}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="tf-eq" aria-hidden="true"><i /><i /><i /><i /><i /></span>
            <span className="rounded-full border border-cyan-300/40 bg-cyan-500/15 px-3 py-1 text-xs font-black text-cyan-100">
              {L("الصوت الحالي", "Current voice")}: {voice.name}</span>
            <span className="rounded-full border border-emerald-300/40 bg-emerald-500/15 px-3 py-1 text-xs font-black text-emerald-100">
              {L("بالطابور", "In queue")}: {queue.length}</span>
            <span className="rounded-full border border-sky-300/40 bg-sky-500/15 px-3 py-1 text-xs font-black text-sky-100">
              {cfg.enabled ? L("البوت شغال", "Bot on") : L("البوت مطفي", "Bot off")}</span>
          </div>
          <div className="mt-4">{toggle(L("تفعيل بوت TTS", "Enable TTS bot"), cfg.enabled, () => setCfg({ enabled: !cfg.enabled }))}</div>
        </section>

        <section className="tf-tts-card rounded-[26px] p-5" aria-label={L("مكتبة الأصوات", "Voice library")}>
          <h2 className="tf-tts-h text-[19px] font-black">{L("مكتبة الأصوات الحقيقية", "Real voice library")} ({voices.length})</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-400">
            {L("هذه أصوات جهازك الفعلية بأسمائها الحقيقية، الأجود أولاً (Natural/Neural/Premium). الجودة والواقعية حسب أصوات جهازك — كل ما كان صوت الجهاز أجود، كان النطق أقرب للحقيقي.",
              "These are your device's actual voices with their real names, best first (Natural/Neural/Premium). Quality and realism depend on your device voices — the better the device voice, the more human it sounds.")}
          </p>
          {voices.length === 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-cyan-300/30 bg-cyan-500/[0.07] p-4">
              <p className="flex-1 text-[13px] text-zinc-300">{L("لسا ما تحمّلت أصوات الجهاز — اضغط تحديث، أو جرّب من متصفح ثاني.", "Device voices have not loaded yet — tap refresh, or try another browser.")}</p>
              <button type="button" onClick={() => { try { setTtsDeviceVoices(speechSynthesis.getVoices()); } catch { /* noop */ } }}
                className="rounded-xl bg-cyan-500/25 px-4 py-2.5 text-[13px] font-black text-cyan-100">{L("تحديث الأصوات", "Refresh voices")}</button>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <input value={ttsVoiceQuery} onChange={(e) => setTtsVoiceQuery(e.target.value)}
              placeholder={L("ابحث عن صوت…", "Search voices…")} aria-label={L("بحث الأصوات", "Search voices")} className={inputCls} />
            <TfSelect value={ttsLangFilter} ariaLabel={L("فلتر اللغة", "Language filter")} onChange={setTtsLangFilter}
              options={[["all", L("كل اللغات", "All languages")],
                ...Array.from(new Map(voices.map((v) => [v.lang.slice(0, 2).toLowerCase(), v.langLabel])).entries())
                  .map(([code, label]) => [code, L(label[0], label[1])] as [string, string])]} />
            <TfSelect value={ttsGenderFilter} ariaLabel={L("فلتر الجنس", "Gender filter")} onChange={setTtsGenderFilter}
              options={[["all", L("الكل", "All")], ["female", L("أنثى", "Female")], ["male", L("ذكر", "Male")], ["unknown", L("غير معروف", "Unknown")]] as [string, string][]} />
            <TfSelect value={ttsTierFilter} ariaLabel={L("فلتر المستوى", "Tier filter")} onChange={setTtsTierFilter}
              options={[["all", L("كل المستويات", "All tiers")], ["legendary", L("أسطوري", "Legendary")], ["free", L("مجاني", "Free")]] as [string, string][]} />
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVoices.map((v) => (
              <div key={v.id} className={`tf-tts-row rounded-2xl p-3.5 ${cfg.voiceId === v.id ? "tf-tts-row-live" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="tf-icon" style={{ width: 44, height: 44, ["--h" as string]: v.lang.startsWith("ar") ? 160 : v.lang.startsWith("en") ? 205 : v.lang.startsWith("tr") ? 350 : 45 }} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-black">{v.name}</p>
                    <p className="text-[11px] font-bold text-zinc-400">
                      {L(v.langLabel[0], v.langLabel[1])} ({v.lang}) • {v.gender === "female" ? L("أنثى", "Female") : v.gender === "male" ? L("ذكر", "Male") : L("غير معروف", "Unknown")} • {v.tier === "legendary" ? L("جودة عالية", "High quality") : L("مجاني", "Free")}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 flex gap-2">
                  <button type="button" onClick={() => speak(v.sample, v)}
                    className="flex-1 rounded-xl bg-white/10 px-3 py-2 text-[12px] font-black text-zinc-100">{L("معاينة", "Preview")}</button>
                  <button type="button" aria-pressed={cfg.voiceId === v.id} onClick={() => setCfg({ voiceId: v.id })}
                    className={`flex-1 rounded-xl px-3 py-2 text-[12px] font-black ${cfg.voiceId === v.id ? "bg-gradient-to-l from-cyan-400 to-emerald-400 text-black" : "bg-cyan-500/20 text-cyan-100"}`}>
                    {cfg.voiceId === v.id ? L("مختار", "Selected") : L("اختيار", "Select")}
                  </button>
                </div>
              </div>
            ))}
            {filteredVoices.length === 0 && (
              <p className="rounded-2xl border border-dashed border-cyan-300/30 bg-cyan-500/[0.07] p-5 text-center text-[13px] text-zinc-300 sm:col-span-2 lg:col-span-3">
                {L("ما في أصوات مطابقة للفلاتر.", "No voices match the filters.")}
              </p>
            )}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="tf-tts-card rounded-[26px] p-5" aria-label={L("إعدادات الصوت", "Voice settings")}>
            <h2 className="tf-tts-h text-[19px] font-black">{L("إعدادات الصوت", "Voice settings")}</h2>
            <div className="mt-3 space-y-3">
              {slider(L("السرعة", "Speed"), cfg.rate, 50, 200, (v) => setCfg({ rate: v }), "%")}
              {slider(L("النبرة", "Pitch"), cfg.pitch, 50, 200, (v) => setCfg({ pitch: v }), "%")}
              {slider(L("مستوى الصوت", "Volume"), cfg.volume, 0, 100, (v) => setCfg({ volume: v }), "%")}
              <label className="block text-[13px] font-bold">
                <span className="mb-1.5 block">{L("المزاج", "Mood")}</span>
                <TfSelect value={cfg.mood} ariaLabel={L("مزاج الصوت", "Voice mood")} onChange={(v) => setCfg({ mood: v })}
                  options={[["natural", L("طبيعي", "Natural")], ["excited", L("حماسي", "Excited")], ["calm", L("هادئ", "Calm")], ["funny", L("مضحك", "Funny")]] as [string, string][]} />
              </label>
              {toggle(L("فلتر الكلمات المحظورة", "Blocked-words filter"), cfg.filterProfanity, () => setCfg({ filterProfanity: !cfg.filterProfanity }))}
              {toggle(L("حذف الروابط قبل النطق", "Strip links before speaking"), cfg.filterLinks, () => setCfg({ filterLinks: !cfg.filterLinks }))}
              {toggle(L("حذف الإيموجي قبل النطق", "Strip emoji before speaking"), cfg.filterEmoji, () => setCfg({ filterEmoji: !cfg.filterEmoji }))}
              <button type="button" onClick={() => speak(voice.sample)}
                className="tf-btn w-full rounded-2xl bg-gradient-to-l from-cyan-400 to-emerald-400 px-5 py-3 font-black text-black shadow-[0_14px_36px_rgba(34,211,238,.45)]">
                {L("اختبار الصوت", "Test voice")} — {voice.name}
              </button>
            </div>
          </section>

          <section className="tf-tts-card rounded-[26px] p-5" aria-label={L("تجربة وطابور القراءة", "Test and reading queue")}>
            <h2 className="tf-tts-h text-[19px] font-black">{L("جرّب كتعليق شات", "Try as a chat comment")}</h2>
            <div className="mt-3 space-y-2">
              <input value={ttsTest} onChange={(e) => setTtsTest(e.target.value)}
                placeholder={L("اكتب تعليقاً ليقرأه البوت…", "Write a comment for the bot to read…")}
                aria-label={L("نص التجربة", "Test text")} className={`${inputCls} w-full`} />
              <div className="flex flex-wrap gap-2">
                <input value={ttsName} onChange={(e) => setTtsName(e.target.value)}
                  placeholder={L("اسم المعلق", "Commenter name")} aria-label={L("اسم المعلق", "Commenter name")} className={inputCls} />
                <TfSelect value={ttsPlatform} ariaLabel={L("المنصة", "Platform")} onChange={setTtsPlatform}
                  options={[["tiktok", "TikTok"], ["kick", "Kick"]] as [string, string][]} />
                <TfSelect value={ttsRole} ariaLabel={L("فئة المعلق", "Commenter group")} onChange={setTtsRole}
                  options={[["everyone", L("مشاهد", "Viewer")], ["follower", L("متابع", "Follower")], ["sub", L("مشترك", "Subscriber")], ["mod", L("مشرف", "Moderator")]] as [string, string][]} />
                <button type="button" onClick={enqueueTest}
                  className="rounded-xl bg-gradient-to-l from-cyan-400 to-emerald-400 px-4 py-2.5 font-black text-black">{L("اقرأ الآن", "Speak now")}</button>
              </div>
              {ttsMsg && <p role="status" className="text-[13px] font-bold text-cyan-200">{ttsMsg}</p>}
            </div>
            <h3 className="tf-tts-h mt-5 text-[16px] font-black">{L("طابور القراءة", "Reading queue")} ({queue.length})</h3>
            <div className="mt-2 space-y-2">
              {queue.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-cyan-300/30 bg-cyan-500/[0.07] p-4 text-center text-[13px] text-zinc-300">
                  {L("الطابور فارغ — التعليقات المقروءة تظهر هنا.", "Queue is empty — spoken comments appear here.")}
                </p>
              ) : queue.map((q, i) => (
                <div key={q.id} className={`tf-tts-row flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${i === 0 ? "tf-tts-row-live" : ""}`}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-emerald-400 text-[13px] font-black text-black" aria-hidden="true">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold">{q.text}</p>
                    <p className="text-[11px] font-bold text-zinc-400">{q.by} • {q.platform === "kick" ? "Kick" : "TikTok"}</p>
                  </div>
                  <button type="button" aria-label={`${L("حذف", "Remove")} ${q.text}`}
                    onClick={() => saveQueue(queue.filter((x) => x.id !== q.id))}
                    className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-zinc-300">{L("حذف", "Remove")}</button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={queue.length === 0}
                onClick={() => { const q = queue[0]!; speak(renderTemplate(q.by, q.text, q.platform)); saveQueue(queue.slice(1)); }}
                className="rounded-xl bg-cyan-500/20 px-4 py-2.5 text-[13px] font-black text-cyan-100 disabled:opacity-40">{L("قراءة التالي", "Speak next")}</button>
              <button type="button" onClick={() => { try { speechSynthesis.cancel(); } catch { /* noop */ } }}
                className="rounded-xl bg-white/10 px-4 py-2.5 text-[13px] font-black text-zinc-100">{L("إيقاف النطق", "Stop speaking")}</button>
              <button type="button" disabled={queue.length === 0} onClick={() => saveQueue(queue.slice(1))}
                className="rounded-xl bg-white/10 px-4 py-2.5 text-[13px] font-black text-zinc-100 disabled:opacity-40">{L("تخطي", "Skip")}</button>
              <button type="button" disabled={queue.length === 0} onClick={() => saveQueue([])}
                className="rounded-xl bg-rose-500/20 px-4 py-2.5 text-[13px] font-black text-rose-100 disabled:opacity-40">{L("مسح الطابور", "Clear queue")}</button>
            </div>
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="tf-tts-card rounded-[26px] p-5" aria-label={L("الصلاحيات ونوع التعليق", "Permissions and comment type")}>
            <h2 className="tf-tts-h text-[19px] font-black">{L("الصلاحيات ونوع التعليق", "Permissions & comment type")}</h2>
            <div className="mt-3 space-y-2">
              {toggle(L("الكل يقدر يخلي البوت يقرأ", "Everyone can trigger TTS"), cfg.permEveryone, () => setCfg({ permEveryone: !cfg.permEveryone }))}
              {toggle(L("المتابعون", "Followers"), cfg.permFollowers, () => setCfg({ permFollowers: !cfg.permFollowers }))}
              {toggle(L("المشتركون", "Subscribers"), cfg.permSubs, () => setCfg({ permSubs: !cfg.permSubs }))}
              {toggle(L("المشرفون", "Moderators"), cfg.permMods, () => setCfg({ permMods: !cfg.permMods }))}
            </div>
            <label className="mt-4 block text-[13px] font-bold">
              <span className="mb-1.5 block">{L("نوع التعليق المقروء", "Comment type read")}</span>
              <TfSelect value={cfg.commentType} ariaLabel={L("نوع التعليق", "Comment type")} onChange={(v) => setCfg({ commentType: v })}
                options={[["any", L("أي تعليق", "Any comment")], ["prefix", L("يبدأ ببادئة", "Starts with a prefix")], ["command", L("أمر مخصص", "Custom command")]] as [string, string][]} />
            </label>
            {cfg.commentType === "prefix" && (
              <label className="mt-3 block text-[13px] font-bold">
                <span className="mb-1.5 block">{L("البادئة", "Prefix")}</span>
                <input value={cfg.prefix} onChange={(e) => setCfg({ prefix: e.target.value })} dir="ltr"
                  aria-label={L("بادئة التعليق", "Comment prefix")} className={`${inputCls} w-full`} />
              </label>
            )}
            {cfg.commentType === "command" && (
              <label className="mt-3 block text-[13px] font-bold">
                <span className="mb-1.5 block">{L("الأمر المخصص", "Custom command")}</span>
                <input value={cfg.command} onChange={(e) => setCfg({ command: e.target.value })} dir="ltr"
                  aria-label={L("أمر النطق المخصص", "Custom TTS command")} className={`${inputCls} w-full`} />
              </label>
            )}
            <h3 className="tf-tts-h mt-5 text-[16px] font-black">{L("أحداث تُقرأ بصوت عالٍ", "Events read aloud")}</h3>
            <div className="mt-2 space-y-2">
              {toggle(L("الهدايا", "Gifts"), cfg.evGift, () => setCfg({ evGift: !cfg.evGift }))}
              {toggle(L("متابع جديد", "New follower"), cfg.evFollow, () => setCfg({ evFollow: !cfg.evFollow }))}
              {toggle(L("المشاركات", "Shares"), cfg.evShare, () => setCfg({ evShare: !cfg.evShare }))}
              {toggle(L("الإعجاب (تكبيس)", "Likes (taps)"), cfg.evLike, () => setCfg({ evLike: !cfg.evLike }))}
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-zinc-400">
              {L("قراءة شات وأحداث TikTok وKick تلقائياً تتفعل مع الربط الرسمي للشات؛ التجربة والطابور شغالين هلق فعلياً.",
                "Automatic TikTok/Kick chat and event reading activates with official chat linking; testing and the queue work for real now.")}
            </p>
          </section>

          <section className="tf-tts-card rounded-[26px] p-5" aria-label={L("الحدود والقالب والحظر", "Limits, template and blocks")}>
            <h2 className="tf-tts-h text-[19px] font-black">{L("الحدود وقالب الرسالة", "Limits & message template")}</h2>
            <div className="mt-3 space-y-3">
              {slider(L("أقصى أحرف للتعليق", "Max characters per comment"), cfg.maxChars, 20, 500, (v) => setCfg({ maxChars: v }))}
              {slider(L("تهدئة بين القراءات (ثواني)", "Cooldown between reads (seconds)"), cfg.cooldown, 0, 60, (v) => setCfg({ cooldown: v }))}
              {toggle(L("منع تكرار نفس النص", "Block repeated text"), cfg.antiRepeat, () => setCfg({ antiRepeat: !cfg.antiRepeat }))}
              <label className="block text-[13px] font-bold">
                <span className="mb-1.5 block">{L("قالب الرسالة — المتغيرات: {name} {text} {platform}", "Message template — variables: {name} {text} {platform}")}</span>
                <input value={cfg.template} onChange={(e) => setCfg({ template: e.target.value })}
                  aria-label={L("قالب رسالة النطق", "TTS message template")} className={`${inputCls} w-full`} />
              </label>
              <div className="tf-tts-row rounded-2xl px-4 py-3">
                <p className="text-[11px] font-black text-cyan-300">{L("معاينة حية", "Live preview")}</p>
                <p className="mt-1 text-[14px] font-bold">{renderTemplate(ttsName.trim() || L("مشاهد", "Viewer"), ttsTest.trim() || L("أهلاً بالجميع", "Hello everyone"), ttsPlatform)}</p>
              </div>
            </div>
            <h3 className="tf-tts-h mt-5 text-[16px] font-black">{L("كلمات محظورة", "Blocked words")}</h3>
            <div className="mt-2 flex gap-2">
              <input value={ttsWordDraft} onChange={(e) => setTtsWordDraft(e.target.value)}
                placeholder={L("كلمة محظورة…", "Blocked word…")} aria-label={L("كلمة محظورة جديدة", "New blocked word")} className={inputCls} />
              <button type="button" onClick={() => { const w = ttsWordDraft.trim(); if (w) { setList("tts-block-words", [...blockWords, w]); setTtsWordDraft(""); } }}
                className="rounded-xl bg-rose-500 px-4 py-2.5 font-black text-white">{L("حظر", "Block")}</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {blockWords.length === 0 && <p className="text-[12px] text-zinc-500">{L("لا كلمات محظورة بعد.", "No blocked words yet.")}</p>}
              {blockWords.map((w, i) => (
                <button key={`${w}-${i}`} type="button" aria-label={`${L("إزالة", "Remove")} ${w}`}
                  onClick={() => setList("tts-block-words", blockWords.filter((_, x) => x !== i))}
                  className="rounded-full bg-rose-500/20 px-3 py-1.5 text-[12px] font-black text-rose-100">{w} ✕</button>
              ))}
            </div>
            <h3 className="tf-tts-h mt-5 text-[16px] font-black">{L("مستخدمون محظورون من النطق", "Users blocked from TTS")}</h3>
            <div className="mt-2 flex gap-2">
              <input value={ttsUserDraft} onChange={(e) => setTtsUserDraft(e.target.value)}
                placeholder={L("اسم مستخدم…", "Username…")} aria-label={L("مستخدم محظور جديد", "New blocked user")} className={inputCls} />
              <button type="button" onClick={() => { const u = ttsUserDraft.trim(); if (u) { setList("tts-block-users", [...blockUsers, u]); setTtsUserDraft(""); } }}
                className="rounded-xl bg-rose-500 px-4 py-2.5 font-black text-white">{L("حظر", "Block")}</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {blockUsers.length === 0 && <p className="text-[12px] text-zinc-500">{L("لا مستخدمين محظورين بعد.", "No blocked users yet.")}</p>}
              {blockUsers.map((u, i) => (
                <button key={`${u}-${i}`} type="button" aria-label={`${L("إزالة", "Remove")} ${u}`}
                  onClick={() => setList("tts-block-users", blockUsers.filter((_, x) => x !== i))}
                  className="rounded-full bg-rose-500/20 px-3 py-1.5 text-[12px] font-black text-rose-100">{u} ✕</button>
              ))}
            </div>
          </section>
        </div>
      </main>
    );
  };
  const startAlertsPage = () => {
    const kickLinked = isLinked("kick");
    const tiktokLinked = isLinked("tiktok");
    const live = Boolean(conn.kickLive);
    type AlertCfg = { tiktokOn: boolean; kickOn: boolean; msg: string; inApp: boolean;
      scene: string; sceneDesign: number; sceneColor: string; sceneFont: number; testAt: number };
    const cfg0: AlertCfg = { tiktokOn: true, kickOn: true,
      msg: L("بدأ بث {name} الآن على {platform}! {title}", "{name} just went live on {platform}! {title}"),
      inApp: true, scene: "start", sceneDesign: 0, sceneColor: "#F59E0B", sceneFont: 22, testAt: 0 };
    let cfg = cfg0;
    try { cfg = { ...cfg0, ...JSON.parse(listOf("start-alert-settings")[0] ?? "{}") }; } catch { /* defaults */ }
    const setCfg = (part: Partial<AlertCfg>) =>
      setList("start-alert-settings", [JSON.stringify({ ...cfg, ...part })]);
    type LogEntry = { text: string; platform: string; kind: string; at: number };
    const log: LogEntry[] = listOf("start-log")
      .map((x) => { try { return JSON.parse(x) as LogEntry; } catch { return null; } })
      .filter((x): x is LogEntry => !!x && typeof x.text === "string");
    type SmartEntry = { id: number; text: string; every: number; platform: string; on: boolean };
    const smart: SmartEntry[] = listOf("start-smart")
      .map((x) => { try { return JSON.parse(x) as SmartEntry; } catch { return null; } })
      .filter((x): x is SmartEntry => !!x && typeof x.text === "string");
    const saveSmart = (entries: SmartEntry[]) =>
      setList("start-smart", entries.slice(0, 30).map((e) => JSON.stringify(e)));
    const renderMsg = (platform: string) => cfg.msg
      .replaceAll("{name}", session.name)
      .replaceAll("{platform}", platform)
      .replaceAll("{title}", conn.kickInfo?.title || L("بث مباشر جديد", "New live stream"))
      .replaceAll("{viewers}", String(live && typeof conn.kickInfo?.viewers === "number" ? conn.kickInfo.viewers : 0));
    const fireTest = () => {
      const text = renderMsg("Kick");
      if (cfg.inApp) setAlertToast(text);
      setLists([
        ["start-alert-settings", [JSON.stringify({ ...cfg, testAt: Date.now() })]],
        ["start-log", [{ text, platform: "kick", kind: "test", at: Date.now() }, ...log].slice(0, 30).map((e) => JSON.stringify(e))],
      ]);
      window.setTimeout(() => setAlertToast(""), 6000);
    };
    const copyText = async () => {
      try { await navigator.clipboard.writeText(renderMsg("Kick")); setAlertCopied(true); }
      catch { setAlertCopied(false); }
      window.setTimeout(() => setAlertCopied(false), 2500);
    };
    const scenes = [
      { id: "start", label: L("فقرة البداية", "Starting soon"), sub: L("البث يبدأ بعد قليل", "Stream starting soon"), hue: 150 },
      { id: "break", label: L("استراحة", "Break"), sub: L("راجعين بعد لحظات", "Back in a moment"), hue: 200 },
      { id: "end", label: L("الختام", "Ending"), sub: L("شكراً لحضوركم", "Thanks for watching"), hue: 335 },
    ];
    const toggle = (label: string, on: boolean, flip: () => void) => (
      <button type="button" onClick={flip} aria-pressed={on}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-start">
        <span className="text-[14px] font-bold">{label}</span>
        <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-gradient-to-l from-amber-400 to-rose-500" : "bg-white/15"}`} aria-hidden="true">
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
        </span>
      </button>
    );
    return (
      <main className="tf-stagger space-y-4 pt-1">
        {alertToast && (
          <div role="status" className="tf-alert-toast rounded-[22px] border border-amber-300/50 bg-gradient-to-l from-amber-500/25 to-rose-500/20 px-5 py-4 text-center shadow-[0_20px_50px_rgba(0,0,0,.5),0_0_40px_rgba(245,158,11,.3)]">
            <p className="text-[12px] font-black text-amber-200">{L("تنبيه داخل التطبيق", "In-app alert")}</p>
            <p className="mt-1 text-[17px] font-black">{alertToast}</p>
          </div>
        )}
        <section className="tf-alerts-hero rounded-[28px] border border-amber-300/35 p-6" aria-label={L("تنبيهات بدء بث", "Stream-start alerts")}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="tf-icon" style={{ width: 68, height: 68, ["--h" as string]: 38 }} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15zM10 21a2 2 0 0 0 4 0" /></svg>
            </span>
            <div className="min-w-[220px] flex-1">
              <h1 className="text-[30px] font-black italic tracking-tight sm:text-[36px]">{L("تنبيهات بدء بث", "Stream-start alerts")}</h1>
              <p className="mt-1 text-[14px] leading-relaxed text-zinc-300">
                {L("تنبيه فوري عند بدء بثك على TikTok وKick، مع فقرات بداية واستراحة وختام وتنبيهات ذكية دورية — كل شي مجاني ومحفوظ.",
                  "Instant alerts when you go live on TikTok and Kick, with start/break/end scenes and smart periodic alerts — all free and saved.")}
              </p>
            </div>
            <span className="rounded-full bg-amber-400 px-3.5 py-1.5 text-[11.5px] font-black text-black shadow-[0_0_26px_rgba(245,158,11,.55)]">{L("مجاني بالكامل", "Fully free")}</span>
          </div>
          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            <div className="rounded-[24px] border border-pink-400/30 bg-black/30 p-5">
              <div className="flex items-center gap-3">
                <span className="tf-disc-tt flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[18px] font-black text-white" aria-hidden="true">♪</span>
                <div className="min-w-0 flex-1">
                  <p className="font-black" dir="ltr">TikTok</p>
                  <p className="text-[12px] font-bold text-zinc-400">{tiktokLinked ? `@${data.tiktokUsername}` : L("غير مربوط", "Not linked")} • {L("كشف بدء البث بانتظار الربط الرسمي", "Live detection awaits official linking")}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-[11px] font-black ${cfg.tiktokOn ? "bg-emerald-500/25 text-emerald-200" : "bg-white/10 text-zinc-400"}`}>{cfg.tiktokOn ? L("مفعّل", "On") : L("مطفأ", "Off")}</span>
              </div>
              <div className="mt-3">{toggle(L("تنبيه بدء بث TikTok", "TikTok live-start alert"), cfg.tiktokOn, () => setCfg({ tiktokOn: !cfg.tiktokOn }))}</div>
            </div>
            <div className="rounded-[24px] border border-emerald-400/30 bg-black/30 p-5">
              <div className="flex items-center gap-3">
                <span className="tf-disc-kick flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[18px] font-black text-[#53FC18]" aria-hidden="true">K</span>
                <div className="min-w-0 flex-1">
                  <p className="font-black" dir="ltr">Kick</p>
                  <p className="text-[12px] font-bold text-zinc-400">
                    {live ? <span className="text-[#a7f97e]">{L("مباشر الآن", "Live now")}{conn.kickInfo?.title ? ` • ${conn.kickInfo.title}` : ""}</span>
                      : kickLinked ? `@${data.kickUsername} • ${L("غير مباشر — الكشف الحقيقي يعمل من API Kick", "Offline — real detection runs via Kick API")}`
                      : L("غير مربوط", "Not linked")}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-[11px] font-black ${cfg.kickOn ? "bg-emerald-500/25 text-emerald-200" : "bg-white/10 text-zinc-400"}`}>{cfg.kickOn ? L("مفعّل", "On") : L("مطفأ", "Off")}</span>
              </div>
              <div className="mt-3 flex gap-2">
                <div className="flex-1">{toggle(L("تنبيه بدء بث Kick", "Kick live-start alert"), cfg.kickOn, () => setCfg({ kickOn: !cfg.kickOn }))}</div>
                <button type="button" onClick={() => void checkConn("kick")} className="shrink-0 rounded-2xl bg-white/10 px-4 font-black text-zinc-100">{L("فحص الآن", "Check now")}</button>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("رسالة التنبيه وقنوات الإرسال", "Alert message and channels")}>
            <h2 className="text-[19px] font-black">{L("رسالة التنبيه", "Alert message")}</h2>
            <textarea value={cfg.msg} onChange={(e) => setCfg({ msg: e.target.value.slice(0, 240) })} rows={3}
              aria-label={L("رسالة التنبيه", "Alert message")}
              className="mt-3 w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-[15px] leading-relaxed outline-none" />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["{name}", "{platform}", "{title}", "{viewers}"].map((v) => (
                <button key={v} type="button" dir="ltr" onClick={() => setCfg({ msg: `${cfg.msg} ${v}`.slice(0, 240) })}
                  className="rounded-full bg-amber-500/15 px-3 py-1.5 text-[12px] font-black text-amber-200">{v}</button>
              ))}
            </div>
            <div className="mt-3 rounded-2xl border border-amber-300/30 bg-gradient-to-l from-amber-500/15 to-rose-500/10 p-4">
              <p className="text-[11px] font-black text-amber-200">{L("معاينة حية", "Live preview")}</p>
              <p className="mt-1 text-[16px] font-black leading-relaxed">{renderMsg("Kick")}</p>
            </div>
            <h3 className="mt-5 text-[16px] font-black">{L("قنوات الإرسال", "Delivery channels")}</h3>
            <div className="mt-2 space-y-2">
              {toggle(L("تنبيه داخل التطبيق", "In-app alert"), cfg.inApp, () => setCfg({ inApp: !cfg.inApp }))}
            </div>
            <p className="mt-3 text-[13px] font-bold text-zinc-300">{L("رابط ودجت التنبيه الشفاف", "Transparent alert widget link")}</p>
            {linkRow("start-alert")}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={fireTest} className="tf-btn rounded-2xl bg-gradient-to-l from-amber-500 to-rose-500 px-5 py-3 font-black text-white">{L("تجربة تنبيه فورية", "Test alert now")}</button>
              <button type="button" onClick={() => void copyText()} className="rounded-2xl bg-white/10 px-5 py-3 font-black text-zinc-100">{alertCopied ? L("تم النسخ ✓", "Copied ✓") : L("نسخ نص التنبيه", "Copy alert text")}</button>
            </div>
          </section>

          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("فقرات البث", "Stream scenes")}>
            <h2 className="text-[19px] font-black">{L("فقرات بداية / بريك / ختام", "Start / break / end scenes")}</h2>
            <p className="mt-1 text-[12px] text-zinc-400">{L("رابط واحد للفقرات الثلاث — بدّل الفقرة من هنا ويتحدث الودجت فوراً.", "One link for all three scenes — switch here and the widget updates instantly.")}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {scenes.map((s) => (
                <button key={s.id} type="button" aria-pressed={cfg.scene === s.id}
                  onClick={() => setLists([
                    ["start-alert-settings", [JSON.stringify({ ...cfg, scene: s.id })]],
                    ["start-log", [{ text: `${L("تشغيل فقرة", "Scene started")}: ${s.label}`, platform: "scene", kind: "scene", at: Date.now() }, ...log].slice(0, 30).map((e) => JSON.stringify(e))],
                  ])}
                  className={`rounded-[20px] border px-3 py-4 text-center ${cfg.scene === s.id ? "border-amber-300/70 bg-amber-500/15" : "border-white/10 bg-black/25"}`}>
                  <span className="tf-icon mx-auto" style={{ width: 38, height: 38, ["--h" as string]: s.hue }} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      {s.id === "start" ? <path d="M7 5v14l12-7z" /> : s.id === "break" ? <path d="M8 5v14M16 5v14" /> : <path d="M6 6h12v12H6z" />}
                    </svg>
                  </span>
                  <p className="mt-2 text-[13px] font-black">{s.label}</p>
                  <p className="text-[11px] font-bold text-zinc-400">{s.sub}</p>
                  {cfg.scene === s.id && <p className="mt-1 text-[11px] font-black text-amber-200">{L("تعمل الآن", "Now showing")}</p>}
                </button>
              ))}
            </div>
            {linkRow("scene")}
            <h3 className="mt-5 text-[16px] font-black">{L("تخصيص المظهر", "Appearance")}</h3>
            <p className="mt-2 text-[13px] font-bold text-zinc-300">{L("التصميم", "Design")}</p>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((d) => (
                <button key={d} type="button" aria-pressed={cfg.sceneDesign === d} aria-label={`${L("تصميم", "Design")} ${d + 1}`}
                  onClick={() => setCfg({ sceneDesign: d })}
                  className={`h-12 border-2 ${cfg.sceneDesign === d ? "border-white" : "border-white/15"}`}
                  style={{ borderRadius: [16, 999, 6, 26][d], background: d === 1 ? `linear-gradient(135deg, ${cfg.sceneColor}55, rgba(0,0,0,.6))` : d === 3 ? `linear-gradient(160deg, rgba(255,255,255,.16), ${cfg.sceneColor}33)` : "rgba(0,0,0,.45)", borderColor: cfg.sceneDesign === d ? "#fff" : cfg.sceneColor }} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-[13px] font-bold">
                {L("اللون", "Color")}
                <input type="color" value={cfg.sceneColor} aria-label={L("لون الفقرة", "Scene color")}
                  onChange={(e) => setCfg({ sceneColor: e.target.value })} className="h-10 w-14 cursor-pointer rounded-xl bg-transparent" />
              </label>
              <label className="min-w-[180px] flex-1 text-[13px] font-bold">
                {L("حجم الخط", "Font size")}: {cfg.sceneFont}
                <input type="range" min={14} max={36} value={cfg.sceneFont} aria-label={L("حجم خط الفقرة", "Scene font size")}
                  onChange={(e) => setCfg({ sceneFont: Number(e.target.value) })} className="mt-1 w-full accent-amber-400" />
              </label>
            </div>
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("تنبيهات ذكية دورية", "Smart periodic alerts")}>
            <h2 className="text-[19px] font-black">{L("تنبيهات ذكية أثناء البث", "Smart alerts during stream")}</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">{L("تتكرر كل عدد دقائق تختاره أثناء البث المباشر على Kick والتطبيق مفتوح، وتُسجل في السجل.", "Repeat every chosen minutes while live on Kick with the app open, and are recorded in the log.")}</p>
            <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => {
              e.preventDefault();
              if (!smartDraft.trim()) return;
              saveSmart([{ id: Date.now(), text: smartDraft.trim().slice(0, 160), every: Math.max(1, Math.min(120, smartEvery || 15)), platform: smartPlatform, on: true }, ...smart]);
              setSmartDraft("");
            }}>
              <input value={smartDraft} onChange={(e) => setSmartDraft(e.target.value)} placeholder={L("مثال: ذكّرهم بالمتابعة والمشاركة", "e.g. Remind them to follow and share")} aria-label={L("نص التنبيه الذكي", "Smart alert text")}
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none" />
              <label className="flex items-center gap-1.5 text-[12px] font-bold">
                {L("كل", "Every")}
                <input type="number" min={1} max={120} value={smartEvery} aria-label={L("كل كم دقيقة", "Every how many minutes")}
                  onChange={(e) => setSmartEvery(Number(e.target.value))}
                  className="w-[72px] rounded-xl border border-white/10 bg-black/30 px-2 py-2.5 text-center text-[14px] outline-none" />
                {L("دقيقة", "min")}
              </label>
              <TfSelect value={smartPlatform} ariaLabel={L("المنصة", "Platform")} onChange={(v) => setSmartPlatform(v)} className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] font-bold" options={[["kick", "Kick"], ["tiktok", "TikTok"], ["both", L("المنصتان", "Both")]] as [string, string][]} />
              <button type="submit" className="rounded-xl bg-gradient-to-l from-amber-500 to-rose-500 px-4 py-2.5 font-black text-white">{L("إنشاء", "Create")}</button>
            </form>
            <div className="mt-3 space-y-2">
              {smart.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-4 text-center text-[13px] text-zinc-400">{L("لا تنبيهات ذكية بعد — أنشئ أول تنبيه دوري.", "No smart alerts yet — create your first periodic alert.")}</p>
              ) : smart.map((s) => (
                <div key={s.id} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/25 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold">{s.text}</p>
                    <p className="text-[11px] font-bold text-zinc-400">{L("كل", "Every")} {s.every} {L("دقيقة", "min")} • {s.platform === "both" ? L("المنصتان", "Both") : s.platform === "kick" ? "Kick" : "TikTok"}</p>
                  </div>
                  <button type="button" aria-pressed={s.on} aria-label={`${L("تفعيل", "Toggle")} ${s.text}`}
                    onClick={() => saveSmart(smart.map((x) => x.id === s.id ? { ...x, on: !x.on } : x))}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black ${s.on ? "bg-emerald-500/25 text-emerald-200" : "bg-white/10 text-zinc-400"}`}>{s.on ? L("مفعّل", "On") : L("مطفأ", "Off")}</button>
                  <button type="button" aria-label={`${L("حذف", "Delete")} ${s.text}`}
                    onClick={() => saveSmart(smart.filter((x) => x.id !== s.id))}
                    className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-zinc-300">{L("حذف", "Delete")}</button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("سجل التنبيهات", "Alert log")}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[19px] font-black">{L("سجل التنبيهات", "Alert log")}</h2>
              {log.length > 0 && (
                <button type="button" onClick={() => setList("start-log", [])} className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black text-zinc-300">{L("مسح السجل", "Clear log")}</button>
              )}
            </div>
            <div className="mt-3 space-y-2 overflow-y-auto pe-1" style={{ maxHeight: 420 }}>
              {log.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-4 text-center text-[13px] text-zinc-400">{L("لا تنبيهات مسجلة بعد — جرّب تنبيهاً فورياً أو ابدأ بث Kick.", "No alerts logged yet — try a test alert or go live on Kick.")}</p>
              ) : log.map((e, i) => (
                <div key={`${e.at}-${i}`} className="rounded-2xl border border-white/10 bg-black/25 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${e.platform === "kick" ? "bg-emerald-500/20 text-emerald-200" : e.platform === "tiktok" ? "bg-pink-500/20 text-pink-200" : "bg-amber-500/20 text-amber-200"}`}>
                      {e.platform === "kick" ? "Kick" : e.platform === "tiktok" ? "TikTok" : L("فقرة", "Scene")}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-black text-zinc-300">
                      {e.kind === "test" ? L("تجريبي", "Test") : e.kind === "smart" ? L("ذكي دوري", "Smart") : e.kind === "scene" ? L("فقرة", "Scene") : L("بدء بث", "Live start")}
                    </span>
                    <span className="ms-auto text-[11px] font-bold text-zinc-500">{new Date(e.at).toLocaleString()}</span>
                  </div>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-zinc-200">{e.text}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    );
  };

  const summariesPage = () => {
    const kickLinked = isLinked("kick");
    const tiktokLinked = isLinked("tiktok");
    const live = Boolean(conn.kickLive);
    const peak = Math.max(0, Number(listOf("viewers-peak")[0]) || 0,
      live && typeof conn.kickInfo?.viewers === "number" ? conn.kickInfo.viewers : 0);
    type ChatEntry = { name: string; text: string; kind: string; platform: string; at: number };
    const chatEntries: ChatEntry[] = listOf("room-chat")
      .map((x) => { try { return JSON.parse(x) as ChatEntry; } catch { return null; } })
      .filter((x): x is ChatEntry => !!x && typeof x.text === "string");
    const gifts = chatEntries.filter((e) => e.kind === "gift");
    const comments = chatEntries.filter((e) => e.kind === "comment");
    const questions = chatEntries.filter((e) => e.kind === "question");
    const supporterMap = new Map<string, number>();
    gifts.forEach((g) => supporterMap.set(g.name, (supporterMap.get(g.name) ?? 0) + 1));
    const supporters = [...supporterMap.entries()].map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    const totalInteractions = comments.length + gifts.length + questions.length;
    const health = Math.min(100, Math.round(
      (kickLinked ? 20 : 0) + (tiktokLinked ? 20 : 0) + (peak > 0 ? 20 : 0)
      + Math.min(20, totalInteractions * 2) + (supporters.length > 0 ? 20 : 0)));
    type SummaryCfg = { bg: number; msg: string; showSupporters: boolean; showLikes: boolean;
      showShares: boolean; topN: number; showViews: boolean; hideCoins: boolean };
    const cfg0: SummaryCfg = { bg: 0, msg: L("شكراً من القلب لكل من حضر ودعم البث", "Thank you from the heart to everyone who joined and supported"),
      showSupporters: true, showLikes: true, showShares: true, topN: 5, showViews: true, hideCoins: false };
    let cfg = cfg0;
    try { cfg = { ...cfg0, ...JSON.parse(listOf("summary-settings")[0] ?? "{}") }; } catch { /* defaults */ }
    const setCfg = (part: Partial<SummaryCfg>) =>
      setList("summary-settings", [JSON.stringify({ ...cfg, ...part })]);
    const sessionCards = [
      { label: L("الأرباح", "Earnings"), value: "0", sub: L("لا بيانات أرباح حقيقية بعد", "No real earnings data yet"), hue: 42, path: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v10M15 8.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.8 6 4.6 0 1.3-1.3 2.2-3 2.2-1.3 0-2.4-.5-3-1.5" },
      { label: L("مدة الجلسة", "Session duration"), value: roomStartedAt ? `${String(Math.floor(Math.max(0, Math.floor((roomNow - roomStartedAt) / 1000)) / 3600)).padStart(2, "0")}:${String(Math.floor(Math.max(0, Math.floor((roomNow - roomStartedAt) / 1000)) % 3600 / 60)).padStart(2, "0")}:${String(Math.max(0, Math.floor((roomNow - roomStartedAt) / 1000)) % 60).padStart(2, "0")}` : "00:00:00", sub: roomStartedAt ? L("منذ فتح غرفة المباشر", "Since opening the live room") : L("تبدأ من غرفة المباشر", "Starts in the live room"), hue: 190, path: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3.5 2" },
      { label: L("ذروة مشاهدين Kick", "Kick peak viewers"), value: peak.toLocaleString("en-US"), sub: peak > 0 ? L("رقم حقيقي مسجل", "Real recorded number") : L("تُسجل أثناء البث", "Recorded while live"), hue: 110, path: "M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" },
      { label: L("هدايا الجلسة", "Session gifts"), value: gifts.length.toLocaleString("en-US"), sub: L("من شات غرفة المباشر", "From live-room chat"), hue: 335, path: "M4 11h16v9H4zM12 11v9M4 7h16v4H4zM12 7a3 3 0 1 1 3-3c0 2-3 3-3 3Zm0 0a3 3 0 1 0-3-3c0 2 3 3 3 3Z" },
      { label: L("تكبيس (تجريبي)", "Taps (test)"), value: testTaps.toLocaleString("en-US"), sub: L("الحقيقي بانتظار ربط TikTok", "Real taps await TikTok linking"), hue: 200, path: "M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7Z" },
      { label: L("متابعون جدد", "New followers"), value: "0", sub: L("يظهرون بعد الربط الرسمي", "Shown after official linking"), hue: 265, path: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10 10v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" },
      { label: L("رسائل الشات", "Chat messages"), value: chatEntries.length.toLocaleString("en-US"), sub: L("تعليقات وهدايا وأسئلة", "Comments, gifts, questions"), hue: 160, path: "M4 5h16v11H9l-5 4V5Zm4 4h8M8 12h5" },
    ];
    const donut = [
      { label: L("تعليقات", "Comments"), value: comments.length, color: "#38bdf8" },
      { label: L("هدايا", "Gifts"), value: gifts.length, color: "#f59e0b" },
      { label: L("أسئلة", "Questions"), value: questions.length, color: "#f472b6" },
    ];
    let donutAcc = 0;
    const donutSegs = donut.map((d) => {
      const frac = totalInteractions ? d.value / totalInteractions : 0;
      const seg = { ...d, dash: `${frac * 264} 264`, offset: -donutAcc * 264 };
      donutAcc += frac;
      return seg;
    });
    const summaryText = [
      `Tik Fynum — ${L("ملخص البث", "Stream summary")}`,
      `${L("ذروة مشاهدين Kick", "Kick peak viewers")}: ${peak}`,
      `${L("هدايا الجلسة", "Session gifts")}: ${gifts.length}`,
      `${L("رسائل الشات", "Chat messages")}: ${chatEntries.length}`,
      supporters.length ? `${L("أكبر داعم", "Top supporter")}: ${supporters[0]?.name}` : "",
      cfg.msg,
    ].filter(Boolean).join("\n");
    const copySummary = async () => {
      try { await navigator.clipboard.writeText(summaryText); setSummaryCopied(true); }
      catch { setSummaryCopied(false); }
      window.setTimeout(() => setSummaryCopied(false), 2500);
    };
    const resetSummary = () => {
      setList("room-chat", []);
      setList("viewers-peak", ["0"]);
      setTestTaps(0);
      setSummaryResetArm(false);
    };
    const downloadThanks = () => {
      const canvas = thanksCanvasRef.current;
      if (!canvas) return;
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = "tik-fynum-thank-you.png";
      a.click();
    };
    const toggleRow = (label: string, on: boolean, flip: () => void) => (
      <button type="button" onClick={flip} aria-pressed={on}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-start">
        <span className="text-[14px] font-bold">{label}</span>
        <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-gradient-to-l from-amber-400 to-rose-500" : "bg-white/15"}`} aria-hidden="true">
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
        </span>
      </button>
    );
    return (
      <main className="tf-stagger space-y-4 pt-1">
        <section className="tf-summary-hero rounded-[28px] border border-amber-300/35 p-6" aria-label={L("ملخصات بث", "Stream summaries")}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="tf-icon" style={{ width: 68, height: 68, ["--h" as string]: 42 }} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h4" /></svg>
            </span>
            <div className="min-w-[220px] flex-1">
              <h1 className="text-[30px] font-black italic tracking-tight sm:text-[36px]">{L("ملخصات بث", "Stream summaries")}</h1>
              <p className="mt-1 text-[14px] leading-relaxed text-zinc-300">
                {L("ملخص جلستك على TikTok وKick بأرقام حقيقية أو صفر صادق، وصورة شكر جاهزة للمشاركة — كل شي مجاني.",
                  "Your TikTok and Kick session summary with real numbers or an honest zero, plus a ready-to-share thank-you image — all free.")}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="rounded-full bg-amber-400 px-3.5 py-1.5 text-[11.5px] font-black text-black shadow-[0_0_26px_rgba(245,158,11,.55)]">{L("مجاني بالكامل", "Fully free")}</span>
              <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-black ${live ? "border-[#53FC18]/50 bg-[#53FC18]/15 text-[#a7f97e]" : "border-white/20 bg-white/[0.06] text-zinc-300"}`}>
                <span className="tf-pulse-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                {live ? L("مباشر الآن على Kick", "Live now on Kick") : L("غير مباشر هلق", "Offline right now")}
              </span>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {sessionCards.map((c) => (
              <div key={c.label} className="rounded-[22px] border border-white/10 bg-black/30 px-3 py-4 text-center">
                <span className="tf-icon mx-auto" style={{ width: 40, height: 40, ["--h" as string]: c.hue }} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={c.path} /></svg>
                </span>
                <p className="tf-summary-num mt-2 text-[30px] font-black leading-none tabular-nums" dir="ltr">{c.value}</p>
                <p className="mt-1.5 text-[12px] font-black text-zinc-200">{c.label}</p>
                <p className="mt-0.5 text-[11px] font-bold text-zinc-500">{c.sub}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copySummary()}
              className="tf-btn rounded-2xl bg-gradient-to-l from-amber-500 to-rose-500 px-5 py-3 font-black text-white">
              {summaryCopied ? L("تم النسخ ✓", "Copied ✓") : L("مشاركة: نسخ الملخص", "Share: copy summary")}
            </button>
            {summaryResetArm ? (
              <>
                <button type="button" onClick={resetSummary} className="rounded-2xl bg-red-500 px-5 py-3 font-black text-white">{L("تأكيد إعادة الضبط", "Confirm reset")}</button>
                <button type="button" onClick={() => setSummaryResetArm(false)} className="rounded-2xl bg-white/10 px-5 py-3 font-black text-zinc-200">{L("إلغاء", "Cancel")}</button>
              </>
            ) : (
              <button type="button" onClick={() => setSummaryResetArm(true)} className="rounded-2xl bg-white/10 px-5 py-3 font-black text-zinc-200">{L("إعادة ضبط الجلسة", "Reset session")}</button>
            )}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-3">
          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("كبار الداعمين", "Top supporters")}>
            <h2 className="text-[18px] font-black">{L("كبار الداعمين", "Top supporters")}</h2>
            <div className="mt-3 space-y-2">
              {supporters.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-4 text-center text-[13px] leading-relaxed text-zinc-400">
                  {L("لا داعمين بعد في هذه الجلسة. الهدايا الحقيقية تظهر هنا بعد الربط الرسمي، وتجربة الهدية من غرفة المباشر تظهر أيضاً.",
                    "No supporters yet this session. Real gifts appear here after official linking; test gifts from the live room appear too.")}
                </p>
              ) : supporters.slice(0, 10).map((s, i) => (
                <div key={s.name} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-black ${i === 0 ? "bg-gradient-to-br from-amber-300 to-amber-600 text-black" : i === 1 ? "bg-gradient-to-br from-zinc-200 to-zinc-500 text-black" : i === 2 ? "bg-gradient-to-br from-orange-300 to-orange-700 text-black" : "bg-white/10 text-zinc-300"}`}>{i + 1}</span>
                  <p className="min-w-0 flex-1 truncate text-[14px] font-black">{s.name}</p>
                  <span className="shrink-0 rounded-full bg-amber-500/20 px-2.5 py-1 text-[11px] font-black text-amber-200">{s.count} {L("هدية", "gifts")}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("توزيع التفاعلات", "Interaction distribution")}>
            <h2 className="text-[18px] font-black">{L("توزيع التفاعلات", "Interaction distribution")}</h2>
            <div className="mt-3 flex items-center gap-4">
              <div className="relative h-32 w-32 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="13" />
                  {donutSegs.map((d) => (
                    <circle key={d.label} cx="50" cy="50" r="42" fill="none" stroke={d.color} strokeWidth="13"
                      strokeDasharray={d.dash} strokeDashoffset={d.offset} />
                  ))}
                </svg>
                <p className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[24px] font-black leading-none">{totalInteractions}</span>
                  <span className="text-[10px] font-bold text-zinc-400">{L("تفاعل", "interactions")}</span>
                </p>
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                {donut.map((d) => (
                  <div key={d.label} className="flex items-center gap-2 text-[13px] font-bold">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: d.color }} aria-hidden="true" />
                    <span className="flex-1">{d.label}</span>
                    <span className="tabular-nums text-zinc-300">{d.value} ({totalInteractions ? Math.round((d.value / totalInteractions) * 100) : 0}٪)</span>
                  </div>
                ))}
                {totalInteractions === 0 && <p className="text-[12px] leading-relaxed text-zinc-500">{L("لا تفاعلات مسجلة بعد في هذه الجلسة.", "No interactions recorded yet this session.")}</p>}
              </div>
            </div>
          </section>

          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("صحة التفاعل وتفاصيل الجلسة", "Engagement health and session details")}>
            <div className="flex items-center gap-4">
              <div className="relative h-24 w-24 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="10" />
                  <circle cx="50" cy="50" r="42" fill="none" stroke="url(#tfSummaryGrad)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(health / 100) * 264} 264`} />
                  <defs><linearGradient id="tfSummaryGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#f59e0b" /><stop offset="100%" stopColor="#fb7185" /></linearGradient></defs>
                </svg>
                <p className="absolute inset-0 flex items-center justify-center text-[22px] font-black">{health}٪</p>
              </div>
              <div>
                <h2 className="text-[18px] font-black">{L("مؤشر صحة التفاعل", "Engagement health")}</h2>
                <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">{L("محسوب من ربط المنصتين والذروة والتفاعلات والداعمين الفعليين.", "Computed from platform linking, peak, interactions and real supporters.")}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-[13px]">
              {[
                [L("TikTok", "TikTok"), tiktokLinked ? `@${data.tiktokUsername}` : L("غير مربوط", "Not linked")],
                [L("Kick", "Kick"), kickLinked ? `@${data.kickUsername}${live ? ` • ${L("مباشر", "live")}` : ""}` : L("غير مربوط", "Not linked")],
                [L("عنوان بث Kick", "Kick stream title"), conn.kickInfo?.title || L("يظهر عند البث", "Shows when live")],
                [L("متابعو Kick", "Kick followers"), typeof conn.kickInfo?.followers === "number" ? conn.kickInfo.followers.toLocaleString("en-US") : "—"],
                [L("أسئلة الشات", "Chat questions"), String(questions.length)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-2">
                  <span className="font-bold text-zinc-400">{k}</span>
                  <span className="min-w-0 truncate font-black">{v}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("صورة الشكر", "Thank-you image")}>
          <h2 className="text-[20px] font-black">{L("صورة شكر 9:16 للتنزيل", "Thank-you image 9:16")}</h2>
          <p className="mt-1 text-[13px] text-zinc-400">{L("خلفيات من صنعنا وإعدادات محفوظة في حسابك ومفتوحة مجاناً. المعاينة ببيانات توضيحية موسومة عند غياب الداعمين الحقيقيين.",
            "Our own backgrounds, settings saved to your account, free. Preview uses labeled demo data when there are no real supporters.")}</p>
          <div className="mt-4 grid gap-5 md:grid-cols-[280px_1fr]">
            <div>
              <canvas ref={thanksCanvasRef} width={540} height={960}
                className="w-full rounded-[24px] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,.55)]"
                role="img" aria-label={L("معاينة صورة الشكر", "Thank-you image preview")} />
              <button type="button" onClick={downloadThanks}
                className="tf-btn mt-3 w-full rounded-2xl bg-gradient-to-l from-amber-500 to-rose-500 px-5 py-3.5 font-black text-white">
                {L("تنزيل PNG", "Download PNG")}
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-[13px] font-black">{L("الخلفية", "Background")}</p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[
                    "linear-gradient(160deg,#7c3aed,#db2777)",
                    "linear-gradient(160deg,#0ea5e9,#6366f1)",
                    "linear-gradient(160deg,#059669,#84cc16)",
                    "linear-gradient(160deg,#f59e0b,#ef4444)",
                  ].map((g, i) => (
                    <button key={g} type="button" aria-label={`${L("خلفية", "Background")} ${i + 1}`} aria-pressed={cfg.bg === i}
                      onClick={() => setCfg({ bg: i })}
                      className={`h-14 rounded-2xl border-2 ${cfg.bg === i ? "border-white" : "border-white/15"}`} style={{ background: g }} />
                  ))}
                </div>
              </div>
              <label className="block">
                <span className="text-[13px] font-black">{L("رسالة الشكر", "Thank-you message")}</span>
                <input value={cfg.msg} onChange={(e) => setCfg({ msg: e.target.value.slice(0, 120) })}
                  aria-label={L("رسالة الشكر", "Thank-you message")}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none" />
              </label>
              <label className="block">
                <span className="text-[13px] font-black">{L("عدد الأوائل في الصورة", "Top count in image")}: {cfg.topN}</span>
                <input type="range" min={3} max={10} value={cfg.topN} aria-label={L("عدد الأوائل", "Top count")}
                  onChange={(e) => setCfg({ topN: Number(e.target.value) })} className="mt-2 w-full accent-amber-400" />
              </label>
              {toggleRow(L("إظهار أفضل الداعمين", "Show top supporters"), cfg.showSupporters, () => setCfg({ showSupporters: !cfg.showSupporters }))}
              {toggleRow(L("إظهار نجوم الإعجاب", "Show like stars"), cfg.showLikes, () => setCfg({ showLikes: !cfg.showLikes }))}
              {toggleRow(L("إظهار أبطال المشاركات", "Show share heroes"), cfg.showShares, () => setCfg({ showShares: !cfg.showShares }))}
              {toggleRow(L("إظهار المشاهدات", "Show views"), cfg.showViews, () => setCfg({ showViews: !cfg.showViews }))}
              {toggleRow(L("إخفاء العملات", "Hide coins"), cfg.hideCoins, () => setCfg({ hideCoins: !cfg.hideCoins }))}
            </div>
          </div>
        </section>
      </main>
    );
  };

  const roomPage = () => {
    const kickLinked = isLinked("kick");
    const tiktokLinked = isLinked("tiktok");
    const live = Boolean(conn.kickLive);
    const viewersNow = live && typeof conn.kickInfo?.viewers === "number" ? conn.kickInfo.viewers : 0;
    const peak = Math.max(viewersNow, Number(listOf("viewers-peak")[0]) || 0);
    type ChatEntry = { name: string; text: string; kind: string; platform: string; at: number };
    type NoteEntry = { text: string; priority: string; done: boolean; at: number };
    const chatEntries: ChatEntry[] = listOf("room-chat")
      .map((x) => { try { return JSON.parse(x) as ChatEntry; } catch { return null; } })
      .filter((x): x is ChatEntry => !!x && typeof x.text === "string");
    const noteEntries: NoteEntry[] = listOf("room-notes")
      .map((x) => { try { return JSON.parse(x) as NoteEntry; } catch { return null; } })
      .filter((x): x is NoteEntry => !!x && typeof x.text === "string");
    let aspect = "9:16";
    try { aspect = (JSON.parse(listOf("room-settings")[0] ?? "{}") as { aspect?: string }).aspect === "16:9" ? "16:9" : "9:16"; } catch { /* default vertical */ }
    type ModCfg = { open: boolean; slow: boolean; filterLinks: boolean; hideBlocked: boolean };
    const mod0: ModCfg = { open: true, slow: false, filterLinks: true, hideBlocked: true };
    let mod = mod0;
    try { mod = { ...mod0, ...JSON.parse(listOf("room-mod-settings")[0] ?? "{}") }; } catch { /* defaults */ }
    const setMod = (part: Partial<ModCfg>) => setList("room-mod-settings", [JSON.stringify({ ...mod, ...part })]);
    type IntCfg = { gifts: boolean; follows: boolean; shares: boolean; likes: boolean };
    const int0: IntCfg = { gifts: true, follows: true, shares: true, likes: true };
    let intCfg = int0;
    try { intCfg = { ...int0, ...JSON.parse(listOf("room-interactions-settings")[0] ?? "{}") }; } catch { /* defaults */ }
    const setInt = (part: Partial<IntCfg>) => setList("room-interactions-settings", [JSON.stringify({ ...intCfg, ...part })]);
    const muted = listOf("room-mute");
    const blocked = listOf("room-block");
    const elapsed = roomStartedAt ? Math.max(0, Math.floor((roomNow - roomStartedAt) / 1000)) : 0;
    const timerText = `${String(Math.floor(elapsed / 3600)).padStart(2, "0")}:${String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
    const gifts = chatEntries.filter((e) => e.kind === "gift");
    const coinBag = gifts.length * 100 + (Number(listOf("room-treasure")[0]) || 0);
    const saveChat = (entries: ChatEntry[]) => setList("room-chat", entries.slice(0, 200).map((e) => JSON.stringify(e)));
    const saveNotes = (entries: NoteEntry[]) => setList("room-notes", entries.slice(0, 100).map((e) => JSON.stringify(e)));
    const sendChat = () => {
      if (!chatDraft.trim() || !mod.open) return;
      if (mod.filterLinks && /(https?:\/\/|www\.)/i.test(chatDraft)) {
        saveChat([{ name: L("إشراف Tik Fynum", "Tik Fynum moderation"), text: L("تم حجب رسالة تحتوي رابطاً حسب إعدادات الإشراف", "A message with a link was blocked by moderation settings"), kind: "comment", platform: chatPlatform, at: Date.now() }, ...chatEntries]);
        setChatDraft("");
        return;
      }
      saveChat([{ name: session.name, text: chatDraft.trim().slice(0, 300), kind: chatDraft.includes("؟") || chatDraft.includes("?") ? "question" : "comment", platform: chatPlatform, at: Date.now() }, ...chatEntries]);
      setChatDraft("");
    };
    const testGift = () => {
      saveChat([{ name: L("مشاهد تجريبي", "Test viewer"), text: L("أرسل هدية ×100 عملة (تجريبي)", "Sent a gift ×100 coins (test)"), kind: "gift", platform: chatPlatform, at: Date.now() }, ...chatEntries]);
    };
    const testTap = () => { setTestTaps((t) => t + 10); setHeartBurst((b) => b + 1); };
    const openTreasure = () => {
      if (treasureOpen) return;
      setTreasureOpen(true);
      setList("room-treasure", [String((Number(listOf("room-treasure")[0]) || 0) + 250)]);
      window.setTimeout(() => setTreasureOpen(false), 4000);
    };
    const toggleCamera = async () => {
      if (cameraOn) {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setCameraOn(false);
        return;
      }
      setCameraError("");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        streamRef.current = stream;
        setCameraOn(true);
        window.setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 60);
      } catch {
        setCameraError(L("المتصفح رفض إذن الكاميرا أو لا توجد كاميرا. فعّل الإذن من إعدادات المتصفح وحاول مجدداً.", "Camera permission was denied or no camera found. Allow it in browser settings and retry."));
      }
    };
    const visibleChat = chatEntries.filter((e) => {
      if (mod.hideBlocked && (muted.includes(e.name) || blocked.includes(e.name))) return false;
      if (roomTab === "comments" && e.kind !== "comment") return false;
      if ((roomTab === "gifts" || roomTab === "supporters") && e.kind !== "gift") return false;
      if (roomTab === "questions" && e.kind !== "question") return false;
      if (chatSearch.trim() && !`${e.name} ${e.text}`.toLowerCase().includes(chatSearch.trim().toLowerCase())) return false;
      return true;
    });
    const levelOf = (name: string) => 1 + ([...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 40);
    const checks = [
      { label: L("قناة Kick مربوطة", "Kick channel linked"), ok: kickLinked, hint: kickLinked ? `@${data.kickUsername}` : L("اربطها من الشريط العلوي", "Link it from the top bar") },
      { label: L("قناة TikTok مربوطة", "TikTok channel linked"), ok: tiktokLinked, hint: tiktokLinked ? `@${data.tiktokUsername}` : L("اربطها من الشريط العلوي", "Link it from the top bar") },
      { label: L("حالة بث Kick", "Kick stream status"), ok: live, hint: live ? L("مباشر الآن", "Live now") : L("غير مباشر حالياً", "Offline right now") },
      { label: L("الكاميرا المحلية", "Local camera"), ok: cameraOn, hint: cameraOn ? L("تعمل في المعاينة", "Running in preview") : L("شغّلها من بطاقة المعاينة", "Start it from the preview card") },
      { label: L("التعليقات مفتوحة", "Comments open"), ok: mod.open, hint: mod.open ? L("مفتوحة", "Open") : L("مغلقة من الإشراف", "Closed by moderation") },
      { label: L("ملاحظات الجلسة جاهزة", "Session notes ready"), ok: noteEntries.length > 0, hint: noteEntries.length ? `${noteEntries.length}` : L("أضف خطة البث", "Add your stream plan") },
    ];
    const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    const toggle = (label: string, on: boolean, flip: () => void) => (
      <button type="button" onClick={flip} aria-pressed={on}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-start">
        <span className="text-[13px] font-bold">{label}</span>
        <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-gradient-to-l from-rose-500 to-violet-500" : "bg-white/15"}`} aria-hidden="true">
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
        </span>
      </button>
    );
    const platformRow = (platform: "tiktok" | "kick") => {
      const linked = platform === "kick" ? kickLinked : tiktokLinked;
      const value = platform === "kick" ? data.kickUsername : data.tiktokUsername;
      return (
        <div className={`flex flex-wrap items-center gap-2 rounded-2xl border p-2.5 ${platform === "kick" ? "border-emerald-400/30 bg-emerald-500/[0.07]" : "border-pink-400/30 bg-pink-500/[0.07]"}`}>
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-black ${platform === "kick" ? "tf-disc-kick text-[#53FC18]" : "tf-disc-tt text-white"}`} aria-hidden="true">{platform === "kick" ? "K" : "♪"}</span>
          <div className="min-w-[130px] flex-1">
            <p className="text-[13px] font-black" dir="ltr">{platform === "kick" ? "Kick" : "TikTok"}</p>
            <p className={`text-[11px] font-bold ${linked ? "text-emerald-300" : "text-zinc-400"}`}>
              {platform === "kick" && live ? L("مباشر الآن", "Live now") : linked ? L("مربوط", "Linked") : L("غير مربوط", "Not linked")}
            </p>
          </div>
          <input value={value} dir="ltr" aria-label={platform === "kick" ? L("اسم مستخدم Kick", "Kick username") : L("اسم مستخدم TikTok", "TikTok username")}
            placeholder={platform === "kick" ? "kick-username" : "@tiktok-username"}
            onChange={(e) => patch({ ...data, [platform === "kick" ? "kickUsername" : "tiktokUsername"]: e.target.value })}
            className={`min-w-[140px] flex-1 rounded-xl border border-white/10 bg-black/35 px-3 py-2.5 text-[14px] outline-none ${platform === "kick" ? "tf-input-kick" : "tf-input-tt"}`} />
          {linked ? (
            <button type="button" onClick={() => disconnect(platform)} className="shrink-0 rounded-xl bg-white/10 px-4 py-2.5 font-black text-zinc-100">{L("فصل", "Disconnect")}</button>
          ) : (
            <button type="button" onClick={() => void checkConn(platform)} disabled={connecting === platform}
              className={`tf-btn shrink-0 rounded-xl px-4 py-2.5 font-black text-white disabled:opacity-60 ${platform === "kick" ? "bg-gradient-to-l from-emerald-500 to-lime-500 text-black" : "bg-gradient-to-l from-pink-500 to-cyan-500"}`}>
              {connecting === platform ? L("جارٍ الاتصال…", "Connecting…") : L("اتصال", "Connect")}
            </button>
          )}
        </div>
      );
    };
    return (
      <main className="tf-stagger space-y-4 pt-1">
        <section className="tf-room-hero rounded-[28px] border border-rose-400/35 p-5 sm:p-6" aria-label={L("غرفة المباشر", "Live room")}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="tf-icon" style={{ width: 60, height: 60, ["--h" as string]: 345 }} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="13" height="12" rx="3" /><path d="m16 10.5 5-3v9l-5-3" /></svg>
            </span>
            <div className="min-w-[200px] flex-1">
              <h1 className="text-[28px] font-black italic tracking-tight sm:text-[34px]">{L("غرفة المباشر", "Live room")}</h1>
              <p className="mt-0.5 text-[13px] text-zinc-300">{session.name} • {L("تعليقات وتفاعلات ومعاينة عمودية في ثلاث بطاقات متجاورة، للمنصتين ومجاناً.", "Comments, interactions and a vertical preview in three side-by-side cards, for both platforms, free.")}</p>
            </div>
            <div className="text-center">
              <p className="text-[11px] font-black text-zinc-400">{L("مؤقت الجلسة", "Session timer")}</p>
              <p dir="ltr" className="tf-room-num text-[32px] font-black leading-none tabular-nums">{timerText}</p>
              <span className="mt-2 inline-block rounded-full bg-rose-400 px-3.5 py-1.5 text-[11.5px] font-black text-black shadow-[0_0_26px_rgba(251,113,133,.55)]">{L("مجاني بالكامل", "Fully free")}</span>
            </div>
          </div>
          <div className="mt-4 grid gap-2.5 lg:grid-cols-2">
            {platformRow("tiktok")}
            {platformRow("kick")}
          </div>
          {connError && <p role="alert" className="mt-2 rounded-xl bg-red-500/15 px-3 py-2 text-[12px] font-bold text-red-200">{connError}</p>}
        </section>

        <div className="grid items-start gap-4 xl:grid-cols-[1fr_1fr_340px]">
          <section className="order-2 rounded-[26px] border border-white/10 bg-white/[0.03] p-5 xl:order-1" aria-label={L("التعليقات", "Comments")}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[19px] font-black">{L("التعليقات", "Comments")}</h2>
              <button type="button" onClick={() => setMod({ open: !mod.open })} aria-pressed={mod.open}
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-black ${mod.open ? "bg-emerald-500/25 text-emerald-200" : "bg-red-500/25 text-red-200"}`}>
                {mod.open ? L("مفتوحة", "Open") : L("مغلقة", "Closed")}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] font-bold text-zinc-400">
              <div className="rounded-xl bg-black/25 px-2 py-2"><p className="text-[16px] font-black text-white">{chatEntries.filter((e) => e.kind === "comment").length}</p>{L("تعليقات", "Comments")}</div>
              <div className="rounded-xl bg-black/25 px-2 py-2"><p className="text-[16px] font-black text-white">{gifts.length}</p>{L("هدايا", "Gifts")}</div>
              <div className="rounded-xl bg-black/25 px-2 py-2"><p className="text-[16px] font-black text-white">{chatEntries.filter((e) => e.kind === "question").length}</p>{L("أسئلة", "Questions")}</div>
            </div>
            <details className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-3">
              <summary className="cursor-pointer text-[14px] font-black">{L("إعدادات الإشراف", "Moderation settings")}</summary>
              <div className="mt-3 space-y-2">
                {toggle(L("وضع بطيء للتعليقات", "Slow mode"), mod.slow, () => setMod({ slow: !mod.slow }))}
                {toggle(L("حجب الروابط تلقائياً", "Auto-block links"), mod.filterLinks, () => setMod({ filterLinks: !mod.filterLinks }))}
                {toggle(L("إخفاء المكتومين والمحظورين", "Hide muted and blocked"), mod.hideBlocked, () => setMod({ hideBlocked: !mod.hideBlocked }))}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {[{ title: L("قائمة الكتم", "Mute list"), list: muted, key: "room-mute" }, { title: L("قائمة الحظر", "Block list"), list: blocked, key: "room-block" }].map((col) => (
                  <div key={col.key}>
                    <p className="text-[12px] font-black text-zinc-300">{col.title} ({col.list.length})</p>
                    <div className="mt-1.5 space-y-1.5">
                      {col.list.length === 0 ? <p className="text-[12px] text-zinc-500">{L("فارغة", "Empty")}</p> : col.list.map((n) => (
                        <div key={n} className="flex items-center gap-2 rounded-xl bg-black/30 px-2.5 py-1.5">
                          <span className="min-w-0 flex-1 truncate text-[12px] font-bold">{n}</span>
                          <button type="button" aria-label={`${L("إزالة", "Remove")} ${n}`}
                            onClick={() => setList(col.key, col.list.filter((x) => x !== n))}
                            className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-black">{L("إزالة", "Remove")}</button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </details>
            <input value={chatSearch} onChange={(e) => setChatSearch(e.target.value)} placeholder={L("ابحث في التعليقات…", "Search comments…")} aria-label={L("بحث في التعليقات", "Search comments")}
              className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none" />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[{ id: "all", label: L("الكل", "All") }, { id: "comments", label: L("تعليقات", "Comments") }, { id: "gifts", label: L("هدايا", "Gifts") }, { id: "supporters", label: L("داعمون", "Supporters") }, { id: "questions", label: L("أسئلة", "Questions") }].map((t) => (
                <button key={t.id} type="button" onClick={() => setRoomTab(t.id)} aria-pressed={roomTab === t.id}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-black ${roomTab === t.id ? "bg-gradient-to-l from-rose-500 to-violet-500 text-white" : "bg-white/10 text-zinc-300"}`}>{t.label}</button>
              ))}
            </div>
            <div className="mt-3 space-y-2 overflow-y-auto pe-1" style={{ maxHeight: 460 }}>
              {!mod.open && (
                <p className="rounded-2xl border border-red-400/30 bg-red-500/10 p-3 text-center text-[13px] font-black text-red-200">{L("التعليقات مغلقة من إعدادات الإشراف", "Comments are closed by moderation settings")}</p>
              )}
              {visibleChat.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-5 text-center">
                  <p className="font-black">{L("لا تعليقات هنا بعد", "No comments here yet")}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">{L("تعليقات المنصتين الحقيقية تصل بعد الربط الرسمي. جرّب الإرسال المحلي أو تجربة الهدية.", "Real comments from both platforms arrive after official linking. Try local sending or the test gift.")}</p>
                </div>
              ) : visibleChat.map((e, i) => (
                <div key={`${e.at}-${i}`} className="rounded-2xl border border-white/10 bg-black/25 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-sky-500 text-[12px] font-black text-white">{e.name.slice(0, 1)}</span>
                    <p className="min-w-0 truncate text-[14px] font-black">{e.name}</p>
                    {e.name === session.name && <span className="rounded-full bg-violet-500/30 px-2 py-0.5 text-[10px] font-black text-violet-200">{L("مشرف", "Mod")}</span>}
                    {e.kind === "gift" && <span className="rounded-full bg-amber-500/25 px-2 py-0.5 text-[10px] font-black text-amber-200">{L("مشترك", "Subscriber")}</span>}
                    <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-black text-sky-200">{L("مستوى", "Level")} {levelOf(e.name)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${e.platform === "kick" ? "bg-emerald-500/20 text-emerald-200" : "bg-pink-500/20 text-pink-200"}`}>{e.platform === "kick" ? "Kick" : "TikTok"}</span>
                  </div>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-zinc-200">{e.text}</p>
                  {e.name !== session.name && (
                    <div className="mt-2 flex gap-1.5">
                      <button type="button" onClick={() => setList("room-mute", [...new Set([e.name, ...muted])])}
                        className="rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-black text-amber-200">{L("كتم", "Mute")}</button>
                      <button type="button" onClick={() => setList("room-block", [...new Set([e.name, ...blocked])])}
                        className="rounded-full bg-red-500/15 px-3 py-1 text-[11px] font-black text-red-200">{L("حظر", "Block")}</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-1.5">
              {[{ id: "kick", label: "Kick" }, { id: "tiktok", label: "TikTok" }].map((p) => (
                <button key={p.id} type="button" onClick={() => setChatPlatform(p.id)} aria-pressed={chatPlatform === p.id}
                  className={`rounded-full px-3 py-1 text-[11px] font-black ${chatPlatform === p.id ? (p.id === "kick" ? "bg-emerald-500 text-black" : "bg-pink-500 text-white") : "bg-white/10 text-zinc-300"}`}>{p.label}</button>
              ))}
            </div>
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); sendChat(); }}>
              <input value={chatDraft} onChange={(e) => setChatDraft(e.target.value)} disabled={!mod.open}
                placeholder={mod.open ? L("اكتب تعليقاً محلياً…", "Write a local comment…") : L("التعليقات مغلقة", "Comments closed")}
                aria-label={L("تعليق جديد", "New comment")}
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none disabled:opacity-50" />
              <button type="submit" disabled={!mod.open} className="shrink-0 rounded-xl bg-gradient-to-l from-rose-500 to-violet-500 px-4 py-2.5 font-black text-white disabled:opacity-50">{L("إرسال", "Send")}</button>
            </form>
          </section>

          <section className="order-3 rounded-[26px] border border-white/10 bg-white/[0.03] p-5 xl:order-2" aria-label={L("التفاعلات", "Interactions")}>
            <h2 className="text-[19px] font-black">{L("التفاعلات", "Interactions")}</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-[22px] border border-emerald-400/25 bg-black/30 px-3 py-4 text-center">
                <p className="text-[30px] font-black leading-none tabular-nums" dir="ltr">{viewersNow.toLocaleString("en-US")}</p>
                <p className="mt-1.5 text-[12px] font-black text-zinc-300">{L("مشاهدون الآن (Kick)", "Viewers now (Kick)")}</p>
              </div>
              <div className="rounded-[22px] border border-sky-400/25 bg-black/30 px-3 py-4 text-center">
                <p className="text-[30px] font-black leading-none tabular-nums" dir="ltr">{peak.toLocaleString("en-US")}</p>
                <p className="mt-1.5 text-[12px] font-black text-zinc-300">{L("إجمالي/ذروة المشاهدين", "Total/peak viewers")}</p>
              </div>
              <div className="rounded-[22px] border border-amber-400/30 bg-gradient-to-b from-amber-500/15 to-black/30 px-3 py-4 text-center">
                <span className="tf-icon mx-auto" style={{ width: 40, height: 40, ["--h" as string]: 42 }} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8h13l-1.5 11a2 2 0 0 1-2 1.7h-7A2 2 0 0 1 6.5 19L5 8Zm3 0a4 4 0 0 1 8 0M9.5 13.5h5" /></svg>
                </span>
                <p className="tf-summary-num mt-2 text-[28px] font-black leading-none tabular-nums" dir="ltr">{coinBag.toLocaleString("en-US")}</p>
                <p className="mt-1.5 text-[12px] font-black text-zinc-300">{L("حقيبة العملات", "Coin bag")}</p>
              </div>
              <button type="button" onClick={openTreasure} aria-label={L("فتح صندوق الكنز", "Open treasure box")}
                className="rounded-[22px] border border-amber-300/40 bg-gradient-to-b from-amber-400/20 to-black/30 px-3 py-4 text-center">
                <span className={`tf-icon mx-auto ${treasureOpen ? "tf-treasure-open" : ""}`} style={{ width: 40, height: 40, ["--h" as string]: 36 }} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10a9 5 0 0 1 18 0v2H3v-2Zm0 2h18v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7Zm9 0v4M10 14h4" /></svg>
                </span>
                <p className="mt-2 text-[15px] font-black text-amber-100">{treasureOpen ? L("+250 عملة (تجريبي)", "+250 coins (test)") : L("صندوق الكنز", "Treasure box")}</p>
                <p className="mt-0.5 text-[11px] font-bold text-zinc-400">{L("اضغط للفتح", "Tap to open")}</p>
              </button>
            </div>
            <details className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-3">
              <summary className="cursor-pointer text-[14px] font-black">{L("أنواع التفاعلات المفعّلة", "Enabled interaction types")}</summary>
              <div className="mt-3 space-y-2">
                {toggle(L("الهدايا", "Gifts"), intCfg.gifts, () => setInt({ gifts: !intCfg.gifts }))}
                {toggle(L("المتابعات", "Follows"), intCfg.follows, () => setInt({ follows: !intCfg.follows }))}
                {toggle(L("المشاركات", "Shares"), intCfg.shares, () => setInt({ shares: !intCfg.shares }))}
                {toggle(L("الإعجابات", "Likes"), intCfg.likes, () => setInt({ likes: !intCfg.likes }))}
              </div>
            </details>
            <div className="mt-4 space-y-3">
              {intCfg.gifts && (
                <div>
                  <p className="text-[14px] font-black text-amber-200">{L("الهدايا الذهبية", "Golden gifts")}</p>
                  <div className="mt-2 space-y-2">
                    {gifts.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-amber-300/25 bg-amber-500/[0.06] p-3.5 text-center text-[12px] text-zinc-400">{L("لا هدايا بعد — الحقيقية بعد الربط الرسمي، أو جرّب هدية تجريبية.", "No gifts yet — real ones after official linking, or try a test gift.")}</p>
                    ) : gifts.slice(0, 6).map((g, i) => (
                      <div key={`${g.at}-${i}`} className="tf-golden-gift flex items-center gap-3 rounded-2xl px-3.5 py-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 to-amber-600 text-[15px] font-black text-black">{g.name.slice(0, 1)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-black text-amber-50">{g.name}</p>
                          <p className="truncate text-[12px] text-amber-200/80">{g.text}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-black text-black">×100</span>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={testGift} className="mt-2 w-full rounded-2xl border border-amber-300/40 bg-amber-500/10 px-4 py-2.5 font-black text-amber-100">{L("تجربة هدية +100 عملة", "Test gift +100 coins")}</button>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 text-center">
                {intCfg.follows && (
                  <div className="rounded-2xl border border-white/10 bg-black/25 px-2 py-3">
                    <p className="text-[22px] font-black tabular-nums" dir="ltr">0</p>
                    <p className="text-[11px] font-black text-zinc-400">{L("متابعات جديدة", "New follows")}</p>
                  </div>
                )}
                {intCfg.shares && (
                  <div className="rounded-2xl border border-white/10 bg-black/25 px-2 py-3">
                    <p className="text-[22px] font-black tabular-nums" dir="ltr">0</p>
                    <p className="text-[11px] font-black text-zinc-400">{L("مشاركات", "Shares")}</p>
                  </div>
                )}
                {intCfg.likes && (
                  <button type="button" onClick={testTap} aria-label={L("تجربة تكبيس", "Test taps")} className="rounded-2xl border border-pink-300/30 bg-pink-500/[0.08] px-2 py-3">
                    <p className="text-[22px] font-black tabular-nums" dir="ltr">{testTaps.toLocaleString("en-US")}</p>
                    <p className="text-[11px] font-black text-pink-200">{L("إعجابات (تجريبي) +10", "Likes (test) +10")}</p>
                  </button>
                )}
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-500">{L("المتابعات والمشاركات والإعجابات الحقيقية من TikTok بانتظار الربط الرسمي؛ الأصفار صادقة والتجريبي موسوم.", "Real TikTok follows, shares and likes await official linking; zeros are honest and tests are labeled.")}</p>
            </div>
          </section>

          <section className="order-1 rounded-[26px] border border-white/10 bg-white/[0.03] p-4 xl:order-3" aria-label={L("المعاينة العمودية", "Vertical preview")}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[18px] font-black">{L("المعاينة", "Preview")}</h2>
              <span className={`rounded-full px-3 py-1 text-[12px] font-black ${live ? "bg-red-500 text-white" : "bg-white/10 text-zinc-300"}`}>{live ? L("● مباشر على Kick", "● Live on Kick") : L("بانتظار البث", "Waiting to go live")}</span>
            </div>
            <div className={`relative mx-auto overflow-hidden rounded-[24px] border border-white/10 bg-black ${aspect === "9:16" ? "aspect-[9/16]" : "aspect-video w-full"}`}
              style={aspect === "9:16" ? { width: "min(300px, 100%)" } : undefined}>
              {cameraOn ? (
                <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
              ) : (
                <img src={coverImg} alt={L("غلاف المعاينة", "Preview cover")} className="h-full w-full object-cover opacity-90" />
              )}
              <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/70 to-transparent p-3">
                <div className="min-w-0">
                  <p className="truncate font-black text-white drop-shadow">{session.name}</p>
                  <p className="truncate text-[12px] text-zinc-200">{conn.kickInfo?.title || L("عنوان البث يظهر هنا عند البث على Kick", "Stream title appears here when live on Kick")}</p>
                </div>
                <span dir="ltr" className="shrink-0 rounded-full bg-black/60 px-2.5 py-1 text-[12px] font-black tabular-nums text-white">{timerText}</span>
              </div>
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1.5 bg-gradient-to-t from-black/75 to-transparent p-3 text-[11px] font-black text-white">
                <span className="rounded-full bg-black/55 px-2.5 py-1">{L("مشاهدون", "Viewers")} {viewersNow.toLocaleString("en-US")}</span>
                <span className="rounded-full bg-black/55 px-2.5 py-1">{L("عملات", "Coins")} {coinBag.toLocaleString("en-US")}</span>
                <span className="rounded-full bg-black/55 px-2.5 py-1">{L("تكبيس", "Taps")} {testTaps.toLocaleString("en-US")}</span>
              </div>
              {heartBurst > 0 && (
                <div key={heartBurst} className="pointer-events-none absolute bottom-14 end-4 flex gap-1" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <svg key={i} className="tf-heart-float" style={{ animationDelay: `${i * 0.09}s` }} width="22" height="22" viewBox="0 0 24 24" fill="#f472b6"><path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7Z" /></svg>
                  ))}
                </div>
              )}
            </div>
            <div className="mx-auto mt-3 grid max-w-[300px] grid-cols-2 gap-2">
              {["9:16", "16:9"].map((a) => (
                <button key={a} type="button" dir="ltr" aria-pressed={aspect === a}
                  onClick={() => setList("room-settings", [JSON.stringify({ aspect: a })])}
                  className={`rounded-2xl border px-3 py-2.5 font-black ${aspect === a ? "border-rose-400/70 bg-rose-500/15 text-rose-100" : "border-white/10 bg-black/25 text-zinc-300"}`}>{a}</button>
              ))}
            </div>
            <button type="button" onClick={() => void toggleCamera()}
              className={`tf-btn mx-auto mt-2 block w-full max-w-[300px] rounded-2xl px-4 py-3 font-black text-white ${cameraOn ? "bg-gradient-to-l from-rose-600 to-red-500" : "bg-gradient-to-l from-violet-600 to-sky-500"}`}>
              {cameraOn ? L("إيقاف الكاميرا", "Stop camera") : L("تشغيل الكاميرا محلياً", "Start local camera")}
            </button>
            <p className="mx-auto mt-2 max-w-[300px] text-center text-[11px] leading-relaxed text-zinc-500">{L("الكاميرا تعمل محلياً في متصفحك بإذنك فقط، ولا تُرسل لأي مكان.", "The camera runs locally in your browser with your permission only; it is never sent anywhere.")}</p>
            {cameraError && <p role="alert" className="mx-auto mt-2 max-w-[300px] rounded-xl bg-red-500/15 px-3 py-2 text-[12px] font-bold text-red-200">{cameraError}</p>}
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("ملاحظات وتذكيرات الجلسة", "Session notes and reminders")}>
            <h2 className="text-[18px] font-black">{L("ملاحظات وتذكيرات الجلسة", "Session notes & reminders")}</h2>
            <p className="mt-1 text-[12px] text-zinc-400">{L("محفوظة في حسابك مع أولوية لكل ملاحظة.", "Saved to your account with a priority per note.")}</p>
            <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!noteDraft.trim()) return; saveNotes([{ text: noteDraft.trim().slice(0, 200), priority: notePriority, done: false, at: Date.now() }, ...noteEntries]); setNoteDraft(""); }}>
              <input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder={L("مثال: رحّب بالداعمين كل 10 دقائق", "e.g. Greet supporters every 10 minutes")} aria-label={L("ملاحظة جديدة", "New note")}
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] outline-none" />
              <TfSelect value={notePriority} ariaLabel={L("الأولوية", "Priority")} onChange={(v) => setNotePriority(v)} className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-[14px] font-bold" options={[["high", L("أولوية عالية", "High priority")], ["normal", L("عادية", "Normal")], ["low", L("منخفضة", "Low")]] as [string, string][]} />
              <button type="submit" className="rounded-xl bg-gradient-to-l from-amber-500 to-rose-500 px-4 py-2.5 font-black text-white">{L("أضف", "Add")}</button>
            </form>
            <div className="mt-3 space-y-2">
              {noteEntries.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-4 text-center text-[14px] text-zinc-400">{L("لا ملاحظات بعد — اكتب خطة بثك هنا.", "No notes yet — write your stream plan here.")}</p>
              ) : noteEntries.map((n, i) => (
                <div key={`${n.at}-${i}`} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/25 p-3">
                  <button type="button" aria-label={n.done ? L("إلغاء الإنجاز", "Mark not done") : L("إنجاز الملاحظة", "Mark note done")}
                    onClick={() => saveNotes(noteEntries.map((x, xi) => xi === i ? { ...x, done: !x.done } : x))}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-black ${n.done ? "border-emerald-400 bg-emerald-500/25 text-emerald-200" : "border-white/25 text-transparent"}`}>✓</button>
                  <p className={`min-w-0 flex-1 text-[14px] font-bold ${n.done ? "text-zinc-500 line-through" : ""}`}>{n.text}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${n.priority === "high" ? "bg-red-500/25 text-red-200" : n.priority === "low" ? "bg-sky-500/20 text-sky-200" : "bg-amber-500/20 text-amber-200"}`}>
                    {n.priority === "high" ? L("عالية", "High") : n.priority === "low" ? L("منخفضة", "Low") : L("عادية", "Normal")}
                  </span>
                  <button type="button" aria-label={L("حذف الملاحظة", "Delete note")} onClick={() => saveNotes(noteEntries.filter((_, xi) => xi !== i))}
                    className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-bold text-zinc-300">{L("حذف", "Delete")}</button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("طبيب البث", "Stream doctor")}>
            <div className="flex items-center gap-4">
              <div className="relative h-24 w-24 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="10" />
                  <circle cx="50" cy="50" r="42" fill="none" stroke="url(#tfRoomGrad)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(score / 100) * 264} 264`} />
                  <defs><linearGradient id="tfRoomGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fb7185" /><stop offset="100%" stopColor="#a78bfa" /></linearGradient></defs>
                </svg>
                <p className="absolute inset-0 flex items-center justify-center text-[22px] font-black">{score}٪</p>
              </div>
              <div>
                <h2 className="text-[18px] font-black">{L("طبيب البث", "Stream doctor")}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">{L("نتيجة جاهزية حقيقية من إعداداتك الحالية — كل فحص محسوب من حالة فعلية.", "A real readiness score from your current setup — every check is computed from actual state.")}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {checks.map((c) => (
                <div key={c.label} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-black ${c.ok ? "bg-emerald-500/25 text-emerald-200" : "bg-amber-500/20 text-amber-200"}`} aria-hidden="true">{c.ok ? "✓" : "!"}</span>
                  <p className="min-w-0 flex-1 text-[14px] font-bold">{c.label}</p>
                  <p className="max-w-[45%] shrink-0 truncate text-[12px] text-zinc-400">{c.hint}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    );
  };

  const kickPage = () => {
    const cfg = kickCfgOf();
    const linked = isLinked("kick");
    const busy = connecting === "kick" || connecting === "both";
    const info = conn.kickInfo;
    const ok = conn.kick === "ok";
    const fmt = (n: number | null | undefined) => (typeof n === "number" ? n.toLocaleString("en-US") : "—");
    const statusBadge = busy
      ? { text: L("جاري الفحص…", "Checking…"), cls: "border-amber-400/40 bg-amber-400/10 text-amber-300" }
      : ok && conn.kickLive
        ? { text: L("مباشر الآن", "Live now"), cls: "border-[#53FC18]/50 bg-[#53FC18]/15 text-[#a7f97e]" }
        : ok
          ? { text: L("متصل • غير مباشر", "Connected • Offline"), cls: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" }
          : conn.kick === "not_found"
            ? { text: L("غير موجود", "Not found"), cls: "border-rose-400/40 bg-rose-400/10 text-rose-300" }
            : conn.kick === "invalid"
              ? { text: L("اسم غير صالح", "Invalid name"), cls: "border-rose-400/40 bg-rose-400/10 text-rose-300" }
              : conn.kick === "error"
                ? { text: L("تعذّر الفحص", "Check failed"), cls: "border-rose-400/40 bg-rose-400/10 text-rose-300" }
                : { text: L("غير متصل", "Not connected"), cls: "border-rose-400/40 bg-rose-400/10 text-rose-300" };
    const modalEv = KICK_EVENTS.find((e) => e.id === kickEvModal);
    const featureCard = (title: string, desc: string, hue: number, path: string, body: ReactNode) => (
      <section className="rounded-[26px] border border-[#53FC18]/20 p-5" aria-label={title}
        style={{ background: "linear-gradient(155deg, rgba(83,252,24,.07), rgba(255,255,255,.02) 50%, rgba(5,46,22,.35))" }}>
        <div className="flex items-center gap-3">
          <span className="tf-icon" style={{ width: 44, height: 44, ["--h" as string]: hue }} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
          </span>
          <div className="min-w-0">
            <h2 className="text-[17px] font-black italic">{title}</h2>
            <p className="text-[12.5px] leading-relaxed text-zinc-400">{desc}</p>
          </div>
        </div>
        <div className="mt-4 space-y-2.5">{body}</div>
      </section>
    );
    const toggleRow = (label: string, on: boolean, fn: (v: boolean) => void) => (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
        <span className="text-[13.5px] font-bold">{label}</span>
        <Toggle label={label} on={on} onChange={fn} />
      </div>
    );
    return (
      <main className="tf-stagger space-y-4 pt-1">
        <section className="tf-kick-hero rounded-[28px] border border-[#53FC18]/35 p-6" aria-label={L("منصة Kick", "Kick platform")}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="tf-disc-kick flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[22px] text-[38px] font-black text-[#53FC18]" aria-hidden="true">K</span>
            <div className="min-w-[220px] flex-1">
              <h1 className="text-[30px] font-black italic tracking-tight sm:text-[36px]">{L("منصة Kick", "Kick platform")}</h1>
              <p className="mt-1 text-[14px] leading-relaxed text-zinc-300">
                {L("اربط قناتك وتابع بثك الحي، وفعّل المحادثة والتنبيهات والودجت — كل شي مجاني.",
                  "Link your channel, track your live stream, and enable chat, alerts and widgets — everything free.")}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="rounded-full bg-[#53FC18] px-3.5 py-1.5 text-[11.5px] font-black text-black shadow-[0_0_26px_rgba(83,252,24,.55)]">{L("مجاني بالكامل", "Fully free")}</span>
              <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-black ${statusBadge.cls}`}>
                <span className="tf-pulse-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{statusBadge.text}
              </span>
            </div>
          </div>
        </section>

        <section className="tf-kick-card rounded-[26px] border border-[#53FC18]/30 p-5" aria-label={L("ربط قناة Kick", "Link Kick channel")}>
          <h2 className="text-[19px] font-black italic">{L("ربط القناة", "Link channel")}</h2>
          <div className="mt-4 flex items-center gap-2">
            <button type="button" disabled={busy} aria-pressed={linked}
              onClick={() => (linked ? disconnect("kick") : void checkConn("kick"))}
              aria-label={linked ? L("فصل اتصال Kick", "Disconnect Kick") : L("اتصال Kick", "Connect Kick")}
              className={`tf-btn tf-connbtn flex h-12 w-[118px] shrink-0 items-center justify-center gap-1.5 rounded-2xl text-[14px] font-black shadow-[inset_0_1px_0_rgba(255,255,255,.4)] disabled:opacity-60 ${linked ? "bg-gradient-to-l from-rose-700 via-rose-500 to-pink-500 text-white shadow-[0_14px_34px_rgba(225,29,72,.55)]" : "bg-gradient-to-l from-[#53FC18] via-emerald-400 to-lime-500 text-black shadow-[0_14px_34px_rgba(83,252,24,.5)]"}`}>
              {busy ? "…" : (<><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 3v8" /><path d="M6.3 6.5a8 8 0 1 0 11.4 0" /></svg>{linked ? L("فصل الاتصال", "Disconnect") : L("اتصال", "Connect")}</>)}
            </button>
            <span className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[15px] font-black text-zinc-400" aria-hidden="true">@</span>
              <input value={data.kickUsername} aria-label={L("اسم مستخدم Kick", "Kick username")}
                placeholder={L("اسم مستخدم Kick", "Kick username")} maxLength={60} dir="ltr"
                onChange={(e) => {
                  patch({ ...data, kickUsername: e.target.value.replace(/^@/, ""),
                    toolTexts: { ...(data.toolTexts ?? {}), "conn:kick": "0" } });
                  setConn((prev) => ({ ...prev, kick: undefined, kickLive: false, kickInfo: undefined }));
                }}
                onKeyDown={(e) => { if (e.key === "Enter" && !linked) void checkConn("kick"); }}
                className="tf-input-kick h-12 w-full rounded-2xl border border-white/20 bg-black/25 ps-9 pe-3 text-[14px] font-bold text-white placeholder:font-medium placeholder:text-zinc-400 outline-none" />
            </span>
            <button type="button" onClick={() => void refreshKick()} disabled={!data.kickUsername.trim()}
              aria-label={L("تحديث حالة القناة", "Refresh channel status")}
              className="h-12 shrink-0 rounded-2xl border border-[#53FC18]/40 bg-[#53FC18]/10 px-4 text-[13px] font-black text-[#a7f97e] disabled:opacity-40">
              {L("تحديث", "Refresh")}
            </button>
          </div>
          {connError && <p role="alert" className="mt-3 text-[12.5px] font-bold text-rose-300">{connError}</p>}
          {ok && info ? (
            <div className="mt-4 rounded-2xl border border-[#53FC18]/25 bg-black/30 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[19px] font-black text-black"
                  style={{ background: "radial-gradient(circle at 32% 28%, #d9ffb8, #53FC18 60%, #15803d)", boxShadow: "0 0 26px rgba(83,252,24,.6)" }} aria-hidden="true">
                  {(info.username ?? data.kickUsername).slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-[16px] font-black text-white" dir="ltr">
                    {info.username ?? data.kickUsername}
                    {info.verified && (
                      <svg viewBox="0 0 24 24" width="17" height="17" fill="#53FC18" aria-label={L("قناة موثقة", "Verified channel")} role="img">
                        <path d="M12 2l2.4 2.1 3.1-.5 1 3 3 1-.5 3.1L23 13l-2 2.3.5 3.1-3 1-1 3-3.1-.5L12 24l-2.4-2.1-3.1.5-1-3-3-1 .5-3.1L1 13l2-2.3-.5-3.1 3-1 1-3 3.1.5z" transform="scale(.92) translate(1 -1)" />
                        <path d="m9 12.5 2 2 4-4.5" stroke="#000" strokeWidth="2" fill="none" strokeLinecap="round" />
                      </svg>
                    )}
                  </p>
                  <p className="truncate text-[12.5px] font-bold text-zinc-400">
                    {conn.kickLive
                      ? (info.title || L("بث مباشر بدون عنوان", "Live stream without a title"))
                      : L("القناة غير مباشرة هلق", "Channel is offline right now")}
                    {info.category ? ` • ${info.category}` : ""}
                  </p>
                </div>
                <a href={`https://kick.com/${encodeURIComponent(data.kickUsername.trim().replace(/^@/, ""))}`}
                  target="_blank" rel="noreferrer"
                  className="shrink-0 rounded-xl border border-[#53FC18]/45 bg-[#53FC18]/12 px-4 py-2.5 text-[12.5px] font-black text-[#a7f97e]">
                  {L("فتح القناة", "Open channel")} ↗
                </a>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                {([
                  [L("حالة البث", "Stream status"), conn.kickLive ? L("مباشر", "Live") : L("غير مباشر", "Offline")],
                  [L("المشاهدون الآن", "Viewers now"), conn.kickLive ? fmt(info.viewers) : "0"],
                  [L("المتابعون", "Followers"), fmt(info.followers)],
                ] as [string, string][]).map(([label, value]) => (
                  <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-3">
                    <p className="tf-kick-num whitespace-nowrap text-[19px] font-black leading-none sm:text-[24px]" dir="auto">{value}</p>
                    <p className="mt-1.5 text-[11.5px] font-bold text-zinc-400">{label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11.5px] font-bold text-zinc-500" role="status">
                {L("بيانات حقيقية من Kick — بتتحدث كل دقيقة", "Real data from Kick — refreshes every minute")}
                {kickCheckedAt ? ` • ${new Date(kickCheckedAt).toLocaleTimeString(ar ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" })}` : ""}
              </p>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-[13px] leading-relaxed text-zinc-400">
              {linked
                ? L("عم نتحقق من قناتك… إذا ما ظهرت البيانات اضغط تحديث.", "Checking your channel… if nothing appears, press Refresh.")
                : L("اكتب اسم مستخدم قناتك على Kick واضغط اتصال — حالة البث والمشاهدون والمتابعون بيظهروا هون ببيانات حقيقية.",
                    "Enter your Kick username and press Connect — live status, viewers and followers appear here with real data.")}
            </p>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="tf-kick-card relative overflow-hidden rounded-[26px] border border-[#53FC18]/35 p-5"
            aria-label={L("خطة Kick المجانية بلا حدود", "Kick free unlimited plan")}>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[24px] font-black text-black"
                style={{ background: "linear-gradient(145deg,#d9ffb8,#53FC18 60%,#15803d)", boxShadow: "0 0 30px rgba(83,252,24,.6)" }} aria-hidden="true">∞</span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[19px] font-black italic">{L("خطة مجانية بلا حدود", "Free unlimited plan")}</h2>
                <p className="text-[12.5px] font-bold text-zinc-400">{L("كل مزايا Kick مفتوحة — بدون اشتراك وبدون بطاقة دفع.", "Every Kick feature open — no subscription, no payment card.")}</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#53FC18] px-3 py-1.5 text-[11.5px] font-black text-black shadow-[0_0_24px_rgba(83,252,24,.55)]" dir="ltr">$0</span>
            </div>
            <ul className="mt-4 space-y-2.5">
              {[
                L("كل الودجت والتنبيهات وبطاقات الأحداث", "All widgets, alerts and event cards"),
                L("روابط شفافة بلا حدود لبرنامج بثك", "Unlimited transparent links for your stream software"),
                L("إعدادات كاملة: تصميم وألوان وحجم وصوت", "Full settings: design, colors, size and sound"),
                L("ربط قناة Kick وبيانات بث حقيقية", "Kick channel linking with real stream data"),
              ].map((t) => (
                <li key={t} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-[13.5px] font-bold">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#53FC18" strokeWidth="2.6"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                    style={{ filter: "drop-shadow(0 0 6px rgba(83,252,24,.8))" }}><path d="m4.5 12.5 5 5 10-11" /></svg>
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[12px] font-bold text-zinc-500">
              {L("خطتك الحالية: مجانية بلا حدود — ما في شي تدفعه.", "Your current plan: free unlimited — nothing to pay.")}
            </p>
          </section>

          <section className="rounded-[26px] border border-[#53FC18]/20 p-5"
            style={{ background: "linear-gradient(155deg, rgba(83,252,24,.06), rgba(255,255,255,.02) 55%)" }}
            aria-label={L("نشاط المنصة المباشر", "Live platform activity")}>
            <div className="flex items-center gap-3">
              <span className="tf-icon" style={{ width: 44, height: 44, ["--h" as string]: 120 }} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l2.5-6 4 12L16 12h5" /></svg>
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[19px] font-black italic">{L("نشاط مباشر", "Live activity")}</h2>
                <p className="text-[12.5px] font-bold text-zinc-400">{L("أرقام حقيقية من قاعدة بيانات Tik Fynum — بتتحدث كل دقيقة.", "Real numbers from the Tik Fynum database — refreshed every minute.")}</p>
              </div>
              <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#53FC18]/45 bg-[#53FC18]/12 px-3 py-1.5 text-[11.5px] font-black text-[#a7f97e]">
                <span className="tf-pulse-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{L("مباشر", "Live")}
              </span>
            </div>
            {statsQ.data && !statsQ.data.error ? (() => {
              const st = statsQ.data;
              const kickLinked = st.kickLinked;
              const maxDay = Math.max(1, ...st.dailySignups.map((d) => d.count));
              return (<>
                <div className="mt-4 grid grid-cols-2 gap-2.5 text-center sm:grid-cols-4">
                  {([
                    [L("حسابات المنصة", "Platform accounts"), st.accounts],
                    [L("قنوات Kick مربوطة", "Kick channels linked"), kickLinked],
                    [L("تسجيلات اليوم", "Signups today"), st.signupsToday],
                    [L("أحداث آخر ساعة", "Events last hour"), st.eventsLastHour],
                  ] as [string, number][]).map(([label, value]) => (
                    <div key={label} className="rounded-2xl border border-white/10 bg-black/30 px-2 py-3">
                      <p className="tf-kick-num whitespace-nowrap text-[22px] font-black leading-none" dir="ltr">{value.toLocaleString("en-US")}</p>
                      <p className="mt-1.5 text-[11px] font-bold leading-tight text-zinc-400">{label}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <p className="text-[12.5px] font-black text-zinc-300">{L("تسجيلات آخر 7 أيام", "Signups, last 7 days")}</p>
                  <div className="mt-2 flex h-[64px] items-end gap-1.5" dir="ltr" role="img"
                    aria-label={L("رسم تسجيلات آخر سبعة أيام", "Chart of signups over the last seven days")}>
                    {st.dailySignups.map((d) => (
                      <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                        <span className="text-[10px] font-black text-[#a7f97e]">{d.count}</span>
                        <div className="w-full rounded-t-md transition-all"
                          style={{ height: `${Math.max(6, (d.count / maxDay) * 44)}px`,
                            background: "linear-gradient(180deg,#d9ffb8,#53FC18 55%,#15803d)",
                            boxShadow: "0 0 14px rgba(83,252,24,.45)" }} />
                        <span className="text-[9px] font-bold text-zinc-500">{d.day.slice(5)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>);
            })() : (
              <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-[13px] font-bold text-zinc-400" role="status">
                {statsQ.isLoading ? L("عم نجيب أرقام المنصة…", "Loading platform numbers…") : L("تعذّر جلب أرقام المنصة هلق — جرّب بعد شوي.", "Could not load platform numbers right now — try again shortly.")}
              </p>
            )}
          </section>
        </div>

        <section className="rounded-[26px] border border-[#53FC18]/20 p-5"
          style={{ background: "linear-gradient(155deg, rgba(83,252,24,.06), rgba(255,255,255,.02) 55%)" }}
          aria-label={L("أدوات Kick السريعة", "Quick Kick tools")}>
          <h2 className="text-[19px] font-black italic">{L("أدوات Kick السريعة", "Quick Kick tools")}</h2>
          <p className="mt-1 text-[13px] text-zinc-400">{L("اختصر الطريق — كل أداة بتفتح قسمها مباشرة.", "Shortcuts — each tool opens its section directly.")}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([
              ["alerts", L("تنبيهات Kick", "Kick alerts")],
              ["leaderboards", L("قوائم الأوائل", "Leaderboards")],
              ["goals", L("أهداف البث", "Stream goals")],
              ["widgets", L("ودجت", "Widgets")],
              ["comments", L("شاشة التعليقات", "Comments screen")],
              ["live-viewers", L("مشاهدون مباشر", "Live viewers")],
              ["chatbot", L("بوت شات", "Chat bot")],
              ["tts", L("القارئ الصوتي", "Voice reader")],
            ] as [string, string][]).map(([id, label]) => (
              <button key={id} type="button" onClick={() => go(id)}
                className="tf-quickrow flex flex-col items-center gap-2.5 rounded-2xl border border-white/10 bg-black/25 px-3 py-4 text-center">
                <PageIcon id={id} size={46} />
                <span className="text-[13.5px] font-black leading-tight">{label}</span>
                <span className="rounded-full bg-[#53FC18]/15 px-2.5 py-0.5 text-[10px] font-black text-[#a7f97e]">{L("مجاني", "Free")}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          {featureCard(L("محادثة مباشرة", "Live chat"),
            L("شاشة تعليقات Kick فوق بثك برابط شفاف.", "Kick chat screen over your stream with a transparent link."),
            120, "M4 5h16v11H9l-5 4zM8 9h8M8 12.5h5", (<>
              {toggleRow(L("تفعيل شاشة المحادثة", "Enable chat screen"), cfg.chat, (v) => setKickCfg({ chat: v }))}
              <p className="text-[12px] leading-relaxed text-zinc-500">
                {L("رسائل الشات الحية بتشتغل بعد الربط الرسمي مع Kick؛ الرابط جاهز من هلق والمعاينة تجريبية.",
                  "Live chat messages activate after official Kick linking; the link is ready now and the preview is a demo.")}
              </p>
              {linkRow("kick-chat")}
            </>))}
          {featureCard(L("متابعات واشتراكات", "Follows & subscriptions"),
            L("تنبيه فوري عند متابعة جديدة أو اشتراك.", "Instant alert on a new follow or subscription."),
            140, "M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.7-3.4 3.6-5 7-5s6.3 1.6 7 5", (<>
              {toggleRow(L("تنبيهات المتابعة", "Follow alerts"), cfg.follows, (v) => setKickCfg({ follows: v }))}
              {toggleRow(L("تنبيهات الاشتراك", "Subscription alerts"), cfg.subs, (v) => setKickCfg({ subs: v }))}
              {toggleRow(L("صوت التنبيه", "Alert sound"), cfg.sound, (v) => setKickCfg({ sound: v }))}
              <label className="block px-1">
                <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("مستوى الصوت", "Volume")}: {cfg.volume}%</span>
                <input type="range" min={0} max={100} value={cfg.volume} aria-label={L("مستوى الصوت", "Volume")}
                  onChange={(e) => setKickCfg({ volume: Number(e.target.value) })} className="w-full accent-[#53FC18]" />
              </label>
            </>))}
          {featureCard(L("هدايا وإجراءات", "Gifts & actions"),
            L("هدايا Kick بتشغّل تنبيهات وإجراءات على بثك.", "Kick gifts trigger alerts and actions on your stream."),
            43, "M4 10h16v4H4zM6 14v7h12v-7M12 10v11M12 10s-4 0-4-2.5S12 4 12 10zM12 10s4 0 4-2.5S12 4 12 10z", (<>
              {toggleRow(L("تنبيهات الهدايا", "Gift alerts"), cfg.gifts, (v) => setKickCfg({ gifts: v }))}
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("الحد الأدنى (Kicks)", "Minimum (Kicks)")}</span>
                  <input type="number" min={1} max={100000} value={cfg.minKicks} aria-label={L("الحد الأدنى للهدية", "Minimum gift value")}
                    onChange={(e) => setKickCfg({ minKicks: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("الإجراء", "Action")}</span>
                  <TfSelect value={cfg.giftAction} ariaLabel={L("إجراء الهدية", "Gift action")} onChange={(v) => setKickCfg({ giftAction: v })} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["alert", L("تنبيه", "Alert")], ["sound", L("تنبيه + صوت", "Alert + sound")], ["confetti", L("تنبيه + كونفيتي", "Alert + confetti")]] as [string, string][]} />
                </label>
              </div>
              <button type="button" onClick={() => { setKickTest((n) => n + 1); if (cfg.sound) kickBeep(cfg.volume); }}
                className="h-11 w-full rounded-xl bg-[#53FC18] text-[13.5px] font-black text-black shadow-[0_12px_30px_rgba(83,252,24,.4)]">
                ▶ {L("تجربة تنبيه هدية", "Test gift alert")}
              </button>
              {kickTest > 0 && (
                <div key={kickTest} className="tf-kick-ev rounded-2xl border border-[#53FC18]/50 bg-black/40 px-4 py-3 text-center"
                  style={{ boxShadow: "0 0 34px rgba(83,252,24,.35)" }}>
                  <p className="text-[15px] font-black text-white">Test User
                    <span className="ms-2 rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-black text-amber-300">{L("تجريبي", "Demo")}</span></p>
                  <p className="mt-0.5 text-[13px] font-bold text-[#a7f97e]">{L(`أرسل هدية ${cfg.minKicks} Kicks`, `sent a ${cfg.minKicks} Kicks gift`)}</p>
                </div>
              )}
              <p className="text-[12px] leading-relaxed text-zinc-500">
                {L("أحداث الهدايا الحية بتشتغل بعد الربط الرسمي مع Kick؛ الإعدادات بتنحفظ من هلق.",
                  "Live gift events activate after official Kick linking; settings save from now.")}
              </p>
            </>))}
          {featureCard(L("مشاهدون وحالة بث في الأوفرلايز", "Viewers & live status in overlays"),
            L("عدد المشاهدين وحالة البث ببيانات Kick الحقيقية داخل تركيباتك.", "Viewer count and live status with real Kick data inside your overlays."),
            160, "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", (<>
              {toggleRow(L("إظهار عدد المشاهدين", "Show viewer count"), cfg.viewersWidget, (v) => setKickCfg({ viewersWidget: v }))}
              {toggleRow(L("إظهار عنوان البث", "Show stream title"), cfg.showTitle, (v) => setKickCfg({ showTitle: v }))}
              <div className="flex items-center justify-between rounded-xl border border-[#53FC18]/25 bg-black/30 px-4 py-3">
                <span className="flex items-center gap-2 text-[13.5px] font-black">
                  <span className={`tf-pulse-dot h-2.5 w-2.5 rounded-full ${conn.kickLive ? "bg-[#53FC18] text-[#53FC18]" : "bg-zinc-500 text-zinc-500"}`} aria-hidden="true" />
                  {conn.kickLive ? L("مباشر الآن", "Live now") : L("غير مباشر", "Offline")}
                </span>
                <span className="tf-kick-num text-[22px] font-black" dir="ltr">{conn.kickLive ? fmt(info?.viewers) : "0"}</span>
              </div>
            </>))}
        </div>

        <section className="rounded-[26px] border border-[#53FC18]/20 p-5" aria-label={L("ودجت Kick", "Kick widgets")}
          style={{ background: "linear-gradient(155deg, rgba(83,252,24,.06), rgba(255,255,255,.02) 55%)" }}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="flex-1 text-[19px] font-black italic">{L("ودجت Kick — روابط شفافة", "Kick widgets — transparent links")}</h2>
            <span className="rounded-full bg-[#53FC18]/15 px-3 py-1 text-[11px] font-black text-[#a7f97e]">{L("مجاني", "Free")}</span>
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
            {L("انسخ الرابط وحطّه مصدر متصفح (Browser Source) في OBS أو TikTok Studio — بيظهر شفاف فوق بثك وبيتحدث لحاله.",
              "Copy a link into a Browser Source in OBS or TikTok Studio — it renders transparent over your stream and updates itself.")}
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            {([
              { id: "kick-viewers", title: L("عدد المشاهدين", "Viewer count"),
                preview: (<>
                  <p className="flex items-center justify-center gap-2 text-[13px] font-black text-white">
                    <span className={`tf-pulse-dot h-2.5 w-2.5 rounded-full ${conn.kickLive ? "bg-[#53FC18] text-[#53FC18]" : "bg-zinc-500 text-zinc-500"}`} aria-hidden="true" />
                    {conn.kickLive ? L("مباشر", "Live") : L("غير مباشر", "Offline")}
                  </p>
                  <p className="tf-kick-num mt-1 text-[38px] font-black leading-none" dir="ltr">{conn.kickLive ? fmt(info?.viewers) : "0"}</p>
                  <p className="mt-1 text-[11.5px] font-bold text-zinc-400">{L("مشاهد الآن على Kick", "watching now on Kick")}</p>
                </>) },
              { id: "kick-follower", title: L("آخر متابع", "Latest follower"),
                preview: (<>
                  <p className="text-[13px] font-black text-white">{L("متابعو القناة", "Channel followers")}</p>
                  <p className="tf-kick-num mt-1 text-[38px] font-black leading-none" dir="ltr">{fmt(info?.followers)}</p>
                  <p className="mt-1 text-[11.5px] font-bold text-zinc-400">{L("العدد الحقيقي — اسم آخر متابع بعد الربط الرسمي", "Real count — latest follower name after official linking")}</p>
                </>) },
              { id: "kick-alerts", title: L("تنبيهات Kick", "Kick alerts"),
                preview: (<>
                  <p className="text-[15px] font-black text-white">Test User
                    <span className="ms-2 rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-black text-amber-300">{L("تجريبي", "Demo")}</span></p>
                  <p className="mt-1 text-[13px] font-bold text-[#a7f97e]">{L("تابع القناة على Kick", "followed the channel on Kick")}</p>
                </>) },
            ]).map((w) => (
              <div key={w.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <h3 className="text-[15px] font-black">{w.title}</h3>
                <div className="mt-3 rounded-2xl px-3 py-5 text-center"
                  style={{ background: "repeating-conic-gradient(#14240f 0% 25%,#0c1808 0% 50%)", backgroundSize: "24px 24px" }}>
                  <div className="mx-auto max-w-[260px] rounded-2xl border px-4 py-4"
                    style={{ borderColor: cfg.color, background: `rgba(5,20,8,${cfg.opacity / 100})`, fontSize: cfg.font, boxShadow: `0 0 30px ${cfg.color}55` }}>
                    {w.preview}
                  </div>
                </div>
                {linkRow(w.id)}
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("حجم الخط", "Font size")}: {cfg.font}</span>
              <input type="range" min={12} max={36} value={cfg.font} aria-label={L("حجم خط الودجت", "Widget font size")}
                onChange={(e) => setKickCfg({ font: Number(e.target.value) })} className="w-full accent-[#53FC18]" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("شفافية الخلفية", "Background opacity")}: {cfg.opacity}%</span>
              <input type="range" min={0} max={100} value={cfg.opacity} aria-label={L("شفافية خلفية الودجت", "Widget background opacity")}
                onChange={(e) => setKickCfg({ opacity: Number(e.target.value) })} className="w-full accent-[#53FC18]" />
            </label>
            <div>
              <p className="mb-1.5 text-[13px] font-bold text-zinc-300">{L("لون الودجت", "Widget color")}</p>
              <div className="flex flex-wrap gap-2">
                {["#53FC18", "#34D399", "#38BDF8", "#A78BFA", "#FB7185", "#F59E0B", "#FFFFFF"].map((c) => (
                  <button key={c} type="button" aria-label={`${L("لون", "Color")} ${c}`} aria-pressed={cfg.color === c}
                    onClick={() => setKickCfg({ color: c })}
                    className={`h-9 w-9 rounded-full border-2 ${cfg.color === c ? "border-white" : "border-transparent"}`}
                    style={{ background: c, boxShadow: cfg.color === c ? `0 0 18px ${c}` : undefined }} />
                ))}
              </div>
            </div>
          </div>
          <p className="mt-4 text-[12px] font-bold text-zinc-500" role="status">
            {saveM.isPending ? L("عم ينحفظ…", "Saving…") : L("الإعدادات بتنحفظ تلقائياً ✓ وبتتطبق على روابط الودجت", "Settings save automatically ✓ and apply to the widget links")}
          </p>
        </section>

        <section className="rounded-[26px] border border-[#53FC18]/20 p-5" aria-label={L("أحدث أحداث Kick", "Latest Kick events")}
          style={{ background: "linear-gradient(155deg, rgba(83,252,24,.06), rgba(255,255,255,.02) 55%)" }}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="flex-1 text-[19px] font-black italic">{L("أحدث أحداث Kick", "Latest Kick events")}</h2>
            <span className="rounded-full bg-[#53FC18]/15 px-3 py-1 text-[11px] font-black text-[#a7f97e]">{L("كل الإعدادات مجانية", "All settings free")}</span>
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
            {L("بطاقة متوهجة لأحدث تكبيس وهدية ومتابع ومشاركة — انسخ رابطها الشفاف لبثك، وجرّبها وعدّل تصميمها من ⚙.",
              "A glowing card for the latest like, gift, follower and share — copy its transparent link, test it, and customize it from ⚙.")}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {KICK_EVENTS.map((ev) => {
              const ecfg = kickEvCfgOf(ev.id, ev.color);
              return (
                <div key={ev.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                  <h3 className="text-center text-[15.5px] font-black italic">{L(ev.ar, ev.en)}</h3>
                  <div className="mt-3 overflow-hidden rounded-2xl px-3 py-6"
                    style={{ background: "repeating-conic-gradient(#14240f 0% 25%,#0c1808 0% 50%)", backgroundSize: "24px 24px" }}>
                    {kickEvPreview(ev, ecfg, kickEvTest[ev.id] ?? 0)}
                  </div>
                  {linkRow(`kick-event-${ev.id}`)}
                  <div className="mt-3 flex gap-2">
                    <button type="button"
                      onClick={() => { setKickEvTest((prev) => ({ ...prev, [ev.id]: (prev[ev.id] ?? 0) + 1 })); if (ecfg.sound) kickBeep(ecfg.volume); }}
                      className="h-10 flex-1 rounded-xl bg-[#53FC18] text-[12.5px] font-black text-black shadow-[0_10px_26px_rgba(83,252,24,.4)]">
                      ▶ {L("تشغيل تجريبي", "Test play")}
                    </button>
                    <button type="button" onClick={() => { setKickEvModal(ev.id); setKickEvDraft(ecfg); }}
                      aria-label={`${L("إعدادات", "Settings")} ${L(ev.ar, ev.en)}`}
                      className="h-10 flex-1 rounded-xl border border-[#53FC18]/40 bg-[#53FC18]/10 text-[12.5px] font-black text-[#a7f97e]">
                      ⚙ {L("الإعدادات", "Settings")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-zinc-500">
            {L("الأسماء بالمعاينة تجريبية وموسومة — أحداث Kick الحية (تكبيس/هدية/متابع/مشاركة) بتشتغل بعد الربط الرسمي مع Kick، والروابط والإعدادات جاهزة من هلق.",
              "Preview names are labeled demos — live Kick events activate after official Kick linking; links and settings are ready now.")}
          </p>
        </section>

        {modalEv && kickEvDraft && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center" role="dialog" aria-modal="true"
            aria-label={`${L("إعدادات", "Settings")} ${L(modalEv.ar, modalEv.en)}`}>
            <div className="card-in max-h-[92dvh] w-full max-w-[720px] overflow-y-auto rounded-[28px] border border-[#53FC18]/40 bg-[#07130a] p-5 shadow-[0_0_60px_rgba(83,252,24,.25)]">
              <div className="flex items-center gap-3">
                <h2 className="flex-1 text-[20px] font-black italic">⚙ {L(modalEv.ar, modalEv.en)}</h2>
                <span className="rounded-full bg-[#53FC18] px-3 py-1 text-[11px] font-black text-black">{L("مجاني", "Free")}</span>
                <button type="button" aria-label={L("إغلاق", "Close")} onClick={() => { setKickEvModal(null); setKickEvDraft(null); }}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 font-black">✕</button>
              </div>
              <div className="mt-4 overflow-hidden rounded-2xl px-3 py-6"
                style={{ background: "repeating-conic-gradient(#14240f 0% 25%,#0c1808 0% 50%)", backgroundSize: "24px 24px" }}>
                {kickEvPreview(modalEv, kickEvDraft, kickEvTest[modalEv.id] ?? 0)}
              </div>
              <p className="mt-4 text-[13px] font-bold text-zinc-300">{L("التصميم", "Design")}</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {[L("زجاجي", "Glass"), L("كبسولة", "Capsule"), L("حاد", "Sharp"), L("متدرج", "Gradient")].map((label, i) => (
                  <button key={label} type="button" aria-pressed={kickEvDraft.design === i}
                    onClick={() => setKickEvDraft({ ...kickEvDraft, design: i })}
                    className={`h-11 rounded-xl border text-[12.5px] font-black ${kickEvDraft.design === i ? "border-[#53FC18] bg-[#53FC18]/15 text-white" : "border-white/12 bg-white/[0.03] text-zinc-400"}`}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-[13px] font-bold text-zinc-300">{L("اللون", "Color")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["#53FC18", "#FB7185", "#F59E0B", "#38BDF8", "#A78BFA", "#34D399", "#FFFFFF", "#F472B6"].map((c) => (
                  <button key={c} type="button" aria-label={`${L("لون", "Color")} ${c}`} aria-pressed={kickEvDraft.color === c}
                    onClick={() => setKickEvDraft({ ...kickEvDraft, color: c })}
                    className={`h-10 w-10 rounded-full border-2 ${kickEvDraft.color === c ? "border-white" : "border-transparent"}`}
                    style={{ background: c, boxShadow: kickEvDraft.color === c ? `0 0 18px ${c}` : undefined }} />
                ))}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("الحجم", "Size")}: {kickEvDraft.size}%</span>
                  <input type="range" min={60} max={160} value={kickEvDraft.size} aria-label={L("حجم البطاقة", "Card size")}
                    onChange={(e) => setKickEvDraft({ ...kickEvDraft, size: Number(e.target.value) })} className="w-full accent-[#53FC18]" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("مدة العرض (ثوانٍ)", "Duration (sec)")}: {kickEvDraft.duration}</span>
                  <input type="range" min={2} max={15} value={kickEvDraft.duration} aria-label={L("مدة العرض", "Duration")}
                    onChange={(e) => setKickEvDraft({ ...kickEvDraft, duration: Number(e.target.value) })} className="w-full accent-[#53FC18]" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("مستوى الصوت", "Volume")}: {kickEvDraft.volume}%</span>
                  <input type="range" min={0} max={100} value={kickEvDraft.volume} aria-label={L("مستوى صوت الحدث", "Event volume")}
                    onChange={(e) => setKickEvDraft({ ...kickEvDraft, volume: Number(e.target.value) })} className="w-full accent-[#53FC18]" />
                </label>
                <div className="flex items-center justify-between gap-2 self-end rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <span className="text-[13.5px] font-bold">{L("صوت", "Sound")}</span>
                  <Toggle label={L("صوت الحدث", "Event sound")} on={kickEvDraft.sound}
                    onChange={(v) => setKickEvDraft({ ...kickEvDraft, sound: v })} />
                </div>
              </div>
              <div className="mt-5 flex gap-2">
                <button type="button"
                  onClick={() => { setKickEvCfg(modalEv.id, modalEv.color, kickEvDraft); setKickEvModal(null); setKickEvDraft(null); }}
                  className="h-12 flex-[1.6] rounded-2xl bg-[#53FC18] text-[14px] font-black text-black shadow-[0_14px_34px_rgba(83,252,24,.45)]">
                  {L("حفظ", "Save")}
                </button>
                <button type="button"
                  onClick={() => { setKickEvTest((prev) => ({ ...prev, [modalEv.id]: (prev[modalEv.id] ?? 0) + 1 })); if (kickEvDraft.sound) kickBeep(kickEvDraft.volume); }}
                  className="h-12 flex-1 rounded-2xl border border-[#53FC18]/40 bg-[#53FC18]/10 text-[14px] font-black text-[#a7f97e]">
                  ▶ {L("تجربة", "Test")}
                </button>
                <button type="button" onClick={() => { setKickEvModal(null); setKickEvDraft(null); }}
                  className="h-12 flex-1 rounded-2xl border border-white/20 text-[14px] font-black">
                  {L("إلغاء", "Cancel")}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  };

  // ===== Live viewers section (rebuilt) =====
  type ViewerEntry = { name: string; tag: string; at: number; platform?: string };
  const viewersPage = () => {
    const linked = isLinked("kick");
    const live = Boolean(conn.kickLive);
    const viewersNow = live && typeof conn.kickInfo?.viewers === "number" ? conn.kickInfo.viewers : 0;
    const fmt = (n: number) => n.toLocaleString("en-US");
    const savedPeak = Math.max(0, Number(listOf("viewers-peak")[0]) || 0);
    const peak = Math.max(savedPeak, viewersNow, ...viewerSamples.map((s) => s.viewers));
    const average = viewerSamples.length
      ? Math.round(viewerSamples.reduce((a, s) => a + s.viewers, 0) / viewerSamples.length) : viewersNow;
    const newViewers = viewerSamples.length > 1
      ? Math.max(0, viewersNow - (viewerSamples[0]?.viewers ?? viewersNow)) : 0;
    if (peak > savedPeak) {
      // Persist the real peak once it grows (debounced save via patch).
      queueMicrotask(() => setList("viewers-peak", [String(peak)]));
    }
    const entries: ViewerEntry[] = listOf("viewers-list")
      .map((x) => { try { return JSON.parse(x) as ViewerEntry; } catch { return null; } })
      .filter((x): x is ViewerEntry => !!x && typeof x.name === "string");
    const shown = entries
      .filter((e) => viewerPlatform === "all" || (e.platform ?? "kick") === viewerPlatform)
      .filter((e) => viewerFilter === "all" || e.tag === viewerFilter)
      .filter((e) => !viewerSearch.trim() || e.name.toLowerCase().includes(viewerSearch.trim().toLowerCase()))
      .sort((a, b) => viewerSort === "name" ? a.name.localeCompare(b.name) : b.at - a.at);
    const lastViewer = [...entries].sort((a, b) => b.at - a.at)[0];
    const tagLabel = (tag: string) => tag === "follower" ? L("متابع", "Follower")
      : tag === "mod" ? L("مشرف", "Moderator") : tag === "vip" ? "VIP" : L("مشاهد", "Viewer");
    type ViewersCfg = { font: number; opacity: number; color: string; showTitle: boolean; design: number };
    const vcfg0: ViewersCfg = { font: 20, opacity: 90, color: "#38BDF8", showTitle: true, design: 0 };
    let vcfg = vcfg0;
    try { vcfg = { ...vcfg0, ...JSON.parse(listOf("viewers-settings")[0] ?? "{}") }; } catch { /* defaults */ }
    const setVcfg = (part: Partial<ViewersCfg>) =>
      setList("viewers-settings", [JSON.stringify({ ...vcfg, ...part })]);
    const statCard = (label: string, value: string, sub: string, hue: number, path: string) => (
      <div className="rounded-[22px] border border-sky-400/20 bg-black/25 px-3 py-4 text-center">
        <span className="tf-icon mx-auto" style={{ width: 38, height: 38, ["--h" as string]: hue }} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
        </span>
        <p className="tf-viewers-num mt-2 whitespace-nowrap text-[26px] font-black leading-none" dir="ltr">{value}</p>
        <p className="mt-1.5 text-[12px] font-black text-zinc-200">{label}</p>
        <p className="mt-0.5 text-[11px] font-bold leading-tight text-zinc-500">{sub}</p>
      </div>
    );
    return (
      <main className="tf-stagger space-y-4 pt-1">
        <section className="tf-viewers-hero rounded-[28px] border border-sky-400/35 p-6" aria-label={L("مشاهدون مباشر", "Live viewers")}>
          <div className="flex flex-wrap items-center gap-4">
            <span className="tf-icon" style={{ width: 68, height: 68, ["--h" as string]: 199 }} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
              </svg>
            </span>
            <div className="min-w-[220px] flex-1">
              <h1 className="text-[30px] font-black italic tracking-tight sm:text-[36px]">{L("مشاهدون مباشر", "Live viewers")}</h1>
              <p className="mt-1 text-[14px] leading-relaxed text-zinc-300">
                {L("عداد مشاهدين بثك على TikTok وKick لحظة بلحظة، وقائمة مشاهدين وإحصاءات جلسة — كل شي مجاني.",
                  "Your TikTok and Kick viewer counts moment by moment, plus a viewer list and session stats — everything free.")}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="rounded-full bg-sky-400 px-3.5 py-1.5 text-[11.5px] font-black text-black shadow-[0_0_26px_rgba(56,189,248,.55)]">{L("مجاني بالكامل", "Fully free")}</span>
              <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-black ${live ? "border-[#53FC18]/50 bg-[#53FC18]/15 text-[#a7f97e]" : "border-white/20 bg-white/[0.06] text-zinc-300"}`}>
                <span className="tf-pulse-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                {live ? L("مباشر الآن على Kick", "Live now on Kick") : linked ? L("غير مباشر هلق", "Offline right now") : L("اربط قناة Kick", "Link your Kick channel")}
              </span>
            </div>
          </div>
          <div className="mt-6 grid gap-3.5 lg:grid-cols-2">
            <div className="rounded-[24px] border border-[#53FC18]/30 bg-black/35 px-5 py-5 text-center"
              style={{ boxShadow: "0 0 40px rgba(83,252,24,.14), inset 0 1px 0 rgba(255,255,255,.1)" }}>
              <div className="flex items-center justify-center gap-2.5">
                <span className="tf-disc-kick flex h-10 w-10 items-center justify-center rounded-full text-[18px] font-black text-[#53FC18]" aria-hidden="true">K</span>
                <p className="text-[16px] font-black" dir="ltr">Kick</p>
                <span className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-black ${live ? "border-[#53FC18]/50 bg-[#53FC18]/15 text-[#a7f97e]" : linked ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-rose-400/40 bg-rose-400/10 text-rose-300"}`}>
                  <span className="tf-pulse-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  {live ? L("مباشر الآن", "Live now") : linked ? L("متصل • غير مباشر", "Connected • Offline") : L("غير متصل", "Not connected")}
                </span>
              </div>
              <p className="mt-3 text-[12.5px] font-black text-zinc-300">
                {L("المشاهدون الآن", "Viewers now")}
                {conn.kickInfo?.username ? <span dir="ltr" className="text-[#a7f97e]"> • {conn.kickInfo.username}</span> : null}
              </p>
              <p className="tf-kick-num mt-1 text-[64px] font-black leading-none" dir="ltr">{fmt(viewersNow)}</p>
              <p className="mx-auto mt-2 max-w-[380px] text-[12px] leading-relaxed text-zinc-400">
                {live
                  ? (conn.kickInfo?.title || L("بث مباشر — العدد حقيقي من Kick وبيتحدث كل دقيقة.", "Live — real count from Kick, refreshed every minute."))
                  : linked
                    ? L("قناتك غير مباشرة هلق، فالعدد صفر صادق — أول ما تبدأ البث بيظهر العدد الحقيقي.",
                        "Your channel is offline, so the count is an honest zero — the real number appears once you go live.")
                    : L("اربط قناة Kick ليظهر عدد مشاهديك الحقيقي عند البث.",
                        "Link your Kick channel to see your real viewer count when live.")}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => void refreshKick()} disabled={!data.kickUsername.trim()}
                  className="h-11 rounded-2xl bg-[#53FC18] px-5 text-[13px] font-black text-black shadow-[0_14px_34px_rgba(83,252,24,.45)] disabled:opacity-40">
                  {L("تحديث العدد", "Refresh count")}
                </button>
                <button type="button" onClick={() => go("kick")}
                  className="h-11 rounded-2xl border border-[#53FC18]/45 bg-[#53FC18]/12 px-5 text-[13px] font-black text-[#a7f97e]">
                  {linked ? L("قسم Kick", "Kick section") : L("اربط Kick", "Link Kick")}
                </button>
              </div>
            </div>

            <div className="rounded-[24px] border border-pink-400/30 bg-black/35 px-5 py-5 text-center"
              style={{ boxShadow: "0 0 40px rgba(236,72,153,.14), inset 0 1px 0 rgba(255,255,255,.1)" }}>
              <div className="flex items-center justify-center gap-2.5">
                <span className="tf-disc-tt flex h-10 w-10 items-center justify-center rounded-full text-white" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M16.6 3c.4 2.2 1.8 3.6 4.1 3.8v3c-1.6 0-3-.5-4.1-1.3v6.3c0 3.4-2.4 5.7-5.6 5.7A5.5 5.5 0 0 1 5.4 15c0-3.2 2.6-5.6 6-5.4v3.1c-1.6-.3-2.9.8-2.9 2.3 0 1.4 1.1 2.4 2.5 2.4 1.5 0 2.6-1.1 2.6-2.8V3h3z" /></svg>
                </span>
                <p className="text-[16px] font-black" dir="ltr">TikTok</p>
                <span className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-black ${conn.tiktok === "ok" ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : conn.tiktok === "not_found" || conn.tiktok === "invalid" ? "border-rose-400/40 bg-rose-400/10 text-rose-300" : "border-white/20 bg-white/[0.06] text-zinc-300"}`}>
                  <span className="tf-pulse-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  {conn.tiktok === "ok" ? L("القناة موجودة", "Channel found")
                    : conn.tiktok === "not_found" ? L("غير موجود", "Not found")
                    : conn.tiktok === "invalid" ? L("اسم غير صالح", "Invalid name")
                    : isLinked("tiktok") ? L("محفوظ — افحص القناة", "Saved — check channel")
                    : L("غير متصل", "Not connected")}
                </span>
              </div>
              <p className="mt-3 text-[12.5px] font-black text-zinc-300">
                {L("المشاهدون الآن", "Viewers now")}
                {data.tiktokUsername.trim() ? <span dir="ltr" className="text-pink-300"> • @{data.tiktokUsername.trim().replace(/^@/, "")}</span> : null}
              </p>
              <p className="mt-1 bg-gradient-to-b from-white via-pink-200 to-pink-500 bg-clip-text text-[64px] font-black leading-none text-transparent" dir="ltr"
                style={{ filter: "drop-shadow(0 6px 22px rgba(236,72,153,.45))" }}>0</p>
              <p className="mx-auto mt-2 max-w-[380px] text-[12px] leading-relaxed text-zinc-400">
                {L("عدد مشاهدي TikTok وقائمتهم بأسمائهم بانتظار الربط الرسمي مع TikTok — وجود قناتك بينفحص حقيقياً هلق، والعداد صفر صادق لوقتها.",
                  "TikTok viewer count and named list await official TikTok linking — your channel's existence is checked for real now, and the counter is an honest zero until then.")}
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <button type="button" disabled={connecting === "tiktok" || connecting === "both"} aria-pressed={isLinked("tiktok")}
                  onClick={() => (isLinked("tiktok") ? disconnect("tiktok") : void checkConn("tiktok"))}
                  aria-label={isLinked("tiktok") ? L("فصل اتصال TikTok", "Disconnect TikTok") : L("اتصال TikTok", "Connect TikTok")}
                  className={`tf-btn flex h-11 w-[112px] shrink-0 items-center justify-center rounded-2xl text-[13px] font-black text-white disabled:opacity-60 ${isLinked("tiktok") ? "bg-gradient-to-l from-rose-700 via-rose-500 to-pink-500 shadow-[0_14px_34px_rgba(225,29,72,.5)]" : "bg-gradient-to-l from-pink-600 via-fuchsia-600 to-cyan-500 shadow-[0_14px_34px_rgba(219,39,119,.5)]"}`}>
                  {connecting === "tiktok" ? "…" : isLinked("tiktok") ? L("فصل الاتصال", "Disconnect") : L("اتصال", "Connect")}
                </button>
                <span className="relative min-w-0 max-w-[220px] flex-1">
                  <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[15px] font-black text-zinc-400" aria-hidden="true">@</span>
                  <input value={data.tiktokUsername} aria-label={L("اسم مستخدم TikTok", "TikTok username")}
                    placeholder={L("اسم مستخدم TikTok", "TikTok username")} maxLength={60} dir="ltr"
                    onChange={(e) => {
                      patch({ ...data, tiktokUsername: e.target.value.replace(/^@/, ""),
                        toolTexts: { ...(data.toolTexts ?? {}), "conn:tiktok": "0" } });
                      setConn((prev) => ({ ...prev, tiktok: undefined }));
                    }}
                    onKeyDown={(e) => { if (e.key === "Enter" && !isLinked("tiktok")) void checkConn("tiktok"); }}
                    className="tf-input-tt h-11 w-full rounded-2xl border border-white/20 bg-black/25 ps-9 pe-3 text-[14px] font-bold text-white placeholder:font-medium placeholder:text-zinc-400 outline-none" />
                </span>
              </div>
            </div>
          </div>
          {connError && <p role="alert" className="mt-3 text-center text-[12.5px] font-bold text-rose-300">{connError}</p>}
          {kickCheckedAt > 0 && (
            <p className="mt-3 text-center text-[11.5px] font-bold text-zinc-500" role="status">
              {L("آخر تحديث لعدد Kick", "Kick count last updated")} • {new Date(kickCheckedAt).toLocaleTimeString(ar ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
        </section>

        <section className="rounded-[26px] border border-sky-400/20 p-5"
          style={{ background: "linear-gradient(155deg, rgba(56,189,248,.07), rgba(255,255,255,.02) 55%)" }}
          aria-label={L("إحصاءات جلسة المشاهدين", "Viewer session stats")}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="flex-1 text-[19px] font-black italic">{L("إحصاءات جلسة Kick", "Kick session stats")}</h2>
            <button type="button" onClick={() => { setViewerSamples([]); setList("viewers-peak", ["0"]); }}
              className="h-9 rounded-full border border-white/20 px-4 text-[12px] font-black">
              {L("تصفير الجلسة", "Reset session")}
            </button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {statCard(L("الذروة", "Peak"), fmt(peak), L("أعلى عدد مشاهدين انرصد", "Highest viewers recorded"), 43,
              "M4 18h16M6 18v-5M11 18V8M16 18v-8M21 18H3")}
            {statCard(L("المتوسط", "Average"), fmt(average),
              viewerSamples.length ? L(`من ${viewerSamples.length} قياس حقيقي`, `From ${viewerSamples.length} real samples`) : L("بيتكون أثناء البث", "Builds while live"), 199,
              "M3 17l5-6 4 3 6-8M15 6h3v3")}
            {statCard(L("مشاهدون جدد", "New viewers"), fmt(newViewers), L("منذ فتح هذا القسم", "Since opening this section"), 160,
              "M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.7-3.4 3.6-5 7-5s6.3 1.6 7 5M18.5 4.5v5M16 7h5")}
          </div>
          {viewerSamples.length > 1 && (
            <div className="mt-4">
              <p className="text-[12.5px] font-black text-zinc-300">{L("منحنى المشاهدين بالجلسة", "Session viewer curve")}</p>
              <div className="mt-2 flex h-[70px] items-end gap-1" dir="ltr" role="img"
                aria-label={L("منحنى عدد المشاهدين خلال الجلسة", "Viewer count curve during the session")}>
                {viewerSamples.map((s) => (
                  <div key={s.at} className="flex-1 rounded-t-md transition-all" title={String(s.viewers)}
                    style={{ height: `${Math.max(6, (s.viewers / Math.max(1, peak)) * 64)}px`,
                      background: "linear-gradient(180deg,#bae6fd,#38BDF8 55%,#0369a1)",
                      boxShadow: "0 0 12px rgba(56,189,248,.45)" }} />
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <section className="rounded-[26px] border border-sky-400/20 p-5"
            style={{ background: "linear-gradient(155deg, rgba(56,189,248,.06), rgba(255,255,255,.02) 55%)" }}
            aria-label={L("قائمة المشاهدين", "Viewers list")}>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="flex-1 text-[19px] font-black italic">{L("قائمة المشاهدين", "Viewers list")}</h2>
              <span className="rounded-full bg-sky-400/15 px-3 py-1 text-[11.5px] font-black text-sky-300" dir="ltr">{entries.length}</span>
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-[1fr_auto_auto_auto]">
              <input value={viewerSearch} onChange={(e) => setViewerSearch(e.target.value)}
                aria-label={L("بحث بالمشاهدين", "Search viewers")} placeholder={L("ابحث باسم مشاهد…", "Search by viewer name…")}
                className="min-w-0 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px] text-white placeholder:text-zinc-500" />
              <TfSelect value={viewerPlatform} ariaLabel={L("فلترة بالمنصة", "Filter by platform")} onChange={(v) => setViewerPlatform(v)} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["all", L("كل المنصات", "All platforms")], ["kick", "Kick"], ["tiktok", "TikTok"]] as [string, string][]} />
              <TfSelect value={viewerFilter} ariaLabel={L("فلترة المشاهدين", "Filter viewers")} onChange={(v) => setViewerFilter(v)} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["all", L("الكل", "All")], ["viewer", L("مشاهدون", "Viewers")], ["follower", L("متابعون", "Followers")], ["mod", L("مشرفون", "Moderators")], ["vip", "VIP"]] as [string, string][]} />
              <TfSelect value={viewerSort} ariaLabel={L("ترتيب المشاهدين", "Sort viewers")} onChange={(v) => setViewerSort(v)} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["newest", L("الأحدث أولاً", "Newest first")], ["name", L("أبجدي", "Alphabetical")]] as [string, string][]} />
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-[1fr_auto_auto_auto]">
              <input value={viewerDraft} onChange={(e) => setViewerDraft(e.target.value)}
                aria-label={L("اسم مشاهد جديد", "New viewer name")} placeholder={L("أضف مشاهداً يدوياً…", "Add a viewer manually…")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && viewerDraft.trim()) {
                    setList("viewers-list", [...listOf("viewers-list"),
                      JSON.stringify({ name: viewerDraft.trim(), tag: viewerTag, at: Date.now(), platform: viewerEntryPlatform })]);
                    setViewerDraft("");
                  }
                }}
                className="min-w-0 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px] text-white placeholder:text-zinc-500" />
              <TfSelect value={viewerEntryPlatform} ariaLabel={L("منصة المشاهد", "Viewer platform")} onChange={(v) => setViewerEntryPlatform(v)} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["kick", "Kick"], ["tiktok", "TikTok"]] as [string, string][]} />
              <TfSelect value={viewerTag} ariaLabel={L("نوع المشاهد", "Viewer type")} onChange={(v) => setViewerTag(v)} className="rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white" options={[["viewer", L("مشاهد", "Viewer")], ["follower", L("متابع", "Follower")], ["mod", L("مشرف", "Moderator")], ["vip", "VIP"]] as [string, string][]} />
              <button type="button" disabled={!viewerDraft.trim()}
                onClick={() => {
                  setList("viewers-list", [...listOf("viewers-list"),
                    JSON.stringify({ name: viewerDraft.trim(), tag: viewerTag, at: Date.now(), platform: viewerEntryPlatform })]);
                  setViewerDraft("");
                }}
                className="h-11 rounded-xl bg-sky-400 px-5 text-[13px] font-black text-black disabled:opacity-40">
                + {L("إضافة", "Add")}
              </button>
            </div>
            {shown.length === 0 ? (
              <div className="mt-4 flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-sky-400/30 bg-black/25 px-5 text-center">
                <span className="tf-icon" style={{ width: 56, height: 56, ["--h" as string]: 199 }} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c.6-3.2 3-5 6-5s5.4 1.8 6 5M16 5.2a3.5 3.5 0 0 1 0 6.6M17.5 15.4c2 .7 3.2 2.2 3.5 4.6" />
                  </svg>
                </span>
                <p className="mt-3 text-[15px] font-black">{entries.length ? L("ما في نتائج مطابقة", "No matching results") : L("لسا ما في مشاهدين بالقائمة", "No viewers in the list yet")}</p>
                <p className="mt-1 max-w-[380px] text-[12.5px] leading-relaxed text-zinc-400">
                  {entries.length
                    ? L("جرّب كلمة بحث أو فلترة مختلفة.", "Try a different search or filter.")
                    : L("قائمة المشاهدين الحية بأسمائهم بتظهر بعد الربط الرسمي مع المنصات — فيك تضيف أسماء يدوياً من هلق وبتنحفظ عندك.",
                        "The live viewer list with names appears after official platform linking — you can add names manually now and they save to your account.")}
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {shown.map((e, i) => (
                  <li key={`${e.at}-${i}`} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-black text-black"
                      style={{ background: "radial-gradient(circle at 32% 28%, #e0f2fe, #38BDF8 60%, #0369a1)", boxShadow: "0 0 18px rgba(56,189,248,.5)" }} aria-hidden="true">
                      {e.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-black text-white">{e.name}</span>
                      <span className="block text-[11.5px] font-bold text-zinc-500">
                        {new Date(e.at).toLocaleString(ar ? "ar-EG" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-black ${(e.platform ?? "kick") === "tiktok" ? "border-pink-400/40 bg-pink-400/12 text-pink-300" : "border-[#53FC18]/40 bg-[#53FC18]/12 text-[#a7f97e]"}`} dir="ltr">
                      {(e.platform ?? "kick") === "tiktok" ? "TikTok" : "Kick"}
                    </span>
                    <span className="shrink-0 rounded-full border border-sky-400/40 bg-sky-400/12 px-2.5 py-1 text-[11px] font-black text-sky-300">{tagLabel(e.tag)}</span>
                    <button type="button" aria-label={`${L("حذف", "Delete")} ${e.name}`}
                      onClick={() => setList("viewers-list", listOf("viewers-list").filter((x) => {
                        try { const v = JSON.parse(x) as ViewerEntry; return !(v.name === e.name && v.at === e.at); }
                        catch { return true; }
                      }))}
                      className="shrink-0 rounded-lg bg-red-500/15 px-2.5 py-1.5 text-[11.5px] font-black text-red-300">
                      {L("حذف", "Delete")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.07] px-4 py-3 text-[12.5px] leading-relaxed text-amber-200">
              {L("قائمة مشاهدي TikTok بأسمائهم بانتظار الربط الرسمي مع TikTok — عدد مشاهدي Kick الحقيقي شغال هلق من فوق.",
                "The TikTok viewer list with names awaits official TikTok linking — the real Kick viewer count works above right now.")}
            </p>
          </section>

          <div className="space-y-4">
            <section className="rounded-[26px] border border-sky-400/25 p-5 text-center"
              style={{ background: "linear-gradient(160deg, rgba(56,189,248,.12), rgba(255,255,255,.02) 55%, rgba(124,58,237,.10))" }}
              aria-label={L("آخر مشاهد", "Latest viewer")}>
              <h2 className="text-[17px] font-black italic">{L("آخر مشاهد", "Latest viewer")}</h2>
              {lastViewer ? (<>
                <span className="mx-auto mt-4 flex h-[74px] w-[74px] items-center justify-center rounded-full text-[30px] font-black text-black"
                  style={{ background: "radial-gradient(circle at 32% 28%, #e0f2fe, #38BDF8 58%, #0369a1)",
                    boxShadow: "0 0 0 3px rgba(125,211,252,.6), 0 0 40px rgba(56,189,248,.65)" }} aria-hidden="true">
                  {lastViewer.name.slice(0, 1).toUpperCase()}
                </span>
                <p className="mt-3 truncate text-[19px] font-black text-white">{lastViewer.name}</p>
                <p className="mt-1 text-[12.5px] font-bold text-sky-300">{tagLabel(lastViewer.tag)}</p>
                <p className="mt-0.5 text-[11.5px] font-bold text-zinc-500">
                  {new Date(lastViewer.at).toLocaleString(ar ? "ar-EG" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </p>
              </>) : (<>
                <span className="tf-icon mx-auto mt-4" style={{ width: 64, height: 64, ["--h" as string]: 265 }} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                    <circle cx="12" cy="8" r="3.6" /><path d="M5 20c.8-3.4 3.6-5 7-5s6.2 1.6 7 5" />
                  </svg>
                </span>
                <p className="mt-3 text-[14px] font-black">{L("بانتظار أول مشاهد", "Waiting for the first viewer")}</p>
                <p className="mx-auto mt-1 max-w-[260px] text-[12px] leading-relaxed text-zinc-400">
                  {L("أحدث مشاهد بينعرض هون — أضف اسماً من القائمة أو انتظر الربط الرسمي.",
                    "The newest viewer shows here — add a name from the list or wait for official linking.")}
                </p>
              </>)}
            </section>

            <section className="rounded-[26px] border border-sky-400/20 p-5"
              style={{ background: "linear-gradient(155deg, rgba(56,189,248,.07), rgba(255,255,255,.02) 55%)" }}
              aria-label={L("ودجت عدد المشاهدين", "Viewer count widget")}>
              <div className="flex items-center gap-2">
                <h2 className="flex-1 text-[17px] font-black italic">{L("ودجت عدد المشاهدين", "Viewer count widget")}</h2>
                <span className="rounded-full bg-sky-400/15 px-3 py-1 text-[11px] font-black text-sky-300">{L("مجاني", "Free")}</span>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-zinc-400">
                {L("رابط شفاف لبرنامج بثك — العدد الحقيقي من Kick وبيتحدث لحاله.",
                  "Transparent link for your stream software — the real Kick count, updating itself.")}
              </p>
              <div className="mt-3 rounded-2xl px-3 py-5"
                style={{ background: "repeating-conic-gradient(#101c2a 0% 25%,#0a1420 0% 50%)", backgroundSize: "24px 24px" }}>
                <div className="mx-auto max-w-[260px] border px-4 py-4 text-center"
                  style={{ borderColor: vcfg.color, borderRadius: [22, 999, 10, 30][vcfg.design % 4],
                    background: `rgba(4,18,32,${vcfg.opacity / 100})`, fontSize: vcfg.font,
                    boxShadow: `0 0 30px ${vcfg.color}55` }}>
                  <p className="flex items-center justify-center gap-2 text-[13px] font-black text-white">
                    <span className={`tf-pulse-dot h-2.5 w-2.5 rounded-full ${live ? "bg-[#53FC18] text-[#53FC18]" : "bg-zinc-500 text-zinc-500"}`} aria-hidden="true" />
                    {live ? L("مباشر على Kick", "Live on Kick") : L("غير مباشر", "Offline")}
                  </p>
                  <p className="tf-viewers-num mt-1 text-[40px] font-black leading-none" dir="ltr">{fmt(viewersNow)}</p>
                  <p className="mt-1 text-[11.5px] font-bold text-zinc-300">{L("مشاهد الآن", "watching now")}</p>
                  {vcfg.showTitle && live && conn.kickInfo?.title && (
                    <p className="mt-1.5 truncate text-[12px] font-bold" style={{ color: vcfg.color }}>{conn.kickInfo.title}</p>
                  )}
                </div>
              </div>
              {linkRow("viewers-count")}
              <h3 className="mt-5 text-[15px] font-black italic">{L("ودجت مشاهدي TikTok", "TikTok viewers widget")}</h3>
              <div className="mt-3 rounded-2xl px-3 py-5"
                style={{ background: "repeating-conic-gradient(#2a101c 0% 25%,#1c0a13 0% 50%)", backgroundSize: "24px 24px" }}>
                <div className="mx-auto max-w-[260px] border px-4 py-4 text-center"
                  style={{ borderColor: "#EC4899", borderRadius: [22, 999, 10, 30][vcfg.design % 4],
                    background: `rgba(32,4,20,${vcfg.opacity / 100})`, fontSize: vcfg.font,
                    boxShadow: "0 0 30px rgba(236,72,153,.4)" }}>
                  <p className="flex items-center justify-center gap-2 text-[13px] font-black text-white">
                    <span className="tf-pulse-dot h-2.5 w-2.5 rounded-full bg-zinc-500 text-zinc-500" aria-hidden="true" />
                    {L("TikTok — بانتظار الربط الرسمي", "TikTok — awaiting official linking")}
                  </p>
                  <p className="mt-1 bg-gradient-to-b from-white via-pink-200 to-pink-500 bg-clip-text text-[40px] font-black leading-none text-transparent" dir="ltr">0</p>
                  <p className="mt-1 text-[11.5px] font-bold text-zinc-300">{L("مشاهد الآن — صفر صادق لوقت الربط", "watching now — honest zero until linking")}</p>
                </div>
              </div>
              {linkRow("viewers-tiktok")}
              <div className="mt-4 space-y-3.5">
                <div>
                  <p className="mb-1.5 text-[13px] font-bold text-zinc-300">{L("التصميم", "Design")}</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[L("زجاجي", "Glass"), L("كبسولة", "Capsule"), L("حاد", "Sharp"), L("مستدير", "Round")].map((label, i) => (
                      <button key={label} type="button" aria-pressed={vcfg.design === i}
                        onClick={() => setVcfg({ design: i })}
                        className={`h-10 rounded-xl border text-[12px] font-black ${vcfg.design === i ? "border-sky-400 bg-sky-400/15 text-white" : "border-white/12 bg-white/[0.03] text-zinc-400"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-[13px] font-bold text-zinc-300">{L("اللون", "Color")}</p>
                  <div className="flex flex-wrap gap-2">
                    {["#38BDF8", "#53FC18", "#A78BFA", "#FB7185", "#F59E0B", "#34D399", "#FFFFFF"].map((c) => (
                      <button key={c} type="button" aria-label={`${L("لون", "Color")} ${c}`} aria-pressed={vcfg.color === c}
                        onClick={() => setVcfg({ color: c })}
                        className={`h-9 w-9 rounded-full border-2 ${vcfg.color === c ? "border-white" : "border-transparent"}`}
                        style={{ background: c, boxShadow: vcfg.color === c ? `0 0 18px ${c}` : undefined }} />
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("حجم الخط", "Font size")}: {vcfg.font}</span>
                  <input type="range" min={12} max={36} value={vcfg.font} aria-label={L("حجم خط الودجت", "Widget font size")}
                    onChange={(e) => setVcfg({ font: Number(e.target.value) })} className="w-full accent-sky-400" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("شفافية الخلفية", "Background opacity")}: {vcfg.opacity}%</span>
                  <input type="range" min={0} max={100} value={vcfg.opacity} aria-label={L("شفافية خلفية الودجت", "Widget background opacity")}
                    onChange={(e) => setVcfg({ opacity: Number(e.target.value) })} className="w-full accent-sky-400" />
                </label>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <span className="text-[13.5px] font-bold">{L("إظهار عنوان البث", "Show stream title")}</span>
                  <Toggle label={L("إظهار عنوان البث", "Show stream title")} on={vcfg.showTitle}
                    onChange={(v) => setVcfg({ showTitle: v })} />
                </div>
                <p className="text-[12px] font-bold text-zinc-500" role="status">
                  {saveM.isPending ? L("عم ينحفظ…", "Saving…") : L("الإعدادات بتنحفظ تلقائياً ✓ وبتتطبق على رابط الودجت", "Settings save automatically ✓ and apply to the widget link")}
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
    );
  };

  const homePage = () => {
    const counters: { label: string; path: string; hue: number }[] = [
      { hue: 43, label: L("هدايا الجلسة", "Session gifts"), path: "M4 10h16v4H4zM6 14v7h12v-7M12 10v11M12 10s-4 0-4-2.5S12 4 12 10zM12 10s4 0 4-2.5S12 4 12 10z" },
      { hue: 340, label: L("إجمالي التكبيس", "Total taps"), path: "M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z" },
      { hue: 199, label: L("المشاهدين الآن", "Viewers now"), path: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c.6-3.2 3-5 6-5s5.4 1.8 6 5M16 5.2a3.5 3.5 0 0 1 0 6.6M17.5 15.4c2 .7 3.2 2.2 3.5 4.6" },
    ];
    const chev = (open: boolean) => (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        className={`shrink-0 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    );
    const today = new Date().getDay();
    return (
      <main className="card-in space-y-4 pt-1">
        <div role="region" aria-label={L("ربط القنوات", "Connect channels")} className="tf-panel tf-conn space-y-3.5 !p-4">
          <div className="flex items-center gap-3.5 px-1">
            <span className="tf-avatar-ring flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_32%_28%,#f9a8d4,#db2777_55%,#500724)] text-pink-50 shadow-[inset_0_2px_6px_rgba(255,255,255,.5)]" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.8-3.4 3.6-5 7-5s6.2 1.6 7 5" /></svg>
            </span>
            <span className="min-w-0">
              <p className="tf-name truncate text-[17px] font-black leading-tight" dir="auto">{session.name}</p>
              <p className="text-[12px] font-bold text-zinc-400">{L("اربط قنوات البث المباشر", "Link your live stream channels")}</p>
            </span>
          </div>
          {([
            { id: "tiktok" as const, label: "TikTok", value: data.tiktokUsername, status: conn.tiktok,
              placeholder: L("اسم مستخدم TikTok", "TikTok username"), sub: "TikTok LIVE",
              icon: (<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.4 2.2 1.8 3.6 4.1 3.8v3c-1.6 0-3-.5-4.1-1.3v6.3c0 3.4-2.4 5.7-5.6 5.7A5.5 5.5 0 0 1 5.4 15c0-3.2 2.6-5.6 6-5.4v3.1c-1.6-.3-2.9.8-2.9 2.3 0 1.4 1.1 2.4 2.5 2.4 1.5 0 2.6-1.1 2.6-2.8V3h3z" /></svg>) },
            { id: "kick" as const, label: "Kick", value: data.kickUsername, status: conn.kick,
              placeholder: L("اسم مستخدم Kick", "Kick username"), sub: "Kick Live",
              icon: (<span className="text-[16px] font-black leading-none text-emerald-400" aria-hidden="true">K</span>) },
          ]).map((row) => {
            const busy = connecting === row.id || connecting === "both";
            const badge = busy
              ? { text: L("جاري الفحص…", "Checking…"), cls: "border-amber-400/40 bg-amber-400/10 text-amber-300" }
              : row.status === "ok"
                ? { text: row.id === "kick" && conn.kickLive ? L("متصل • مباشر", "Connected • Live") : L("متصل", "Connected"), cls: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" }
                : row.status === "not_found"
                  ? { text: L("غير موجود", "Not found"), cls: "border-rose-400/40 bg-rose-400/10 text-rose-300" }
                  : row.status === "invalid"
                    ? { text: L("اسم غير صالح", "Invalid name"), cls: "border-rose-400/40 bg-rose-400/10 text-rose-300" }
                    : row.status === "error"
                      ? { text: L("تعذّر الفحص", "Check failed"), cls: "border-rose-400/40 bg-rose-400/10 text-rose-300" }
                      : { text: L("غير متصل", "Not connected"), cls: "border-rose-400/40 bg-rose-400/10 text-rose-300" };
            return (
              <div key={row.id} className={`tf-plat rounded-[22px] p-3.5 ${row.id === "tiktok" ? "tf-plat-tt" : "tf-plat-kick"}`}>
                <div className="flex items-center gap-3">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${row.id === "tiktok" ? "tf-disc-tt" : "tf-disc-kick"}`} aria-hidden="true">{row.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px] font-black leading-tight text-white" dir="ltr">{row.label}</span>
                    <span className="block text-[11.5px] font-bold text-zinc-400" dir="ltr">{row.sub}</span>
                  </span>
                  <span className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11.5px] font-black backdrop-blur ${badge.cls}`}>
                    <span className="tf-pulse-dot h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{badge.text}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                <button type="button" disabled={busy} aria-pressed={isLinked(row.id)}
                  onClick={() => (isLinked(row.id) ? disconnect(row.id) : void checkConn(row.id))}
                  aria-label={isLinked(row.id) ? L(`فصل اتصال ${row.label}`, `Disconnect ${row.label}`) : L(`اتصال ${row.label}`, `Connect ${row.label}`)}
                  className={`tf-btn tf-connbtn flex h-12 w-[108px] shrink-0 items-center justify-center gap-1.5 rounded-2xl text-[14px] font-black text-white shadow-[inset_0_1px_0_rgba(255,255,255,.4)] disabled:opacity-60 ${isLinked(row.id) ? "bg-gradient-to-l from-rose-700 via-rose-500 to-pink-500 shadow-[0_14px_34px_rgba(225,29,72,.55)]" : row.id === "tiktok" ? "bg-gradient-to-l from-pink-600 via-fuchsia-600 to-cyan-500 shadow-[0_14px_34px_rgba(219,39,119,.5)]" : "bg-gradient-to-l from-emerald-600 via-green-500 to-lime-500 shadow-[0_14px_34px_rgba(16,185,129,.5)]"}`}>
                  {busy ? "…" : (<><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 3v8" /><path d="M6.3 6.5a8 8 0 1 0 11.4 0" /></svg>{isLinked(row.id) ? L("فصل الاتصال", "Disconnect") : L("اتصال", "Connect")}</>)}
                </button>
                <span className="relative min-w-0 flex-1">
                  <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[15px] font-black text-zinc-400" aria-hidden="true">@</span>
                  <input id={`conn-input-${row.id}`} value={row.value} aria-label={row.placeholder} placeholder={row.placeholder} maxLength={60}
                    onChange={(e) => {
                      const v = e.target.value.replace(/^@/, "");
                      patch({ ...(row.id === "tiktok" ? { ...data, tiktokUsername: v } : { ...data, kickUsername: v }),
                        toolTexts: { ...(data.toolTexts ?? {}), [`conn:${row.id}`]: "0" } });
                      setConn((prev) => ({ ...prev, [row.id]: undefined }));
                    }}
                    onKeyDown={(e) => { if (e.key === "Enter" && !isLinked(row.id)) void checkConn(row.id); }}
                    className={`h-12 w-full rounded-2xl border border-white/20 bg-black/25 ps-9 pe-3 text-[14px] font-bold text-white placeholder:font-medium placeholder:text-zinc-400 outline-none ${row.id === "tiktok" ? "tf-input-tt" : "tf-input-kick"}`} />
                </span>
                </div>
              </div>
            );
          })}
          {connError && <p role="alert" className="px-1 text-[12.5px] font-bold text-rose-300">{connError}</p>}
        </div>

        <div className="grid grid-cols-3 gap-2 px-1 pt-1" aria-label={L("عدّادات الجلسة", "Session counters")}>
          {counters.map((c) => (
            <div key={c.label} className="text-center">
              <p className="flex items-center justify-center gap-2" dir="ltr">
                <span className="tf-icon" style={{ width: 32, height: 32, ["--h" as string]: c.hue }} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={c.path} /></svg>
                </span>
                <span className="tf-num text-[46px] font-light leading-none">0</span>
              </p>
              <p className="mt-1.5 text-[12px] font-medium text-zinc-400">{c.label}</p>
            </div>
          ))}
        </div>

        <section className="tf-cover relative overflow-hidden rounded-[26px] shadow-[0_30px_70px_rgba(0,0,0,.6)]" aria-label={L("بطاقة صانع المحتوى", "Creator card")}>
          <img src={coverImg} alt={L("غلاف Tik Fynum: شخصية بنفسجية متوجة مع هدايا وقلوب", "Tik Fynum cover: crowned purple character with gifts and hearts")}
            className="h-[190px] w-full object-cover object-[72%_center] sm:h-[280px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" aria-hidden="true" />
          <div className="absolute bottom-4 end-5 text-left" dir="ltr">
            <h1 className="tf-name text-[22px] font-black leading-tight">{session.name}</h1>
            <p className="mt-0.5 text-[12.5px] font-medium text-zinc-300">{L("صانع ومقدم محتوى", "Content creator & streamer")}</p>
          </div>
        </section>

        <div>
          <button type="button" onClick={() => setDoctorOpen((v) => !v)} aria-expanded={doctorOpen}
            className="tf-rowhead flex w-full items-center justify-between py-3 text-start text-[15px] font-black text-zinc-100">
            <span className="flex items-center gap-3">
              <span className="tf-icon" style={{ width: 36, height: 36, ["--h" as string]: 160 }} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l2.5-6 4 12L16 12h5" /></svg>
              </span>
              {L("طبيب البث", "Stream doctor")}
            </span>{chev(doctorOpen)}
          </button>
          {doctorOpen && (
            <div className="card-in space-y-2.5 pb-4">
              {([
                [L("حالة ربط القناة", "Channel link"), data.tiktokUsername || data.kickUsername ? L("محفوظ — ناطر البث", "Saved — waiting for live") : L("لسا ما ارتبطت قناة", "No channel linked yet"), "kick"],
                [L("روابط التركيبات", "Overlay links"), L("جاهزة للنسخ لبرنامج البث", "Ready to copy into your stream software"), "widgets"],
                [L("أحداث TikTok الحية", "Live TikTok events"), L("بانتظار الموافقة الرسمية من TikTok", "Awaiting official TikTok approval"), "alerts"],
              ] as [string, string, string][]).map(([t, d, id]) => (
                <button key={id} type="button" onClick={() => go(id)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-start transition hover:border-sky-400/40">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,.8)]" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-black">{t}</span>
                    <span className="block truncate text-[12.5px] text-zinc-400">{d}</span>
                  </span>
                  <span className="text-zinc-500" aria-hidden="true">{ar ? "‹" : "›"}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <section className="rounded-[24px] border border-white/10 bg-[#0d1622]/90 p-4" aria-label={L("الشبكة وسيرفر الربط", "Network and link server")}>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-white to-sky-200 text-zinc-700 shadow-[0_0_24px_rgba(125,211,252,.55)]" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 3.2-2.2M12 20h.01M9.5 6.2A15 15 0 0 1 21 9" /></svg>
              </span>
              <span className="ms-auto shrink-0 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-black text-zinc-800">{L("في الانتظار", "Waiting")}</span>
            </div>
            <h2 className="mt-3 text-[14.5px] font-black leading-snug">{L("الشبكة وسيرفر الربط", "Network & link server")}</h2>
            <p className="mt-0.5 text-[11px] text-zinc-400">{L("زمن استجابة البث المباشر", "Live response time")}</p>
            <p className="mt-5 text-[30px] font-light leading-none text-zinc-300" dir="ltr">—</p>
            <div className="mt-3 flex items-center gap-2">
              <p className="shrink-0 text-[11px] text-zinc-400">{L("ينشط عند بدء البث", "Activates when live")}</p>
              <p className="flex flex-1 items-center justify-between" aria-hidden="true">
                {Array.from({ length: 16 }, (_, i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-zinc-700" />)}
              </p>
            </div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2.5">
              <p className="flex items-center gap-2 text-[11.5px] font-bold text-zinc-200">
                <span className="h-2 w-2 shrink-0 rounded-full bg-zinc-400" aria-hidden="true" />
                {L("سيرفر البث المباشر", "Live server")}
              </p>
              <p className="mt-1 ps-4 text-[10.5px] font-black text-emerald-400" dir="ltr">Standby Ready</p>
            </div>
          </section>

          <section className="rounded-[24px] border border-white/10 bg-[#0d1622]/90 p-4" aria-label={L("تحليل أداء البث المباشر الفوري", "Instant live performance")}>
            <div className="flex items-start gap-2">
              <h2 className="flex-1 text-[14.5px] font-black leading-snug">{L("تحليل أداء البث المباشر الفوري", "Instant live performance")}</h2>
              <button type="button" onClick={() => go("live-summaries")} aria-label={L("فتح ملخصات البث", "Open stream summaries")}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-zinc-300">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>
              </button>
            </div>
            <div className="mt-4 flex items-end gap-2.5" dir="ltr">
              <span className="tf-num text-[46px] font-light leading-none">0</span>
              <span className="pb-1 text-[11px] leading-tight text-zinc-400">Events<br />this minute</span>
              <span className="ms-auto rounded-full bg-amber-400 px-2.5 py-1 text-[10.5px] font-black text-black">{L("بث هادئ", "Quiet")}</span>
            </div>
            <div className="mt-6 flex items-end justify-between px-0.5" aria-hidden="true">
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <span key={i} className="flex flex-col items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${i === today ? "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,.9)]" : "bg-zinc-600"}`} />
                  <span className="text-[9.5px] font-bold text-zinc-500">{d}</span>
                </span>
              ))}
            </div>
          </section>
        </div>

        <section className="overflow-hidden rounded-[24px] border border-sky-400/20 p-5"
          style={{ background: "linear-gradient(160deg, #12283d 0%, #0a1626 55%, #070d18 100%)" }}
          aria-label={L("أهلاً 2027", "Welcome 2027")}>
          <div className="flex items-center gap-2">
            <h2 className="text-[17px] font-black">{L("أهلاً 2027", "Welcome 2027")}</h2>
            <span className="ms-auto flex items-center gap-1.5 text-[11.5px] font-bold text-sky-300">
              <span aria-hidden="true">✦</span>{L("تحديث جديد", "New update")}
            </span>
          </div>
          <div className="mt-4 flex items-center gap-3.5">
            <img src={logoImg} alt="Tik Fynum" className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-[0_0_0_2px_rgba(167,139,250,.65),0_12px_34px_rgba(167,139,250,.55)]" />
            <div className="min-w-0">
              <p className="text-[15.5px] font-black">{L("معاً TikTok و Kick", "TikTok & Kick together")}</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-zinc-400">{L("اربط قناتك وابدأ البث بتصاميم وتنبيهات فورية.", "Link your channel and go live with instant designs and alerts.")}</p>
            </div>
          </div>
          <button type="button" aria-label={L("نسخ كود الخصم welcome20", "Copy discount code welcome20")}
            onClick={async () => { try { await navigator.clipboard.writeText("welcome20"); } catch { /* clipboard may be blocked */ } setCopied("welcome20"); window.setTimeout(() => setCopied(""), 1600); }}
            className="tf-btn mt-4 flex w-full items-center gap-3 rounded-2xl border border-emerald-400/30 bg-gradient-to-l from-emerald-400/[0.14] via-sky-400/[0.08] to-transparent px-4 py-3 text-start shadow-[0_0_28px_rgba(52,211,153,.16)]">
            <span className="flex-1 text-[12.5px] font-bold text-zinc-200">
              {L("خصم 20% بمناسبة 2027 — وكل المزايا مجانية هلق", "20% off for 2027 — and every feature is free right now")}
            </span>
            <span className="shrink-0 rounded-full border border-emerald-400/50 bg-emerald-400/15 px-3 py-1 text-[11.5px] font-black text-emerald-300" dir="ltr">
              {copied === "welcome20" ? L("اننسخ ✓", "Copied ✓") : "welcome20"}
            </span>
          </button>
        </section>

        <section className="rounded-[24px] border border-white/10 bg-[#0d1622]/90 p-5" aria-label={L("البث المباشر الفوري", "Instant live feed")}>
          <div className="flex items-center gap-2">
            <h2 className="text-[17px] font-black">{L("البث المباشر الفوري", "Instant live feed")}</h2>
            <span className="ms-auto flex items-center gap-2 text-[15px] font-bold text-zinc-300" dir="ltr"><span className="tf-pulse-dot h-2 w-2 rounded-full bg-rose-400 text-rose-400" aria-hidden="true" />0/8</span>
          </div>
          <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
            <span className="tf-icon" style={{ width: 58, height: 58, ["--h" as string]: 265 }} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>
            </span>
            <p className="mt-3 text-[13.5px] font-medium text-zinc-500" dir="ltr">No events yet</p>
            <p className="mt-1 max-w-[300px] text-[12.5px] leading-relaxed text-zinc-500">
              {L("لسا ما في أحداث — بتظهر هون أول ما يبدأ بث مربوط.", "Events appear here as soon as a linked stream goes live.")}
            </p>
          </div>
        </section>
      </main>
    );
  };

  const current = ALL_PAGES.find((p) => p.id === page) ?? ALL_PAGES[0]!;
  return (
    <div dir={ar ? "rtl" : "ltr"} className={`tf-legend min-h-dvh text-[#f5f5f4] ${light ? "bg-[#e8eef7] !text-[#0b1220]" : ""}`} style={light ? undefined : { background: "radial-gradient(90% 60% at 50% 0%, #0b2a44 0%, #05070f 55%)" }}>
      <div className="mx-auto flex w-full max-w-[1440px]">
        <aside className={`sticky top-0 hidden h-dvh shrink-0 border-e border-white/10 bg-[#070d1a]/90 transition-all lg:block ${collapsed ? "w-[76px]" : "w-[272px]"}`}>{sidebar}</aside>
        {drawer && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button type="button" aria-label={L("إغلاق القائمة", "Close menu")} onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/70" />
            <aside className="card-in absolute inset-y-0 start-0 w-[300px] max-w-[86vw] bg-[#0e0e11] shadow-2xl">{sidebar}</aside>
          </div>
        )}
        <div className="min-w-0 flex-1 px-4 pb-10 pt-3 sm:px-6">
          <div className="mb-3 flex items-center gap-3 lg:hidden">
            <button type="button" onClick={() => setDrawer(true)} aria-label={L("القائمة", "Menu")}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-[18px]">☰</button>
            <img src={logoImg} alt="Tik Fynum" className="h-9 w-9 rounded-full object-cover" />
            <p className="text-[16px] font-black" dir="ltr">Tik Fynum</p>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setCollapsed((v) => !v)} aria-label={L("طي القائمة", "Collapse menu")}
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[15px] lg:flex">{collapsed ? "»" : "«"}</button>
            <div className="ms-auto flex items-center gap-2">
              <button type="button" onClick={() => setLight((v) => !v)} aria-label={L("تبديل السمة", "Toggle theme")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[15px]">{light ? "🌙" : "☀"}</button>
              <button type="button" onClick={onSwitchLang} className="h-10 rounded-full border border-white/15 px-4 text-[13px] font-bold">{ar ? "English" : "العربية"}</button>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-400/20 text-[15px] font-black text-sky-300" title={session.email}>{session.name.slice(0, 1)}</span>
            </div>
          </div>
          {alertToast && page !== "live-start-alerts" && (
            <div role="status" className="tf-alert-toast mb-4 rounded-[22px] border border-amber-300/50 bg-gradient-to-l from-amber-500/25 to-rose-500/20 px-5 py-4 text-center shadow-[0_20px_50px_rgba(0,0,0,.5),0_0_40px_rgba(245,158,11,.3)]">
              <p className="text-[12px] font-black text-amber-200">{L("تنبيه بدء بث", "Live-start alert")}</p>
              <p className="mt-1 text-[17px] font-black">{alertToast}</p>
            </div>
          )}
          {page === "home" ? homePage() : page === "tts" ? ttsPage() : page === "song-requests" ? songPage() : page === "live-start-alerts" ? startAlertsPage() : page === "live-summaries" ? summariesPage() : page === "live-room" ? roomPage() : page === "kick" ? kickPage() : page === "live-viewers" ? viewersPage() : page === "goals" ? goalsPage() : page === "leaderboards" ? leaderboardsPage() : page === "games" || page === "games-store" ? gamesPage(current) : toolPage(current)}
          
        </div>
      </div>
    </div>
  );
}

export function OverlayPage({ token, tool }: { token: string; tool: string }) {
  const q = useQuery({
    queryKey: ["ov-state", token],
    queryFn: () => api.getOverlayState({ token }),
    refetchInterval: 5000,
  });
  const raw = q.data?.state?.sectionSettings?.[`sec:ov-${tool}`];
  let cfg = cfgDefault(tool);
  try { cfg = { ...cfgDefault(tool), ...JSON.parse(raw ?? "{}") }; } catch { /* keep defaults */ }
  const p = ALL_PAGES.find((x) => x.id === tool);
  useEffect(() => {
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
  }, []);
  if (tool === "song-player") {
    const st = q.data?.state;
    const parseList = (k: string): string[] => { try { const v = JSON.parse(st?.sectionSettings?.[k] ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
    let scfg = { design: 0, color: "#A78BFA" };
    try { scfg = { ...scfg, ...JSON.parse(parseList("sec:ov-song-settings-list")[0] ?? "{}") }; } catch { /* defaults */ }
    const songs = parseList("sec:ov-song-queue-list")
      .map((x) => { try { return JSON.parse(x); } catch { return null; } })
      .filter((x) => x && typeof x.title === "string");
    const now = songs[0];
    const next = songs[1];
    return (
      <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
        <div className="tf-song-widget w-full max-w-[400px] border px-5 py-4"
          style={{ borderColor: scfg.color, borderRadius: [24, 999, 10, 32][scfg.design % 4],
            background: scfg.design % 4 === 1 ? `linear-gradient(135deg, ${scfg.color}44, rgba(8,6,16,.92))`
              : scfg.design % 4 === 3 ? `linear-gradient(160deg, rgba(255,255,255,.16), ${scfg.color}33)`
              : "rgba(8,6,16,.92)",
            boxShadow: `0 0 40px ${scfg.color}66, inset 0 1px 0 rgba(255,255,255,.25)` }}>
          <p className="flex items-center gap-2 text-[12px] font-black" style={{ color: scfg.color }}>
            <span className={`tf-pulse-dot h-2.5 w-2.5 rounded-full ${now ? "bg-violet-400 text-violet-400" : "bg-zinc-500 text-zinc-500"}`} aria-hidden="true" />
            {now ? "الآن يعزف" : "طلبات الأغاني"}
          </p>
          <p className="mt-1.5 text-[18px] font-black leading-snug text-white">{now ? now.title : "لا أغنية الآن — اطلب أغنيتك"}</p>
          {now && <p className="mt-1 text-[12px] font-bold text-zinc-300">طلبها {now.by} • {now.platform === "kick" ? "Kick" : "TikTok"}</p>}
          {next && <p className="mt-2 truncate text-[12px] font-bold text-zinc-400">التالي: {next.title}</p>}
        </div>
      </div>
    );
  }
  if (tool === "start-alert" || tool === "scene") {
    const st = q.data?.state;
    const parseList = (k: string): string[] => { try { const v = JSON.parse(st?.sectionSettings?.[k] ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
    let acfg = { msg: "بدأ بث {name} الآن على {platform}!", scene: "start", sceneDesign: 0, sceneColor: "#F59E0B", sceneFont: 22, testAt: 0 };
    try { acfg = { ...acfg, ...JSON.parse(parseList("sec:ov-start-alert-settings-list")[0] ?? "{}") }; } catch { /* defaults */ }
    const live = st?.kickLive;
    if (tool === "scene") {
      const labels: Record<string, [string, string]> = {
        start: ["البث يبدأ بعد قليل", "جهّزوا حالكم…"],
        break: ["استراحة قصيرة", "راجعين بعد لحظات"],
        end: ["انتهى بث اليوم", "شكراً لحضوركم ودعمكم"],
      };
      const [title, sub] = labels[acfg.scene] ?? labels.start!;
      return (
        <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
          <div className="tf-alert-toast w-full max-w-[420px] border px-6 py-6 text-center"
            style={{ borderColor: acfg.sceneColor, fontSize: acfg.sceneFont,
              borderRadius: [26, 999, 10, 34][acfg.sceneDesign % 4],
              background: acfg.sceneDesign % 4 === 1 ? `linear-gradient(135deg, ${acfg.sceneColor}44, rgba(10,8,4,.92))`
                : acfg.sceneDesign % 4 === 3 ? `linear-gradient(160deg, rgba(255,255,255,.16), ${acfg.sceneColor}33)`
                : "rgba(10,8,4,.92)",
              boxShadow: `0 0 44px ${acfg.sceneColor}66, inset 0 1px 0 rgba(255,255,255,.25)` }}>
            <p className="font-black text-white" style={{ fontSize: acfg.sceneFont + 8 }}>{title}</p>
            <p className="mt-1 font-bold" style={{ color: acfg.sceneColor }}>{sub}</p>
            <p className="mt-3 text-[12px] font-black tracking-wide text-zinc-400">Tik Fynum</p>
          </div>
        </div>
      );
    }
    const isTest = acfg.testAt > 0 && Date.now() - acfg.testAt < 10 * 60000;
    const text = acfg.msg
      .replaceAll("{name}", st?.displayName || "Tik Fynum")
      .replaceAll("{platform}", "Kick")
      .replaceAll("{title}", live?.title || "بث مباشر جديد")
      .replaceAll("{viewers}", String(live?.viewers ?? 0));
    return (
      <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
        <div className="tf-alert-toast w-full max-w-[420px] rounded-[26px] border border-amber-300/60 px-6 py-5 text-center"
          style={{ background: "linear-gradient(150deg, rgba(245,158,11,.28), rgba(10,8,4,.94) 60%)",
            boxShadow: "0 0 44px rgba(245,158,11,.5), inset 0 1px 0 rgba(255,255,255,.3)" }}>
          <p className="flex items-center justify-center gap-2 text-[13px] font-black text-amber-200">
            <span className={`tf-pulse-dot h-2.5 w-2.5 rounded-full ${live?.live ? "bg-rose-500 text-rose-500" : "bg-amber-400 text-amber-400"}`} aria-hidden="true" />
            {live?.live ? "مباشر الآن على Kick" : isTest ? "تنبيه تجريبي" : "بانتظار بدء البث"}
          </p>
          <p className="mt-2 text-[20px] font-black leading-relaxed text-white">{text}</p>
          {live?.live && typeof live.viewers === "number" && (
            <p className="mt-1 text-[13px] font-bold text-amber-200">{live.viewers.toLocaleString("en-US")} مشاهد الآن</p>
          )}
        </div>
      </div>
    );
  }
  if (tool === "viewers-tiktok") {
    const st = q.data?.state;
    let vcfg = { font: 20, opacity: 90, design: 0 };
    try {
      const rawList = JSON.parse(st?.sectionSettings?.["sec:ov-viewers-settings-list"] ?? "[]") as string[];
      vcfg = { ...vcfg, ...JSON.parse(rawList[0] ?? "{}") };
    } catch { /* defaults */ }
    return (
      <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
        <div className="w-full max-w-[340px] border px-5 py-4 text-center"
          style={{ borderColor: "#EC4899", borderRadius: [22, 999, 10, 30][vcfg.design % 4],
            background: `rgba(32,4,20,${vcfg.opacity / 100})`, fontSize: vcfg.font,
            boxShadow: "0 0 34px rgba(236,72,153,.45), inset 0 1px 0 rgba(255,255,255,.2)" }}>
          <p className="flex items-center justify-center gap-2 text-[13px] font-black text-white">
            <span className="tf-pulse-dot h-2.5 w-2.5 rounded-full bg-zinc-500 text-zinc-500" aria-hidden="true" />
            TikTok — بانتظار الربط الرسمي
          </p>
          <p className="mt-1 bg-gradient-to-b from-white via-pink-200 to-pink-500 bg-clip-text text-[46px] font-black leading-none text-transparent" dir="ltr">0</p>
          <p className="mt-1 text-[12px] font-bold text-zinc-200">مشاهد الآن</p>
          {st?.tiktokUsername ? (
            <p className="mt-2 truncate text-[13px] font-bold text-pink-300" dir="ltr">@{st.tiktokUsername}</p>
          ) : null}
        </div>
      </div>
    );
  }
  if (tool === "viewers-count") {
    const st = q.data?.state;
    let vcfg = { font: 20, opacity: 90, color: "#38BDF8", showTitle: true, design: 0 };
    try {
      const rawList = JSON.parse(st?.sectionSettings?.["sec:ov-viewers-settings-list"] ?? "[]") as string[];
      vcfg = { ...vcfg, ...JSON.parse(rawList[0] ?? "{}") };
    } catch { /* defaults */ }
    const live = st?.kickLive;
    return (
      <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
        <div className="w-full max-w-[340px] border px-5 py-4 text-center"
          style={{ borderColor: vcfg.color, borderRadius: [22, 999, 10, 30][vcfg.design % 4],
            background: `rgba(4,18,32,${vcfg.opacity / 100})`, fontSize: vcfg.font,
            boxShadow: `0 0 34px ${vcfg.color}66, inset 0 1px 0 rgba(255,255,255,.2)` }}>
          <p className="flex items-center justify-center gap-2 text-[13px] font-black text-white">
            <span className={`tf-pulse-dot h-2.5 w-2.5 rounded-full ${live?.live ? "bg-[#53FC18] text-[#53FC18]" : "bg-zinc-500 text-zinc-500"}`} aria-hidden="true" />
            {live?.live ? "مباشر على Kick" : "غير مباشر"}
          </p>
          <p className="tf-viewers-num mt-1 text-[46px] font-black leading-none" dir="ltr">
            {live?.live && typeof live.viewers === "number" ? live.viewers.toLocaleString("en-US") : "0"}
          </p>
          <p className="mt-1 text-[12px] font-bold text-zinc-200">مشاهد الآن</p>
          {vcfg.showTitle && live?.live && live.title && (
            <p className="mt-2 truncate text-[13px] font-bold" style={{ color: vcfg.color }}>{live.title}</p>
          )}
        </div>
      </div>
    );
  }
  if (tool.startsWith("kick-")) {
    const st = q.data?.state;
    const parseList = (k: string): string[] => { try { const v = JSON.parse(st?.sectionSettings?.[k] ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
    let kcfg = { chat: true, follows: true, subs: true, gifts: true, viewersWidget: true, showTitle: true, font: 18, opacity: 90, color: "#53FC18" };
    try { kcfg = { ...kcfg, ...JSON.parse(parseList("sec:ov-kick-settings-list")[0] ?? "{}") }; } catch { /* defaults */ }
    const live = st?.kickLive;
    const fmt = (n: number | null | undefined) => (typeof n === "number" ? n.toLocaleString("en-US") : "—");
    const card = (inner: ReactNode) => (
      <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
        <div className="w-full max-w-[360px] rounded-[22px] border px-5 py-4 text-center"
          style={{ borderColor: kcfg.color, background: `rgba(5,20,8,${kcfg.opacity / 100})`,
            fontSize: kcfg.font, boxShadow: `0 0 34px ${kcfg.color}66, inset 0 1px 0 rgba(255,255,255,.2)` }}>
          {inner}
        </div>
      </div>
    );
    if (tool.startsWith("kick-event-")) {
      const evId = tool.slice("kick-event-".length);
      const verbs: Record<string, string> = { like: "كبّس على البث", gift: "أرسل هدية Kick", follower: "تابع القناة", share: "شارك البث" };
      const colors: Record<string, string> = { like: "#FB7185", gift: "#F59E0B", follower: "#53FC18", share: "#38BDF8" };
      let ecfg = { design: 0, color: colors[evId] ?? "#53FC18", size: 100, duration: 5 };
      try { ecfg = { ...ecfg, ...JSON.parse(parseList(`sec:ov-kick-ev-${evId}-list`)[0] ?? "{}") }; } catch { /* defaults */ }
      return (
        <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
          <div className="tf-kick-ev flex w-full max-w-[360px] items-center gap-3 px-4 py-3"
            style={{ transform: `scale(${ecfg.size / 100})`, border: `1.5px solid ${ecfg.color}`,
              boxShadow: `0 0 34px ${ecfg.color}66, inset 0 1px 0 rgba(255,255,255,.25)`,
              borderRadius: [22, 999, 10, 30][ecfg.design % 4],
              background: ecfg.design % 4 === 1 ? `linear-gradient(120deg, ${ecfg.color}40, rgba(5,20,8,.92))`
                : ecfg.design % 4 === 2 ? "rgba(5,20,8,.92)"
                : ecfg.design % 4 === 3 ? `linear-gradient(160deg, rgba(255,255,255,.14), ${ecfg.color}30)`
                : "linear-gradient(150deg, rgba(255,255,255,.08), rgba(5,20,8,.9))",
              animationDuration: `${Math.max(0.4, ecfg.duration / 6)}s` }}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[17px] font-black text-black"
              style={{ background: `radial-gradient(circle at 32% 28%, #ffffff, ${ecfg.color} 60%)`, boxShadow: `0 0 22px ${ecfg.color}99` }} aria-hidden="true">K</span>
            <span className="min-w-0 flex-1 text-start">
              <span className="block truncate text-[15px] font-black text-white">Test User
                <span className="ms-2 rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-black text-amber-300">تجريبي</span></span>
              <span className="block truncate text-[12.5px] font-bold" style={{ color: ecfg.color }}>{verbs[evId] ?? "حدث Kick"}</span>
            </span>
          </div>
        </div>
      );
    }
    if (tool === "kick-viewers") {
      return card(<>
        <p className="flex items-center justify-center gap-2 text-[13px] font-black text-white">
          <span className={`tf-pulse-dot h-2.5 w-2.5 rounded-full ${live?.live ? "bg-[#53FC18] text-[#53FC18]" : "bg-zinc-500 text-zinc-500"}`} aria-hidden="true" />
          {live?.live ? "مباشر على Kick" : "غير مباشر"}
        </p>
        <p className="tf-kick-num mt-1 text-[42px] font-black leading-none" dir="ltr">{live?.live ? fmt(live.viewers) : "0"}</p>
        <p className="mt-1 text-[12px] font-bold text-zinc-300">مشاهد الآن</p>
        {kcfg.showTitle && live?.live && live.title && (
          <p className="mt-2 truncate text-[13px] font-bold" style={{ color: kcfg.color }}>{live.title}</p>
        )}
      </>);
    }
    if (tool === "kick-follower") {
      return card(<>
        <p className="text-[13px] font-black text-white">متابعو Kick{live?.username ? ` • ${live.username}` : ""}</p>
        <p className="tf-kick-num mt-1 text-[42px] font-black leading-none" dir="ltr">{fmt(live?.followers)}</p>
        <p className="mt-1 text-[12px] font-bold text-zinc-300">متابع</p>
      </>);
    }
    if (tool === "kick-chat") {
      return card(<>
        <p className="text-[14px] font-black" style={{ color: kcfg.color }}>محادثة Kick</p>
        <p className="mt-2 text-[13px] font-bold leading-relaxed text-zinc-200">
          {live?.live ? "البث مباشر — رسائل الشات بتظهر هون بعد الربط الرسمي" : "بانتظار بدء البث على Kick"}
        </p>
      </>);
    }
    return card(<>
      <p className="text-[16px] font-black text-white">Test User
        <span className="ms-2 rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-black text-amber-300">تجريبي</span></p>
      <p className="mt-1 text-[14px] font-bold" style={{ color: kcfg.color }}>تابع القناة على Kick</p>
    </>);
  }
  return (
    <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
      <div className="w-full max-w-[420px] border p-5 text-center"
        style={{ borderColor: cfg.color, borderWidth: 1 + (cfg.design % 3), borderRadius: [16, 28, 6, 999][cfg.design % 4],
          background: cfg.design % 4 === 1 ? `linear-gradient(135deg, ${cfg.color}44, rgba(10,10,14,${cfg.opacity / 100}))` : `rgba(10,10,14,${cfg.opacity / 100})`,
          fontSize: cfg.font, boxShadow: cfg.design % 2 ? `0 0 34px ${cfg.color}66` : undefined }}>
        <p className="font-black" style={{ color: cfg.color }}>{cfg.title || p?.ar || "Tik Fynum"}</p>
        {tool.startsWith("leaderboards-") ? (() => {
          const cid = tool.slice("leaderboards-".length);
          const parseList = (k: string): string[] => { try { const v = JSON.parse(q.data?.state?.sectionSettings?.[k] ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
          if (cid === "supporters") {
            const sups = parseList("sec:ov-lb-supporters-list").map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean)
              .sort((a: any, b: any) => b.value - a.value);
            let supColor = "#F59E0B";
            let supLayout = "podium";
            try { const v = JSON.parse(parseList("sec:ov-lb-sup-settings-list")[0] ?? "{}"); supColor = v.color ?? supColor; supLayout = v.layout ?? supLayout; } catch { /* default */ }
            return (
              <div className="mt-3 space-y-1.5 text-start">
                {sups.length === 0 && <p className="text-center font-bold text-white">Tik Fynum</p>}
                {sups.map((x: any, i: number) => (
                  <div key={i} className={`flex items-center gap-2.5 rounded-xl bg-white/[0.06] px-3 text-white ${supLayout === "podium" && i === 0 ? "py-3.5" : "py-2"}`}>
                    <span className="font-black" style={{ color: supColor }}>{i + 1}</span>
                    <span className="font-bold">{x.name}</span>
                    <span className="ms-auto font-black" dir="ltr" style={{ color: supColor }}>{x.value}</span>
                  </div>
                ))}
              </div>
            );
          }
          let d: any = { places: cid === "top10" ? 10 : 3, color: cfg.color, glow: 50, showRank: true, layout: "podium", dir: "rtl", frame: 0 };
          try { d = { ...d, ...JSON.parse(parseList(`sec:ov-lb-${cid}-list`)[0] ?? "{}") }; } catch { /* defaults */ }
          return (
            <div className="mt-3 space-y-1.5 text-start" dir={d.dir === "ltr" ? "ltr" : "rtl"}>
              {Array.from({ length: Math.min(10, Math.max(3, d.places || 3)) }, (_, i) => i + 1).map((n) => (
                <div key={n} className="flex items-center gap-2.5 text-white">
                  {(d.frame || 0) >= 36 ? (() => {
                    const uf = USER_FRAMES[((d.frame || 0) - 36) % USER_FRAMES.length]!;
                    const sz = n === 1 ? 64 : 46;
                    return (
                      <span className="relative block shrink-0" style={{ width: sz, aspectRatio: String(uf.ratio) }}>
                        <span className="absolute flex items-center justify-center rounded-full bg-white/15 font-black"
                          style={{ width: `${uf.d}%`, aspectRatio: "1", left: `${uf.cx}%`, top: `${uf.cy}%`, transform: "translate(-50%, -50%)", fontSize: n === 1 ? 16 : 12 }}>T</span>
                        <img src={uf.src} alt="" className="absolute inset-0 h-full w-full object-contain" draggable={false} />
                      </span>
                    );
                  })() : (
                  <span className={`flex items-center justify-center bg-white/15 font-black ${n === 1 ? "h-11 w-11 text-[16px]" : "h-8 w-8 text-[13px]"}`}
                    style={{ borderRadius: [999, 18, 6, 999, 24, 999, 30, 12, 999, 20, 8, 999][(d.frame || 0) % 12], border: `2px solid ${d.color}` }}>T</span>
                  )}
                  <div className="tf-lb-bar flex shrink-0 items-center justify-center gap-2"
                    style={{ width: n === 1 ? 146 : 138, aspectRatio: "2.1", borderRadius: 18, background: `linear-gradient(180deg, ${d.color}, ${d.color}99 55%, rgba(0,0,0,.55))`,
                      border: `1px solid ${d.color}`, boxShadow: `0 14px 34px rgba(0,0,0,.5), 0 0 ${(d.glow || 50) / 1.6}px ${d.color}77, inset 0 1px 0 rgba(255,255,255,.45)` }}>
                    {d.showRank && <span className="flex shrink-0 items-center justify-center rounded-full font-black text-black ring-2 ring-black/50"
                      style={{ width: n === 1 ? 30 : 24, height: n === 1 ? 30 : 24, fontSize: n === 1 ? 15 : 12,
                        background: n === 1 ? "linear-gradient(145deg,#FDE68A,#F59E0B)" : n === 2 ? "linear-gradient(145deg,#F1F5F9,#94A3B8)" : n === 3 ? "linear-gradient(145deg,#FDBA74,#B45309)" : "linear-gradient(145deg,#E2E8F0,#64748B)" }}>{n}</span>}
                    <span className="min-w-0 flex-1 truncate font-black" style={{ fontSize: n === 1 ? 17 : 14, textShadow: "0 2px 10px rgba(0,0,0,.55)" }}>Test User</span>
                    <span className="flex shrink-0 items-center gap-1.5 font-black" dir="ltr" style={{ fontSize: n === 1 ? 16 : 13, textShadow: "0 2px 10px rgba(0,0,0,.55)" }}>
                      <svg viewBox="0 0 24 24" width={n === 1 ? 20 : 16} height={n === 1 ? 20 : 16} aria-hidden="true">
                        <path d="M12 21C6 16.5 2.5 13 2.5 8.8 2.5 5.6 5 3.5 7.7 3.5c1.7 0 3.3.9 4.3 2.3 1-1.4 2.6-2.3 4.3-2.3 2.7 0 5.2 2.1 5.2 5.3C21.5 13 18 16.5 12 21Z" fill="#fff" />
                      </svg>
                      {Math.max(0, 6250 - (n - 1) * 1250).toLocaleString("en-US")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          );
        })() : (tool === "leaderboards" || tool === "recent-events") ? (
          <div className="mt-3 space-y-1.5 text-start">
            {Array.from({ length: cfg.rows }, (_, i) => i + 1).map((n) => (
              <div key={n} className="flex items-center gap-2.5 rounded-xl bg-white/[0.06] px-3 py-2 text-white">
                {cfg.showNumber && <span className="font-black" style={{ color: cfg.color }}>{n}</span>}
                {cfg.showAvatar && <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[13px] font-black">T</span>}
                <span className="font-bold">Test User</span>
              </div>
            ))}
          </div>
        ) : tool === "goals" ? (() => {
          const g = (q.data?.state?.goalList ?? [])[0];
          const cur = g?.current ?? 0; const tgt = g?.target ?? 1000;
          return (
            <div className="mt-3">
              {g?.title && <p className="font-black text-white">{g.title}</p>}
              <div className="mt-2 h-4 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (cur / Math.max(1, tgt)) * 100)}%`, background: g?.color ?? cfg.color }} />
              </div>
              <p className="mt-2 font-black text-white" dir="ltr">{cur.toLocaleString()} / {tgt.toLocaleString()}</p>
            </div>
          );
        })() : (
          <p className="mt-2 font-bold text-white">Tik Fynum</p>
        )}
      </div>
    </div>
  );
}
