import logoImg from "./assets/logo";

type Lang = "ar" | "en";
type Session = { name: string; email: string; token: string };

// Clean slate (owner request 2027-01-01): all old sections were deleted.
// Only login/account remain, with a simple empty home ready for a new design.
export function Dashboard({
  session,
  lang,
  onSwitchLang,
  onLogout,
  onSupport,
}: {
  session: Session;
  lang: Lang;
  onSwitchLang: () => void;
  onLogout: () => void;
  onSupport?: () => void;
}) {
  const ar = lang === "ar";
  return (
    <div dir={ar ? "rtl" : "ltr"} className="min-h-dvh bg-[#0b0b0d] text-[#f5f5f4]">
      <header className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2 px-4 py-4">
        <img src={logoImg} alt="Tik Fynum" className="h-11 w-11 rounded-full object-cover" />
        <p className="hidden text-[18px] font-black tracking-tight min-[420px]:block" dir="ltr">Tik Fynum</p>
        <div className="ms-auto flex items-center gap-2">
          <button type="button" onClick={onSwitchLang}
            className="h-10 rounded-full border border-white/15 px-4 text-[13px] font-bold transition hover:bg-white/10">
            {ar ? "English" : "العربية"}
          </button>
          <button type="button" onClick={() => onSupport?.()}
            className="h-10 rounded-full border border-white/15 px-4 text-[13px] font-bold transition hover:bg-white/10">
            {ar ? "الدعم" : "Support"}
          </button>
          <button type="button" onClick={onLogout}
            className="h-10 rounded-full bg-[#b91c3c] px-4 text-[13px] font-bold text-white transition hover:brightness-110">
            {ar ? "خروج" : "Log out"}
          </button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-10 pt-2">
        <section className="relative overflow-hidden rounded-[28px] border border-[#bfff3c]/30 p-6 sm:p-8"
          style={{ background: "radial-gradient(120% 160% at 85% 0%, #1d3a08 0%, #0b0f06 55%, #07070c 100%)" }}
          aria-label={ar ? "مساحة بثك" : "Your stream space"}>
          <p className="text-[12px] font-bold tracking-wide text-[#bfff3c]">
            Tik Fynum · {ar ? "استوديو صانع المحتوى" : "Creator studio"}
          </p>
          <h1 className="mt-2 text-[38px] font-black leading-tight sm:text-[48px]">
            {ar ? "مساحة بثك" : "Your stream space"}
          </h1>
          <p className="mt-2 max-w-[480px] text-[15px] leading-relaxed text-[#c9c9cd]">
            {ar ? "أهلاً فيك. عم نجهّز تصميم جديد كلياً — قريباً." : "Welcome. We're preparing a brand-new design — coming soon."}
          </p>
          <img src={logoImg} alt="" aria-hidden="true"
            className="mt-6 h-28 w-28 rounded-full border-2 border-[#bfff3c]/60 object-cover shadow-[0_0_36px_rgba(191,255,60,.35)]" />
        </section>
        <section className="rounded-[24px] border border-white/10 bg-white/[0.03] p-6"
          aria-label={ar ? "الحساب" : "Account"}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[17px] font-semibold">{ar ? "الحساب" : "Account"}</h2>
            <span className="rounded-full bg-[#bfff3c]/12 px-3 py-1 text-[12px] font-bold text-[#bfff3c]">
              {ar ? "الخطة المجانية" : "Free plan"}
            </span>
          </div>
          <div className="mt-4 flex items-center gap-3.5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#bfff3c]/15 text-[22px] font-black text-[#bfff3c]">
              {session.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[18px] font-bold">{session.name}</p>
              <p className="truncate text-[13px] text-[#9a9aa0]" dir="ltr">{session.email}</p>
            </div>
          </div>
          <button type="button" onClick={onLogout}
            className="mt-5 h-11 rounded-xl px-5 text-[14px] font-semibold text-red-400 transition hover:bg-red-500/10">
            {ar ? "تسجيل الخروج" : "Sign out"}
          </button>
        </section>
        <p className="pt-2 text-center text-[12px] text-[#8a8a90]" dir="ltr">© 2027 Tik Fynum</p>
      </main>
    </div>
  );
}
