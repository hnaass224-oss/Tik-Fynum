import { useMemo, useState } from "react";
import { ChromaEditor } from "./chroma";

// Extra dashboard sections (Tik Fynum originals). Settings persist per account
// through the dashboard toolTexts JSON store passed in via props.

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
  stats: { accounts: number; dashboards: number; supportMessages: number; dailySignups: { day: string; count: number }[]; recent: { name: string; at: number }[] } | null;
  overlayLink: string | null;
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
function TextIn({ label, value, onChange, dir }: { label: string; value: string; onChange: (v: string) => void; dir?: string }) {
  return (
    <label className="block py-1.5">
      <span className="mb-1.5 block text-[14.5px] font-bold text-white">{label}</span>
      <input aria-label={label} value={value} dir={dir} maxLength={300} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
    </label>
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

export function ExtraSection(props: ExtraProps) {
  const ar = props.lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const id = props.id;

  const [creators, setCreators] = useJson(props, "creators", { visible: true, category: "all" });
  const [editor, setEditor] = useJson(props, "alertEditor", { text: "أهلاً بالداعم!", sub: "{name} أرسل {gift}", color: "#bfff3c", size: 100, x: 50, y: 50, anim: "pop", duration: 5, shape: "rounded", showAvatar: true, showName: true, showMessage: true, font: "plex" });
  const [scene, setScene] = useJson(props, "sceneSetup", { applied: "neon" });
  const [royal, setRoyal] = useJson(props, "royalAlerts", { enabled: true, style: "gold", sound: true, volume: 70 });
  const [collector, setCollector] = useJson(props, "linkCollector", { hearts: true, podium: true, goal: true, chat: false, social: true });
  const [ramadan, setRamadan] = useJson(props, "ramadan", { tab: "adhkar", counts: {} as Record<string, number>, lantern: true, crescent: true, countdown: true });
  const [giftQ, setGiftQ] = useState("");
  const [editorTab, setEditorTab] = useState("chroma");
  const [ranking, setRanking] = useJson(props, "supporterRanking", { period: "week", design: "podium" });
  const [analytics, setAnalytics] = useJson(props, "analytics", { range: "7" });
  const [room, setRoom] = useJson(props, "streamRoom", { title: "", slowMode: false, followersOnly: false, welcome: true });
  const [challenges, setChallenges] = useJson(props, "challenges", { enabled: true, goal: 1000, reward: "" });
  const [music, setMusic] = useJson(props, "musicPlayer", { enabled: true, requests: [] as string[], volume: 50 });
  const [songIn, setSongIn] = useState("");
  const [bot, setBot] = useJson(props, "chatBot", { enabled: true, welcome: "أهلاً {name} في البث!", periodic: "", commands: "!discord|رابط الديسكورد عندي بالبايو\n!goal|هدفنا اليوم {goal}" });
  const [comments, setComments] = useJson(props, "commentsScreen", { style: "bubbles", filterLinks: true, filterBad: true, size: 100 });
  const [donations, setDonations] = useJson(props, "donationAlerts", { enabled: true, minAmount: 1, sound: true, message: "شكراً {name} على التبرع!" });
  const [pricing, setPricing] = useJson(props, "pricing", { cycle: "monthly" });
  const [triggers, setTriggers] = useJson(props, "actionTriggers", { gift: true, follow: true, like: true, share: true, comment: false, join: true, donate: true });
  const [ttsX, setTtsX] = useJson(props, "ttsExtra", { voice: "default", lang: "ar", minCoins: 0, blocked: "", onlyFollowers: false });
  const [testMsg, setTestMsg] = useState("");

  const top3 = useMemo(() => [...props.supporters].sort((a, b) => b.points - a.points).slice(0, 3), [props.supporters]);
  const maxDaily = Math.max(1, ...(props.stats?.dailySignups.map((d) => d.count) ?? [1]));

  switch (id) {
    case "creators":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("المبدعون", "Creators")} sub={L("دليل صناع المحتوى على منصتنا — أسماء حقيقية من حسابات Tik Fynum.", "Directory of creators on our platform — real names from Tik Fynum accounts.")} />
          <section className={card}>
            <Toggle label={L("إظهاري في الدليل", "Show me in the directory")} on={creators.visible} onChange={(v) => setCreators({ visible: v })} />
            <Chips label={L("التصنيف", "Category")} value={creators.category} onChange={(v) => setCreators({ category: v })}
              options={[{ key: "all", label: L("الكل", "All") }, { key: "gaming", label: L("ألعاب", "Gaming") }, { key: "chat", label: L("دردشة", "Chat") }, { key: "music", label: L("موسيقى", "Music") }]} />
          </section>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {creators.visible && (
              <section className={card}>
                <p className="text-[17px] font-black text-white">⭐ {props.displayName || L("أنت", "You")}</p>
                <p className="mt-1 text-[13px] text-[#9a9aa0]" dir="ltr">{props.tiktokUsername ? `@${props.tiktokUsername}` : props.kickUsername ? `kick/${props.kickUsername}` : ""}</p>
                <p className="mt-2 text-[13px] font-bold text-[#bfff3c]">{L("حسابك", "Your account")}</p>
              </section>
            )}
            {(props.stats?.recent ?? []).map((r, i) => (
              <section key={i} className={card}>
                <p className="text-[17px] font-black text-white">{r.name}</p>
                <p className="mt-1 text-[13px] text-[#9a9aa0]">{L("انضم", "Joined")} {new Date(r.at).toLocaleDateString(ar ? "ar" : "en")}</p>
              </section>
            ))}
            {!props.stats?.recent?.length && <p className="text-[14px] text-[#9a9aa0]">{L("لسا ما في مبدعين ظاهرين بالدليل.", "No creators visible in the directory yet.")}</p>}
          </div>
        </main>
      );
    case "alertEditor":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("محرر الأليرتات", "Alert editor")} sub={L("إزالة خلفية الفيديو وتصدير شفاف مجاناً، أو صمّم تنبيهك النصي.", "Remove video backgrounds and export transparent for free, or design your text alert.")} />
          <div className="flex gap-2" role="tablist" aria-label={L("تبويبات المحرر", "Editor tabs")}>
            {[{ key: "chroma", label: L("🎬 إزالة خلفية الفيديو", "🎬 Video background removal") }, { key: "design", label: L("✨ تصميم التنبيه", "✨ Alert design") }].map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={editorTab === t.key} onClick={() => setEditorTab(t.key)}
                className={`rounded-full px-5 py-2.5 text-[14px] font-black transition ${editorTab === t.key ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>{t.label}</button>
            ))}
          </div>
          {editorTab === "chroma" ? <ChromaEditor lang={props.lang} /> : (
          <div className="grid gap-4 xl:grid-cols-2">
            <section className={card}>
              <TextIn label={L("النص الرئيسي", "Main text")} value={editor.text} onChange={(v) => setEditor({ text: v })} />
              <TextIn label={L("الرسالة ({name} و{gift})", "Message ({name} and {gift})")} value={editor.sub} onChange={(v) => setEditor({ sub: v })} />
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[14.5px] font-bold text-white">{L("لون التنبيه", "Alert color")}</span>
                <input type="color" aria-label={L("لون التنبيه", "Alert color")} value={editor.color} onChange={(e) => setEditor({ color: e.target.value })} className="h-9 w-14 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
              </div>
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
                <div className={`tpl-${editor.anim} absolute -translate-x-1/2 -translate-y-1/2 text-center`}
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
              <p className="mt-3 text-[13px] text-[#9a9aa0]">{L("بينحفظ تلقائياً بحسابك وبيظهر برابط الأوفرلاي.", "Saved automatically to your account and shown in the overlay link.")}</p>
              <LinkRow props={props} ar={ar} />
            </section>
          </div>
          )}
        </main>
      );
    case "sceneSetup": {
      const scenes = [
        { key: "neon", ar: "نيون ليلي", en: "Neon night", grad: "linear-gradient(160deg,#0f172a,#312e81 60%,#0ea5e9)" },
        { key: "gold", ar: "ذهبي ملكي", en: "Royal gold", grad: "linear-gradient(160deg,#1c1005,#92400e 60%,#f59e0b)" },
        { key: "lime", ar: "ليموني Tik Fynum", en: "Tik Fynum lime", grad: "linear-gradient(160deg,#052e16,#166534 60%,#bfff3c)" },
        { key: "rose", ar: "وردي ناعم", en: "Soft rose", grad: "linear-gradient(160deg,#2a0a1a,#9d174d 60%,#f472b6)" },
        { key: "ocean", ar: "محيط", en: "Ocean", grad: "linear-gradient(160deg,#082f49,#0369a1 60%,#22d3ee)" },
        { key: "violet", ar: "بنفسجي", en: "Violet", grad: "linear-gradient(160deg,#1e1b4b,#6d28d9 60%,#c084fc)" },
      ];
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("رتّب بثك", "Arrange your stream")} sub={L("قوالب مشاهد 9:16 جاهزة، اختر وطبّق بضغطة.", "Ready 9:16 scene templates — pick and apply in one tap.")} />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            {scenes.map((s) => (
              <section key={s.key} className={card}>
                <div className="relative mx-auto aspect-[9/16] w-full max-w-[150px] overflow-hidden rounded-2xl" style={{ background: s.grad }}>
                  <span className="absolute top-2 start-2 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">LIVE</span>
                  <span className="absolute bottom-2 inset-x-2 rounded-lg bg-black/50 px-2 py-1 text-center text-[11px] font-bold text-white">{props.displayName || "Tik Fynum"}</span>
                </div>
                <p className="mt-3 text-center text-[14px] font-black text-white">{ar ? s.ar : s.en}</p>
                <button type="button" onClick={() => setScene({ applied: s.key })}
                  className={`mt-2 h-10 w-full rounded-xl text-[13.5px] font-black transition ${scene.applied === s.key ? "bg-emerald-400 text-black" : "bg-[#bfff3c] text-black hover:brightness-110"}`}>
                  {scene.applied === s.key ? L("مطبّق ✓", "Applied ✓") : L("تطبيق", "Apply")}
                </button>
              </section>
            ))}
          </div>
        </main>
      );
    }
    case "royalAlerts":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("أليرتات ملكية", "Royal alerts")} sub={L("تنبيهات فاخرة بتاج وذهب لأهم لحظات بثك.", "Luxury crown-and-gold alerts for your biggest stream moments.")} />
          <section className={card}>
            <div className="mb-4 flex justify-center">
              <div className="tpl-pop rounded-3xl border border-amber-300/60 bg-black/60 px-8 py-5 text-center shadow-[0_0_44px_rgba(245,158,11,.45)]">
                <p className="text-[34px]">👑</p>
                <p className="text-[19px] font-black text-amber-200">{L("داعم ملكي!", "Royal supporter!")}</p>
                <p className="text-[13px] text-white/80">Test User · 🦁</p>
              </div>
            </div>
            <Toggle label={L("مفعّلة", "Enabled")} on={royal.enabled} onChange={(v) => setRoyal({ enabled: v })} />
            <Chips label={L("الأسلوب", "Style")} value={royal.style} onChange={(v) => setRoyal({ style: v })}
              options={[{ key: "gold", label: L("ذهبي", "Gold") }, { key: "diamond", label: L("ألماس", "Diamond") }, { key: "crimson", label: L("قرمزي", "Crimson") }]} />
            <Toggle label={L("الصوت", "Sound")} on={royal.sound} onChange={(v) => setRoyal({ sound: v })} />
            <Slider label={L("مستوى الصوت", "Volume")} value={royal.volume} min={0} max={100} unit="%" onChange={(v) => setRoyal({ volume: v })} />
            <LinkRow props={props} ar={ar} />
          </section>
        </main>
      );
    case "linkCollector":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("شاشة جمع الروابط", "Link collector screen")} sub={L("اجمع عناصر الأوفرلاي اللي بدك ياها برابط OBS واحد.", "Combine the overlay elements you want into one OBS link.")} />
          <section className={card}>
            <Toggle label={L("قلوب شفافة", "Transparent hearts")} on={collector.hearts} onChange={(v) => setCollector({ hearts: v })} />
            <Toggle label={L("أعلى الداعمين", "Top supporters")} on={collector.podium} onChange={(v) => setCollector({ podium: v })} />
            <Toggle label={L("شريط الهدف", "Goal bar")} on={collector.goal} onChange={(v) => setCollector({ goal: v })} />
            <Toggle label={L("دردشة البث", "Stream chat")} on={collector.chat} onChange={(v) => setCollector({ chat: v })} />
            <Toggle label={L("شارة السوشل ميديا", "Social badge")} on={collector.social} onChange={(v) => setCollector({ social: v })} />
            <LinkRow props={props} ar={ar} />
          </section>
        </main>
      );
    case "ramadan":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("رمضان والأذكار", "Ramadan & adhkar")} sub={L("أذكار بعدّاد تكرار وإضافات رمضانية لبثك.", "Adhkar with a repeat counter and Ramadan extras for your stream.")} />
          <div className="flex gap-2">
            {[{ key: "adhkar", label: L("الأذكار", "Adhkar") }, { key: "extras", label: L("إضافات رمضان", "Ramadan extras") }].map((tb) => (
              <button key={tb.key} type="button" aria-pressed={ramadan.tab === tb.key} onClick={() => setRamadan({ tab: tb.key })}
                className={`rounded-full px-4 py-2 text-[14px] font-black transition ${ramadan.tab === tb.key ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white"}`}>{tb.label}</button>
            ))}
          </div>
          {ramadan.tab === "adhkar" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {ADHKAR.map((dhikr) => {
                const count = ramadan.counts[dhikr] ?? 0;
                return (
                  <section key={dhikr} className={card}>
                    <p className="text-[17px] font-black leading-relaxed text-white">{dhikr}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <button type="button" aria-label={`${L("عدّ", "Count")} ${dhikr}`}
                        onClick={() => setRamadan({ counts: { ...ramadan.counts, [dhikr]: count + 1 } })}
                        className="btn-lime h-11 flex-1 rounded-xl text-[15px] font-black text-black">
                        {L("سبّح", "Count")} · {count}
                      </button>
                      <button type="button" aria-label={`${L("تصفير", "Reset")} ${dhikr}`}
                        onClick={() => setRamadan({ counts: { ...ramadan.counts, [dhikr]: 0 } })}
                        className="h-11 rounded-xl border border-white/20 px-3.5 text-[13px] font-bold text-white">{L("تصفير", "Reset")}</button>
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <section className={card}>
              <div className="mb-3 flex justify-center gap-6 text-[44px]" aria-hidden="true">
                {ramadan.lantern && <span className="widget-floaty">🏮</span>}
                {ramadan.crescent && <span className="widget-floaty">🌙</span>}
                <span className="widget-floaty">⭐</span>
              </div>
              <Toggle label={L("فانوس رمضان", "Ramadan lantern")} on={ramadan.lantern} onChange={(v) => setRamadan({ lantern: v })} />
              <Toggle label={L("هلال رمضان", "Ramadan crescent")} on={ramadan.crescent} onChange={(v) => setRamadan({ crescent: v })} />
              <Toggle label={L("عدّاد الإفطار", "Iftar countdown")} on={ramadan.countdown} onChange={(v) => setRamadan({ countdown: v })} />
              <LinkRow props={props} ar={ar} />
            </section>
          )}
        </main>
      );
    case "giftGallery": {
      const list = GIFTS.filter((g) => !giftQ || g.name.toLowerCase().includes(giftQ.toLowerCase()) || g.ar.includes(giftQ));
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("معرض الهدايا", "Gift gallery")} sub={L("هدايا البث وقيمها التقريبية بالعملات.", "Stream gifts and their approximate coin values.")} />
          <input aria-label={L("ابحث عن هدية", "Search a gift")} placeholder={L("ابحث عن هدية…", "Search a gift…")} value={giftQ} onChange={(e) => setGiftQ(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[15px] text-white" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {list.map((g) => (
              <section key={g.name} className={`${card} text-center`}>
                <p className="text-[40px]" aria-hidden="true">{g.icon}</p>
                <p className="mt-1 text-[15px] font-black text-white">{ar ? g.ar : g.name}</p>
                <p className="text-[13px] font-bold text-amber-300" dir="ltr">🪙 {g.coins.toLocaleString()}</p>
              </section>
            ))}
          </div>
          {!list.length && <p className="text-[14px] text-[#9a9aa0]">{L("ما في هدية بهالاسم.", "No gift with that name.")}</p>}
        </main>
      );
    }
    case "supporterRanking":
    case "leaderboards": {
      const isBoard = id === "leaderboards";
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={isBoard ? L("لوحات الصدارة", "Leaderboards") : L("تصنيف الداعمين", "Supporter ranking")}
            sub={L("من بيانات داعمينك الحقيقية المحفوظة بحسابك.", "From your real supporter data saved in your account.")} />
          {!isBoard && (
            <section className={card}>
              <Chips label={L("الفترة", "Period")} value={ranking.period} onChange={(v) => setRanking({ period: v })}
                options={[{ key: "day", label: L("اليوم", "Today") }, { key: "week", label: L("الأسبوع", "Week") }, { key: "month", label: L("الشهر", "Month") }, { key: "all", label: L("الكل", "All time") }]} />
              <Chips label={L("التصميم", "Design")} value={ranking.design} onChange={(v) => setRanking({ design: v })}
                options={[{ key: "podium", label: L("منصة", "Podium") }, { key: "list", label: L("قائمة", "List") }, { key: "cards", label: L("بطاقات", "Cards") }]} />
              <LinkRow props={props} ar={ar} />
            </section>
          )}
          {top3.length ? (
            <>
              <div className="flex items-end justify-center gap-3 pt-4">
                {[top3[1], top3[0], top3[2]].map((s, i) => s ? (
                  <div key={s.name} className="w-28 text-center">
                    <p className="text-[30px]" aria-hidden="true">{i === 1 ? "👑" : i === 0 ? "🥈" : "🥉"}</p>
                    <p className="truncate text-[15px] font-black text-white">{s.name}</p>
                    <p className="text-[13px] font-bold text-amber-300" dir="ltr">{s.points.toLocaleString()}</p>
                    <div className={`mt-2 rounded-t-2xl ${i === 1 ? "h-28 bg-gradient-to-t from-amber-600 to-amber-300" : i === 0 ? "h-20 bg-gradient-to-t from-slate-500 to-slate-300" : "h-14 bg-gradient-to-t from-orange-800 to-orange-400"}`} />
                  </div>
                ) : <div key={i} className="w-28" />)}
              </div>
              <section className={card}>
                {[...props.supporters].sort((a, b) => b.points - a.points).map((s, i) => (
                  <div key={s.name} className="flex items-center gap-3 border-b border-white/5 py-2.5 last:border-0">
                    <span className="w-7 text-center text-[15px] font-black text-[#bfff3c]">{i + 1}</span>
                    <span className="flex-1 truncate text-[15px] font-bold text-white">{s.name}</span>
                    <span className="text-[14px] font-bold text-amber-300" dir="ltr">{s.points.toLocaleString()}</span>
                  </div>
                ))}
              </section>
            </>
          ) : (
            <section className={card}><p className="text-[14.5px] text-[#9a9aa0]">{L("لسا ما في داعمين — بيظهروا هون بس توصل أحداث دعم حقيقية.", "No supporters yet — they will appear here once real support events arrive.")}</p></section>
          )}
        </main>
      );
    }
    case "latestInteractions":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("آخر التفاعلات", "Latest interactions")} sub={L("آخر هدية ومتابعة وإعجاب ومشاركة من أحداث حسابك.", "Latest gift, follow, like and share from your account events.")} />
          <div className="grid gap-3 sm:grid-cols-2">
            {[{ icon: "🎁", label: L("آخر هدية", "Latest gift") }, { icon: "👤", label: L("آخر متابعة", "Latest follow") },
              { icon: "♥", label: L("آخر إعجاب", "Latest like") }, { icon: "↗", label: L("آخر مشاركة", "Latest share") }].map((c) => (
              <section key={c.label} className={card}>
                <p className="text-[15px] font-black text-white">{c.icon} {c.label}</p>
                <p className="mt-2 text-[14px] text-[#9a9aa0]">
                  {props.events.length ? props.events[props.events.length - 1]!.label : L("بانتظار أول حدث حقيقي — بيشتغل كامل بس يكتمل ربط TikTok الرسمي.", "Waiting for the first real event — fully live once official TikTok linking completes.")}
                </p>
              </section>
            ))}
          </div>
          <LinkRow props={props} ar={ar} />
        </main>
      );
    case "analytics":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("تحليلات البث", "Stream analytics")} sub={L("أرقام حقيقية من منصتنا وحسابك، بدون أرقام مخترعة.", "Real numbers from our platform and your account — nothing invented.")} />
          <section className={card}>
            <Chips label={L("الفترة", "Range")} value={analytics.range} onChange={(v) => setAnalytics({ range: v })}
              options={[{ key: "7", label: L("7 أيام", "7 days") }, { key: "30", label: L("30 يوم", "30 days") }]} />
            <div className="mt-2 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
              {[
                { v: props.stats?.accounts ?? 0, label: L("حسابات المنصة", "Platform accounts") },
                { v: props.stats?.dashboards ?? 0, label: L("لوحات مفعّلة", "Active dashboards") },
                { v: props.events.length, label: L("أحداث حسابك", "Your events") },
                { v: props.supporters.length, label: L("داعمونك", "Your supporters") },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-white/[0.05] px-2 py-4">
                  <p className="text-[24px] font-black text-[#bfff3c]">{s.v.toLocaleString()}</p>
                  <p className="text-[12.5px] text-[#a8a29e]">{s.label}</p>
                </div>
              ))}
            </div>
            <p className="mb-2 mt-5 text-[14.5px] font-bold text-white">{L("تسجيلات آخر 7 أيام", "Signups, last 7 days")}</p>
            <div className="flex h-32 items-end gap-2" dir="ltr">
              {(props.stats?.dailySignups ?? []).map((d) => (
                <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] font-bold text-cyan-200">{d.count}</span>
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-[#65a30d] to-[#bfff3c]" style={{ height: `${Math.max(6, (d.count / maxDaily) * 90)}px` }} />
                  <span className="text-[10px] text-[#9a9aa0]">{d.day.slice(5)}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[13px] text-[#9a9aa0]">{L("جلسات البث التفصيلية بتظهر بس يكتمل ربط TikTok الرسمي.", "Detailed stream sessions appear once official TikTok linking completes.")}</p>
          </section>
        </main>
      );
    case "streamRoom":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("غرفة إدارة البث", "Stream management room")} sub={L("تحكّم بعنوان بثك وقواعد الدردشة من مكان واحد.", "Control your stream title and chat rules in one place.")} />
          <section className={card}>
            <TextIn label={L("عنوان البث", "Stream title")} value={room.title} onChange={(v) => setRoom({ title: v })} />
            <Toggle label={L("الوضع البطيء للدردشة", "Chat slow mode")} on={room.slowMode} onChange={(v) => setRoom({ slowMode: v })} />
            <Toggle label={L("الدردشة للمتابعين فقط", "Followers-only chat")} on={room.followersOnly} onChange={(v) => setRoom({ followersOnly: v })} />
            <Toggle label={L("رسالة ترحيب بالداخلين", "Welcome message for joiners")} on={room.welcome} onChange={(v) => setRoom({ welcome: v })} />
            <p className="mt-2 text-[13px] text-[#9a9aa0]">{L("بينحفظ بحسابك وبيتطبق بس يكتمل ربط TikTok الرسمي.", "Saved to your account; applies once official TikTok linking completes.")}</p>
          </section>
        </main>
      );
    case "challenges":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("تحديات البث", "Stream challenges")} sub={L("تحدي عملات لمشاهديك مع مكافأة عند الإكمال.", "A coin challenge for your viewers with a reward on completion.")} />
          <section className={card}>
            <Toggle label={L("التحدي مفعّل", "Challenge enabled")} on={challenges.enabled} onChange={(v) => setChallenges({ enabled: v })} />
            <Slider label={L("هدف العملات", "Coin goal")} value={challenges.goal} min={100} max={100000} onChange={(v) => setChallenges({ goal: v })} />
            <TextIn label={L("المكافأة عند الإكمال", "Reward on completion")} value={challenges.reward} onChange={(v) => setChallenges({ reward: v })} />
            <LinkRow props={props} ar={ar} />
          </section>
        </main>
      );
    case "musicPlayer":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("مشغل الموسيقى", "Music player")} sub={L("قائمة طلبات أغاني مشاهديك أثناء البث.", "Your viewers' song request queue during the stream.")} />
          <section className={card}>
            <Toggle label={L("طلبات الأغاني مفعّلة", "Song requests enabled")} on={music.enabled} onChange={(v) => setMusic({ enabled: v })} />
            <Slider label={L("مستوى الصوت", "Volume")} value={music.volume} min={0} max={100} unit="%" onChange={(v) => setMusic({ volume: v })} />
            <div className="mt-2 flex gap-2">
              <input aria-label={L("اسم الأغنية", "Song name")} placeholder={L("اسم الأغنية…", "Song name…")} value={songIn} onChange={(e) => setSongIn(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
              <button type="button" onClick={() => { if (songIn.trim()) { setMusic({ requests: [...music.requests, songIn.trim()] }); setSongIn(""); } }}
                className="shrink-0 rounded-xl bg-[#bfff3c] px-4 text-[14px] font-black text-black">{L("إضافة طلب", "Add request")}</button>
            </div>
            <ol className="mt-3 space-y-1.5">
              {music.requests.map((r, i) => (
                <li key={i} className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-3 py-2 text-[14px] text-white">
                  <span className="font-black text-[#bfff3c]">{i + 1}</span><span className="flex-1 truncate">{r}</span>
                  <button type="button" aria-label={`${L("حذف", "Remove")} ${r}`} onClick={() => setMusic({ requests: music.requests.filter((_, x) => x !== i) })} className="text-[#9a9aa0]">✕</button>
                </li>
              ))}
            </ol>
            {!music.requests.length && <p className="mt-2 text-[13.5px] text-[#9a9aa0]">{L("القائمة فاضية — ضيف أول طلب.", "The queue is empty — add the first request.")}</p>}
          </section>
        </main>
      );
    case "chatBot":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("بوت شات", "Chat bot")} sub={L("أوامر وردود وترحيب ورسائل دورية لدردشة بثك.", "Commands, replies, welcome and periodic messages for your stream chat.")} />
          <section className={card}>
            <Toggle label={L("البوت مفعّل", "Bot enabled")} on={bot.enabled} onChange={(v) => setBot({ enabled: v })} />
            <TextIn label={L("رسالة الترحيب ({name})", "Welcome message ({name})")} value={bot.welcome} onChange={(v) => setBot({ welcome: v })} />
            <TextIn label={L("رسالة دورية", "Periodic message")} value={bot.periodic} onChange={(v) => setBot({ periodic: v })} />
            <label className="block py-1.5">
              <span className="mb-1.5 block text-[14.5px] font-bold text-white">{L("الأوامر والردود (سطر لكل أمر: !أمر|الرد)", "Commands & replies (one per line: !cmd|reply)")}</span>
              <textarea aria-label={L("الأوامر والردود", "Commands and replies")} value={bot.commands} rows={5} maxLength={1500}
                onChange={(e) => setBot({ commands: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
            </label>
            <button type="button" onClick={() => setTestMsg(bot.welcome.replace("{name}", "Test User"))}
              className="mt-2 h-11 rounded-xl bg-[#bfff3c] px-5 text-[14px] font-black text-black">{L("تجربة الترحيب", "Test welcome")}</button>
            {testMsg && <p className="mt-3 rounded-xl bg-white/[0.06] px-4 py-3 text-[14.5px] text-white">🤖 {testMsg}</p>}
            <p className="mt-3 text-[13px] text-[#9a9aa0]">{L("بيشتغل على دردشة TikTok بس يكتمل الربط الرسمي.", "Runs on TikTok chat once official linking completes.")}</p>
          </section>
        </main>
      );
    case "commentsScreen":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("شاشة التعليقات", "Comments screen")} sub={L("تعليقات بثك كفقاعات أنيقة فوق الشاشة مع فلاتر.", "Your stream comments as elegant bubbles on screen, with filters.")} />
          <section className={card}>
            <div className="mb-4 space-y-2">
              {["🔥🔥🔥", ar ? "رائع! كمل" : "Awesome! Keep going", "🌹🌹"].map((c, i) => (
                <p key={i} className={`w-fit rounded-2xl bg-white/10 px-4 py-2 text-[14px] text-white ${i % 2 ? "ms-auto" : ""}`} style={{ fontSize: `${14 * (comments.size / 100)}px` }}>
                  <b className="text-[#bfff3c]">viewer{i + 1}</b> {c}
                </p>
              ))}
            </div>
            <Chips label={L("الأسلوب", "Style")} value={comments.style} onChange={(v) => setComments({ style: v })}
              options={[{ key: "bubbles", label: L("فقاعات", "Bubbles") }, { key: "list", label: L("قائمة", "List") }, { key: "neon", label: L("نيون", "Neon") }]} />
            <Toggle label={L("حجب الروابط", "Block links")} on={comments.filterLinks} onChange={(v) => setComments({ filterLinks: v })} />
            <Toggle label={L("حجب الكلمات المسيئة", "Block bad words")} on={comments.filterBad} onChange={(v) => setComments({ filterBad: v })} />
            <Slider label={L("حجم الخط", "Font size")} value={comments.size} min={60} max={180} unit="%" onChange={(v) => setComments({ size: v })} />
            <LinkRow props={props} ar={ar} />
          </section>
        </main>
      );
    case "donationAlerts":
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("تنبيهات التبرعات", "Donation alerts")} sub={L("تنبيهات تبرعات Streamlabs بإعداداتك الخاصة.", "Streamlabs donation alerts with your own settings.")} />
          <section className={card}>
            <Toggle label={L("مفعّلة", "Enabled")} on={donations.enabled} onChange={(v) => setDonations({ enabled: v })} />
            <Slider label={L("الحد الأدنى للتبرع ($)", "Minimum donation ($)")} value={donations.minAmount} min={1} max={100} onChange={(v) => setDonations({ minAmount: v })} />
            <Toggle label={L("الصوت", "Sound")} on={donations.sound} onChange={(v) => setDonations({ sound: v })} />
            <TextIn label={L("رسالة الشكر ({name})", "Thank-you message ({name})")} value={donations.message} onChange={(v) => setDonations({ message: v })} />
            <p className="mt-2 text-[13px] text-[#9a9aa0]">{L("اربط اسم Streamlabs من قسم ستريم لابس، والتنبيهات بتظهر برابط الأوفرلاي.", "Link your Streamlabs username in the Streamlabs section; alerts show in the overlay link.")}</p>
            <LinkRow props={props} ar={ar} />
          </section>
        </main>
      );
    case "pricing": {
      const plans = [
        { key: "free", ar: "المجانية", en: "Free", monthly: 0, yearly: 0, features: [L("كل المتراكبات والروابط", "All overlays & links"), L("معرض 172 أليرت", "172 alert templates"), L("شجرة الداعمين", "Supporters tree")] },
        { key: "pro", ar: "الاحترافية", en: "Pro", monthly: 5, yearly: 48, features: [L("كل المجانية", "Everything in Free"), L("أليرتات ملكية", "Royal alerts"), L("تحليلات متقدمة", "Advanced analytics")] },
        { key: "studio", ar: "الاستديو", en: "Studio", monthly: 12, yearly: 115, features: [L("كل الاحترافية", "Everything in Pro"), L("محرر أليرتات كامل", "Full alert editor"), L("دعم أولوية", "Priority support")] },
      ];
      return (
        <main className="card-in space-y-4 pt-1">
          <H title={L("الأسعار والباقات", "Pricing & plans")} sub={L("كل شي مجاني هلق أثناء الإطلاق — الأسعار للعرض فقط وبدون دفع فعلي.", "Everything is free during launch — prices are display-only, no payment yet.")} />
          <section className={card}>
            <Chips label={L("دورة الدفع", "Billing cycle")} value={pricing.cycle} onChange={(v) => setPricing({ cycle: v })}
              options={[{ key: "monthly", label: L("شهري", "Monthly") }, { key: "yearly", label: L("سنوي", "Yearly") }]} />
          </section>
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((p) => (
              <section key={p.key} className={`${card} ${p.key === "pro" ? "border-[#bfff3c]/50" : ""}`}>
                <p className="text-[18px] font-black text-white">{ar ? p.ar : p.en}</p>
                <p className="mt-2 text-[30px] font-black text-[#bfff3c]" dir="ltr">
                  ${pricing.cycle === "monthly" ? p.monthly : p.yearly}
                  <span className="text-[13px] font-bold text-[#9a9aa0]">/{pricing.cycle === "monthly" ? L("شهر", "mo") : L("سنة", "yr")}</span>
                </p>
                <ul className="mt-3 space-y-1.5 text-[14px] text-white/85">
                  {p.features.map((f) => <li key={f}>✓ {f}</li>)}
                </ul>
                <button type="button" onClick={() => setTestMsg(p.key)}
                  className="mt-4 h-11 w-full rounded-xl bg-[#bfff3c] text-[14.5px] font-black text-black">
                  {p.key === "free" ? L("خطتك الحالية", "Your current plan") : L("قريباً — مجاني هلق", "Coming soon — free now")}
                </button>
              </section>
            ))}
          </div>
          {testMsg && <p className="text-[13.5px] text-[#9a9aa0]">{L("الدفع ما تفعّل بعد، وكل الميزات مفتوحة مجاناً.", "Payment is not active yet, and every feature is open for free.")}</p>}
        </main>
      );
    }
    case "actionsExtra": {
      const rows: { key: keyof typeof triggers; label: string; icon: string }[] = [
        { key: "gift", label: L("عند الهدية", "On gift"), icon: "🎁" },
        { key: "follow", label: L("عند المتابعة", "On follow"), icon: "👤" },
        { key: "like", label: L("عند الإعجاب", "On like"), icon: "♥" },
        { key: "share", label: L("عند المشاركة", "On share"), icon: "↗" },
        { key: "comment", label: L("عند التعليق", "On comment"), icon: "💬" },
        { key: "join", label: L("عند الدخول", "On join"), icon: "🚪" },
        { key: "donate", label: L("عند التبرع", "On donation"), icon: "💸" },
      ];
      return (
        <section className={card}>
          <h2 className="mb-2 text-[17px] font-black text-white">{L("مشغلات الأحداث", "Event triggers")}</h2>
          {rows.map((r) => (
            <div key={r.key} className="flex items-center gap-3 border-b border-white/5 py-1 last:border-0">
              <span aria-hidden="true">{r.icon}</span>
              <div className="flex-1"><Toggle label={r.label} on={triggers[r.key]} onChange={(v) => setTriggers({ [r.key]: v })} /></div>
              <button type="button" aria-label={`${L("تجربة", "Test")} ${r.label}`}
                onClick={() => setTestMsg(`${r.icon} ${r.label} — Test User`)}
                className="shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-[12.5px] font-bold text-white hover:bg-white/20">{L("تجربة", "Test")}</button>
            </div>
          ))}
          {testMsg && <p className="tpl-pop mt-3 rounded-xl bg-[#bfff3c]/15 px-4 py-3 text-[14.5px] font-bold text-[#d8f34e]">{testMsg}</p>}
          <p className="mt-2 text-[13px] text-[#9a9aa0]">{L("المشغلات بتشتغل على أحداث TikTok الحقيقية بس يكتمل الربط الرسمي.", "Triggers fire on real TikTok events once official linking completes.")}</p>
        </section>
      );
    }
    case "ttsExtra":
      return (
        <section className={card}>
          <h2 className="mb-2 text-[17px] font-black text-white">{L("إعدادات القارئ المتقدمة", "Advanced reader settings")}</h2>
          <Chips label={L("الصوت", "Voice")} value={ttsX.voice} onChange={(v) => setTtsX({ voice: v })}
            options={[{ key: "default", label: L("الافتراضي", "Default") }, { key: "male", label: L("رجالي", "Male") }, { key: "female", label: L("نسائي", "Female") }]} />
          <Chips label={L("لغة القراءة", "Reading language")} value={ttsX.lang} onChange={(v) => setTtsX({ lang: v })}
            options={[{ key: "ar", label: "العربية" }, { key: "en", label: "English" }]} />
          <Slider label={L("شرط: حد أدنى عملات للقراءة", "Condition: minimum coins to read")} value={ttsX.minCoins} min={0} max={1000} onChange={(v) => setTtsX({ minCoins: v })} />
          <Toggle label={L("القراءة للمتابعين فقط", "Read followers only")} on={ttsX.onlyFollowers} onChange={(v) => setTtsX({ onlyFollowers: v })} />
          <TextIn label={L("كلمات محظورة (مفصولة بفاصلة)", "Blocked words (comma separated)")} value={ttsX.blocked} onChange={(v) => setTtsX({ blocked: v })} />
        </section>
      );
    default:
      return null;
  }
}

