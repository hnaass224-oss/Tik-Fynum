import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import loginBg from "./assets/login-bg.jpg";
import { Dashboard } from "./Dashboard";

const FIELDS = actionFields<typeof Actions>();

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
    googleLoadFailed: "زر Google المباشر ما بيتحمّل داخل التطبيق، فاستخدم الدخول بالرمز تحت.",
    googleLoadFailedPlain: "ما قدرنا نحمّل زر Google. جرّب مرة تانية، أو ادخل بالبريد وكلمة المرور.",
    googlePopupClosed: "انسكرت نافذة Google قبل ما يكتمل الدخول. اضغط الزر واختار حسابك مرة تانية.",
    googleVerifyFailed: "وصلنا رد Google بس ما قدرنا نتحقق منه هلق. جرّب مرة تانية بعد شوي.",
    googleLoading: "عم نجهّز Google…",
    deviceButton: "الدخول عبر Google برمز",
    deviceTitle: "الدخول برمز Google",
    deviceStep1: "اضغط زر «فتح صفحة Google» تحت، واختار حسابك.",
    deviceStep2: "بس تطلب الصفحة رمزاً، اكتب هاد الرمز:",
    deviceOpen: "فتح صفحة Google",
    deviceWaiting: "عم ننتظر موافقتك… بس توافق، الدخول بيكمل هون لحاله.",
    deviceCancel: "إلغاء",
    deviceFailed: "ما كمل الدخول بالرمز. جرّب مرة تانية.",
    deviceExpired: "انتهت صلاحية الرمز. اطلب رمزاً جديداً.",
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
    googleLoadFailed: "The direct Google button can't load inside the app, so use the code sign-in below.",
    googleLoadFailedPlain: "We couldn't load the Google button. Try again, or sign in with email and password.",
    googlePopupClosed: "The Google window closed before sign-in finished. Tap the button and pick your account again.",
    googleVerifyFailed: "Google answered but we couldn't verify it just now. Try again in a moment.",
    googleLoading: "Preparing Google…",
    deviceButton: "Sign in with a Google code",
    deviceTitle: "Sign in with a Google code",
    deviceStep1: "Tap “Open Google page” below and pick your account.",
    deviceStep2: "When the page asks for a code, enter this code:",
    deviceOpen: "Open Google page",
    deviceWaiting: "Waiting for your approval… once you approve, sign-in completes here by itself.",
    deviceCancel: "Cancel",
    deviceFailed: "Code sign-in didn't complete. Try again.",
    deviceExpired: "That code expired. Request a new one.",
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
  return (
    <svg className="h-12 w-12 sm:h-16 sm:w-16" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="none" stroke="#bfff3c" strokeWidth="4" />
      <path d="M27 22.5v19l16-9.5-16-9.5Z" fill="#ffffff" />
      <path d="M14 46a27 27 0 0 0 36 0" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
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
type GoogleIdApi = {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    error_callback?: (error: { type?: string }) => void;
    ux_mode?: string;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } };
  }
}

