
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
const WIDGETS = ["قطار هدايا","قائمة داعمين","نص مخصص","صندوق تعليقات","يُشغَّل الآن","عدّاد مشاهدين","عدّ تنازلي"];
const ALERT_TYPES = ["انضمام","هدية","متابعة","إعجاب","مشاركة","VIP"];

type Page = { id: string; ar: string; en: string; icon: string; designs?: number };
const GROUPS: { ar: string; en: string; pages: Page[] }[] = [
  { ar: "عام", en: "General", pages: [
    { id: "home", ar: "لوحة التحكم", en: "Dashboard", icon: "⌂" },
    { id: "kick", ar: "Kick", en: "Kick", icon: "K" },
  ]},
  { ar: "مباشر", en: "Live", pages: [
    { id: "live-control", ar: "تحكم مباشر", en: "Live control", icon: "●" },
    { id: "song-requests", ar: "طلبات أغاني", en: "Song requests", icon: "♪" },
    { id: "tts", ar: "تنبيهات صوتية TTS", en: "TTS alerts", icon: "🔊" },
    { id: "chatbot", ar: "بوت شات", en: "Chat bot", icon: "🤖" },
    { id: "moderators", ar: "مشرفون", en: "Moderators", icon: "🛡" },
    { id: "viewer-search", ar: "بحث مشاهد", en: "Viewer search", icon: "⌕" },
    { id: "performance", ar: "معالج الأداء", en: "Performance", icon: "⚡" },
    { id: "name-search", ar: "بحث اسم", en: "Name search", icon: "Aa" },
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
const COLORS = ["#bfff3c","#22d3ee","#a78bfa","#fb7185","#fbbf24","#34d399","#f472b6","#ffffff"];

type ToolCfg = { design: number; font: number; opacity: number; color: string; showAvatar: boolean; showNumber: boolean; duration: number; sound: boolean; confetti: boolean; title: string };
const CFG0: ToolCfg = { design: 0, font: 18, opacity: 90, color: "#bfff3c", showAvatar: true, showNumber: true, duration: 5, sound: true, confetti: true, title: "" };

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-[#bfff3c]" : "bg-white/15"}`}>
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
    try { return { ...CFG0, ...JSON.parse(data.toolTexts?.[`sec:ov-${id}`] ?? "{}") }; }
    catch { return CFG0; }
  };
  const setCfg = (id: string, part: Partial<ToolCfg>) =>
    patch({ ...data, toolTexts: { ...(data.toolTexts ?? {}), [`sec:ov-${id}`]: JSON.stringify({ ...cfgOf(id), ...part }) } });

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
        <span className="ms-auto rounded-full bg-[#bfff3c]/15 px-2.5 py-1 text-[11px] font-black text-[#bfff3c]">{L("مجاني", "Free")}</span>
      </div>
      <input value={search} onChange={(e) => setSearch(e.target.value)}
        aria-label={L("بحث في الأقسام", "Search sections")} placeholder={L("بحث…", "Search…")}
        className="mt-4 h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 text-[13.5px] text-white placeholder:text-zinc-500 outline-none focus:border-[#bfff3c]/50" />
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
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[14.5px] transition ${page === p.id ? "bg-[#bfff3c]/15 font-black text-white" : "font-medium text-zinc-300 hover:bg-white/[0.05]"}`}>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[15px]" aria-hidden="true">{p.icon}</span>
                    <span className="truncate">{L(p.ar, p.en)}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="mt-auto space-y-2 pt-6">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#bfff3c]/20 text-[16px] font-black text-[#bfff3c]">{session.name.slice(0, 1)}</span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-bold">{session.name}</p>
            <p className="truncate text-[11.5px] text-zinc-400" dir="ltr">{session.email}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onSwitchLang} className="h-11 flex-1 rounded-xl border border-white/15 text-[13px] font-bold">{ar ? "English" : "العربية"}</button>
          <button type="button" onClick={() => onSupport?.()} className="h-11 flex-1 rounded-xl border border-white/15 text-[13px] font-bold">{L("الدعم", "Support")}</button>
          <button type="button" onClick={onLogout} className="h-11 flex-1 rounded-xl bg-[#b91c3c] text-[13px] font-bold text-white">{L("خروج", "Log out")}</button>
        </div>
      </div>
    </div>
  );

  const linkRow = (id: string) => (
    <div className="mt-4 flex gap-2">
      <input readOnly value={token ? linkFor(id) : L("عم يتجهز الرابط…", "Preparing link…")} aria-label={L("رابط التركيبة", "Overlay link")} dir="ltr"
        className="min-w-0 flex-1 rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 text-[12px] text-zinc-300" />
      <button type="button" disabled={!token} onClick={() => copy(id)}
        className="shrink-0 rounded-xl bg-[#bfff3c] px-4 text-[13px] font-black text-black disabled:opacity-40">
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
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex items-center gap-2.5 rounded-xl bg-white/[0.06] px-3 py-2">
                {cfg.showNumber && <span className="font-black" style={{ color: cfg.color }}>{n}</span>}
                {cfg.showAvatar && <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[13px] font-black">T</span>}
                <span className="font-bold text-white">Test User</span>
                <span className="ms-auto text-zinc-400" dir="ltr">{(4 - n) * 1250} ♥</span>
              </div>
            ))}
          </div>
        ) : p.id === "goals" ? (
          <div className="mt-3">
            <div className="h-4 overflow-hidden rounded-full bg-white/12">
              <div className="h-full rounded-full transition-all" style={{ width: "62%", background: cfg.color }} />
            </div>
            <p className="mt-2 font-black text-white" dir="ltr">620 / 1,000</p>
          </div>
        ) : p.id === "country-pride" ? (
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
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#bfff3c]/15 text-[22px]" aria-hidden="true">{p.icon}</span>
          <div>
            <h1 className="text-[24px] font-black sm:text-[28px]">{L(p.ar, p.en)}</h1>
            <p className="text-[13px] text-zinc-400">{L("كل شي مجاني — بدون اشتراك.", "Everything free — no subscription.")}</p>
          </div>
        </div>
        {preview(p, cfg)}
        <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("الإعدادات", "Settings")}>
          <h2 className="text-[16px] font-black">{L("الإعدادات", "Settings")}</h2>
          {p.id === "alerts" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {ALERT_TYPES.map((t) => (
                <button key={t} type="button" onClick={() => setCfg(p.id, { title: t })}
                  className={`rounded-full px-4 py-2 text-[13px] font-black ${cfg.title === t ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white"}`}>{t}</button>
              ))}
            </div>
          )}
          {p.id === "widgets" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {WIDGETS.map((t) => (
                <button key={t} type="button" onClick={() => setCfg(p.id, { title: t })}
                  className={`rounded-full px-4 py-2 text-[13px] font-black ${cfg.title === t ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white"}`}>{t}</button>
              ))}
            </div>
          )}
          {p.id === "goals" && (
            <div className="mt-4 space-y-2">
              {(((data as { goalList?: { id: string; type: string; title: string; current: number; target: number; style: string; color: string }[] }).goalList) ?? []).map((g) => (
                <div key={g.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-black">{g.title}</span>
                    <span className="text-[12px] text-zinc-400" dir="ltr">{g.current.toLocaleString()} / {g.target.toLocaleString()}</span>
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
          <p className="mt-4 text-[13px] font-bold text-zinc-300">{L("اختر التصميم", "Choose design")} · {designs}</p>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {Array.from({ length: designs }, (_, i) => (
              <button key={i} type="button" aria-label={`${L("تصميم", "Design")} ${i + 1}`} aria-pressed={cfg.design === i}
                onClick={() => setCfg(p.id, { design: i })}
                className={`h-12 rounded-xl border text-[13px] font-black transition ${cfg.design === i ? "border-[#bfff3c] bg-[#bfff3c]/15 text-white" : "border-white/12 bg-white/[0.03] text-zinc-400"}`}
                style={{ boxShadow: cfg.design === i ? `inset 0 -3px 0 ${COLORS[i % COLORS.length]}` : undefined }}>
                {i + 1}
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("حجم الخط", "Font size")}: {cfg.font}</span>
              <input type="range" min={12} max={36} value={cfg.font} aria-label={L("حجم الخط", "Font size")}
                onChange={(e) => setCfg(p.id, { font: Number(e.target.value) })} className="w-full accent-[#bfff3c]" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("شفافية الخلفية", "Background opacity")}: {cfg.opacity}%</span>
              <input type="range" min={0} max={100} value={cfg.opacity} aria-label={L("شفافية الخلفية", "Background opacity")}
                onChange={(e) => setCfg(p.id, { opacity: Number(e.target.value) })} className="w-full accent-[#bfff3c]" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-bold text-zinc-300">{L("المدة (ثوانٍ)", "Duration (sec)")}: {cfg.duration}</span>
              <input type="range" min={2} max={30} value={cfg.duration} aria-label={L("المدة", "Duration")}
                onChange={(e) => setCfg(p.id, { duration: Number(e.target.value) })} className="w-full accent-[#bfff3c]" />
            </label>
          </div>
          <p className="mt-4 text-[13px] font-bold text-zinc-300">{L("اللون", "Color")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button key={c} type="button" aria-label={`${L("لون", "Color")} ${c}`} aria-pressed={cfg.color === c}
                onClick={() => setCfg(p.id, { color: c })}
                className={`h-10 w-10 rounded-full border-2 ${cfg.color === c ? "border-white" : "border-transparent"}`}
                style={{ background: c }} />
            ))}
          </div>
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
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setTestKey((n) => n + 1)}
              className="h-11 rounded-xl bg-[#bfff3c] px-6 text-[14px] font-black text-black">{L("▶ تجربة", "▶ Test")}</button>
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
        <h1 className="text-[24px] font-black sm:text-[28px]">{L(p.ar, p.en)}</h1>
        <p className="text-[13.5px] text-zinc-400">{L("24 لعبة بث تفاعلية — كلها مجانية برابط شفاف.", "24 interactive stream games — all free with a transparent link.")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((g, i) => (
            <div key={g} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex h-20 items-center justify-center rounded-xl text-[34px]"
                style={{ background: `linear-gradient(135deg, ${COLORS[i % COLORS.length]}33, transparent)` }} aria-hidden="true">🎮</div>
              <p className="mt-3 text-[15px] font-black">{g}</p>
              <div className="mt-2.5 flex gap-2">
                <button type="button" onClick={() => { setCfg(p.id, { title: g }); setTestKey((n) => n + 1); }}
                  className="h-9 flex-1 rounded-lg bg-[#bfff3c] text-[12.5px] font-black text-black">{L("استخدام", "Use")}</button>
                <button type="button" disabled={!token} onClick={() => copy(`${p.id}-${i}`)}
                  className="h-9 flex-1 rounded-lg border border-white/20 text-[12.5px] font-bold disabled:opacity-40">
                  {copied === `${p.id}-${i}` ? "✓" : L("نسخ الرابط", "Copy link")}
                </button>
              </div>
            </div>
          ))}
        </div>
        {cfg.title && <p className="text-[13.5px] font-bold text-[#bfff3c]">{L("اللعبة المختارة", "Selected game")}: {cfg.title}</p>}
        {linkRow(p.id)}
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
        <section className="relative overflow-hidden rounded-[28px] border border-[#bfff3c]/30 p-6 sm:p-8"
          style={{ background: "radial-gradient(120% 160% at 85% 0%, #1d3a08 0%, #0b0f06 55%, #07070c 100%)" }}>
          <p className="text-[12px] font-bold tracking-wide text-[#bfff3c]">Tik Fynum · {L("استوديو صانع المحتوى", "Creator studio")}</p>
          <h1 className="mt-2 text-[34px] font-black leading-tight sm:text-[44px]">{L(`أهلاً ${session.name}`, `Welcome ${session.name}`)}</h1>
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

        <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("ابدأ هنا", "Start here")}>
          <h2 className="text-[17px] font-black">{L("ابدأ هنا", "Start here")}</h2>
          <ol className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {([
              [L("اربط قناتك", "Connect your channel"), "kick"],
              [L("اختر تركيبة", "Pick an overlay"), "leaderboards"],
              [L("خصّص التصميم", "Customize the design"), "stream-design"],
              [L("انسخ الرابط لبثك", "Copy the link to your stream"), "widgets"],
            ] as [string, string][]).map(([label, id], i) => (
              <li key={id}>
                <button type="button" onClick={() => go(id)} className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-start transition hover:border-[#bfff3c]/40">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#bfff3c] text-[14px] font-black text-black">{i + 1}</span>
                  <span className="text-[14px] font-bold">{label}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("إجراءات سريعة", "Quick actions")}>
          <h2 className="text-[17px] font-black">{L("إجراءات سريعة", "Quick actions")}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {["leaderboards","goals","alerts","widgets","games","tts","chatbot","song-requests"].map((id) => {
              const p = ALL_PAGES.find((x) => x.id === id)!;
              return (
                <button key={id} type="button" onClick={() => go(id)}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-4 text-center transition hover:border-[#bfff3c]/40">
                  <span className="block text-[24px]" aria-hidden="true">{p.icon}</span>
                  <span className="mt-1.5 block text-[13px] font-black">{L(p.ar, p.en)}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("أداء البث", "Stream performance")}>
            <h2 className="text-[17px] font-black">{L("أداء البث", "Stream performance")}</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-400">
              {L("جلسات البث وأرقامها بتظهر هون بعد ربط القناة وبدء البث. أحداث TikTok الحية ناطرة الموافقة الرسمية.", "Stream sessions and numbers appear here after connecting your channel and going live. Live TikTok events await official approval.")}
            </p>
          </section>
          <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5" aria-label={L("أفضل المهدين", "Top gifters")}>
            <h2 className="text-[17px] font-black">{L("أفضل المهدين", "Top gifters")}</h2>
            <div className="mt-3 flex gap-2">
              {[L("اليوم", "Today"), L("7 أيام", "7 days"), L("30 يوم", "30 days")].map((t, i) => (
                <span key={t} className={`rounded-full px-4 py-2 text-[12.5px] font-black ${i === 0 ? "bg-[#bfff3c] text-black" : "bg-white/10 text-zinc-300"}`}>{t}</span>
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
    <div dir={ar ? "rtl" : "ltr"} className="min-h-dvh bg-[#0b0b0d] text-[#f5f5f4]">
      <div className="mx-auto flex w-full max-w-[1440px]">
        <aside className="sticky top-0 hidden h-dvh w-[272px] shrink-0 border-e border-white/10 bg-[#0e0e11] lg:block">{sidebar}</aside>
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
          {page === "home" ? homePage() : page === "games" || page === "games-store" ? gamesPage(current) : toolPage(current)}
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
  let cfg = CFG0;
  try { cfg = { ...CFG0, ...JSON.parse(raw ?? "{}") }; } catch { /* keep defaults */ }
  const p = ALL_PAGES.find((x) => x.id === tool);
  useEffect(() => {
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
  }, []);
  return (
    <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6">
      <div className="w-full max-w-[420px] rounded-2xl border p-5 text-center"
        style={{ borderColor: cfg.color, background: `rgba(10,10,14,${cfg.opacity / 100})`, fontSize: cfg.font }}>
        <p className="font-black" style={{ color: cfg.color }}>{cfg.title || p?.ar || "Tik Fynum"}</p>
        {(tool === "leaderboards" || tool === "recent-events") ? (
          <div className="mt-3 space-y-1.5 text-start">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex items-center gap-2.5 rounded-xl bg-white/[0.06] px-3 py-2 text-white">
                {cfg.showNumber && <span className="font-black" style={{ color: cfg.color }}>{n}</span>}
                {cfg.showAvatar && <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[13px] font-black">T</span>}
                <span className="font-bold">Test User</span>
              </div>
            ))}
          </div>
        ) : tool === "goals" ? (
          <div className="mt-3">
            <div className="h-4 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full" style={{ width: "62%", background: cfg.color }} />
            </div>
            <p className="mt-2 font-black text-white" dir="ltr">620 / 1,000</p>
          </div>
        ) : (
          <p className="mt-2 font-bold text-white">Tik Fynum</p>
        )}
      </div>
    </div>
  );
}
