
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./api";
import logoImg from "./assets/logo";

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
  const [draft, setDraft] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [light, setLight] = useState(false);
  const [previewHidden, setPreviewHidden] = useState(false);
  const [tab, setTab] = useState<"design" | "settings">("design");
  const [giftPeriod, setGiftPeriod] = useState(0);
  const [showNews, setShowNews] = useState(false);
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
      <main className="card-in space-y-4 pt-1">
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
                      <select value={goalDraft.font} aria-label={L("الخط", "Font")} onChange={(e) => setGoalDraft({ ...goalDraft, font: e.target.value })}
                        className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
                        {GOAL_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select></label>
                    <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("حجم الخط", "Font size")}: {goalDraft.fontPct}%</span>
                      <input type="range" min={0} max={250} value={goalDraft.fontPct} aria-label={L("حجم الخط", "Font size")}
                        onChange={(e) => setGoalDraft({ ...goalDraft, fontPct: Number(e.target.value) })} className="w-full accent-sky-400" /></label>
                    {modalCard.id === "follow" && (
                      <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("طريقة العد", "Counting method")}</span>
                        <select value={goalDraft.counting} aria-label={L("طريقة العد", "Counting method")} onChange={(e) => setGoalDraft({ ...goalDraft, counting: e.target.value })}
                          className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
                          <option value="total">{L("إجمالي متابعي القناة", "Total channel followers")}</option>
                          <option value="session">{L("متابعو هذا البث", "This stream's followers")}</option>
                        </select></label>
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
    const order = d.layout === "podium" ? [1, 0, 2] : [0, 1, 2];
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
      const size = big ? "min(88px, 24vw)" : "min(64px, 18vw)";
      return (
        <div key={rank} className={`flex min-w-0 ${d.layout === "podium" ? "flex-1" : ""} ${d.layout === "side" ? "flex-row items-center gap-3" : "flex-col items-center"} ${animCls}`} style={{ animationDelay: `${rank * (0.35 - d.speed / 400)}s`, fontFamily: d.font }}>
          <span className="relative mt-6 flex items-center justify-center bg-white/12 font-black text-white"
            style={{ width: size, height: size, fontSize: big ? 26 : 20, boxShadow: `0 0 ${d.glow / 1.4}px ${d.color}99, inset 0 0 18px ${d.color}44`, ...frameStyles[d.frame % frameStyles.length] }}>
            {ornament(big)}
            <span style={d.frame % 6 === 4 ? { transform: "rotate(-45deg)" } : undefined}>T</span>
            {d.showRank && <span className="absolute -bottom-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-black text-black ring-2 ring-black/40"
              style={{ background: rank === 0 ? "linear-gradient(145deg,#FDE68A,#F59E0B)" : rank === 1 ? "linear-gradient(145deg,#F1F5F9,#94A3B8)" : "linear-gradient(145deg,#FDBA74,#B45309)" }}>{rank + 1}</span>}
          </span>
          <span className="mt-3.5 max-w-full truncate rounded-full px-3 py-1 text-[12px] font-black text-white"
            style={{ background: `linear-gradient(90deg, ${d.color}55, rgba(0,0,0,.45))`, border: `1px solid ${d.color}88` }}>{names[rank]}</span>
          <span className="mt-1 text-[13px] font-black" dir="ltr" style={{ color: d.color }}>{card.icon} {scores[rank]}</span>
          {d.layout === "podium" && <span className="mt-2 w-full max-w-[96px] rounded-t-xl" aria-hidden="true"
            style={{ height: big ? 54 : rank === 1 ? 36 : 24, background: `linear-gradient(180deg, ${d.color}66, rgba(0,0,0,.35))`, border: `1px solid ${d.color}55`, borderBottom: "none" }} />}
        </div>
      );
    };
    return (
      <div dir={d.dir === "rtl" ? "rtl" : "ltr"}>
        <div dir={d.layout === "podium" ? "ltr" : undefined} className={`flex items-end justify-center ${d.layout !== "podium" ? "flex-col items-center gap-4" : "gap-1 px-9 sm:gap-3 sm:px-12"}`}>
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
                    onClick={() => setLbDesign(card.id, { ...d, frame: (d.frame + 35) % 36 })}
                    className="absolute start-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-[18px] font-black">‹</button>
                  <button type="button" aria-label={L("التصميم التالي", "Next design")}
                    onClick={() => setLbDesign(card.id, { ...d, frame: (d.frame + 1) % 36 })}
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
              <select value={supCriterion} aria-label={L("المعيار", "Criterion")} onChange={(e) => setSupCriterion(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
                <option value="giftValue">{L("قيمة الهدايا", "Gift value")}</option>
                <option value="giftCount">{L("عدد الهدايا", "Gift count")}</option>
                <option value="likes">{L("الإعجابات", "Likes")}</option>
                <option value="shares">{L("المشاركات", "Shares")}</option>
                <option value="comments">{L("التعليقات", "Comments")}</option>
              </select></label>
            <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("الفترة", "Period")}</span>
              <select value={supPeriod} aria-label={L("الفترة", "Period")} onChange={(e) => setSupPeriod(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
                <option value="all">{L("منذ البداية", "All time")}</option>
                <option value="week">{L("أسبوع", "Week")}</option>
                <option value="month">{L("شهر", "Month")}</option>
              </select></label>
          </div>
          <label className="mt-3 block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("وضع العرض", "Display mode")}</span>
            <select value={supLayout} aria-label={L("وضع عرض الداعمين", "Supporters display mode")} onChange={(e) => setSupLayout(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
              <option value="podium">{L("أفقي — منصة تتويج", "Horizontal — podium")}</option>
              <option value="side">{L("عمودي — الاسم بجانب الصورة", "Vertical — name beside photo")}</option>
              <option value="below">{L("عمودي — الاسم تحت الصورة", "Vertical — name below photo")}</option>
            </select></label>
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
                  <h3 className="mt-4 text-[14px] font-black text-zinc-300">{L("مكتبة الإطارات", "Frame library")} (36)</h3>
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
                </div>
                <div className="space-y-3">
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("وضع العرض", "Display mode")}</span>
                    <select value={lbDraft.layout} aria-label={L("وضع العرض", "Display mode")} onChange={(e) => setLbDraft({ ...lbDraft, layout: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
                      <option value="podium">{L("أفقي — منصة تتويج", "Horizontal — podium")}</option>
                      <option value="side">{L("عمودي — الاسم بجانب الصورة", "Vertical — name beside photo")}</option>
                      <option value="below">{L("عمودي — الاسم تحت الصورة", "Vertical — name below photo")}</option>
                    </select></label>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                    <span className="text-[13.5px] font-bold">{L("لوحة الرقم", "Rank badge")}</span>
                    <Toggle label={L("لوحة الرقم", "Rank badge")} on={lbDraft.showRank} onChange={(v) => setLbDraft({ ...lbDraft, showRank: v })} />
                  </div>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("حركة الدخول", "Entry animation")}</span>
                    <select value={lbDraft.anim} aria-label={L("حركة الدخول", "Entry animation")} onChange={(e) => setLbDraft({ ...lbDraft, anim: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
                      <option value="fade">{L("تدريجي", "Fade")}</option>
                      <option value="slide">{L("انزلاق", "Slide")}</option>
                      <option value="zoom">{L("تكبير", "Zoom")}</option>
                      <option value="bounce">{L("ارتداد", "Bounce")}</option>
                      <option value="none">{L("بدون", "None")}</option>
                    </select></label>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("الخط", "Font")}</span>
                    <select value={lbDraft.font} aria-label={L("الخط", "Font")} onChange={(e) => setLbDraft({ ...lbDraft, font: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
                      {LB_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select></label>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("عدد المراكز", "Places")}: {lbDraft.places}</span>
                    <input type="range" min={3} max={10} value={lbDraft.places} aria-label={L("عدد المراكز", "Places")}
                      onChange={(e) => setLbDraft({ ...lbDraft, places: Number(e.target.value) })} className="w-full accent-sky-400" /></label>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-zinc-300">{L("الاتجاه", "Direction")}</span>
                    <select value={lbDraft.dir} aria-label={L("الاتجاه", "Direction")} onChange={(e) => setLbDraft({ ...lbDraft, dir: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white">
                      <option value="rtl">{L("يمين ← يسار", "Right to left")}</option>
                      <option value="ltr">{L("يسار → يمين", "Left to right")}</option>
                    </select></label>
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

  const homePage = () => {
    const enabledTools = Object.keys(data.toolTexts ?? {}).filter((k) => k.startsWith("sec:ov-")).length;
    const stats: [string, string][] = [
      [L("حالة الاتصال", "Connection"), data.tiktokUsername || data.kickUsername ? L("محفوظ", "Saved") : L("غير متصل", "Not connected")],
      [L("أدوات مخصصة", "Customized tools"), String(enabledTools)],
      [L("الأقسام المتاحة", "Sections available"), String(ALL_PAGES.length)],
      [L("الخطة", "Plan"), L("مجانية", "Free")],
    ];
    return (
      <main className="card-in space-y-4 pt-1">
        <section className="relative overflow-hidden rounded-[28px] border border-sky-400/30 p-6 sm:p-8"
          style={{ background: "radial-gradient(120% 160% at 85% 0%, #0e3a5c 0%, #081426 55%, #05070f 100%)" }}>
          <p className="text-[12px] font-bold tracking-wide text-sky-300">Tik Fynum · {L("استوديو صانع المحتوى", "Creator studio")}</p>
          <h1 className="mt-2 text-[34px] font-black italic leading-tight tracking-tight sm:text-[46px]">{L(`أهلاً ${session.name}`, `Welcome ${session.name}`)}</h1>
          <p className="mt-2 max-w-[520px] text-[15px] leading-relaxed text-[#c9c9cd]">
            {L("مساحة بثك الجديدة: تركيبات وألعاب وتنبيهات بروابط شفافة — وكل شي مجاني.", "Your new stream space: overlays, games and alerts with transparent links — everything free.")}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-3.5 text-center">
                <p className="text-[11.5px] font-medium text-zinc-400">{label}</p>
                <p className="mt-1 text-[17px] font-black text-white">{value}</p>
              </div>
            ))}
          </div>
          {linkRow("leaderboards")}
        </section>

        <section className="flex flex-wrap items-center gap-4 rounded-[24px] border border-amber-400/40 p-5"
          style={{ background: "linear-gradient(120deg, rgba(251,191,36,.16), rgba(56,189,248,.10) 60%, transparent)" }}
          aria-label={L("الترقية المجانية", "Free upgrade")}>
          <span className="rounded-full bg-amber-400 px-3 py-1 text-[11px] font-black text-black">PRO</span>
          <div className="min-w-[220px] flex-1">
            <h2 className="text-[17px] font-black italic">{L("كل مزايا PRO مفتوحة مجاناً", "Every PRO feature is free")}</h2>
            <p className="mt-1 text-[13.5px] text-zinc-300">{L("بدون اشتراك وبدون بطاقة: كل التركيبات والألعاب والروابط مفتوحة لحسابك.", "No subscription, no card: every overlay, game and link is open on your account.")}</p>
          </div>
          <button type="button" onClick={() => go("leaderboards")} className="h-11 rounded-full bg-amber-400 px-6 text-[14px] font-black text-black">
            {L("استخدمها هلق", "Use it now")}
          </button>
        </section>

        <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("ابدأ هنا", "Start here")}>
          <h2 className="text-[18px] font-black italic tracking-tight">{L("ابدأ هنا", "Start here")}</h2>
          <ol className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {([
              [L("اربط قناتك", "Connect your channel"), "kick"],
              [L("اختر تركيبة", "Pick an overlay"), "leaderboards"],
              [L("خصّص التصميم", "Customize the design"), "stream-design"],
              [L("انسخ الرابط لبثك", "Copy the link to your stream"), "widgets"],
            ] as [string, string][]).map(([label, id], i) => (
              <li key={id}>
                <button type="button" onClick={() => go(id)} className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-start transition hover:border-sky-400/40">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-400 text-[14px] font-black text-black">{i + 1}</span>
                  <span className="text-[14px] font-bold">{label}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("إجراءات سريعة", "Quick actions")}>
          <h2 className="text-[18px] font-black italic tracking-tight">{L("إجراءات سريعة", "Quick actions")}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {["leaderboards","goals","alerts","widgets","games","tts","chatbot","song-requests"].map((id) => {
              const p = ALL_PAGES.find((x) => x.id === id)!;
              return (
                <button key={id} type="button" onClick={() => go(id)}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-4 text-center transition hover:border-sky-400/40">
                  <span className="flex justify-center"><PageIcon id={p.id} size={46} /></span>
                  <span className="mt-1.5 block text-[13px] font-black">{L(p.ar, p.en)}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("أداء البث", "Stream performance")}>
            <h2 className="text-[18px] font-black italic tracking-tight">{L("أداء البث", "Stream performance")}</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-400">
              {L("جلسات البث وأرقامها بتظهر هون بعد ربط القناة وبدء البث. أحداث TikTok الحية ناطرة الموافقة الرسمية.", "Stream sessions and numbers appear here after connecting your channel and going live. Live TikTok events await official approval.")}
            </p>
          </section>
          <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("أفضل المهدين", "Top gifters")}>
            <h2 className="text-[18px] font-black italic tracking-tight">{L("أفضل المهدين", "Top gifters")}</h2>
            <div className="mt-3 flex gap-2">
              {[L("اليوم", "Today"), L("7 أيام", "7 days"), L("30 يوم", "30 days")].map((t, i) => (
                <button key={t} type="button" onClick={() => setGiftPeriod(i)} aria-pressed={giftPeriod === i}
                  className={`rounded-full px-4 py-2 text-[12.5px] font-black ${giftPeriod === i ? "bg-sky-400 text-black" : "bg-white/10 text-zinc-300"}`}>{t}</button>
              ))}
            </div>
            <p className="mt-3 text-[13.5px] text-zinc-400">{L("لسا ما في بيانات هدايا — بتظهر بعد أول بث مربوط.", "No gift data yet — it appears after your first connected stream.")}</p>
          </section>
        </div>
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
            <span className="rounded-full bg-amber-400 px-3.5 py-1.5 text-[11.5px] font-black tracking-wide text-black">● {L("بانتظار البث", "WAITING FOR LIVE")}</span>
            <button type="button" onClick={() => go("kick")} className="h-10 rounded-full bg-sky-400 px-4 text-[13px] font-black text-black">{L("اتصال", "Connect")}</button>
            <button type="button" onClick={() => setShowNews((v) => !v)} aria-expanded={showNews} className="h-10 rounded-full border border-white/15 px-4 text-[13px] font-bold">{L("ما الجديد", "What's new")}</button>
            <div className="ms-auto flex items-center gap-2">
              <button type="button" onClick={() => setLight((v) => !v)} aria-label={L("تبديل السمة", "Toggle theme")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[15px]">{light ? "🌙" : "☀"}</button>
              <button type="button" onClick={onSwitchLang} className="h-10 rounded-full border border-white/15 px-4 text-[13px] font-bold">{ar ? "English" : "العربية"}</button>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-400/20 text-[15px] font-black text-sky-300" title={session.email}>{session.name.slice(0, 1)}</span>
            </div>
          </div>
          {showNews && (
            <section className="card-in mb-4 rounded-[24px] border border-sky-400/30 bg-white/[0.03] p-5" aria-label={L("ما الجديد", "What's new")}>
              <h2 className="text-[17px] font-black italic">{L("ما الجديد في Tik Fynum", "What's new in Tik Fynum")}</h2>
              <ul className="mt-3 space-y-2 text-[14px] text-zinc-300">
                {[L("تصميم كحلي جديد بشريط علوي وحالة انتظار البث", "New navy design with topbar and waiting-for-live status"),
                  L("تلاوة قرآن وبراندنغ بسبع تصاميم وقلوب صاعدة وأعلام", "Quran recitation, 7 branding designs, rising and flag hearts"),
                  L("كل مزايا PRO مفتوحة مجاناً بدون اشتراك", "Every PRO feature free, no subscription")].map((t) => (
                  <li key={t} className="flex gap-2"><span className="text-sky-300" aria-hidden="true">✦</span>{t}</li>
                ))}
              </ul>
            </section>
          )}
          {page === "home" ? homePage() : page === "goals" ? goalsPage() : page === "leaderboards" ? leaderboardsPage() : page === "games" || page === "games-store" ? gamesPage(current) : toolPage(current)}
          <div className="fixed bottom-safe-offset-5 end-4 z-30 flex flex-col gap-2.5">
            <button type="button" onClick={() => onSupport?.()} aria-label={L("المساعد", "Assistant")}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-400 text-[20px] shadow-[0_12px_30px_rgba(56,189,248,.45)]">💬</button>
            <button type="button" onClick={() => onSupport?.()} aria-label={L("ديسكورد — قريباً، افتح الدعم", "Discord — coming soon, open support")}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[#5865f2] text-[18px] text-white shadow-[0_12px_30px_rgba(88,101,242,.45)]">🎧</button>
          </div>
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
                <div key={n} className={`flex items-center gap-2.5 rounded-xl bg-white/[0.06] px-3 ${n === 1 ? "py-3" : "py-2"} text-white`}
                  style={{ boxShadow: n === 1 ? `0 0 ${(d.glow || 50) / 1.6}px ${d.color}88` : undefined }}>
                  {d.showRank && <span className="font-black" style={{ color: n === 1 ? "#F59E0B" : d.color }}>{n}</span>}
                  <span className={`flex items-center justify-center bg-white/15 font-black ${n === 1 ? "h-11 w-11 text-[16px]" : "h-8 w-8 text-[13px]"}`}
                    style={{ borderRadius: [999, 18, 6, 999, 24, 999, 30, 12, 999, 20, 8, 999][(d.frame || 0) % 12], border: `2px solid ${d.color}` }}>T</span>
                  <span className="font-bold">Test User</span>
                  <span className="ms-auto font-black" dir="ltr" style={{ color: d.color }}>{Math.max(0, 6250 - (n - 1) * 1250)}</span>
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