let gisPromise: Promise<GoogleIdApi> | null = null;
function loadGoogleIdentity(): Promise<GoogleIdApi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  gisPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () =>
      window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("gis_load"));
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
  const [lang, setLang] = useState<Lang>(() =>
    localStorage.getItem("stream-tools-lang") === "en" ? "en" : "ar",
  );
  const [mode, setMode] = useState<Mode>("login");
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
  const [googleButtonReady, setGoogleButtonReady] = useState(false);
  const [googleLoadFailed, setGoogleLoadFailed] = useState(false);
  const [googleRetry, setGoogleRetry] = useState(0);
  const [device, setDevice] = useState<{
    userCode: string;
    verificationUrl: string;
    interval: number;
    attemptToken: string;
  } | null>(null);
  const [googleError, setGoogleError] = useState("");
  const [originCopied, setOriginCopied] = useState(false);
  const siteOrigin = window.location.origin;
  const gisButtonRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const googleConfig = useQuery({
    queryKey: ["google-config"],
    queryFn: () => api.getGoogleConfig({}),
  });
  const googleClientId = googleConfig.data?.clientId ?? null;
  const deviceConfigured = googleConfig.data?.deviceConfigured ?? false;
  const deviceConfiguredRef = useRef(deviceConfigured);
  deviceConfiguredRef.current = deviceConfigured;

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
      setSession(next);
      setError("");
      setNotice(mode === "forgot" ? t.resetDone : "");
      setPassword("");
      setCurrentPassword("");
    },
    onError: () => setError(t.errFailed),
  });

  const googleSignIn = useMutation({
    mutationFn: (credential: string) => api.googleSignIn({ credential }),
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
      setSession(next);
      setError("");
      setGoogleError("");
      setNotice("");
    },
    onError: () => setGoogleError(stringsRef.current.googleVerifyFailed),
  });
  const googleSignInRef = useRef<(credential: string) => void>(() => {});
  googleSignInRef.current = (credential) => googleSignIn.mutate(credential);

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

  // Render Google's official button directly in the card. The previous
  // flow (custom button -> async script load -> One Tap prompt()) failed
  // inside the app's embedded frame: One Tap is suppressed there
  // (FedCM/third-party-cookie rules), so the tap produced only the
  // generic error and no account picker. The official button opens
  // Google's popup straight from the user's tap, which is the flow
  // Google supports in embedded contexts.
  useEffect(() => {
    if (!googleClientId || session) return;
    let cancelled = false;
    setGoogleButtonReady(false);
    setGoogleLoadFailed(false);
    // Refresh the server's copy of Google's public signing keys from this
    // browser (owner-only on the server; ignored for everyone else), so
    // token verification has keys even if the server cannot fetch them.
    fetch("https://www.googleapis.com/oauth2/v3/certs")
      .then((res) => (res.ok ? res.json() : null))
      .then((jwks) => {
        if (jwks) return api.reportGoogleJwks({ jwks: JSON.stringify(jwks) });
        return null;
      })
      .catch(() => {});
    loadGoogleIdentity()
      .then((gis) => {
        if (cancelled) return;
        gis.initialize({
          client_id: googleClientId,
          ux_mode: "popup",
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: (response) => {
            if (response.credential) {
              setGoogleError("");
              googleSignInRef.current(response.credential);
            } else {
              setGoogleError(stringsRef.current.googlePopupClosed);
            }
          },
          error_callback: () => setGoogleError(stringsRef.current.googlePopupClosed),
        });
        const host = gisButtonRef.current;
        if (!host) return;
        host.innerHTML = "";
        gis.renderButton(host, {
          theme: "filled_black",
          size: "large",
          shape: "rectangular",
          text: "continue_with",
          logo_alignment: "left",
          width: Math.min(Math.max(host.offsetWidth || 320, 240), 400),
          locale: lang,
        });
        setGoogleButtonReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setGoogleLoadFailed(true);
        // With code sign-in configured there is nothing to warn about:
        // that button below is the Google sign-in in this app.
        if (!deviceConfiguredRef.current) {
          setGoogleError(stringsRef.current.googleLoadFailedPlain);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [googleClientId, lang, session, googleRetry]);

  function onGoogleFallbackClick() {
    setError("");
    setNotice("");
    if (!googleClientId) {
      setGoogleError("");
      setGoogleSetupOpen(true);
      return;
    }
    // GIS script failed to load: bump the retry counter so the effect
    // above runs again and re-renders Google's button.
    setGoogleError("");
    setGoogleRetry((n) => n + 1);
  }

  // Code-based Google sign-in: the fallback that works where Google's
  // sign-in script cannot load at all (this app's embedded frame blocks
  // it, which is the error the owner kept hitting). The server asks
  // Google for a short code; the person approves it on Google's page;
  // we poll the server until sign-in completes here.
  const startDevice = useMutation({
    mutationFn: () => api.startGoogleDeviceSignIn({}),
    onSuccess: (res) => {
      if (!res.ok || !res.userCode || !res.verificationUrl || !res.attemptToken) {
        const s = stringsRef.current;
        setGoogleError(res.error ? `${s.deviceFailed} (${res.error})` : s.deviceFailed);
        return;
      }
      setGoogleError("");
      setDevice({
        userCode: res.userCode,
        verificationUrl: res.verificationUrl,
        interval: Math.max(res.interval ?? 5, 3),
        attemptToken: res.attemptToken,
      });
    },
    onError: () => setGoogleError(stringsRef.current.deviceFailed),
  });

  useEffect(() => {
    if (!device || session) return;
    let cancelled = false;
    let timer: number | undefined;
    const poll = async () => {
      try {
        const res = await api.pollGoogleDeviceSignIn({ attemptToken: device.attemptToken });
        if (cancelled) return;
        if (res.status === "done" && res.account && res.sessionToken) {
          const next = { name: res.account.name, email: res.account.email, token: res.sessionToken };
          localStorage.setItem("stream-tools-session", JSON.stringify(next));
          setDevice(null);
          setSession(next);
          setError("");
          setGoogleError("");
          setNotice("");
          return;
        }
        if (res.status === "error") {
          const s = stringsRef.current;
          setDevice(null);
          setGoogleError(
            res.error === "expired_token"
              ? s.deviceExpired
              : res.error
                ? `${s.deviceFailed} (${res.error})`
                : s.deviceFailed,
          );
          return;
        }
      } catch {
        // Transient: keep polling until the code expires server-side.
      }
      if (!cancelled) timer = window.setTimeout(() => void poll(), device.interval * 1000);
    };
    timer = window.setTimeout(() => void poll(), device.interval * 1000);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [device, session]);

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
    setNotice("");
  }

  const title = mode === "login" ? t.loginTitle : mode === "signup" ? t.signupTitle : t.forgotTitle;
  const subtitle = mode === "login" ? t.loginSub : mode === "signup" ? t.signupSub : t.forgotSub;
  const submitLabel =
    mode === "login" ? t.continue : mode === "signup" ? t.createAccount : t.resetPassword;

  const inputClass =
    "h-[52px] w-full rounded-xl border border-[#2c2c30] bg-[#131315] ps-11 text-[15px] text-white placeholder:text-[#8e8e93] outline-none transition focus:border-[#bfff3c]/70 focus:ring-2 focus:ring-[#bfff3c]/25";

  if (session) {
    return (
      <>
        <Dashboard
          session={session}
          lang={lang}
          onSwitchLang={() => setLang(lang === "ar" ? "en" : "ar")}
          onLogout={logout}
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

  return (
    <div dir="ltr" className="relative min-h-dvh overflow-hidden bg-[#0a0618] text-white">
      <img
        src={loginBg}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[78%_center] lg:object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-black/10" />

      {/* language pill — physical top-right, as in the reference */}
      <div className="absolute right-4 top-4 z-20 pt-safe sm:right-6 sm:top-5">
        <button
          type="button"
          onClick={() => setLang(lang === "ar" ? "en" : "ar")}
          aria-label={t.switchLang}
          className="flex items-center gap-2 rounded-full border border-white/35 bg-black/25 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:bg-black/40"
        >
          {t.switchLang}
          <GlobeIcon />
        </button>
      </div>

      {/* card column — physical left on desktop, centered on phone */}
      <main className="relative z-10 flex min-h-dvh justify-center px-4 pb-28 pt-12 sm:py-16 lg:justify-start lg:px-0 lg:ps-[9%]">
        <section
          dir={dir}
          className="card-in my-auto w-full max-w-[430px] rounded-[20px] bg-[#0a0a0c]/97 px-6 py-5 shadow-[0_30px_80px_rgba(0,0,0,0.55)] sm:px-9 sm:py-10"
        >
          <>
              <div className="text-center">
                <div className="flex justify-center">
                  <LogoMark />
                </div>
                <h1 className="mt-3 text-[24px] font-bold leading-snug sm:mt-5 sm:text-[26px]">{title}</h1>
                <p className="mt-1.5 text-[15px] text-[#b8b8bc]">{subtitle}</p>
              </div>

              <form onSubmit={onSubmit} noValidate className="mt-5 space-y-3.5 sm:mt-8 sm:space-y-5">
                {mode === "signup" && (
                  <div>
                    <label htmlFor="name" className="mb-2 block text-sm font-medium text-[#e8e8ea]">
                      {t.name}
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[#9a9aa0]">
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
                  <label htmlFor="email" className="mb-2 block text-sm font-medium text-[#e8e8ea]">
                    {t.email}
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[#9a9aa0]">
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
                    <label htmlFor="current-password" className="mb-2 block text-sm font-medium text-[#e8e8ea]">
                      {t.currentPassword}
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[#9a9aa0]">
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
                    <label htmlFor="password" className="text-sm font-medium text-[#e8e8ea]">
                      {mode === "forgot" ? t.newPassword : t.password}
                    </label>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="text-[13px] text-[#c9c9cd] underline-offset-4 transition hover:text-white hover:underline"
                      >
                        {t.forgotLink}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[#9a9aa0]">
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
                      className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#9a9aa0] transition hover:text-white"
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
                  className="h-[52px] w-full rounded-xl bg-white text-[16px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99] disabled:opacity-60"
                >
                  {auth.isPending ? t.working : submitLabel}
                </button>
              </form>

              <div className="my-3 flex items-center gap-4 sm:my-6" aria-hidden="true">
                <span className="h-px flex-1 bg-[#2c2c30]" />
                <span className="text-sm text-[#9a9aa0]">{t.or}</span>
                <span className="h-px flex-1 bg-[#2c2c30]" />
              </div>

              {/* Google's official button renders into this host. Until it
                  is ready (or if its script cannot load, or no Client ID
                  is saved yet) the fallback button below holds the spot. */}
              <div
                ref={gisButtonRef}
                aria-label={t.google}
                className={
                  googleButtonReady && !googleSignIn.isPending && !device
                    ? "flex min-h-[44px] w-full justify-center [&_iframe]:max-w-full"
                    : "hidden"
                }
              />
              {device ? null : googleSignIn.isPending ? (
                <div
                  role="status"
                  className="flex h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-[#3a3a3f] text-[15px] font-medium text-white"
                >
                  {t.googleLoading}
                  <GoogleG />
                </div>
              ) : (
                !googleButtonReady && !deviceConfigured && (
                  <button
                    type="button"
                    onClick={onGoogleFallbackClick}
                    disabled={googleConfig.isPending || (Boolean(googleClientId) && !googleLoadFailed)}
                    className="flex h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-[#3a3a3f] bg-transparent text-[15px] font-medium text-white transition hover:bg-white/5 active:scale-[0.99] disabled:opacity-60"
                  >
                    {googleClientId && !googleLoadFailed ? t.googleLoading : t.google}
                    <GoogleG />
                  </button>
                )
              )}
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
                <p role="alert" className="mt-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {googleError}
                </p>
              )}

              {deviceConfigured && !device && (
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setNotice("");
                    startDevice.mutate();
                  }}
                  disabled={startDevice.isPending}
                  className={
                    googleButtonReady
                      ? "mt-3 flex h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-[#3a3a3f] bg-transparent text-[14px] font-medium text-white transition hover:bg-white/5 active:scale-[0.99] disabled:opacity-60"
                      : "flex h-[52px] w-full items-center justify-center gap-3 rounded-xl bg-white text-[15px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99] disabled:opacity-60"
                  }
                >
                  {startDevice.isPending ? t.googleLoading : t.deviceButton}
                  <GoogleG />
                </button>
              )}

              {device && (
                <div className="card-in mt-4 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-4 text-start">
                  <h2 className="text-[15px] font-semibold text-white">{t.deviceTitle}</h2>
                  <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm leading-relaxed text-[#c9c9cd]">
                    <li>{t.deviceStep1}</li>
                    <li>{t.deviceStep2}</li>
                  </ol>
                  <p
                    dir="ltr"
                    className="mt-3 rounded-xl border border-[#2c2c30] bg-[#131315] px-4 py-3 text-center font-mono text-[26px] font-bold tracking-[0.2em] text-white"
                  >
                    {device.userCode}
                  </p>
                  <a
                    href={device.verificationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 flex h-[52px] w-full items-center justify-center rounded-xl bg-white text-[15px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99]"
                  >
                    {t.deviceOpen}
                  </a>
                  <p role="status" className="mt-3 text-sm leading-relaxed text-[#c9c9cd]">
                    {t.deviceWaiting}
                  </p>
                  <div className="mt-2 text-center">
                    <button
                      type="button"
                      onClick={() => setDevice(null)}
                      className="text-[13px] text-[#9a9aa0] underline-offset-4 transition hover:text-white hover:underline"
                    >
                      {t.deviceCancel}
                    </button>
                  </div>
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
                      <label htmlFor="google-client-id" className="mb-2 block text-sm font-medium text-[#e8e8ea]">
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
                      className="font-semibold text-white underline-offset-4 hover:underline"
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
                      className="font-semibold text-white underline-offset-4 hover:underline"
                    >
                      {t.backToLogin}
                    </button>
                  </>
                )}
              </p>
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
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1da1f2] text-white shadow-[0_12px_30px_rgba(29,161,242,0.45)] transition hover:bg-[#1a90d9] active:scale-95"
        >
          {open ? <XIcon /> : <ChatIcon />}
        </button>
      </div>
    </>
  );
}
