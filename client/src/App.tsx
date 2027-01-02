import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import loginBg from "./assets/login-bg";
import logoImg from "./assets/logo";
import { Dashboard, OverlayPage } from "./Dashboard";

const FIELDS: any = new Proxy({}, { get: () => new Proxy({}, { get: () => ({}) }) });

type Lang = "ar" | "en";
type Mode = "login" | "signup" | "forgot";
type Session = { name: string; email: string; token: string };

const STRINGS = {
  ar: {
    brand: "Tik Fynum",
    loginTitle: "تسجيل الدخول",
    loginSub: "مرحباً بعودتك إلى Tik Fynum",
    signupTitle: "إنشاء حساب جديد",
    signupSub: "ابدأ رحلتك مع Tik Fynum",
    forgotTitle: "استعادة كلمة المرور",
    forgotSub: "بتعرف كلمة مرورك الحالية؟ غيّرها هون. نسيتها تماماً؟ تواصل معنا من زر الدعم تحت.",
    name: "الاسم",
    namePlaceholder: "اسمك أو اسم قناتك",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    newPassword: "كلمة المرور الجديدة",
    currentPassword: "كلمة المرور الحالية",
    forgotLink: "نسيت كلمة المرور؟",
    continue: "المتابعة",
    createAccount: "إنشاء الحساب",
    resetPassword: "تعيين كلمة المرور",
    or: "أو",
    google: "المتابعة عبر Google",
    googleSetupLink: "ربط Google",
    googleSetupTitle: "ربط الدخول عبر Google",
    googleSetupIntro: "عم نجهّز الربط من جهتنا، وما عليك تنسخ شي: افتح الموقع بس. إذا احتجنا منك خطوة، منقلك ياها بالمحادثة. والخطوات تحت احتياط إذا حبيت تسويها بنفسك.",
    googleStep1: "افتح console.cloud.google.com وسجّل دخولك، وأنشئ مشروعاً جديداً (أو اختر مشروعك).",
    googleStep2: "من القائمة: APIs & Services ثم Credentials ثم Create credentials ثم OAuth client ID، واختر Web application.",
    googleStep3: "في Authorized JavaScript origins الصق النطاق الجاهز تحت، ثم اضغط Create وانسخ الـ Client ID اللي بيطلعلك والصقه هون.",
    googleOriginLabel: "النطاق اللي تلصقه في Google:",
    googleCopy: "نسخ",
    googleCopied: "اننسخ ✓",
    googleOriginNote: "إذا نشرت الموقع على دومينك الخاص بعدين، أضف دومينك كمان بنفس المكان.",
    googleClientId: "Client ID",
    googleClientIdPlaceholder: "xxxx.apps.googleusercontent.com",
    googleSave: "حفظ الربط",
    googleSaved: "تم حفظ الربط. جرّب زر Google هلق.",
    googleInvalidId: "هاد مو Client ID صحيح. لازم ينتهي بـ apps.googleusercontent.com",
    googleNotOwner: "حفظ الربط متاح لصاحب الموقع بس.",
    googleFailed: "ما زبط الدخول عبر Google. جرّب مرة تانية، وإذا تكرر ابعتلنا نص هالرسالة.",
    googleLoadFailed: "دخول Google ما بيتحمّل داخل التطبيق. افتح الموقع الحي واضغط زر Google واختار إيميلك:",
    googleLoadFailedPlain: "ما قدرنا نحمّل زر Google. جرّب مرة تانية، أو ادخل بالبريد وكلمة المرور.",
    googlePopupClosed: "انسكرت نافذة Google قبل ما يكتمل الدخول. اضغط الزر واختار حسابك مرة تانية.",
    googleVerifyFailed: "وصلنا رد Google بس ما قدرنا نتحقق منه هلق. جرّب مرة تانية بعد شوي.",
    googleLoading: "عم نجهّز Google…",
    noAccount: "ليس لديك حساب؟",
    createNew: "أنشئ حساباً جديداً",
    haveAccount: "لديك حساب بالفعل؟",
    backToLogin: "تسجيل الدخول",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    support: "الدعم",
    supportGreeting: "مرحباً! كيف فينا نساعدك اليوم؟",
    supportReply: "وصلتنا رسالتك، شكراً إلك. رح نرد عليك بأقرب وقت.",
    supportPlaceholder: "اكتب رسالتك…",
    send: "إرسال",
    close: "إغلاق",
    switchLang: "English",
    welcome: "مرحباً",
    welcomeText: "حسابك جاهز. لوحة تحكم أدوات البث هي خطوتنا التالية في المشروع.",
    logout: "تسجيل الخروج",
    errEmail: "أدخل بريداً إلكترونياً صحيحاً.",
    errPasswordShort: "كلمة المرور لازم تكون 6 أحرف على الأقل.",
    errName: "أدخل اسمك.",
    errEmailTaken: "هاد البريد مسجّل من قبل. جرّب تسجيل الدخول.",
    errNotFound: "ما لقينا حساب بهاد البريد. أنشئ حساباً جديداً أولاً.",
    errWrongPassword: "كلمة المرور غير صحيحة. حاول مرة تانية.",
    errFailed: "صار خطأ. حاول مرة تانية.",
    resetDone: "تم تعيين كلمة المرور الجديدة، أهلاً فيك!",
    working: "لحظة…",
  },
  en: {
    brand: "Tik Fynum",
    loginTitle: "Sign in",
    loginSub: "Welcome back to Tik Fynum",
    signupTitle: "Create a new account",
    signupSub: "Start your journey with Tik Fynum",
    forgotTitle: "Reset your password",
    forgotSub: "Know your current password? Change it here. Completely forgot it? Reach us via the support button below.",
    name: "Name",
    namePlaceholder: "Your name or channel name",
    email: "Email",
    password: "Password",
    newPassword: "New password",
    currentPassword: "Current password",
    forgotLink: "Forgot password?",
    continue: "Continue",
    createAccount: "Create account",
    resetPassword: "Set new password",
    or: "or",
    google: "Continue with Google",
    googleSetupLink: "Connect Google",
    googleSetupTitle: "Connect Google sign-in",
    googleSetupIntro: "We're preparing the connection from our side — nothing for you to copy, just open the site. If we need a step from you, we'll tell you in the chat. The steps below are a fallback if you'd rather do it yourself.",
    googleStep1: "Open console.cloud.google.com, sign in, and create a new project (or pick yours).",
    googleStep2: "From the menu: APIs & Services, then Credentials, then Create credentials, then OAuth client ID, and choose Web application.",
    googleStep3: "Under Authorized JavaScript origins paste the ready-made origin below, press Create, then copy the Client ID it shows you and paste it here.",
    googleOriginLabel: "Origin to paste into Google:",
    googleCopy: "Copy",
    googleCopied: "Copied ✓",
    googleOriginNote: "If you later publish the site on your own domain, add that domain in the same place too.",
    googleClientId: "Client ID",
    googleClientIdPlaceholder: "xxxx.apps.googleusercontent.com",
    googleSave: "Save connection",
    googleSaved: "Connection saved. Try the Google button now.",
    googleInvalidId: "That isn't a valid Client ID. It must end with apps.googleusercontent.com",
    googleNotOwner: "Only the site owner can save the connection.",
    googleFailed: "Google sign-in didn't go through. Try again, and if it repeats send us this message exactly.",
    googleLoadFailed: "Google sign-in can't load inside the app. Open the live site, tap the Google button and pick your email:",
    googleLoadFailedPlain: "We couldn't load the Google button. Try again, or sign in with email and password.",
    googlePopupClosed: "The Google window closed before sign-in finished. Tap the button and pick your account again.",
    googleVerifyFailed: "Google answered but we couldn't verify it just now. Try again in a moment.",
    googleLoading: "Preparing Google…",
    noAccount: "Don't have an account?",
    createNew: "Create a new account",
    haveAccount: "Already have an account?",
    backToLogin: "Sign in",
    showPassword: "Show password",
    hidePassword: "Hide password",
    support: "Support",
    supportGreeting: "Hi! How can we help you today?",
    supportReply: "Got your message, thanks. We'll reply as soon as we can.",
    supportPlaceholder: "Write your message…",
    send: "Send",
    close: "Close",
    switchLang: "العربية",
    welcome: "Welcome",
    welcomeText: "Your account is ready. The stream-tools dashboard is our next step in the project.",
    logout: "Sign out",
    errEmail: "Enter a valid email address.",
    errPasswordShort: "Password must be at least 6 characters.",
    errName: "Enter your name.",
    errEmailTaken: "This email is already registered. Try signing in.",
    errNotFound: "No account found with this email. Create one first.",
    errWrongPassword: "Incorrect password. Try again.",
    errFailed: "Something went wrong. Try again.",
    resetDone: "Your new password is set — welcome in!",
    working: "One moment…",
  },
} as const;

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem("stream-tools-session");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    return parsed.name && parsed.email && parsed.token ? parsed : null;
  } catch {
    return null;
  }
}