export const EXTRA_SECTIONS: { id: string; ar: string; en: string }[] = [
  { id: "creators", ar: "المبدعون", en: "Creators" },
  { id: "alertEditor", ar: "محرر الأليرتات", en: "Alert editor" },
  { id: "sceneSetup", ar: "رتّب بثك", en: "Arrange your stream" },
  { id: "royalAlerts", ar: "أليرتات ملكية", en: "Royal alerts" },
  { id: "linkCollector", ar: "شاشة جمع الروابط", en: "Link collector" },
  { id: "ramadan", ar: "رمضان والأذكار", en: "Ramadan & adhkar" },
  { id: "giftGallery", ar: "معرض الهدايا", en: "Gift gallery" },
  { id: "supporterRanking", ar: "تصنيف الداعمين", en: "Supporter ranking" },
  { id: "leaderboards", ar: "لوحات الصدارة", en: "Leaderboards" },
  { id: "latestInteractions", ar: "آخر التفاعلات", en: "Latest interactions" },
  { id: "analytics", ar: "تحليلات البث", en: "Stream analytics" },
  { id: "streamRoom", ar: "غرفة إدارة البث", en: "Stream room" },
  { id: "challenges", ar: "تحديات البث", en: "Stream challenges" },
  { id: "musicPlayer", ar: "مشغل الموسيقى", en: "Music player" },
  { id: "chatBot", ar: "بوت شات", en: "Chat bot" },
  { id: "commentsScreen", ar: "شاشة التعليقات", en: "Comments screen" },
  { id: "donationAlerts", ar: "تنبيهات التبرعات", en: "Donation alerts" },
  { id: "pricing", ar: "الأسعار والباقات", en: "Pricing" },
];