type SavedProfile = { name: string; email: string };
function loadProfiles(): SavedProfile[] {
  try {
    const raw = localStorage.getItem("stream-tools-profiles");
    const parsed = raw ? (JSON.parse(raw) as SavedProfile[]) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => x && x.name && x.email).slice(0, 5) : [];
  } catch {
    return [];
  }
}
function saveProfile(profile: SavedProfile) {
  try {
    const rest = loadProfiles().filter((x) => x.email !== profile.email);
    localStorage.setItem("stream-tools-profiles", JSON.stringify([profile, ...rest].slice(0, 5)));
  } catch { /* storage unavailable */ }
}

/* ---------- small inline icons ---------- */
function Icon({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
const MailIcon = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </Icon>
);
const LockIcon = () => (
  <Icon>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Icon>
);
const UserIcon = () => (
  <Icon>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
  </Icon>
);
const EyeIcon = ({ off = false }: { off?: boolean }) => (
  <Icon>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="m3 3 18 18" />}
  </Icon>
);
const GlobeIcon = () => (
  <Icon className="h-4 w-4">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
  </Icon>
);
const ChatIcon = () => (
  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4V5a2 2 0 0 1 2-2Z" />
  </svg>
);
const XIcon = () => (
  <Icon className="h-5 w-5">
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);
const SendIcon = () => (
  <Icon className="h-5 w-5">
    <path d="M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z" />
  </Icon>
);

function LogoMark() {
  return <img src={logoImg} alt="Tik Fynum" className="h-[84px] w-[84px] rounded-full object-cover shadow-[0_18px_44px_rgba(0,0,0,.6)] sm:h-24 sm:w-24" />;
}

function GoogleG() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9Z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7Z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44Z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9Z" />
    </svg>
  );
}

/* ---------- Google Identity Services ---------- */
type GoogleTokenResponse = { access_token?: string; error?: string };
type GoogleOAuth2Api = {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    prompt?: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: { type?: string }) => void;
  }) => { requestAccessToken: (options?: { prompt?: string }) => void };
};

declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth2Api } };
  }
}

let gisPromise: Promise<GoogleOAuth2Api> | null = null;
function loadGoogleIdentity(): Promise<GoogleOAuth2Api> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  gisPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () =>
      window.google?.accounts?.oauth2
        ? resolve(window.google.accounts.oauth2)
        : reject(new Error("gis_load"));
    script.onerror = () => {
      // Let the next tap retry instead of caching a dead promise forever.
      gisPromise = null;
      script.remove();
      reject(new Error("gis_load"));
    };
    document.head.appendChild(script);
  });
  return gisPromise;
}

export function App() {
  const m = window.location.hash.match(/^#overlay=([A-Za-z0-9_-]+)(?:&tool=([a-z-]+))?$/);
  if (m?.[1]) return <OverlayPage token={m[1]} tool={m[2] ?? "leaderboards"} />;
  return <MainApp />;
}

function MainApp() {
  const [lang, setLang] = useState<Lang>(() =>
    localStorage.getItem("stream-tools-lang") === "en" ? "en" : "ar",
  );
  const [mode, setMode] = useState<Mode>("login");
  const [welcome, setWelcome] = useState(true);
  const [profiles, setProfiles] = useState<SavedProfile[]>(loadProfiles);
  const [welcomeEmail, setWelcomeEmail] = useState("");
  const [session, setSession] = useState<Session | null>(loadSession);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [supportOpen, setSupportOpen] = useState(false);
  const [googleSetupOpen, setGoogleSetupOpen] = useState(false);
  const [clientIdDraft, setClientIdDraft] = useState("");
  const [googleLoadFailed, setGoogleLoadFailed] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [originCopied, setOriginCopied] = useState(false);
  const siteOrigin = window.location.origin;
  const queryClient = useQueryClient();

  const googleConfig = useQuery({
    queryKey: ["google-config"],
    queryFn: () => api.getGoogleConfig({}),
  });
  const googleClientId = googleConfig.data?.clientId ?? null;

  const t = STRINGS[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";
  // Google's callback is registered once and outlives renders; read the
  // current language's strings through a ref so errors stay localized.
  const stringsRef = useRef(t);
  stringsRef.current = t;

  useEffect(() => {
    localStorage.setItem("stream-tools-lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    // Report the exact origin Google must authorize, so setup needs no
    // copying from the owner. The server ignores non-owners and repeats.
    api.reportSiteOrigin({ origin: window.location.origin }).catch(() => {});
  }, []);

  const auth = useMutation({
    mutationFn: async () => {
      if (mode === "signup") return api.signup({ name: name.trim(), email: email.trim(), password });
      if (mode === "forgot")
        return api.changePassword({ email: email.trim(), currentPassword, newPassword: password });
      return api.login({ email: email.trim(), password });
    },
    onSuccess: (res) => {
      if (!res.ok || !res.account || !res.sessionToken) {
        setError(
          res.error === "email_taken"
            ? t.errEmailTaken
            : res.error === "not_found"
              ? t.errNotFound
              : res.error === "wrong_password"
                ? t.errWrongPassword
                : t.errFailed,
        );
        return;
      }
      const next = { name: res.account.name, email: res.account.email, token: res.sessionToken };
      localStorage.setItem("stream-tools-session", JSON.stringify(next));
      saveProfile({ name: next.name, email: next.email });
      setProfiles(loadProfiles());
      setSession(next);
      setError("");
      setNotice(mode === "forgot" ? t.resetDone : "");
      setPassword("");
      setCurrentPassword("");
    },
    onError: () => setError(t.errFailed),
  });

  const googleSignIn = useMutation({
    mutationFn: (accessToken: string) => api.googleAccessTokenSignIn({ accessToken }),
    onSuccess: (res) => {
      if (!res.ok || !res.account || !res.sessionToken) {
        const s = stringsRef.current;
        // Keep the server's reason code visible: it is the one thing that
        // tells us exactly which check failed if this ever repeats.
        const base = res.error?.startsWith("verify_unavailable")
          ? s.googleVerifyFailed
          : s.googleFailed;
        setGoogleError(res.error ? `${base} (${res.error})` : base);
        return;
      }
      const next = { name: res.account.name, email: res.account.email, token: res.sessionToken };
      localStorage.setItem("stream-tools-session", JSON.stringify(next));
      saveProfile({ name: next.name, email: next.email });
      setProfiles(loadProfiles());
      setSession(next);
      setError("");
      setGoogleError("");
      setNotice("");
    },
    onError: () => setGoogleError(stringsRef.current.googleVerifyFailed),
  });

  const saveGoogleClientId = useMutation({
    mutationFn: () => api.setGoogleClientId({ clientId: clientIdDraft.trim() }),
    onSuccess: (res) => {
      if (!res.ok) {
        setGoogleError(res.error === "not_owner" ? t.googleNotOwner : t.googleInvalidId);
        return;
      }
      setError("");
      setNotice(t.googleSaved);
      setGoogleSetupOpen(false);
      setClientIdDraft("");
      void queryClient.invalidateQueries({ queryKey: ["google-config"] });
    },
    onError: () => setGoogleError(t.googleInvalidId),
  });

  // Custom Google button (world-class apps style): our own full-width
  // button opens Google's account picker through the GIS OAuth2 token
  // client with prompt=select_account, so the person always chooses the
  // email. The server verifies the access token was issued for this
  // app's client ID and reads the verified profile before signing in.
  const [googleOpening, setGoogleOpening] = useState(false);

  // Preload Google's script so the tap opens the picker instantly; if it
  // cannot load here (the app's embedded frame blocks it), show the hint
  // to use the live site instead.
  useEffect(() => {
    if (!googleClientId || session) return;
    let cancelled = false;
    loadGoogleIdentity()
      .then(() => {
        if (!cancelled) setGoogleLoadFailed(false);
      })
      .catch(() => {
        if (cancelled) return;
        setGoogleLoadFailed(true);
        setGoogleError(stringsRef.current.googleLoadFailed);
      });
    return () => {
      cancelled = true;
    };
  }, [googleClientId, session]);

  async function onGoogleClick() {
    setError("");
    setNotice("");
    if (!googleClientId) {
      setGoogleError("");
      setGoogleSetupOpen(true);
      return;
    }
    setGoogleError("");
    setGoogleOpening(true);
    try {
      const oauth2 = await loadGoogleIdentity();
      const client = oauth2.initTokenClient({
        client_id: googleClientId,
        scope: "openid email profile",
        prompt: "select_account",
        callback: (response) => {
          setGoogleOpening(false);
          if (response.access_token) {
            googleSignIn.mutate(response.access_token);
          } else {
            setGoogleError(stringsRef.current.googlePopupClosed);
          }
        },
        error_callback: () => {
          setGoogleOpening(false);
          setGoogleError(stringsRef.current.googlePopupClosed);
        },
      });
      client.requestAccessToken({ prompt: "select_account" });
    } catch {
      setGoogleOpening(false);
      setGoogleLoadFailed(true);
      setGoogleError(stringsRef.current.googleLoadFailed);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
    setShowPassword(false);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (mode === "signup" && !name.trim()) return setError(t.errName);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(t.errEmail);
    if (mode !== "login" && password.length < 6) return setError(t.errPasswordShort);
    if (mode === "login" && !password) return setError(t.errPasswordShort);
    auth.mutate();
  }

  function logout() {
    localStorage.removeItem("stream-tools-session");
    setSession(null);
    setMode("login");
    setWelcome(true);
    setProfiles(loadProfiles());
    setNotice("");
  }

  const title = mode === "login" ? t.loginTitle : mode === "signup" ? t.signupTitle : t.forgotTitle;
  const subtitle = mode === "login" ? t.loginSub : mode === "signup" ? t.signupSub : t.forgotSub;
  const submitLabel =
    mode === "login" ? t.continue : mode === "signup" ? t.createAccount : t.resetPassword;

  const inputClass =
    "tf-login-input h-14 w-full rounded-2xl border border-white/15 bg-white/[0.045] ps-12 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08),inset_0_-12px_22px_rgba(0,0,0,.35)] placeholder:font-medium placeholder:text-zinc-500 outline-none";

  if (session) {
    return (
      <>
        <Dashboard
          session={session}
          lang={lang}
          onSwitchLang={() => setLang(lang === "ar" ? "en" : "ar")}
          onLogout={logout}
          onSupport={() => setSupportOpen(true)}
        />
        <SupportChat
          open={supportOpen}
          onToggle={() => setSupportOpen(!supportOpen)}
          lang={lang}
          email={session.email}
        />
      </>
    );
  }

  if (welcome) {
    const posters: [string, string, number, string][] = [
      ["أوفرلايز", "Overlays", 199, "M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9 20h6M12 16v4"],
      ["تنبيهات الهدايا", "Gift alerts", 330, "M3 8h18v4H3zM5 12v8h14v-8M12 8v12M12 8s-4.5.2-4.5-2.3C7.5 3.4 12 3.6 12 8Zm0 0s4.5.2 4.5-2.3C16.5 3.4 12 3.6 12 8Z"],
      ["أهداف البث", "Stream goals", 160, "M4 19 10 12l4 3 6-8M15 7h5v5"],
      ["قوائم الأوائل", "Leaderboards", 43, "m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.2-5.6 3.2 1.3-6.2L3 9.5l6.3-.7L12 3Z"],
      ["معلّق ذكي", "AI commentator", 262, "M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"],
      ["شجرة الداعمين", "Supporter tree", 130, "M12 22v-7M12 15c-4 0-7-3-7-7 4 0 7 3 7 7Zm0 0c4 0 7-3 7-7-4 0-7 3-7 7Z"],
      ["قلوب متطايرة", "Flying hearts", 350, "M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7Z"],
      ["صفحة بايو", "Bio page", 285, "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7L12.5 18.5"],
      ["تحديات", "Challenges", 18, "M13 2 4 14h6l-1 8 9-12h-6z"],
      ["موسيقى البث", "Stream music", 215, "M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"],
    ];
    const posterRow = (list: typeof posters, rev: boolean) => (
      <div className="overflow-hidden" aria-hidden="true">
        <div className={`tf-marquee ${rev ? "tf-marquee-rev" : ""}`}>
          {[...list, ...list].map(([arLabel, enLabel, hue, path], i) => (
            <div key={i} className="tf-poster" style={{ ["--h" as string]: hue }}>
              <span className="absolute inset-x-0 top-7 z-10 flex justify-center text-white drop-shadow-[0_6px_18px_rgba(0,0,0,.6)]">
                <svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
              </span>
              <span className="absolute inset-x-2 bottom-3 z-10 text-center text-[13.5px] font-black leading-tight text-white">
                {lang === "ar" ? arLabel : enLabel}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
    return (
      <div dir="ltr" className="relative min-h-dvh overflow-hidden bg-[#05030f] text-white">
        <img src={loginBg} alt="" className="tf-login-bg absolute inset-0 h-full w-full object-cover object-[78%_center] opacity-55 lg:object-center" />
        <div className="tf-login-aurora absolute inset-0" aria-hidden="true" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(5,3,15,.72),rgba(5,3,15,.25)_38%,rgba(5,3,15,.88)_78%,#05030f)]" aria-hidden="true" />

        <div className="absolute right-4 top-4 z-20 pt-safe sm:right-6 sm:top-5">
          <button type="button" onClick={() => setLang(lang === "ar" ? "en" : "ar")} aria-label={t.switchLang}
            className="flex items-center gap-2 rounded-full border border-violet-300/40 bg-violet-950/40 px-4 py-2 text-sm font-bold text-white shadow-[0_10px_30px_rgba(0,0,0,.5),0_0_22px_rgba(124,58,237,.35),inset_0_1px_0_rgba(255,255,255,.2)] backdrop-blur-md transition hover:bg-violet-900/50">
            {t.switchLang}
            <GlobeIcon />
          </button>
        </div>

        <main dir={dir} className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[860px] flex-col items-center px-4 pb-32 pt-14 sm:pt-16">
          <span className="tf-logo-ring inline-flex rounded-full">
            <LogoMark />
          </span>
          <p className="tf-name mt-4 text-[30px] font-black leading-none tracking-tight sm:text-[36px]" dir="ltr">Tik Fynum</p>

          <div className="mt-8 w-[110%] max-w-none -rotate-3 space-y-3.5 opacity-95 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]" aria-hidden="true">
            {posterRow(posters.slice(0, 5), false)}
            {posterRow(posters.slice(5), true)}
          </div>

          <h1 className="tf-welcome-title mt-10 text-center text-[34px] font-black leading-[1.25] sm:text-[52px]">
            {lang === "ar" ? "بثّك يستاهل يكون أسطوري" : "Your stream deserves to be legendary"}
          </h1>
          <p className="mt-3 max-w-[520px] text-center text-[15.5px] font-medium leading-relaxed text-zinc-300 sm:text-[17px]">
            {lang === "ar"
              ? "أوفرلايز وتنبيهات وأهداف وقوائم أوائل لتيك توك وكيك — كل شي مجاني، جاهز خلال دقائق."
              : "Overlays, alerts, goals and leaderboards for TikTok & Kick — everything free, ready in minutes."}
          </p>

          {profiles.length > 0 && (
            <div className="mt-9 w-full">
              <p className="text-center text-[17px] font-black text-zinc-100">
                {lang === "ar" ? "مين عم يبث اليوم؟" : "Who's streaming today?"}
              </p>
              <div className="mt-4 flex flex-wrap items-start justify-center gap-4">
                {profiles.map((profile, i) => (
                  <button key={profile.email} type="button"
                    aria-label={lang === "ar" ? `الدخول بحساب ${profile.name}` : `Sign in as ${profile.name}`}
                    onClick={() => { setEmail(profile.email); setMode("login"); setWelcome(false); }}
                    className="tf-profile-tile flex w-[86px] flex-col items-center gap-2">
                    <span className="flex h-[74px] w-[74px] items-center justify-center rounded-[20px] text-[30px] font-black text-white shadow-[0_18px_42px_rgba(0,0,0,.6),inset_0_1px_0_rgba(255,255,255,.4)] ring-2 ring-white/25"
                      style={{ background: `linear-gradient(145deg, hsl(${[262, 199, 330, 160, 43][i % 5] ?? 262} 85% 52%), hsl(${([262, 199, 330, 160, 43][i % 5] ?? 262) + 45} 85% 32%))` }}
                      aria-hidden="true">
                      {profile.name.trim().charAt(0).toUpperCase() || "T"}
                    </span>
                    <span className="w-full truncate text-center text-[13px] font-bold text-zinc-200">{profile.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form className="mt-9 flex w-full max-w-[560px] flex-col gap-3 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              setEmail(welcomeEmail.trim());
              setMode("signup");
              setWelcome(false);
            }}>
            <label className="sr-only" htmlFor="welcome-email">{t.email}</label>
            <input {...FIELDS.signup.email} id="welcome-email" type="email" autoComplete="email" aria-label={t.email}
              placeholder={lang === "ar" ? "بريدك الإلكتروني" : "Your email address"}
              value={welcomeEmail} onChange={(e) => setWelcomeEmail(e.target.value)}
              className="tf-login-input h-14 min-w-0 flex-1 rounded-2xl border border-white/25 bg-black/55 px-5 text-[15.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.12)] placeholder:font-medium placeholder:text-zinc-400 outline-none backdrop-blur-md"
              style={{ unicodeBidi: "plaintext" }} />
            <button type="submit"
              className="tf-btn tf-login-submit flex h-14 shrink-0 items-center justify-center gap-2 rounded-2xl px-8 text-[16.5px] font-black text-white active:scale-[0.99]">
              {lang === "ar" ? "ابدأ الآن" : "Get started"}
              <span aria-hidden="true">{lang === "ar" ? "‹" : "›"}</span>
            </button>
          </form>

          <button type="button" onClick={() => { setMode("login"); setWelcome(false); }}
            className="mt-5 rounded-full border border-white/30 bg-white/[0.06] px-8 py-3 text-[15px] font-black text-white shadow-[0_14px_36px_rgba(0,0,0,.5),inset_0_1px_0_rgba(255,255,255,.2)] backdrop-blur-md transition hover:bg-white/[0.12] active:scale-[0.99]">
            {t.loginTitle}
          </button>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2" aria-hidden="true">
            {(lang === "ar"
              ? ["أوفرلايز أسطورية", "تنبيهات فورية", "مجاني بالكامل"]
              : ["Legendary overlays", "Instant alerts", "100% free"]
            ).map((chip) => (
              <span key={chip} className="rounded-full border border-violet-300/25 bg-violet-400/10 px-3 py-1.5 text-[12px] font-bold text-violet-200 shadow-[inset_0_1px_0_rgba(255,255,255,.14)]">
                {chip}
              </span>
            ))}
          </div>
        </main>

        <SupportChat open={supportOpen} onToggle={() => setSupportOpen(!supportOpen)} lang={lang} email={email} />
      </div>
    );
  }

  return (
    <div dir="ltr" className="relative min-h-dvh overflow-hidden bg-[#0a0618] text-white">
      <img
        src={loginBg}
        alt=""
        className="tf-login-bg absolute inset-0 h-full w-full object-cover object-[78%_center] lg:object-center"
      />
      <div className="tf-login-aurora absolute inset-0" aria-hidden="true" />
      <div className="absolute inset-0 bg-[radial-gradient(90%_75%_at_50%_42%,transparent_40%,rgba(2,0,12,.72)_100%)]" aria-hidden="true" />
      <div className="absolute inset-0" aria-hidden="true">
        <svg className="tf-float left-[7%] top-[14%] text-pink-400" style={{ animationDelay: "0s" }} width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.7-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4c.9-1.3 2.3-2.4 4.3-2.4 3.4 0 5.3 3.6 3.7 6.7C19.5 16.3 12 21 12 21Z" transform="scale(.92) translate(1 0)" /></svg>
        <svg className="tf-float right-[9%] top-[20%] text-amber-300" style={{ animationDelay: "1.4s" }} width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v8h14v-8M12 8v12M12 8s-4.5.2-4.5-2.3C7.5 3.4 12 3.6 12 8Zm0 0s4.5.2 4.5-2.3C16.5 3.4 12 3.6 12 8Z" /></svg>
        <svg className="tf-float left-[12%] bottom-[18%] text-sky-300" style={{ animationDelay: "2.6s" }} width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2Z" /></svg>
        <svg className="tf-float right-[14%] bottom-[26%] text-violet-300" style={{ animationDelay: ".8s" }} width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.4 2.2 1.8 3.6 4.1 3.8v3c-1.6 0-3-.5-4.1-1.3v6.3c0 3.4-2.4 5.7-5.6 5.7A5.5 5.5 0 0 1 5.4 15c0-3.2 2.6-5.6 6-5.4v3.1c-1.6-.3-2.9.8-2.9 2.3 0 1.4 1.1 2.4 2.5 2.4 1.5 0 2.6-1.1 2.6-2.8V3h3z" /></svg>
        <svg className="tf-float left-[46%] top-[7%] text-emerald-300" style={{ animationDelay: "3.4s" }} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z" /></svg>
      </div>

      {/* language pill — physical top-right, as in the reference */}
      <div className="absolute right-4 top-4 z-20 pt-safe sm:right-6 sm:top-5">
        <button
          type="button"
          onClick={() => setLang(lang === "ar" ? "en" : "ar")}
          aria-label={t.switchLang}
          className="flex items-center gap-2 rounded-full border border-violet-300/40 bg-violet-950/40 px-4 py-2 text-sm font-bold text-white shadow-[0_10px_30px_rgba(0,0,0,.5),0_0_22px_rgba(124,58,237,.35),inset_0_1px_0_rgba(255,255,255,.2)] backdrop-blur-md transition hover:bg-violet-900/50"
        >
          {t.switchLang}
          <GlobeIcon />
        </button>
      </div>

      {/* card column — physical left on desktop, centered on phone */}
      <main className="relative z-10 flex min-h-dvh justify-center px-4 pb-40 pt-12 sm:py-16 lg:justify-start lg:px-0 lg:ps-[9%]">
        <section
          dir={dir}
          className="card-in tf-login-card my-auto w-full max-w-[440px] rounded-[28px] border border-white/10 bg-[linear-gradient(160deg,rgba(24,16,48,.88),rgba(8,8,18,.92)_55%,rgba(10,20,44,.88))] px-6 py-6 shadow-[0_40px_110px_rgba(0,0,0,.75),inset_0_1px_0_rgba(255,255,255,.14)] backdrop-blur-xl sm:px-9 sm:py-10"
        >
          <>
              <div className="text-center">
                <div className="flex justify-center pt-1">
                  <span className="tf-logo-ring inline-flex rounded-full">
                    <LogoMark />
                  </span>
                </div>
                <p className="tf-name mt-4 text-[23px] font-black leading-none tracking-tight" dir="ltr">Tik Fynum</p>
                <h1 className="mt-2.5 text-[24px] font-black leading-snug sm:text-[27px]">{title}</h1>
                <p className="mx-auto mt-1.5 max-w-[320px] text-[14.5px] font-medium leading-relaxed text-zinc-400">{subtitle}</p>
              </div>

              <form onSubmit={onSubmit} noValidate className="mt-5 space-y-3.5 sm:mt-8 sm:space-y-5">
                {mode === "signup" && (
                  <div>
                    <label htmlFor="name" className="mb-2 block text-sm font-bold text-zinc-100">
                      {t.name}
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-violet-300 drop-shadow-[0_0_8px_rgba(167,139,250,.8)]">
                        <UserIcon />
                      </span>
                      <input
                        {...FIELDS.signup.name}
                        id="name"
                        type="text"
                        autoComplete="name"
                        aria-label={t.name}
                        placeholder={t.namePlaceholder}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="mb-2 block text-sm font-bold text-zinc-100">
                    {t.email}
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-violet-300 drop-shadow-[0_0_8px_rgba(167,139,250,.8)]">
                      <MailIcon />
                    </span>
                    <input
                      {...FIELDS.login.email}
                      id="email"
                      type="email"
                      autoComplete="email"
                      aria-label={t.email}
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                      style={{ unicodeBidi: "plaintext" }}
                    />
                  </div>
                </div>

                {mode === "forgot" && (
                  <div>
                    <label htmlFor="current-password" className="mb-2 block text-sm font-bold text-zinc-100">
                      {t.currentPassword}
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-violet-300 drop-shadow-[0_0_8px_rgba(167,139,250,.8)]">
                        <LockIcon />
                      </span>
                      <input
                        {...FIELDS.changePassword.currentPassword}
                        id="current-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        aria-label={t.currentPassword}
                        placeholder="••••••••"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label htmlFor="password" className="text-sm font-bold text-zinc-100">
                      {mode === "forgot" ? t.newPassword : t.password}
                    </label>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="text-[13px] font-bold text-sky-300 underline-offset-4 transition hover:text-sky-200 hover:underline"
                      >
                        {t.forgotLink}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-violet-300 drop-shadow-[0_0_8px_rgba(167,139,250,.8)]">
                      <LockIcon />
                    </span>
                    <input
                      {...FIELDS.login.password}
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      aria-label={mode === "forgot" ? t.newPassword : t.password}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pe-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? t.hidePassword : t.showPassword}
                      className="absolute end-2.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-white/10 hover:text-white"
                    >
                      <EyeIcon off={showPassword} />
                    </button>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    {error}
                  </p>
                )}
                {notice && (
                  <p role="status" className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-[#e8e8ea]">
                    {notice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={auth.isPending}
                  className="tf-btn tf-login-submit h-14 w-full rounded-2xl text-[16.5px] font-black text-white active:scale-[0.99] disabled:opacity-60"
                >
                  {auth.isPending ? t.working : submitLabel}
                </button>
              </form>

              <div className="my-3 flex items-center gap-4 sm:my-6" aria-hidden="true">
                <span className="h-px flex-1 bg-gradient-to-l from-transparent via-violet-400/50 to-sky-400/50" />
                <span className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[12.5px] font-bold text-zinc-300">{t.or}</span>
                <span className="h-px flex-1 bg-gradient-to-r from-transparent via-violet-400/50 to-pink-400/50" />
              </div>

              {/* Custom Google button in the style of world-class apps:
                  full width like Continue, clean white, official G logo.
                  Tapping opens Google's account picker. */}
              <button
                type="button"
                onClick={() => void onGoogleClick()}
                disabled={googleConfig.isPending || googleOpening || googleSignIn.isPending}
                aria-label={t.google}
                className="tf-btn flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-white text-[16px] font-bold text-[#1f1f1f] shadow-[0_16px_40px_rgba(0,0,0,.55),inset_0_1px_0_rgba(255,255,255,.9)] transition duration-300 hover:bg-[#f4f6ff] hover:shadow-[0_20px_48px_rgba(0,0,0,.6),0_0_30px_rgba(255,255,255,.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black active:scale-[0.99] disabled:opacity-70"
              >
                <GoogleG />
                {googleOpening || googleSignIn.isPending ? t.googleLoading : t.google}
              </button>
              {!googleClientId && (
                <div className="mt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setNotice("");
                      setGoogleSetupOpen(!googleSetupOpen);
                    }}
                    aria-expanded={googleSetupOpen}
                    className="text-[13px] text-[#9a9aa0] underline-offset-4 transition hover:text-white hover:underline"
                  >
                    {t.googleSetupLink}
                  </button>
                </div>
              )}

              {googleError && (
                <div role="alert" className="mt-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  <p>{googleError}</p>
                  {googleLoadFailed && (
                    <a
                      href="https://tik-fynum.onrender.com"
                      target="_blank"
                      rel="noreferrer"
                      dir="ltr"
                      className="mt-1.5 inline-block font-semibold text-white underline underline-offset-4"
                    >
                      tik-fynum.onrender.com
                    </a>
                  )}
                </div>
              )}

              {googleSetupOpen && (
                <div className="card-in mt-4 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-4 text-start">
                  <h2 className="text-[15px] font-semibold text-white">{t.googleSetupTitle}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#c9c9cd]">{t.googleSetupIntro}</p>
                  <ol className="mt-3 list-decimal space-y-2 ps-5 text-sm leading-relaxed text-[#c9c9cd]">
                    <li>{t.googleStep1}</li>
                    <li>{t.googleStep2}</li>
                    <li>{t.googleStep3}</li>
                  </ol>
                  <a
                    href="https://console.cloud.google.com/apis/credentials"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block text-sm font-medium text-[#8ab4f8] underline-offset-4 hover:underline"
                    dir="ltr"
                  >
                    console.cloud.google.com/apis/credentials
                  </a>
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-medium text-[#e8e8ea]">{t.googleOriginLabel}</p>
                    <div className="flex items-center gap-2" dir="ltr">
                      <code className="min-w-0 flex-1 break-all rounded-xl border border-[#2c2c30] bg-[#131315] px-3.5 py-3 text-[13px] leading-relaxed text-white">
                        {siteOrigin}
                      </code>
                      <button
                        type="button"
                        aria-label={t.googleCopy}
                        onClick={() => {
                          void navigator.clipboard?.writeText(siteOrigin).then(() => {
                            setOriginCopied(true);
                            window.setTimeout(() => setOriginCopied(false), 2000);
                          });
                        }}
                        className="h-[44px] shrink-0 rounded-xl border border-[#3a3a3f] px-4 text-sm font-medium text-white transition hover:bg-white/5 active:scale-[0.98]"
                      >
                        {originCopied ? t.googleCopied : t.googleCopy}
                      </button>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#9a9aa0]">{t.googleOriginNote}</p>
                  </div>
                  <form
                    className="mt-4 space-y-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (!clientIdDraft.trim()) return setGoogleError(t.googleInvalidId);
                      saveGoogleClientId.mutate();
                    }}
                  >
                    <div>
                      <label htmlFor="google-client-id" className="mb-2 block text-sm font-bold text-zinc-100">
                        {t.googleClientId}
                      </label>
                      <input
                        {...FIELDS.setGoogleClientId.clientId}
                        id="google-client-id"
                        type="text"
                        autoComplete="off"
                        aria-label={t.googleClientId}
                        placeholder={t.googleClientIdPlaceholder}
                        value={clientIdDraft}
                        onChange={(e) => setClientIdDraft(e.target.value)}
                        className="h-[48px] w-full rounded-xl border border-[#2c2c30] bg-[#131315] px-4 text-[14px] text-white placeholder:text-[#8e8e93] outline-none transition focus:border-[#bfff3c]/70 focus:ring-2 focus:ring-[#bfff3c]/25"
                        dir="ltr"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={saveGoogleClientId.isPending}
                      className="h-[48px] w-full rounded-xl bg-white text-[15px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99] disabled:opacity-60"
                    >
                      {saveGoogleClientId.isPending ? t.working : t.googleSave}
                    </button>
                  </form>
                </div>
              )}

              <p className="mt-4 text-center text-[15px] text-[#b8b8bc] sm:mt-7">
                {mode === "login" ? (
                  <>
                    {t.noAccount}{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("signup")}
                      className="tf-name font-black underline-offset-4 hover:underline"
                    >
                      {t.createNew}
                    </button>
                  </>
                ) : (
                  <>
                    {t.haveAccount}{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="tf-name font-black underline-offset-4 hover:underline"
                    >
                      {t.backToLogin}
                    </button>
                  </>
                )}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2" aria-hidden="true">
                {(lang === "ar"
                  ? ["أوفرلايز أسطورية", "تنبيهات فورية", "مجاني بالكامل"]
                  : ["Legendary overlays", "Instant alerts", "100% free"]
                ).map((chip) => (
                  <span key={chip} className="rounded-full border border-violet-300/25 bg-violet-400/10 px-3 py-1.5 text-[12px] font-bold text-violet-200 shadow-[inset_0_1px_0_rgba(255,255,255,.14)]">
                    {chip}
                  </span>
                ))}
              </div>
          </>
        </section>
      </main>

      <SupportChat
        open={supportOpen}
        onToggle={() => setSupportOpen(!supportOpen)}
        lang={lang}
        email={email}
      />
    </div>
  );
}

function SupportChat({
  open,
  onToggle,
  lang,
  email,
}: {
  open: boolean;
  onToggle: () => void;
  lang: Lang;
  email: string;
}) {
  const t = STRINGS[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<{ from: "bot" | "me"; text: string }[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{ from: "bot", text: t.supportGreeting }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, open]);

  const send = useMutation({
    mutationFn: (message: string) =>
      api.sendSupportMessage({ email: email.trim() || undefined, message }),
    onError: () => {},
  });

  function onSend(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    setMessages((prev) => [...prev, { from: "me", text }]);
    send.mutate(text);
    window.setTimeout(() => {
      setMessages((prev) => [...prev, { from: "bot", text: t.supportReply }]);
    }, 700);
  }

  return (
    <>
      {open && (
        <div
          dir={dir}
          className="card-in fixed bottom-24 left-4 right-4 z-30 flex max-h-[65dvh] flex-col overflow-hidden rounded-2xl bg-[#101012] shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10 sm:left-auto sm:right-6 sm:w-[360px]"
        >
          <div className="flex items-center justify-between bg-[#1da1f2] px-4 py-3">
            <span className="font-semibold text-white">{t.support}</span>
            <button
              type="button"
              onClick={onToggle}
              aria-label={t.close}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:bg-white/15"
            >
              <XIcon />
            </button>
          </div>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div key={i} className={m.from === "me" ? "flex justify-end" : "flex justify-start"}>
                <p
                  className={
                    m.from === "me"
                      ? "max-w-[85%] rounded-2xl rounded-ee-md bg-[#1da1f2] px-3.5 py-2.5 text-sm leading-relaxed text-white"
                      : "max-w-[85%] rounded-2xl rounded-es-md bg-white/10 px-3.5 py-2.5 text-sm leading-relaxed text-white"
                  }
                >
                  {m.text}
                </p>
              </div>
            ))}
          </div>
          <form onSubmit={onSend} className="flex items-center gap-2 border-t border-white/10 p-3">
            <input
              {...FIELDS.sendSupportMessage.message}
              aria-label={t.supportPlaceholder}
              placeholder={t.supportPlaceholder}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="h-11 flex-1 rounded-xl border border-[#2c2c30] bg-[#17171a] px-3.5 text-sm text-white placeholder:text-[#8e8e93] outline-none focus:border-[#1da1f2]/70"
            />
            <button
              type="submit"
              aria-label={t.send}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1da1f2] text-white transition hover:bg-[#1a90d9] active:scale-95"
            >
              <SendIcon />
            </button>
          </form>
        </div>
      )}
      <div className="fixed bottom-safe-offset-5 right-4 z-30 sm:right-6">
        <button
          type="button"
          onClick={onToggle}
          aria-label={t.support}
          className="tf-btn flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-blue-600 to-violet-600 text-white shadow-[0_16px_40px_rgba(37,99,235,.55),0_0_28px_rgba(56,189,248,.4),inset_0_1px_0_rgba(255,255,255,.4)] ring-2 ring-sky-300/50 transition hover:brightness-110 active:scale-95"
        >
          {open ? <XIcon /> : <ChatIcon />}
        </button>
      </div>
    </>
  );
}
