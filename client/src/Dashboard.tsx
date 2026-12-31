import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./api";
import {
  WIDGET_GROUP_1, WIDGET_GROUP_2, WIDGET_NAMES, WidgetPreview, WidgetStageCard,
  playWidgetChime, supportersFromEvents, type WidgetKey,
} from "./widgets";

const FIELDS: any = new Proxy({}, { get: () => new Proxy({}, { get: () => ({}) }) });

export type Lang = "ar" | "en";
export type Session = { name: string; email: string; token: string };

type Section =
  | "overview" | "actions" | "alerts" | "overlays" | "goals" | "commentator" | "tts" | "chat"
  | "events" | "games" | "streamlabs" | "bio" | "settings"
  | "kickLink" | "kickAlerts" | "kickOverlays"
  | "smartAlerts" | "supportFrames" | "idWords" | "waitingScreens" | "backgrounds"
  | "animations" | "streamEnhance" | "giftStore3d" | "vipEntry" | "giftList"
  | "wheel" | "livePoll" | "gamesArena" | "smartShot" | "soundEffects"
  | "liveStudio" | "studioEditor" | "obsLink" | "streamSummary" | "streamDoctor"
  | "categories" | "viewerLoyalty" | "profile";

type DashboardData = {
  tiktokUsername: string;
  kickUsername: string;
  alerts: { enabled: boolean; style: "neon" | "minimal" | "gold"; sound: boolean; volume: number; template: string; favorites: string[]; library: string[] };
  overlays: {
    chat: boolean; goals: boolean; followers: boolean;
    accent: "lime" | "cyan" | "violet" | "pink";
    design: string; favorites: string[]; color: string; size: number;
    position: "top" | "bottom" | "start" | "end";
  };
  goalList: GoalItem[];
  goal: { title: string; target: number; current: number };
  commentator: { enabled: boolean; voice: "energetic" | "calm" | "funny"; frequency: number };
  actions: { giftSound: boolean; followThanks: boolean; likeMilestone: boolean };
  tts: { rate: number; pitch: number };
  chat: { fontSize: number; showNames: boolean };
  streamlabsUsername: string;
  events: { id: string; label: string; at: number }[];
  tools: Record<string, boolean>;
  toolTexts: Record<string, string>;
  bio: { username: string; displayName: string; bio: string; links: { title: string; url: string }[] };
  social: SocialSettings;
};

export type SocialDesign = "spin" | "halo" | "fire";
export type SocialSettings = {
  design: SocialDesign;
  fontSize: number;
  speed: number;
  style: "glass" | "dark" | "light" | "neon";
  bgColor: string;
  borderColor: string;
  textColor: string;
  accounts: Record<string, { username: string; enabled: boolean }>;
};

export const SOCIAL_PLATFORMS = [
  { key: "tiktok", nameAr: "تيك توك", nameEn: "TikTok", color: "#25f4ee", glyph: "♪" },
  { key: "instagram", nameAr: "إنستغرام", nameEn: "Instagram", color: "#e1306c", glyph: "◎" },
  { key: "youtube", nameAr: "يوتيوب", nameEn: "YouTube", color: "#ff0033", glyph: "▶" },
  { key: "twitch", nameAr: "تويتش", nameEn: "Twitch", color: "#9146ff", glyph: "▣" },
  { key: "kick", nameAr: "كيك", nameEn: "Kick", color: "#53fc18", glyph: "K" },
  { key: "snapchat", nameAr: "سناب شات", nameEn: "Snapchat", color: "#fffc00", glyph: "👻" },
  { key: "x", nameAr: "إكس", nameEn: "X", color: "#ffffff", glyph: "𝕏" },
  { key: "discord", nameAr: "ديسكورد", nameEn: "Discord", color: "#5865f2", glyph: "◉" },
] as const;

const SOCIAL_DEFAULTS: SocialSettings = {
  design: "spin",
  fontSize: 17,
  speed: 4,
  style: "glass",
  bgColor: "#101013",
  borderColor: "#bfff3c",
  textColor: "#ffffff",
  accounts: Object.fromEntries(
    SOCIAL_PLATFORMS.map((pl) => [pl.key, { username: "", enabled: pl.key === "tiktok" || pl.key === "kick" }]),
  ),
};

const DEFAULTS: DashboardData = {
  tiktokUsername: "",
  kickUsername: "",
  alerts: { enabled: true, style: "neon", sound: true, volume: 70, template: "", favorites: [], library: [] },
  overlays: { chat: true, goals: true, followers: false, accent: "lime", design: "", favorites: [], color: "#bfff3c", size: 100, position: "bottom" },
  goalList: [],
  goal: { title: "", target: 100, current: 0 },
  commentator: { enabled: false, voice: "energetic", frequency: 5 },
  actions: { giftSound: true, followThanks: true, likeMilestone: false },
  tts: { rate: 1, pitch: 1 },
  chat: { fontSize: 16, showNames: true },
  streamlabsUsername: "",
  events: [],
  tools: {},
  toolTexts: {},
  bio: { username: "", displayName: "", bio: "", links: [] },
  social: SOCIAL_DEFAULTS,
};

const ACCENTS = { lime: "#bfff3c", cyan: "#22d3ee", violet: "#a78bfa", pink: "#f472b6" } as const;

const STRINGS = {
  ar: {
    brand: "Tik Fynum",
    dashboard: "لوحة التحكم",
    overview: "الرئيسية",
    actions: "الإجراءات",
    alerts: "تنبيهات الهدايا",
    overlays: "المتراكبات",
    goals: "الأهداف",
    commentator: "Tik Fynum AI",
    tts: "القارئ الصوتي",
    chat: "شاشة التعليقات",
    events: "أحدث التفاعلات",
    games: "الألعاب والتحديات",
    streamlabs: "ستريم لابس (Streamlabs)",
    bio: "سوشل ميديا",
    settings: "الإعدادات",
    kickPlatform: "منصة Kick",
    appearanceGroup: "المظهر والتنبيهات",
    voiceGroup: "التفاعل بالصوت",
    studioGroup: "الاستديو والتصميم",
    freePlan: "FREE PLAN",
    exit: "خروج",
    toolEnabled: "تفعيل الأداة",
    toolNote: "إعداداتك بتنحفظ هون، والربط المباشر مع المنصة خطوتنا الجاية.",
    toolTextLabel: "إعداد خاص",
    menu: "القائمة",
    flipSidebar: "قلب جهة القائمة",
    actionsTitle: "الإجراءات",
    actionsSub: "شو يصير تلقائياً عند أحداث البث.",
    actGiftSound: "تشغيل صوت عند وصول هدية",
    actFollowThanks: "شكر صوتي عند متابعة جديدة",
    actLikeMilestone: "تنبيه عند كل 1000 إعجاب",
    ttsTitle: "القارئ الصوتي",
    ttsSub: "اكتب أي نص واسمعه بصوت، لتعليقات المشاهدين أثناء البث.",
    ttsPlaceholder: "اكتب النص هون…",
    ttsSpeak: "قراءة النص",
    ttsRate: "سرعة الصوت",
    ttsPitch: "حدة الصوت",
    chatTitle: "شاشة التعليقات",
    chatSub: "شكل تعليقات المشاهدين فوق البث.",
    chatFontSize: "حجم الخط",
    chatShowNames: "إظهار أسماء المشاهدين",
    eventsTitle: "أحدث التفاعلات",
    eventsSub: "آخر أحداث بثك بتظهر هون بعد ربط حساب البث مباشرة.",
    eventsEmpty: "لسا ما في تفاعلات. جرّب حدثاً تجريبياً لتشوف الشكل.",
    eventsTest: "حدث تجريبي",
    eventsClear: "مسح الكل",
    testEventLabel: "هدية تجريبية: وردة ×10",
    gamesTitle: "الألعاب والتحديات",
    gamesSub: "عجلة حظ لمشاهديك أثناء البث.",
    spin: "تدوير العجلة",
    spinning: "عم تدور…",
    spinResult: "النتيجة",
    streamlabsTitle: "ستريم لابس (Streamlabs)",
    streamlabsSub: "احفظ اسم حسابك في Streamlabs، والربط المباشر خطوة جاية.",
    streamlabsUser: "اسم مستخدم Streamlabs",
    welcome: "أهلاً فيك",
    welcomeSub: "هي لوحة تحكمك في Tik Fynum. جهّز أدوات بثك من هون، وكل تغيير بينحفظ لحاله.",
    saving: "عم ينحفظ…",
    saved: "انحفظ ✓",
    saveFailed: "ما انحفظ. تأكد من اتصالك وغيّر أي شي ليعيد الحفظ.",
    loading: "عم نحمّل لوحتك…",
    logout: "تسجيل الخروج",
    switchLang: "English",
    setupTitle: "تجهيز حسابك",
    setupDone: "اكتمل التجهيز الأساسي 🎉",
    checkChannel: "احفظ اسم قناتك (TikTok أو Kick)",
    checkAlerts: "فعّل تنبيهات الهدايا واختر ستايلها",
    checkGoal: "حدّد هدف بث",
    checkBio: "جهّز صفحة روابطك",
    channelsTitle: "قنوات البث",
    channelsSub: "احفظ أسماء قنواتك وافحص حالتها مباشرة من المنصات.",
    tiktokUser: "اسم مستخدم TikTok",
    kickUser: "اسم مستخدم Kick",
    usernamePlaceholder: "username",
    savedChannel: "محفوظ",
    checkLink: "فحص الربط المباشر",
    checking: "عم نفحص…",
    liveNow: "مباشر الآن",
    notLive: "مو مباشر هلق",
    followers: "متابع",
    viewers: "مشاهد",
    channelOk: "القناة موجودة — الربط الكامل قيد التجهيز",
    channelNotFound: "ما لقينا هالقناة، تأكد من الاسم",
    channelError: "ما قدرنا نوصل للمنصة هلق، جرّب بعد شوي",
    tiktokNote: "حالة بث TikTok وأحداث الهدايا بتحتاج موافقة TikTok الرسمية، ولسا عم نجهّزها.",
    notSavedChannel: "مو محفوظ بعد",
    toolsTitle: "أدواتك",
    alertsDesc: "تنبيهات فورية عند وصول الهدايا أثناء البث",
    overlaysDesc: "عناصر تظهر فوق بثك في OBS",
    goalsDesc: "هدف يظهر للمشاهدين ويتقدم مع الدعم",
    commentatorDesc: "تعليق صوتي ذكي على أحداث البث",
    bioDesc: "صفحة واحدة لكل روابطك",
    open: "فتح",
    alertsTitle: "تنبيهات الهدايا",
    alertsSub: "اختر شكل التنبيه اللي بيظهر عند وصول هدية، وجرّبه بالمعاينة.",
    enabled: "مفعّلة",
    disabled: "موقوفة",
    styleNeon: "نيون",
    styleMinimal: "بسيط",
    styleGold: "ذهبي",
    sound: "الصوت",
    volume: "مستوى الصوت",
    testAlert: "تجربة تنبيه",
    preview: "معاينة",
    giftFrom: "هدية من مشاهد",
    giftName: "وردة ×10",
    overlaysTitle: "روابط التفاعل",
    overlaysSub: "انسخ رابط أي تصميم وحطّه في برنامج البث (OBS Studio) كمصدر متصفح (Browser Source)، وبيظهر فوق بثك ويتحدّث لحاله.",
    widgetTest: "اختبار",
    widgetSound: "صوت الاختبار",
    widgetPeek: "انقر نظرة",
    ovChat: "دردشة البث",
    ovGoals: "شريط الهدف",
    ovFollowers: "أحدث متابع",
    accent: "لون الأوفرلاي",
    overlayNote: "حط هالرابط كمصدر متصفح (Browser Source) في OBS، وبيتحدّث لحاله مع إعداداتك.",
    overlayLinkTitle: "رابط الأوفرلاي الشخصي",
    copyLink: "نسخ الرابط",
    copied: "اننسخ ✓",
    overlayInApp: "الرابط الكامل بيظهر على الموقع المنشور. رمز الأوفرلاي تبعك:",
    overlayLoading: "عم نجهّز رابطك…",
    overlayLimits: "الأوفرلاي يعرض هلق هدف البث وحالة بث Kick المباشرة وعدد مشاهديها. ربط TikTok الحالي للتحقق من الحساب وعرض اسمه بس، وحالة بثه وأحداث الهدايا والدردشة وأحدث متابع بتظهر بس يكتمل الربط الرسمي مع TikTok.",
    goalsTitle: "هدف البث",
    goalsSub: "هدف يراه المشاهدون ويتقدم كل ما قربت منه.",
    goalTitleLabel: "عنوان الهدف",
    goalTitlePlaceholder: "مثال: 100 متابع جديد",
    goalTarget: "الهدف الكلي",
    goalCurrent: "التقدم الحالي",
    goalAdd: "+1",
    goalReset: "تصفير",
    commentatorTitle: "المعلق الذكي",
    commentatorSub: "صوت يعلّق على الهدايا والأحداث أثناء بثك.",
    voice: "أسلوب الصوت",
    voiceEnergetic: "حماسي",
    voiceCalm: "هادئ",
    voiceFunny: "مرح",
    frequency: "كم مرة يعلّق",
    frequencyHint: "من 1 (نادراً) إلى 10 (باستمرار)",
    testVoice: "تجربة الصوت",
    testPhrase: "يا سلام! وصلت هدية جديدة، شكراً لدعمكم!",
    waitingLink: "بانتظار الربط",
    connectHint: "حط اسم مستخدمك فوق واضغط «اتصال» حتى تظهر حالتك ومشاهدينك ومتابعينك الحقيقيين.",
    connectEmpty: "اكتب اسم مستخدم TikTok أو Kick أولاً، بعدين اضغط اتصال.",
    connectOk: "تم التحقق من حسابك ✓ صرت متصل.",
    connectFail: "ما قدرنا نتحقق من هالاسم. تأكد من كتابته بدون @ وجرّب مرة تانية.",
    notLiveNow: "غير مباشر هلق",
    followersNA: "غير متاحة من Kick",
    streamSpace: "مساحة بثك",
    streamSpaceSub: "جهّز مشهدك، خصّص تنبيهاتك، وتابع جمهورك من مكان واحد.",
    creatorStudio: "استوديو صانع المحتوى",
    alertsGalleryBtn: "معرض الأليرتات",
    setupSceneBtn: "تجهيز المشهد",
    startGuideBtn: "دليل البدء",
    connectBtn: "اتصال",
    notConnected: "غير متصل",
    connected: "متصل",
    viewersNow: "المشاهدون الآن",
    followersLabel: "المتابعون",
    accountCard: "الحساب",
    signedInBadge: "مسجّل الدخول",
    editAccount: "تعديل الحساب",
    signOutBtn: "تسجيل الخروج",
    currentPlan: "خطتك الحالية",
    freePlanName: "الخطة المجانية",
    noPaidSub: "بدون اشتراك مدفوع",
    viewPlans: "عرض الباقات",
    freeStart: "البداية المجانية",
    freeFeature1: "172 قالب أليرتات بمعاينات حية",
    freeFeature2: "54 تصميم متراكبات + رابط OBS",
    freeFeature3: "شارات سوشل ميديا متحركة",
    freeFeature4: "أهداف بث متعددة والقارئ الصوتي",
    freeFeature5: "ربط مباشر مع TikTok وKick",
    actionsUsed: "إجراءات مفعّلة",
    platformActivity: "نشاط المنصة المباشر",
    registeredAccounts: "حساب مسجّل على المنصة",
    configuredDashboards: "لوحة مجهّزة",
    supportMsgs: "رسالة دعم",
    signups7d: "تسجيلات آخر 7 أيام",
    recentSignups: "أحدث التسجيلات",
    noRecent: "لسا ما في تسجيلات حديثة.",
    overlayGalleryTitle: "معرض تصاميم المتراكبات",
    overlayGallerySub: "تصاميم أوفرلاي أصلية بهوية Tik Fynum بمعاينات حية، اختر وخصّص وانسخ رابط OBS.",
    designsCount: "تصميم",
    customizeOverlay: "تخصيص التصميم",
    overlayColor: "لون التصميم",
    overlaySize: "الحجم",
    overlayPosition: "الموضع",
    posTop: "أعلى",
    posBottom: "أسفل",
    posStart: "البداية",
    posEnd: "النهاية",
    searchDesigns: "ابحث عن تصميم…",
    noDesigns: "ما في تصاميم مطابقة. جرّب بحثاً أو فلتراً تاني.",
    goalsListTitle: "أهدافك",
    addGoal: "إضافة هدف",
    goalType: "نوع الهدف",
    barStyle: "تصميم الشريط",
    barNeon: "نيون",
    barStriped: "مخطط",
    barGlow: "متوهج",
    barMinimal: "بسيط",
    removeGoal: "حذف",
    goalsEmpty: "لسا ما عندك أهداف. اختر نوع هدف فوق وضيفه.",
    goalObsNote: "أهدافك بتظهر برابط OBS للأوفرلاي وبتتحدث لحالها.",
    galleryTitle: "معرض الأليرتات",
    gallerySub: "قوالب تنبيهات أصلية بهوية Tik Fynum، معاينة متحركة حية لكل قالب.",
    tabGallery: "المعرض",
    tabLibrary: "مكتبتي",
    tabFavorites: "المفضلة",
    filterAll: "الكل",
    filterPopular: "الأكثر استخداماً",
    filterNew: "جديد",
    searchTemplates: "ابحث عن قالب…",
    useTemplate: "استخدام",
    inUse: "قيد الاستخدام ✓",
    previewTemplate: "معاينة",
    favorite: "مفضلة",
    templatesCount: "قالب",
    noTemplates: "ما في قوالب مطابقة. جرّب بحثاً أو فلتراً تاني.",
    libraryEmpty: "مكتبتك فاضية. استخدم أي قالب من المعرض وبيظهر هون.",
    favoritesEmpty: "ما عندك قوالب مفضلة لسا. اضغط قلب أي قالب ليظهر هون.",
    socialTitle: "شارات سوشل ميديا",
    socialSub: "شارات متحركة بحساباتك بتتبدّل على البث، بتصاميم Tik Fynum الأصلية. خصّصها وانسخ رابط OBS.",
    designSpin: "شارة دوّارة",
    designHalo: "هالة متوهجة",
    designFire: "ناري",
    customize: "تخصيص الشارة",
    socialAccounts: "حساباتك",
    fontSizeLabel: "حجم النص",
    speedLabel: "سرعة التبديل (ثواني)",
    styleLabel: "النمط",
    styleGlass: "زجاجي",
    styleDark: "غامق",
    styleLight: "فاتح",
    badgeStyleNeon: "نيون",
    bgColorLabel: "لون الخلفية",
    borderColorLabel: "لون الإطار",
    textColorLabel: "لون النص",
    obsLinkLabel: "رابط OBS",
    socialEmpty: "فعّل حساباً واحداً على الأقل واكتب اسم المستخدم لتشوف المعاينة.",
    bioTitle: "صفحة الروابط",
    bioSub: "صفحتك الشخصية اللي بتحط رابطها بملفك على TikTok.",
    bioUsername: "اسم المستخدم",
    bioDisplayName: "الاسم الظاهر",
    bioText: "نبذة قصيرة",
    bioTextPlaceholder: "بث مباشر كل يوم…",
    links: "الروابط",
    linkTitle: "عنوان الرابط",
    linkUrl: "الرابط",
    addLink: "إضافة رابط",
    removeLink: "حذف",
    noLinks: "لسا ما في روابط. أضف أول رابط.",
    settingsTitle: "الإعدادات",
    account: "الحساب",
    name: "الاسم",
    email: "البريد الإلكتروني",
    language: "اللغة",
  },
  en: {
    brand: "Tik Fynum",
    dashboard: "Dashboard",
    overview: "Home",
    actions: "Actions",
    alerts: "Gift alerts",
    overlays: "Overlays",
    goals: "Goals",
    commentator: "Tik Fynum AI",
    tts: "Voice reader",
    chat: "Chat screen",
    events: "Recent events",
    games: "Games & challenges",
    streamlabs: "Streamlabs",
    bio: "Social media",
    settings: "Settings",
    kickPlatform: "Kick platform",
    appearanceGroup: "Appearance & alerts",
    voiceGroup: "Voice interaction",
    studioGroup: "Studio & design",
    freePlan: "FREE PLAN",
    exit: "Sign out",
    toolEnabled: "Enable tool",
    toolNote: "Your settings save here; direct platform linking is our next step.",
    toolTextLabel: "Custom setting",
    menu: "Menu",
    flipSidebar: "Flip sidebar side",
    actionsTitle: "Actions",
    actionsSub: "What happens automatically on stream events.",
    actGiftSound: "Play a sound when a gift arrives",
    actFollowThanks: "Voice thanks on a new follow",
    actLikeMilestone: "Alert every 1,000 likes",
    ttsTitle: "Voice reader",
    ttsSub: "Type any text and hear it spoken, for viewer comments during your stream.",
    ttsPlaceholder: "Type the text here…",
    ttsSpeak: "Read text",
    ttsRate: "Voice speed",
    ttsPitch: "Voice pitch",
    chatTitle: "Chat screen",
    chatSub: "How viewer comments look over your stream.",
    chatFontSize: "Font size",
    chatShowNames: "Show viewer names",
    eventsTitle: "Recent events",
    eventsSub: "Your latest stream events will appear here once your stream account is linked directly.",
    eventsEmpty: "No events yet. Try a test event to see the shape.",
    eventsTest: "Test event",
    eventsClear: "Clear all",
    testEventLabel: "Test gift: Rose ×10",
    gamesTitle: "Games & challenges",
    gamesSub: "A prize wheel for your viewers during the stream.",
    spin: "Spin the wheel",
    spinning: "Spinning…",
    spinResult: "Result",
    streamlabsTitle: "Streamlabs",
    streamlabsSub: "Save your Streamlabs username; direct linking is a next step.",
    streamlabsUser: "Streamlabs username",
    welcome: "Welcome",
    welcomeSub: "This is your Tik Fynum dashboard. Set up your stream tools here — every change saves itself.",
    saving: "Saving…",
    saved: "Saved ✓",
    saveFailed: "Couldn't save. Check your connection and change anything to retry.",
    loading: "Loading your dashboard…",
    logout: "Sign out",
    switchLang: "العربية",
    setupTitle: "Account setup",
    setupDone: "Basic setup complete 🎉",
    checkChannel: "Save your channel name (TikTok or Kick)",
    checkAlerts: "Enable gift alerts and pick a style",
    checkGoal: "Set a stream goal",
    checkBio: "Set up your link page",
    channelsTitle: "Stream channels",
    channelsSub: "Save your channel names and check their live status from the platforms.",
    tiktokUser: "TikTok username",
    kickUser: "Kick username",
    usernamePlaceholder: "username",
    savedChannel: "Saved",
    checkLink: "Check direct link",
    checking: "Checking…",
    liveNow: "Live now",
    notLive: "Not live right now",
    followers: "followers",
    viewers: "viewers",
    channelOk: "Channel found — full linking in progress",
    channelNotFound: "Channel not found, check the name",
    channelError: "Could not reach the platform right now, try again shortly",
    tiktokNote: "TikTok live status and gift events need TikTok's official approval, still in progress.",
    notSavedChannel: "Not saved yet",
    toolsTitle: "Your tools",
    alertsDesc: "Instant alerts when gifts arrive during your stream",
    overlaysDesc: "Elements shown over your stream in OBS",
    goalsDesc: "A goal viewers see advancing with support",
    commentatorDesc: "AI voice commentary on stream events",
    bioDesc: "One page for all your links",
    open: "Open",
    alertsTitle: "Gift alerts",
    alertsSub: "Pick how the alert looks when a gift arrives, and try it in the preview.",
    enabled: "Enabled",
    disabled: "Off",
    styleNeon: "Neon",
    styleMinimal: "Minimal",
    styleGold: "Gold",
    sound: "Sound",
    volume: "Volume",
    testAlert: "Test alert",
    preview: "Preview",
    giftFrom: "Gift from a viewer",
    giftName: "Rose ×10",
    overlaysTitle: "Interaction links",
    overlaysSub: "Copy any design's link and add it in OBS Studio as a Browser Source; it appears over your stream and updates itself.",
    widgetTest: "Test",
    widgetSound: "Test sound",
    widgetPeek: "Tap to peek",
    ovChat: "Stream chat",
    ovGoals: "Goal bar",
    ovFollowers: "Latest follower",
    accent: "Overlay color",
    overlayNote: "Add this link as a Browser Source in OBS; it updates itself with your settings.",
    overlayLinkTitle: "Your personal overlay link",
    copyLink: "Copy link",
    copied: "Copied ✓",
    overlayInApp: "The full link appears on the published site. Your overlay token:",
    overlayLoading: "Preparing your link…",
    overlayLimits: "The overlay currently shows your stream goal and Kick's live status and viewers. TikTok linking right now verifies the account and shows its name only; its live status, gift events, chat and latest follower appear once the official TikTok connection is complete.",
    goalsTitle: "Stream goal",
    goalsSub: "A goal your viewers see advancing as you get closer.",
    goalTitleLabel: "Goal title",
    goalTitlePlaceholder: "e.g. 100 new followers",
    goalTarget: "Total target",
    goalCurrent: "Current progress",
    goalAdd: "+1",
    goalReset: "Reset",
    commentatorTitle: "AI commentator",
    commentatorSub: "A voice that comments on gifts and events during your stream.",
    voice: "Voice style",
    voiceEnergetic: "Energetic",
    voiceCalm: "Calm",
    voiceFunny: "Funny",
    frequency: "How often it comments",
    frequencyHint: "From 1 (rarely) to 10 (constantly)",
    testVoice: "Test voice",
    testPhrase: "Wow! A new gift just arrived, thank you for your support!",
    waitingLink: "Waiting to link",
    connectHint: "Enter your username above and tap Connect to show your real status, viewers, and followers.",
    connectEmpty: "Type your TikTok or Kick username first, then tap Connect.",
    connectOk: "Your account is verified ✓ You are connected.",
    connectFail: "We could not verify that username. Check it (without @) and try again.",
    notLiveNow: "Not live now",
    followersNA: "Not provided by Kick",
    streamSpace: "Your stream space",
    streamSpaceSub: "Set up your scene, customize your alerts, and follow your audience in one place.",
    creatorStudio: "Creator studio",
    alertsGalleryBtn: "Alerts gallery",
    setupSceneBtn: "Set up scene",
    startGuideBtn: "Start guide",
    connectBtn: "Connect",
    notConnected: "Not connected",
    connected: "Connected",
    viewersNow: "Viewers now",
    followersLabel: "Followers",
    accountCard: "Account",
    signedInBadge: "Signed in",
    editAccount: "Edit account",
    signOutBtn: "Sign out",
    currentPlan: "Your current plan",
    freePlanName: "Free plan",
    noPaidSub: "No paid subscription",
    viewPlans: "View plans",
    freeStart: "Free start",
    freeFeature1: "172 alert templates with live previews",
    freeFeature2: "54 overlay designs + OBS link",
    freeFeature3: "Animated social media badges",
    freeFeature4: "Multiple stream goals and TTS reader",
    freeFeature5: "Direct TikTok and Kick linking",
    actionsUsed: "enabled actions",
    platformActivity: "Live platform activity",
    registeredAccounts: "registered accounts",
    configuredDashboards: "configured dashboards",
    supportMsgs: "support messages",
    signups7d: "Signups, last 7 days",
    recentSignups: "Recent signups",
    noRecent: "No recent signups yet.",
    overlayGalleryTitle: "Overlay designs gallery",
    overlayGallerySub: "Original overlay designs in Tik Fynum identity with live previews. Pick, customize, copy the OBS link.",
    designsCount: "designs",
    customizeOverlay: "Customize design",
    overlayColor: "Design color",
    overlaySize: "Size",
    overlayPosition: "Position",
    posTop: "Top",
    posBottom: "Bottom",
    posStart: "Start",
    posEnd: "End",
    searchDesigns: "Search designs…",
    noDesigns: "No matching designs. Try another search or filter.",
    goalsListTitle: "Your goals",
    addGoal: "Add goal",
    goalType: "Goal type",
    barStyle: "Bar style",
    barNeon: "Neon",
    barStriped: "Striped",
    barGlow: "Glowing",
    barMinimal: "Minimal",
    removeGoal: "Delete",
    goalsEmpty: "No goals yet. Pick a goal type above and add one.",
    goalObsNote: "Your goals appear in the OBS overlay link and update automatically.",
    galleryTitle: "Alerts gallery",
    gallerySub: "Original alert templates in Tik Fynum identity, with a live animated preview for each.",
    tabGallery: "Gallery",
    tabLibrary: "My library",
    tabFavorites: "Favorites",
    filterAll: "All",
    filterPopular: "Most used",
    filterNew: "New",
    searchTemplates: "Search templates…",
    useTemplate: "Use",
    inUse: "In use ✓",
    previewTemplate: "Preview",
    favorite: "Favorite",
    templatesCount: "templates",
    noTemplates: "No matching templates. Try another search or filter.",
    libraryEmpty: "Your library is empty. Use any template from the gallery and it appears here.",
    favoritesEmpty: "No favorite templates yet. Tap the heart on any template.",
    socialTitle: "Social media badges",
    socialSub: "Animated badges rotating your accounts on stream, in original Tik Fynum designs. Customize and copy the OBS link.",
    designSpin: "Rotating badge",
    designHalo: "Glowing halo",
    designFire: "Fiery",
    customize: "Customize badge",
    socialAccounts: "Your accounts",
    fontSizeLabel: "Text size",
    speedLabel: "Rotation speed (seconds)",
    styleLabel: "Style",
    styleGlass: "Glass",
    styleDark: "Dark",
    styleLight: "Light",
    badgeStyleNeon: "Neon",
    bgColorLabel: "Background color",
    borderColorLabel: "Border color",
    textColorLabel: "Text color",
    obsLinkLabel: "OBS link",
    socialEmpty: "Enable at least one account and enter its username to see the preview.",
    bioTitle: "Link in bio",
    bioSub: "Your personal page to link from your TikTok profile.",
    bioUsername: "Username",
    bioDisplayName: "Display name",
    bioText: "Short bio",
    bioTextPlaceholder: "Live every day…",
    links: "Links",
    linkTitle: "Link title",
    linkUrl: "URL",
    addLink: "Add link",
    removeLink: "Remove",
    noLinks: "No links yet. Add your first one.",
    settingsTitle: "Settings",
    account: "Account",
    name: "Name",
    email: "Email",
    language: "Language",
  },
} as const;

function Icon({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
const icons: Record<Section, ReactNode> = {
  overview: (<><path d="M4 14a8 8 0 1 1 16 0" /><path d="M12 14l4-4" /><circle cx="12" cy="14" r="1.4" fill="currentColor" /><path d="M3 18h18" /></>),
  alerts: (<><rect x="3" y="8" width="18" height="4" /><path d="M5 12v9h14v-9M12 8v13M12 8s-4 0-4-2.5S12 3 12 8ZM12 8s4 0 4-2.5S12 3 12 8Z" /></>),
  overlays: (<><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>),
  goals: (<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></>),
  commentator: (<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>),
  bio: (<><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>),
  actions: (<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />),
  tts: (<><path d="M4 10v4h3l5 4V6l-5 4H4Z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></>),
  chat: (<path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V5Z" />),
  events: (<><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" strokeWidth="2.6" /></>),
  games: (<><path d="M6 9h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L15 15H9l-1.6 1.8A3 3 0 0 1 2 15v-2a4 4 0 0 1 4-4Z" /><path d="M7 12v3M5.5 13.5h3" /><circle cx="16" cy="12" r="0.6" fill="currentColor" /><circle cx="18" cy="14" r="0.6" fill="currentColor" /></>),
  streamlabs: (<path d="M3 12h4l2.5-6 4 12L16 12h5" />),
  kickLink: (<><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>),
  kickAlerts: (<><path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  kickOverlays: (<><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>),
  smartAlerts: (<><path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  supportFrames: (<><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="12" cy="12" r="3" /></>),
  idWords: (<><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8.5 10.5h7" /></>),
  waitingScreens: (<><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M10 9.5v5l4.5-2.5L10 9.5Z" fill="currentColor" stroke="none" /><path d="M8 21h8" /></>),
  backgrounds: (<><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="m4 18 5-5 3 3 3-3 5 5" /></>),
  animations: (<path d="M4 18c4-1 3-7 7-8s3-5 7-6M4 21c5-1 5-6 9-7" />),
  streamEnhance: (<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z" />),
  giftStore3d: (<><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" /><path d="M4 7l8 4 8-4M12 11v10" /></>),
  vipEntry: (<path d="m4 18-1.5-9L8 13l4-7 4 7 5.5-4L20 18H4ZM4 21h16" />),
  giftList: (<><rect x="3" y="8" width="18" height="4" /><path d="M5 12v9h14v-9M12 8v13M12 8s-4 0-4-2.5S12 3 12 8ZM12 8s4 0 4-2.5S12 3 12 8Z" /></>),
  wheel: (<><circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" /></>),
  livePoll: (<path d="M5 20V10M12 20V4M19 20v-7" />),
  gamesArena: (<><path d="M6 9h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L15 15H9l-1.6 1.8A3 3 0 0 1 2 15v-2a4 4 0 0 1 4-4Z" /><path d="M7 12v3M5.5 13.5h3" /></>),
  smartShot: (<path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V5Z" />),
  soundEffects: (<><path d="M9 18V6l10-2v11" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="15" r="2.5" /></>),
  liveStudio: (<><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></>),
  studioEditor: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M8 5v14" /></>),
  obsLink: (<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></>),
  streamSummary: (<><path d="M6 3h9l4 4v14H6V3Z" /><path d="M9 12h7M9 16h7" /></>),
  streamDoctor: (<><path d="M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9Z" /><path d="M4 12h4l2-3 3 6 2-3h5" /></>),
  categories: (<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
  viewerLoyalty: (<path d="M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9Z" />),
  profile: (<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></>),
  settings: (<><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" /></>),
};


function BroadcastIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
      <path d="M8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="wave-1" />
      <path d="M5.6 18.4a9.2 9.2 0 0 1 0-12.8M18.4 5.6a9.2 9.2 0 0 1 0 12.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className="wave-2" />
    </svg>
  );
}

function EyeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M2.5 12S6 5.2 12 5.2 21.5 12 21.5 12 18 18.8 12 18.8 2.5 12 2.5 12Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3.2" fill="currentColor" />
      <circle cx="13.1" cy="10.9" r="1" fill="#0b0b0d" />
    </svg>
  );
}

function PeopleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="9" cy="8.2" r="3.4" fill="currentColor" />
      <path d="M2.8 19.6c.7-3.2 3.1-5 6.2-5s5.5 1.8 6.2 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="17.2" cy="9.4" r="2.6" fill="currentColor" opacity="0.65" />
      <path d="M16.4 14.9c2.4.3 4.2 1.9 4.8 4.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}


function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3l7 2.6v5.2c0 4.6-3 8.1-7 10.2-4-2.1-7-5.6-7-10.2V5.6L12 3Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M9 11.6l2.1 2.1L15.4 9.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GemIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M7 4h10l3.4 5L12 20 3.6 9 7 4Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M3.6 9h16.8M12 20L8.6 9 12 4l3.4 5L12 20Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" opacity="0.75" />
    </svg>
  );
}

function GiftIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="8" width="17" height="4" rx="1" stroke="currentColor" strokeWidth="1.9" />
      <path d="M5.5 12v8h13v-8M12 8v12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M12 8c-4.5 0-5.6-4.6-2.8-4.6C11.4 3.4 12 8 12 8Zm0 0c4.5 0 5.6-4.6 2.8-4.6C12.6 3.4 12 8 12 8Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
    </svg>
  );
}

function ChartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 20V10M10 20V4M16 20v-8M21 20H3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M4 13l6-5 5 3 5-6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
    </svg>
  );
}

function SparkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.5l1.9 6.1 6.1 1.9-6.1 1.9L12 18.5l-1.9-6.1L4 10.5l6.1-1.9L12 2.5Z" />
      <path d="M19 15.5l.8 2.4 2.4.8-2.4.8-.8 2.4-.8-2.4-2.4-.8 2.4-.8.8-2.4Z" opacity="0.7" />
    </svg>
  );
}

function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="none" stroke="#bfff3c" strokeWidth="4" />
      <path d="M27 22.5v19l16-9.5-16-9.5Z" fill="#ffffff" />
      <path d="M14 46a27 27 0 0 0 36 0" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

const inputClass =
  "h-[48px] w-full rounded-xl border border-[#2c2c30] bg-[#131315] px-4 text-[15px] text-white placeholder:text-[#8e8e93] outline-none transition focus:border-[#bfff3c]/70 focus:ring-2 focus:ring-[#bfff3c]/25";
const labelClass = "mb-2 block text-sm font-medium text-[#e8e8ea]";
const cardClass = "rounded-2xl border border-white/10 bg-[#101013] p-4 sm:p-5";

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition ${on ? "bg-[#bfff3c]" : "bg-[#2c2c30]"}`}
    >
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "start-7" : "start-1"}`} />
    </button>
  );
}


type SubTool = { id: Section; ar: string; en: string; badge?: string; descAr: string; descEn: string };
const SUBTOOLS: SubTool[] = [
  { id: "kickLink", ar: "ربط Kick", en: "Link Kick", badge: "NEW", descAr: "اربط قناتك على Kick لتصلك أحداثها مباشرة.", descEn: "Link your Kick channel so its events reach you live." },
  { id: "kickAlerts", ar: "تنبيهات Kick", en: "Kick alerts", descAr: "تنبيهات هدايا ومتابعات قناتك على Kick.", descEn: "Gift and follow alerts for your Kick channel." },
  { id: "kickOverlays", ar: "تركيبات Kick", en: "Kick overlays", descAr: "عناصر أوفرلاي خاصة ببث Kick.", descEn: "Overlay elements made for Kick streams." },
  { id: "smartAlerts", ar: "تنبيهاتي الذكية", en: "My smart alerts", descAr: "تنبيهات ذكية تتعلم من بثك وتظهر بالوقت الصح.", descEn: "Smart alerts that learn from your stream and show at the right moment." },
  { id: "supportFrames", ar: "إطارات الدعم", en: "Support frames", descAr: "إطارات جميلة حول تنبيهات الداعمين.", descEn: "Beautiful frames around supporter alerts." },
  { id: "idWords", ar: "كلمات الـ ID والنصوص", en: "ID words & texts", badge: "NEW", descAr: "نصوص وكلمات مخصصة تظهر مع التنبيهات.", descEn: "Custom texts and words shown with alerts." },
  { id: "waitingScreens", ar: "شاشات الانتظار", en: "Waiting screens", descAr: "شاشة «بنبدأ قريباً» قبل البث وبين الفقرات.", descEn: "A starting-soon screen before the stream and between segments." },
  { id: "backgrounds", ar: "الخلفيات", en: "Backgrounds", descAr: "خلفيات جاهزة لمشاهد بثك.", descEn: "Ready-made backgrounds for your stream scenes." },
  { id: "animations", ar: "الرسوم المتحركة", en: "Animations", descAr: "حركات وحيويات تظهر مع الهدايا والأحداث.", descEn: "Motions and animations that play with gifts and events." },
  { id: "streamEnhance", ar: "تحسينات البث", en: "Stream enhancements", descAr: "لمسات تحسّن شكل بثك وتفاعل مشاهديك.", descEn: "Touches that improve your stream look and viewer engagement." },
  { id: "giftStore3d", ar: "متجر الهدايا 3D", en: "3D gift store", descAr: "هدايا ثلاثية الأبعاد تظهر فوق بثك.", descEn: "Three-dimensional gifts that appear over your stream." },
  { id: "vipEntry", ar: "دخول الـ VIP", en: "VIP entry", descAr: "دخول مميز لكبار داعميك عند انضمامهم للبث.", descEn: "A special entrance for your top supporters when they join." },
  { id: "giftList", ar: "قائمة الهدايا", en: "Gift list", descAr: "قائمة الهدايا وقيمها مرتبة قدامك.", descEn: "Your gifts and their values, organized in front of you." },
  { id: "wheel", ar: "عجلة الحظ", en: "Prize wheel", descAr: "عجلة حظ لمشاهديك أثناء البث.", descEn: "A prize wheel for your viewers during the stream." },
  { id: "livePoll", ar: "التصويت المباشر", en: "Live poll", descAr: "تصويت مباشر يشارك فيه مشاهدوك.", descEn: "A live poll your viewers vote in." },
  { id: "gamesArena", ar: "ساحة الألعاب", en: "Games arena", descAr: "ألعاب وتحديات تفاعلية مع المشاهدين.", descEn: "Interactive games and challenges with viewers." },
  { id: "smartShot", ar: "الشوت الذكي", en: "Smart shot", descAr: "لقطات ذكية تلتقط أجمل لحظات بثك.", descEn: "Smart shots that capture your stream's best moments." },
  { id: "soundEffects", ar: "المؤثرات الصوتية", en: "Sound effects", descAr: "مؤثرات صوتية للأحداث والهدايا.", descEn: "Sound effects for events and gifts." },
  { id: "liveStudio", ar: "Live Studio", en: "Live Studio", badge: "PREMIUM", descAr: "استديو بث متكامل من المتصفح.", descEn: "A complete streaming studio from the browser." },
  { id: "studioEditor", ar: "محرر الاستديو", en: "Studio editor", descAr: "رتّب مشاهد وعناصر استديو بثك.", descEn: "Arrange your stream studio scenes and elements." },
  { id: "obsLink", ar: "ربط OBS", en: "Link OBS", descAr: "اربط OBS لتصلك عناصر Tik Fynum مباشرة.", descEn: "Link OBS so Tik Fynum elements reach it directly." },
  { id: "streamSummary", ar: "ملخص البث", en: "Stream summary", descAr: "ملخص بثك: الهدايا والتفاعلات والأهداف.", descEn: "Your stream summary: gifts, events and goals." },
  { id: "streamDoctor", ar: "طبيب البث", en: "Stream doctor", descAr: "فحص سريع لصحة إعدادات بثك.", descEn: "A quick health check of your stream setup." },
  { id: "categories", ar: "التصنيفات", en: "Categories", descAr: "صنّف أدواتك ومشاهدك بترتيبك الخاص.", descEn: "Organize your tools and scenes your way." },
  { id: "viewerLoyalty", ar: "ولاء المشاهدين", en: "Viewer loyalty", descAr: "نقاط ومكافآت لمشاهديك الأوفياء.", descEn: "Points and rewards for your loyal viewers." },
  { id: "profile", ar: "الملف الشخصي", en: "Profile", descAr: "ملفك الشخصي كما يراه المشاهدون.", descEn: "Your profile as viewers see it." },
];

export function Dashboard({
  session,
  lang,
  onSwitchLang,
  onLogout,
}: {
  session: Session;
  lang: Lang;
  onSwitchLang: () => void;
  onLogout: () => void;
}) {
  const t = STRINGS[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";
  const [section, setSection] = useState<Section>("overview");
  const [data, setData] = useState<DashboardData | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [channelCheck, setChannelCheck] = useState<{
    kick: { status: string; username: string | null; followers: number | null; live: boolean; viewers: number | null; title: string | null } | null;
    tiktok: { status: string; authorName: string | null } | null;
  } | null>(null);
  const checkMutation = useMutation({
    mutationFn: (d: DashboardData) =>
      api.checkChannels({
        sessionToken: session.token,
        tiktokUsername: d.tiktokUsername,
        kickUsername: d.kickUsername,
      }),
    onSuccess: (r) => {
      if (!r.error) {
        setChannelCheck({ kick: r.kick, tiktok: r.tiktok });
        const ok = r.tiktok?.status === "ok" || r.kick?.status === "ok";
        setConnectMsg(ok ? "ok" : "fail");
      }
    },
  });
  const [alertPreview, setAlertPreview] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ kick: false, appearance: false, voice: false, studio: false });
  const [ttsText, setTtsText] = useState("");
  const [spinResult, setSpinResult] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);
  const loadedRef = useRef(false);

  const settingsQuery = useQuery({
    queryKey: ["dashboard-settings", session.email],
    queryFn: () => api.getDashboardSettings({ sessionToken: session.token }),
  });

  useEffect(() => {
    if (settingsQuery.data?.error === "unauthorized") {
      onLogout();
      return;
    }
    if (settingsQuery.data && !loadedRef.current) {
      loadedRef.current = true;
      const saved = settingsQuery.data.data;
      setData(
        saved
          ? {
              ...DEFAULTS,
              ...saved,
              overlays: {
                ...DEFAULTS.overlays,
                ...saved.overlays,
                design: saved.overlays.design ?? "",
                favorites: saved.overlays.favorites ?? [],
                color: saved.overlays.color ?? "#bfff3c",
                size: saved.overlays.size ?? 100,
                position: saved.overlays.position ?? "bottom",
              },
              goalList: saved.goalList ?? [],
              alerts: {
                ...DEFAULTS.alerts,
                ...saved.alerts,
                template: saved.alerts.template ?? "",
                favorites: saved.alerts.favorites ?? [],
                library: saved.alerts.library ?? [],
              },
              actions: { ...DEFAULTS.actions, ...saved.actions },
              tts: { ...DEFAULTS.tts, ...saved.tts },
              chat: { ...DEFAULTS.chat, ...saved.chat },
              streamlabsUsername: saved.streamlabsUsername ?? "",
              events: saved.events ?? [],
              tools: saved.tools ?? {},
              toolTexts: saved.toolTexts ?? {},
              bio: { ...DEFAULTS.bio, ...saved.bio, displayName: saved.bio.displayName || session.name },
              social: {
                ...SOCIAL_DEFAULTS,
                ...(saved.social ?? {}),
                accounts: { ...SOCIAL_DEFAULTS.accounts, ...(saved.social?.accounts ?? {}) },
              },
            }
          : { ...DEFAULTS, bio: { ...DEFAULTS.bio, displayName: session.name } },
      );
    }
  }, [settingsQuery.data, session.name, onLogout]);

  const save = useMutation({
    mutationFn: (next: DashboardData) => api.saveDashboardSettings({ sessionToken: session.token, data: next }),
    onSuccess: (res) => {
      if (!res.ok && res.error === "unauthorized") onLogout();
      else setSaveState(res.ok ? "saved" : "failed");
    },
    onError: () => setSaveState("failed"),
  });
  const saveRef = useRef(save.mutate);
  saveRef.current = save.mutate;

  function update(next: DashboardData) {
    setData(next);
    setSaveState("saving");
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => saveRef.current(next), 700);
  }
  const overlayTokenQuery = useQuery({
    queryKey: ["overlay-token", session.token],
    queryFn: () => api.getOverlayToken({ sessionToken: session.token }),
    enabled: section === "overlays" || section === "bio" || section === "goals",
  });
  const [linkCopied, setLinkCopied] = useState(false);
  const [badgeCopied, setBadgeCopied] = useState<string | null>(null);
  const [galleryTab, setGalleryTab] = useState<"gallery" | "library" | "favorites">("gallery");
  const [galleryFilter, setGalleryFilter] = useState<"all" | "popular" | "favorites" | "new">("all");
  const [galleryEvent, setGalleryEvent] = useState<string>("all");
  const [galleryStyle, setGalleryStyle] = useState<string>("all");
  const [gallerySearch, setGallerySearch] = useState("");
  const [previewTpl, setPreviewTpl] = useState<string | null>(null);
  const [previewReplay, setPreviewReplay] = useState(0);
  const [ovFilter, setOvFilter] = useState<"all" | "popular" | "favorites" | "new">("all");
  const [ovCategory, setOvCategory] = useState<string>("all");
  const [ovSearch, setOvSearch] = useState("");
  const [ovPreview, setOvPreview] = useState<string | null>(null);
  const [widgetTab1, setWidgetTab1] = useState<WidgetKey | "all">("all");
  const [widgetTab2, setWidgetTab2] = useState<WidgetKey | "all">("all");
  const [widgetRevealed2, setWidgetRevealed2] = useState(false);
  const [widgetTest1, setWidgetTest1] = useState(0);
  const [widgetTest2, setWidgetTest2] = useState(0);
  const [widgetDemo1, setWidgetDemo1] = useState(false);
  const [widgetDemo2, setWidgetDemo2] = useState(false);
  const [widgetSound, setWidgetSound] = useState(true);
  const [widgetCopied, setWidgetCopied] = useState<string | null>(null);
  const statsQuery = useQuery({
    queryKey: ["platform-stats", session.token],
    queryFn: () => api.platformStats({ sessionToken: session.token }),
    enabled: section === "overview",
    refetchInterval: 60000,
  });
  const overlayToken = overlayTokenQuery.data?.token ?? null;
  const inFrame = window.self !== window.top;
  const overlayLink = overlayToken
    ? `${window.location.origin}${window.location.pathname}#overlay=${overlayToken}`
    : null;

  const [connectMsg, setConnectMsg] = useState<string | null>(null);
  const autoCheckedRef = useRef(false);
  useEffect(() => {
    if (!data || autoCheckedRef.current) return;
    if (data.tiktokUsername.trim() || data.kickUsername.trim()) {
      autoCheckedRef.current = true;
      checkMutation.mutate(data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  useEffect(() => {
    if (section !== "overview" || !data) return;
    if (!data.tiktokUsername.trim() && !data.kickUsername.trim()) return;
    const id = window.setInterval(() => checkMutation.mutate(data), 60000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, data?.tiktokUsername, data?.kickUsername]);

  const patch = (partial: Partial<DashboardData>) => data && update({ ...data, ...partial });

  const sections: { id: Section; label: string; badge?: string }[] = [
    { id: "overview", label: t.overview },
    { id: "actions", label: t.actions },
    { id: "overlays", label: t.overlays },
    { id: "goals", label: t.goals },
    { id: "commentator", label: t.commentator, badge: "NEW" },
    { id: "tts", label: t.tts },
    { id: "chat", label: t.chat },
    { id: "events", label: t.events },
    { id: "games", label: t.games },
    { id: "streamlabs", label: t.streamlabs },
    { id: "bio", label: t.bio },
  ];
  const allLabels: Record<Section, string> = {
    overview: t.overview, actions: t.actions, alerts: t.alerts, overlays: t.overlays,
    goals: t.goals, commentator: t.commentator, tts: t.tts, chat: t.chat,
    events: t.events, games: t.games, streamlabs: t.streamlabs, bio: t.bio, settings: t.settings,
    ...Object.fromEntries(SUBTOOLS.map((x) => [x.id, lang === "ar" ? x.ar : x.en])),
  } as Record<Section, string>;
  const groups: { id: string; label: string; items: Section[] }[] = [
    { id: "kick", label: t.kickPlatform, items: ["kickLink", "kickAlerts", "kickOverlays"] },
    {
      id: "appearance",
      label: t.appearanceGroup,
      items: ["smartAlerts", "supportFrames", "idWords", "waitingScreens", "backgrounds", "animations", "streamEnhance", "giftStore3d", "vipEntry", "giftList"],
    },
    {
      id: "voice",
      label: t.voiceGroup,
      items: ["wheel", "livePoll", "gamesArena", "smartShot", "commentator", "soundEffects"],
    },
    {
      id: "studio",
      label: t.studioGroup,
      items: ["liveStudio", "studioEditor", "obsLink", "streamSummary", "streamDoctor", "categories", "viewerLoyalty", "profile"],
    },
  ];
  const subLabel = (id: Section): string => {
    if (id === "commentator") return lang === "ar" ? "المعلق الصوتي" : "Voice commentator";
    const tool = SUBTOOLS.find((x) => x.id === id);
    return tool ? (lang === "ar" ? tool.ar : tool.en) : allLabels[id];
  };
  function go(next: Section) {
    setSection(next);
    setDrawerOpen(false);
  }

  const checks = data
    ? [
        { done: Boolean(data.tiktokUsername.trim() || data.kickUsername.trim()), label: t.checkChannel, go: "overview" as Section },
        { done: data.alerts.enabled, label: t.checkAlerts, go: "alerts" as Section },
        { done: Boolean(data.goal.title.trim()), label: t.checkGoal, go: "goals" as Section },
        { done: Boolean(data.bio.username.trim() && data.bio.links.length > 0), label: t.checkBio, go: "bio" as Section },
      ]
    : [];
  const setupPct = checks.length ? Math.round((checks.filter((c) => c.done).length / checks.length) * 100) : 0;
  const goalPct = data ? Math.min(100, Math.round((data.goal.current / Math.max(1, data.goal.target)) * 100)) : 0;

  function testVoice() {
    try {
      const utterance = new SpeechSynthesisUtterance(t.testPhrase);
      utterance.lang = lang === "ar" ? "ar-SA" : "en-US";
      utterance.rate = data?.commentator.voice === "energetic" ? 1.1 : data?.commentator.voice === "calm" ? 0.9 : 1.05;
      utterance.pitch = data?.commentator.voice === "funny" ? 1.4 : 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch {
      /* text preview below still shows the phrase */
    }
  }


  const sidebarContent = (
    <div className="flex h-full flex-col overflow-y-auto px-3 pb-5 pt-6">
      <div className="relative rounded-3xl bg-[radial-gradient(70%_90%_at_50%_0%,rgba(191,255,60,0.14),transparent)] px-2 pb-3 pt-1 text-center">
        <button
          type="button"
          onClick={() => setFlipped((v) => !v)}
          aria-label={t.flipSidebar}
          className="absolute end-1 top-1 flex h-9 w-9 items-center justify-center rounded-full text-[#d8f34e] transition hover:bg-white/5"
        >
          <Icon className="h-5 w-5"><path d="M7 4 3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8" /></Icon>
        </button>
        <div className="flex justify-center"><LogoMark className="h-11 w-11" /></div>
        <p className="mt-1.5 text-[15px] font-bold" dir="ltr">{t.brand}</p>
        <p className="mt-0.5 text-[13px] font-semibold text-white/85" dir="ltr">2027 ❄ ❄ ❄</p>
      </div>

      <nav className="mt-6 space-y-0.5" aria-label={t.dashboard}>
        {sections.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              aria-current={active ? "page" : undefined}
              className={`relative flex w-full items-center gap-3 rounded-[14px] px-4 py-[9px] text-[15px] transition ${
                active
                  ? "bg-gradient-to-l from-white/[0.14] to-white/[0.05] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_24px_rgba(0,0,0,0.35)]"
                  : "font-medium text-[#d6d6d9] hover:bg-white/5"
              }`}
            >
              {active && <span className="absolute end-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-[#bfff3c] shadow-[0_0_12px_rgba(191,255,60,0.9)]" aria-hidden="true" />}
              <span className={active ? "text-[#d8f34e]" : item.id === "commentator" ? "text-[#4ade80]" : "text-[#c9c9cd]"}>
                <Icon className="h-[22px] w-[22px]">{icons[item.id]}</Icon>
              </span>
              <span className="truncate">{item.label}</span>
              {item.badge && (
                <span className="ms-auto rounded-md bg-[#8b5cf6] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white" dir="ltr">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-4 space-y-0.5 border-t border-white/10 pt-3">
        {groups.map((group) => {
          const open = Boolean(openGroups[group.id]);
          return (
            <div key={group.id} className="border-b border-white/5 pb-1 last:border-0">
              <button
                type="button"
                onClick={() => setOpenGroups((g) => ({ ...g, [group.id]: !g[group.id] }))}
                aria-expanded={open}
                className="flex w-full items-center gap-3 rounded-[14px] px-4 py-[9px] text-[15px] font-medium text-[#d6d6d9] transition hover:bg-white/5"
              >
                {group.id === "kick" ? (
                  <span className="flex h-[22px] w-[22px] items-center justify-center rounded-md bg-[#53fc18] text-[14px] font-black text-black" dir="ltr">K</span>
                ) : (
                  <span className="text-[#c9c9cd]"><Icon className="h-[22px] w-[22px]">{icons[group.items[0] ?? "settings"]}</Icon></span>
                )}
                <span className="truncate">{group.label}</span>
                <span className={`ms-auto text-[#9a9aa0] transition-transform ${open ? "-rotate-90" : ""}`} aria-hidden="true">‹</span>
              </button>
              {open && (
                <div className="space-y-0.5 pb-2">
                  {group.items.map((id) => {
                    const tool = SUBTOOLS.find((x) => x.id === id);
                    const active = section === id || (id === "smartAlerts" && section === "alerts");
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => go(id === "smartAlerts" ? "alerts" : id)}
                        aria-current={active ? "page" : undefined}
                        className={`relative flex w-full items-center gap-3 rounded-[14px] px-4 py-[8px] text-[14.5px] transition ${
                          active ? "bg-white/[0.09] font-bold text-white" : "font-medium text-[#d6d6d9] hover:bg-white/5"
                        }`}
                      >
                        {active && <span className="absolute end-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-[#bfff3c]" aria-hidden="true" />}
                        <span className={active ? "text-[#d8f34e]" : id.startsWith("kick") ? "text-[#53fc18]" : "text-[#c9c9cd]"}>
                          <Icon className="h-[21px] w-[21px]">{icons[id]}</Icon>
                        </span>
                        <span className="truncate">{subLabel(id)}</span>
                        {tool?.badge && (
                          <span className="ms-auto rounded-md bg-gradient-to-l from-[#8b5cf6] to-[#c084fc] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white" dir="ltr">
                            {tool.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {group.id === "kick" && data && (
                    <div className="px-4 pb-2 pt-2">
                      <label htmlFor="kick-user-side" className={labelClass}>{t.kickUser}</label>
                      <input id="kick-user-side" aria-label={t.kickUser} dir="ltr" placeholder={t.usernamePlaceholder} value={data.kickUsername} {...FIELDS.checkChannels.kickUsername}
                        onChange={(e) => patch({ kickUsername: e.target.value.replace(/^@/, "") })} className={inputClass} />
                      <p className="mt-1.5 text-[13px] text-[#9a9aa0]">{data.kickUsername.trim() ? t.savedChannel : t.notSavedChannel}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-auto space-y-2 pt-6">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#bfff3c] to-[#22d3ee] text-[17px] font-black text-black">
            {session.name.slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold" dir="ltr">{session.name}</p>
            <p className="text-[11px] font-semibold tracking-wider text-[#9a9aa0]" dir="ltr">{t.freePlan}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSwitchLang}
          aria-label={t.switchLang}
          className="flex w-full items-center gap-3 rounded-[14px] px-4 py-[9px] text-[15px] font-medium text-[#d6d6d9] transition hover:bg-white/5"
        >
          <span className="text-[#d8f34e]">
            <Icon className="h-[22px] w-[22px]"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></Icon>
          </span>
          <span>{t.switchLang}</span>
          <span className="ms-auto rounded-md border border-white/20 px-2 py-0.5 text-[11px] font-bold text-[#c9c9cd]" dir="ltr">
            {lang === "ar" ? "EN" : "AR"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => go("settings")}
          aria-current={section === "settings" ? "page" : undefined}
          className={`relative flex w-full items-center gap-3 rounded-[14px] px-4 py-[9px] text-[15px] transition ${
            section === "settings" ? "bg-white/[0.09] font-bold text-white" : "font-medium text-[#d6d6d9] hover:bg-white/5"
          }`}
        >
          {section === "settings" && <span className="absolute end-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-[#bfff3c]" aria-hidden="true" />}
          <span className={section === "settings" ? "text-[#d8f34e]" : "text-[#c9c9cd]"}>
            <Icon className="h-[22px] w-[22px]">{icons.settings}</Icon>
          </span>
          {t.settings}
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="h-[50px] w-full rounded-2xl bg-gradient-to-l from-[#7f1d2d] to-[#b91c3c] text-[16px] font-bold text-white shadow-[0_10px_30px_rgba(185,28,60,0.35)] transition hover:brightness-110 active:scale-[0.99]"
        >
          {t.exit}
        </button>
      </div>
    </div>
  );

  return (
    <div dir={dir} className="relative min-h-dvh bg-[#07070a] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_40%_at_80%_0%,rgba(191,255,60,0.08),transparent),radial-gradient(50%_35%_at_10%_100%,rgba(124,58,237,0.12),transparent)]" />
      <div className="relative flex w-full">
        {/* sidebar — desktop, reference layout */}
        <aside
          style={{ order: flipped ? 2 : 1 }}
          className="sticky top-0 hidden h-dvh w-[272px] shrink-0 border-e border-white/10 bg-[#0a0f0d] lg:block"
        >
          {sidebarContent}
        </aside>

        {/* sidebar — phone drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button type="button" aria-label={t.menu} onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/70" />
            <aside className={`card-in absolute inset-y-0 w-[300px] max-w-[85vw] bg-[#0a0f0d] shadow-2xl ${flipped ? "end-0" : "start-0"}`}>
              {sidebarContent}
            </aside>
          </div>
        )}

        <div style={{ order: flipped ? 1 : 2 }} className="min-w-0 flex-1 px-4 pb-24 pt-safe sm:px-5 lg:px-7 lg:pb-12">
          {/* header */}
          <header className="flex items-center justify-between gap-3 py-3">
            <div className="flex items-center gap-3 lg:hidden">
              <button type="button" onClick={() => setDrawerOpen(true)} aria-label={t.menu}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition hover:bg-white/5">
                <Icon className="h-5 w-5"><path d="M4 7h16M4 12h16M4 17h16" /></Icon>
              </button>
              <LogoMark className="h-9 w-9" />
              <p className="text-[16px] font-bold" dir="ltr">{t.brand}</p>
            </div>
            <p className="hidden text-sm text-[#9a9aa0] lg:block" role="status">
              {saveState === "saving" ? t.saving : saveState === "saved" ? t.saved : saveState === "failed" ? t.saveFailed : ""}
            </p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onSwitchLang} aria-label={t.switchLang} className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium transition hover:bg-white/5">
                {t.switchLang}
              </button>
            </div>
          </header>

          <p className="py-1 text-[13px] text-[#9a9aa0] lg:hidden" role="status">
            {saveState === "saving" ? t.saving : saveState === "saved" ? t.saved : saveState === "failed" ? t.saveFailed : ""}
          </p>

          {!data ? (
            <p className="py-20 text-center text-[#b8b8bc]" role="status">{t.loading}</p>
          ) : section === "overview" ? (
            <main className="card-in space-y-4 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] py-1.5 pe-4 ps-1.5 text-[13px] font-semibold">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#bfff3c]/15 font-bold text-[#bfff3c]">
                    {session.name.slice(0, 1)}
                  </span>
                  {session.name}
                </span>
                <div className="flex min-w-[240px] flex-1 items-center gap-2 sm:max-w-[420px]">
                  <input
                    aria-label={t.tiktokUser}
                    dir="ltr"
                    placeholder="TikTok"
                    value={data.tiktokUsername}
                    {...FIELDS.checkChannels.tiktokUsername}
                    onChange={(e) => patch({ tiktokUsername: e.target.value.replace(/^@/, "").replace(/\s/g, "") })}
                    className="h-11 min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-3 text-[14px] text-white placeholder:text-[#8a8a90]"
                  />
                  <input
                    aria-label={t.kickUser}
                    dir="ltr"
                    placeholder="Kick"
                    value={data.kickUsername}
                    {...FIELDS.checkChannels.kickUsername}
                    onChange={(e) => patch({ kickUsername: e.target.value.replace(/^@/, "").replace(/\s/g, "") })}
                    className="h-11 w-[104px] shrink-0 rounded-xl border border-white/12 bg-white/[0.04] px-3 text-[14px] text-white placeholder:text-[#8a8a90]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!data) return;
                      if (!data.tiktokUsername.trim() && !data.kickUsername.trim()) {
                        setConnectMsg("empty");
                        return;
                      }
                      setConnectMsg(null);
                      checkMutation.mutate(data);
                    }}
                    disabled={checkMutation.isPending}
                    className="btn-lime h-11 shrink-0 rounded-xl px-5 text-[14px] font-bold text-black disabled:opacity-50"
                  >
                    {checkMutation.isPending ? t.checking : t.connectBtn}
                  </button>
                </div>
                <span
                  className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${
                    channelCheck?.tiktok?.status === "ok" || channelCheck?.kick?.status === "ok"
                      ? "bg-[#bfff3c]/15 text-[#bfff3c]"
                      : "bg-red-500/15 text-red-400"
                  }`}
                >
                  ● {channelCheck?.tiktok?.status === "ok" || channelCheck?.kick?.status === "ok" ? t.connected : t.notConnected}
                </span>
                <button
                  type="button"
                  onClick={onSwitchLang}
                  aria-label={lang === "ar" ? "English" : "العربية"}
                  className="rounded-full border border-white/12 px-3 py-1.5 text-[12px] font-semibold text-[#d6d6d9] transition hover:bg-white/8"
                >
                  🌐 {lang === "ar" ? "AR عربي" : "EN English"}
                </button>
              </div>

              {connectMsg && (
                <p
                  role="status"
                  className={`rounded-2xl border px-4 py-3 text-[13.5px] font-medium ${
                    connectMsg === "ok"
                      ? "border-[#bfff3c]/35 bg-[#bfff3c]/10 text-[#d8ffa0]"
                      : "border-red-500/30 bg-red-500/10 text-red-300"
                  }`}
                >
                  {connectMsg === "ok" ? t.connectOk : connectMsg === "empty" ? t.connectEmpty : t.connectFail}
                  {connectMsg === "ok" && channelCheck?.tiktok?.authorName ? ` (${channelCheck.tiktok.authorName})` : ""}
                </p>
              )}

              <section
                className="home-hero home-rise relative overflow-hidden rounded-[28px] border border-[#bfff3c]/30 p-5 sm:p-8"
                style={{ background: "radial-gradient(120% 160% at 85% 0%, #1d3a08 0%, #0b0f06 55%, #07070c 100%)" }}
                aria-label={t.streamSpace}
              >
                <div className="flex flex-wrap items-center justify-between gap-5">
                  <div className="min-w-[240px] flex-1">
                    <p className="text-[12px] font-bold tracking-wide text-[#bfff3c]">
                      Tik Fynum · {t.creatorStudio}
                    </p>
                    <h1 className="mt-2 bg-gradient-to-l from-white via-white to-[#bfff3c] bg-clip-text text-[38px] font-black leading-tight text-transparent sm:text-[52px]">{t.streamSpace}</h1>
                    <p className="mt-2 max-w-[480px] text-[15px] leading-relaxed text-[#c9c9cd]">{t.streamSpaceSub}</p>
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSection("alerts")}
                        className="btn-lime h-12 rounded-2xl px-6 text-[15px] font-bold text-black"
                      >
                        {t.alertsGalleryBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("overlays")}
                        className="h-12 rounded-2xl border border-white/20 bg-white/[0.05] px-6 text-[15px] font-semibold transition hover:bg-white/10"
                      >
                        {t.setupSceneBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("streamDoctor")}
                        className="h-12 rounded-2xl px-4 text-[15px] font-semibold text-[#d6d6d9] transition hover:bg-white/5"
                      >
                        {t.startGuideBtn}
                      </button>
                    </div>
                  </div>
                  <div className="badge-halo logo-orbit flex h-32 w-32 shrink-0 items-center justify-center rounded-full border-2 border-[#bfff3c]/60 bg-black/50 backdrop-blur sm:h-44 sm:w-44" aria-hidden="true">
                    <LogoMark className="h-20 w-20 sm:h-24 sm:w-24" />
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-3">
                  {(() => {
                    const isConnected = channelCheck?.tiktok?.status === "ok" || channelCheck?.kick?.status === "ok";
                    const isLive = !!channelCheck?.kick?.live;
                    const tile =
                      "group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-3.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,.07),0_14px_30px_-16px_rgba(0,0,0,.8)] backdrop-blur transition-all duration-500 hover:-translate-y-0.5 hover:border-[#bfff3c]/40";
                    const iconCircle =
                      "logo-orbit mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/15 backdrop-blur transition-transform duration-500 group-hover:scale-110";
                    return (
                      <>
                        <div className={tile}>
                          <span className={`${iconCircle} ${isLive ? "bg-gradient-to-br from-red-400/35 to-red-600/15 text-red-300 shadow-[0_0_26px_rgba(239,68,68,.5)]" : isConnected ? "bg-gradient-to-br from-[#d8ff7a]/35 to-[#8fe000]/15 text-[#d8ff7a] shadow-[0_0_26px_rgba(191,255,60,.5)]" : "bg-gradient-to-br from-white/12 to-white/[0.03] text-zinc-300 shadow-[0_0_18px_rgba(255,255,255,.12)]"}`} aria-hidden="true"><BroadcastIcon className="icon-breathe h-6 w-6" /></span>
                          <p className="mt-2 text-[11px] font-medium text-[#9a9aa0]">{t.connected}</p>
                          <p className={`mt-1 flex items-center justify-center gap-1.5 text-[15px] font-black transition-colors duration-500 sm:text-[17px] ${isLive ? "text-red-400" : isConnected ? "text-[#bfff3c]" : "text-white"}`}>
                            <span className={`h-2.5 w-2.5 rounded-full ${isLive ? "pulse-dot bg-red-500" : isConnected ? "pulse-dot bg-[#bfff3c]" : "bg-zinc-500"}`} aria-hidden="true" />
                            {isLive ? t.liveNow : isConnected ? t.connected : t.notConnected}
                          </p>
                        </div>
                        <div className={tile}>
                          <span className={`${iconCircle} bg-gradient-to-br from-sky-300/35 to-sky-600/15 text-sky-300 shadow-[0_0_26px_rgba(56,189,248,.5)]`} aria-hidden="true"><EyeIcon className="icon-breathe h-6 w-6" /></span>
                          <p className="mt-2 text-[11px] font-medium text-[#9a9aa0]">{t.viewersNow}</p>
                          <p className="mt-1 bg-gradient-to-l from-white to-sky-300 bg-clip-text text-[15px] font-black text-transparent transition-all duration-500 sm:text-[19px]" dir="ltr">
                            {channelCheck?.kick?.status === "ok"
                              ? channelCheck.kick.live
                                ? (channelCheck.kick.viewers ?? 0).toLocaleString()
                                : `0 · ${t.notLiveNow}`
                              : !data.tiktokUsername.trim() && !data.kickUsername.trim()
                                ? t.waitingLink
                                : "—"}
                          </p>
                        </div>
                        <div className={tile}>
                          <span className={`${iconCircle} bg-gradient-to-br from-violet-300/35 to-violet-600/15 text-violet-300 shadow-[0_0_26px_rgba(167,139,250,.5)]`} aria-hidden="true"><PeopleIcon className="icon-breathe h-6 w-6" /></span>
                          <p className="mt-2 text-[11px] font-medium text-[#9a9aa0]">{t.followersLabel}</p>
                          <p className="mt-1 bg-gradient-to-l from-white to-violet-300 bg-clip-text text-[15px] font-black text-transparent transition-all duration-500 sm:text-[19px]" dir="ltr">
                            {channelCheck?.kick?.followers !== null && channelCheck?.kick?.followers !== undefined
                              ? channelCheck.kick.followers.toLocaleString()
                              : channelCheck?.kick?.status === "ok"
                                ? t.followersNA
                                : !data.tiktokUsername.trim() && !data.kickUsername.trim()
                                  ? t.waitingLink
                                  : "—"}
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </div>
                {!data.tiktokUsername.trim() && !data.kickUsername.trim() && (
                  <p className="mt-4 rounded-xl bg-white/[0.04] px-4 py-3 text-center text-[13px] text-[#c9c9cd]">👆 {t.connectHint}</p>
                )}
              </section>

              <div className="grid gap-4 lg:grid-cols-2">
                <section className="glass-card home-rise" style={{ animationDelay: "80ms" }} aria-label={t.accountCard}>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="flex items-center gap-3 text-[17px] font-semibold"><span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 backdrop-blur bg-gradient-to-br from-[#d8ff7a]/30 to-[#8fe000]/10 text-[#d8ff7a] shadow-[0_0_22px_rgba(191,255,60,.4)]"><ShieldIcon className="icon-breathe h-5.5 w-5.5" /></span>{t.accountCard}</h2>
                    <span className="rounded-full bg-[#bfff3c]/12 px-3 py-1 text-[12px] font-bold text-[#bfff3c]">{t.signedInBadge}</span>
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
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold ${channelCheck?.tiktok?.status === "ok" ? "border-[#bfff3c]/40 bg-[#bfff3c]/10 text-[#d8ffa0]" : "border-white/12 bg-white/[0.04] text-[#9a9aa0]"}`}>
                      <span className={`h-2 w-2 rounded-full ${channelCheck?.tiktok?.status === "ok" ? "pulse-dot bg-[#bfff3c]" : "bg-zinc-500"}`} />
                      TikTok{data.tiktokUsername ? ` @${data.tiktokUsername}` : ""} · {channelCheck?.tiktok?.status === "ok" ? t.connected : t.notConnected}
                    </span>
                    <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold ${channelCheck?.kick?.status === "ok" ? "border-[#bfff3c]/40 bg-[#bfff3c]/10 text-[#d8ffa0]" : "border-white/12 bg-white/[0.04] text-[#9a9aa0]"}`}>
                      <span className={`h-2 w-2 rounded-full ${channelCheck?.kick?.live ? "pulse-dot bg-red-500" : channelCheck?.kick?.status === "ok" ? "pulse-dot bg-[#bfff3c]" : "bg-zinc-500"}`} />
                      Kick{data.kickUsername ? ` @${data.kickUsername}` : ""} · {channelCheck?.kick?.live ? t.liveNow : channelCheck?.kick?.status === "ok" ? t.connected : t.notConnected}
                    </span>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSection("settings")}
                      className="h-11 rounded-xl border border-white/15 px-5 text-[14px] font-semibold transition hover:bg-white/8"
                    >
                      {t.editAccount}
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="h-11 rounded-xl px-5 text-[14px] font-semibold text-red-400 transition hover:bg-red-500/10"
                    >
                      {t.signOutBtn}
                    </button>
                  </div>
                </section>
                <section
                  className="glass-card home-rise"
                  style={{ background: "linear-gradient(135deg, #101408, #101013 60%)" }}
                  aria-label={t.currentPlan}
                >
                  <h2 className="flex items-center gap-3 text-[17px] font-semibold"><span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 backdrop-blur bg-gradient-to-br from-amber-300/30 to-amber-600/10 text-amber-300 shadow-[0_0_22px_rgba(251,191,36,.4)]"><GemIcon className="icon-breathe h-5.5 w-5.5" /></span>{t.currentPlan}</h2>
                  <p className="mt-3 text-[24px] font-black">{t.freePlanName}</p>
                  <p className="mt-1 text-[13px] text-[#9a9aa0]">{t.noPaidSub}</p>
                  <div className="mt-5">
                    <div className="flex items-center justify-between text-[12px] text-[#9a9aa0]">
                      <span>{t.actionsUsed}</span>
                      <span className="font-bold text-white" dir="ltr">{Object.values(data.actions).filter(Boolean).length} / 3</span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-amber-200 to-amber-500 shadow-[0_0_16px_rgba(251,191,36,.55)] transition-all duration-700"
                        style={{ width: `${Math.min(100, (Object.values(data.actions).filter(Boolean).length / 3) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection("settings")}
                    className="btn-lime mt-5 h-12 w-full rounded-2xl text-[15px] font-bold text-black"
                  >
                    {t.viewPlans}
                  </button>
                </section>
              </div>

              <section className="glass-card home-rise" style={{ animationDelay: "140ms" }} aria-label={t.freeStart}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-3 text-[17px] font-semibold"><span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 backdrop-blur bg-gradient-to-br from-pink-300/30 to-pink-600/10 text-pink-300 shadow-[0_0_22px_rgba(244,114,182,.4)]"><GiftIcon className="icon-breathe h-5.5 w-5.5" /></span>{t.freeStart}</h2>
                  <span className="text-[14px] font-bold text-[#bfff3c]" dir="ltr">
                    {Object.values(data.actions).filter(Boolean).length} / 3 {t.actionsUsed}
                  </span>
                </div>
                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-pink-200 to-pink-500 shadow-[0_0_16px_rgba(244,114,182,.55)] transition-all duration-700"
                    style={{ width: `${Math.min(100, (Object.values(data.actions).filter(Boolean).length / 3) * 100)}%` }}
                  />
                </div>
                <ul className="mt-4 space-y-2.5 text-[14.5px] text-[#e8e8ea]">
                  {[t.freeFeature1, t.freeFeature2, t.freeFeature3, t.freeFeature4, t.freeFeature5].map((f) => (
                    <li key={f} className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#bfff3c]/15 text-[12px] font-bold text-[#bfff3c]">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="glass-card home-rise" style={{ animationDelay: "200ms" }} aria-label={t.platformActivity}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-3 text-[17px] font-semibold"><span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 backdrop-blur bg-gradient-to-br from-sky-300/30 to-sky-600/10 text-sky-300 shadow-[0_0_22px_rgba(56,189,248,.4)]"><ChartIcon className="icon-breathe h-5.5 w-5.5" /></span>{t.platformActivity} Tik Fynum</h2>
                  <span className="flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-[12px] font-bold text-red-400"><span className="pulse-dot h-2 w-2 rounded-full bg-red-500" />{t.liveNow}</span>
                </div>
                <p className="mt-4 text-[13px] text-[#9a9aa0]">{t.registeredAccounts}</p>
                <p className="bg-gradient-to-l from-[#eaffb0] to-[#bfff3c] bg-clip-text text-[52px] font-black leading-none text-transparent" dir="ltr">
                  {statsQuery.data ? statsQuery.data.accounts.toLocaleString() : "—"}
                </p>
                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl bg-white/[0.04] p-3.5">
                    <p className="text-[20px] font-black" dir="ltr">{statsQuery.data ? statsQuery.data.accounts.toLocaleString() : "—"}</p>
                    <p className="mt-1 text-[11px] text-[#9a9aa0]">{t.registeredAccounts}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] p-3.5">
                    <p className="text-[20px] font-black" dir="ltr">{statsQuery.data ? statsQuery.data.dashboards.toLocaleString() : "—"}</p>
                    <p className="mt-1 text-[11px] text-[#9a9aa0]">{t.configuredDashboards}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] p-3.5">
                    <p className="text-[20px] font-black" dir="ltr">{statsQuery.data ? statsQuery.data.supportMessages.toLocaleString() : "—"}</p>
                    <p className="mt-1 text-[11px] text-[#9a9aa0]">{t.supportMsgs}</p>
                  </div>
                </div>
                <p className="mb-2 mt-5 text-[13px] font-medium text-[#9a9aa0]">{t.signups7d}</p>
                <div className="flex h-20 items-end gap-2" dir="ltr" aria-label={t.signups7d}>
                  {(statsQuery.data?.dailySignups ?? []).map((d) => {
                    const max = Math.max(1, ...(statsQuery.data?.dailySignups ?? []).map((x) => x.count));
                    return (
                      <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                        <span className="text-[11px] font-bold text-[#bfff3c]">{d.count}</span>
                        <div
                          className="w-full rounded-t-xl bg-gradient-to-t from-[#bfff3c]/25 via-[#bfff3c]/70 to-[#eaffb0] shadow-[0_0_18px_rgba(191,255,60,.35)] transition-all duration-500"
                          style={{ height: `${Math.max(6, (d.count / max) * 52)}px` }}
                        />
                        <span className="text-[9px] text-[#8a8a90]">{d.day.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
                <h3 className="mb-2 mt-5 text-[14px] font-semibold">{t.recentSignups}</h3>
                {(statsQuery.data?.recent ?? []).length === 0 ? (
                  <p className="text-[13px] text-[#9a9aa0]">{t.noRecent}</p>
                ) : (
                  <ul className="divide-y divide-white/5">
                    {(statsQuery.data?.recent ?? []).map((r, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                        <span className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#d8ff7a]/30 to-[#8fe000]/10 text-[#d8ff7a]"><PeopleIcon className="h-4.5 w-4.5" /></span>
                          <span dir="ltr" className="font-semibold">{r.name}</span>
                        </span>
                        <span className="text-[#9a9aa0]">
                          {new Date(r.at).toLocaleDateString(lang === "ar" ? "ar" : "en")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>


              <div className="grid gap-4 lg:grid-cols-2">
              <section className="glass-card home-rise" style={{ animationDelay: "240ms" }} aria-label={t.setupTitle}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-3 text-[17px] font-semibold"><span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 backdrop-blur bg-gradient-to-br from-teal-300/30 to-teal-600/10 text-teal-300 shadow-[0_0_22px_rgba(45,212,191,.4)]"><SparkIcon className="icon-breathe h-5.5 w-5.5" /></span>{t.setupTitle}</h2>
                  <span className="text-[15px] font-bold text-[#bfff3c]">{setupPct}%</span>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label={t.setupTitle}>
                  <div className="h-full rounded-full bg-[#bfff3c] transition-all" style={{ width: `${setupPct}%` }} />
                </div>
                {setupPct === 100 ? (
                  <p className="mt-3 text-[15px] text-[#d6d6d9]">{t.setupDone}</p>
                ) : (
                  <ul className="mt-3 space-y-0.5">
                    {checks.map((c) => (
                      <li key={c.label}>
                        <button type="button" onClick={() => setSection(c.go)} className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-start text-[14.5px] transition hover:bg-white/5">
                          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${c.done ? "bg-[#bfff3c] text-black" : "border border-white/25 text-transparent"}`}>✓</span>
                          <span className={c.done ? "text-[#9a9aa0]" : "text-[#e8e8ea]"}>{c.label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="glass-card home-rise" style={{ animationDelay: "280ms" }} aria-label={t.channelsTitle}>
                <h2 className="flex items-center gap-3 text-[17px] font-semibold"><span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 backdrop-blur bg-gradient-to-br from-[#d8ff7a]/30 to-[#8fe000]/10 text-[#d8ff7a] shadow-[0_0_22px_rgba(191,255,60,.4)]"><BroadcastIcon className="icon-breathe h-5.5 w-5.5" /></span>{t.channelsTitle}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[#b8b8bc]">{t.channelsSub}</p>
                <div className="mt-3 grid gap-3">
                  <div>
                    <label htmlFor="tiktok-user" className={labelClass}>{t.tiktokUser}</label>
                    <input id="tiktok-user" aria-label={t.tiktokUser} dir="ltr" placeholder={t.usernamePlaceholder} value={data.tiktokUsername} {...FIELDS.checkChannels.tiktokUsername}
                      onChange={(e) => patch({ tiktokUsername: e.target.value.replace(/^@/, "") })} className={inputClass} />
                    <p className="mt-1.5 text-[13px] text-[#9a9aa0]">{data.tiktokUsername.trim() ? t.savedChannel : t.notSavedChannel}</p>
                  </div>
                  <div>
                    <label htmlFor="kick-user" className={labelClass}>{t.kickUser}</label>
                    <input id="kick-user" aria-label={t.kickUser} dir="ltr" placeholder={t.usernamePlaceholder} value={data.kickUsername} {...FIELDS.checkChannels.kickUsername}
                      onChange={(e) => patch({ kickUsername: e.target.value.replace(/^@/, "") })} className={inputClass} />
                    <p className="mt-1.5 text-[13px] text-[#9a9aa0]">{data.kickUsername.trim() ? t.savedChannel : t.notSavedChannel}</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2.5 border-t border-white/5 pt-4">
                  <button
                    type="button"
                    disabled={checkMutation.isPending || (!data.tiktokUsername.trim() && !data.kickUsername.trim())}
                    onClick={() => checkMutation.mutate(data)}
                    className="h-11 w-full rounded-xl bg-[#bfff3c] text-[15px] font-bold text-black transition hover:brightness-110 disabled:opacity-40"
                  >
                    {checkMutation.isPending ? t.checking : t.checkLink}
                  </button>
                  {channelCheck?.kick && (
                    <p className="text-[14px] leading-6 text-[#d6d6d9]">
                      <span className="font-bold text-[#53fc18]">Kick</span>{" "}
                      {channelCheck.kick.status === "ok" ? (
                        <>
                          @{channelCheck.kick.username} — {t.channelOk}
                          {channelCheck.kick.followers !== null && (
                            <> · {channelCheck.kick.followers.toLocaleString()} {t.followers}</>
                          )}
                          <br />
                          {channelCheck.kick.live ? (
                            <span className="font-bold text-red-400">
                              ● {t.liveNow}
                              {channelCheck.kick.viewers !== null && (
                                <> · {channelCheck.kick.viewers.toLocaleString()} {t.viewers}</>
                              )}
                              {channelCheck.kick.title && <> — {channelCheck.kick.title}</>}
                            </span>
                          ) : (
                            <span className="text-[#9a9aa0]">{t.notLive}</span>
                          )}
                        </>
                      ) : channelCheck.kick.status === "not_found" || channelCheck.kick.status === "invalid" ? (
                        t.channelNotFound
                      ) : (
                        t.channelError
                      )}
                    </p>
                  )}
                  {channelCheck?.tiktok && (
                    <p className="text-[14px] leading-6 text-[#d6d6d9]">
                      <span className="font-bold">TikTok</span>{" "}
                      {channelCheck.tiktok.status === "ok" ? (
                        <>
                          {channelCheck.tiktok.authorName} — {t.channelOk}
                          <br />
                          <span className="text-[#9a9aa0]">{t.tiktokNote}</span>
                        </>
                      ) : channelCheck.tiktok.status === "not_found" || channelCheck.tiktok.status === "invalid" ? (
                        t.channelNotFound
                      ) : (
                        t.channelError
                      )}
                    </p>
                  )}
                </div>
              </section>

              </div>

              <section aria-label={t.toolsTitle}>
                <h2 className="mb-3 flex items-center gap-3 text-[17px] font-semibold"><span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 backdrop-blur bg-gradient-to-br from-violet-300/30 to-violet-600/10 text-violet-300 shadow-[0_0_22px_rgba(167,139,250,.4)]"><GemIcon className="icon-breathe h-5.5 w-5.5" /></span>{t.toolsTitle}</h2>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {([
                    ["alerts", t.gallerySub],
                    ["actions", t.actionsSub],
                    ["overlays", t.overlaysDesc],
                    ["goals", t.goalsDesc],
                    ["commentator", t.commentatorDesc],
                    ["bio", t.bioDesc],
                  ] as [Section, string][]).map(([id, desc]) => (
                    <button key={id} type="button" onClick={() => setSection(id)} aria-label={`${allLabels[id]} — ${t.open}`}
                      className="glass-card home-rise text-start">
                      <span className="logo-orbit flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-[#d8ff7a]/30 to-[#8fe000]/10 text-[#d8ff7a] shadow-[0_0_22px_rgba(191,255,60,.4)] backdrop-blur">
                        <Icon className="h-6 w-6">{icons[id]}</Icon>
                      </span>
                      <span className="mt-3 block text-[16px] font-semibold">{allLabels[id]}</span>
                      <span className="mt-1 block text-sm leading-relaxed text-[#b8b8bc]">{desc}</span>
                    </button>
                  ))}
                </div>
              </section>
            </main>
          ) : section === "alerts" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.alertsTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.alertsSub}</p>
              </div>
              <section className={cardClass}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[16px] font-semibold">{t.alerts}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-sm text-[#b8b8bc]">{data.alerts.enabled ? t.enabled : t.disabled}</span>
                    <Toggle label={t.alerts} on={data.alerts.enabled} onChange={(v) => patch({ alerts: { ...data.alerts, enabled: v } })} />
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.alertsTitle}>
                  {([["neon", t.styleNeon], ["minimal", t.styleMinimal], ["gold", t.styleGold]] as const).map(([style, label]) => (
                    <button key={style} type="button" role="radio" aria-checked={data.alerts.style === style}
                      onClick={() => patch({ alerts: { ...data.alerts, style } })}
                      className={`rounded-xl border py-3 text-[15px] font-medium transition ${data.alerts.style === style ? "border-[#bfff3c] bg-[#bfff3c]/10 text-white" : "border-white/15 text-[#b8b8bc] hover:bg-white/5"}`}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-[15px] font-medium">{t.sound}</span>
                  <Toggle label={t.sound} on={data.alerts.sound} onChange={(v) => patch({ alerts: { ...data.alerts, sound: v } })} />
                </div>
                <div className="mt-4">
                  <label htmlFor="alert-volume" className={labelClass}>{t.volume}: {data.alerts.volume}%</label>
                  <input id="alert-volume" aria-label={t.volume} type="range" min={0} max={100} value={data.alerts.volume}
                    onChange={(e) => patch({ alerts: { ...data.alerts, volume: Number(e.target.value) } })}
                    className="w-full accent-[#bfff3c]" />
                </div>
              </section>
              <section className={cardClass} aria-label={t.preview}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-semibold">{t.preview}</h2>
                  <button type="button" onClick={() => setAlertPreview((n) => n + 1)} className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.98]">
                    {t.testAlert}
                  </button>
                </div>
                <div className="relative mt-4 flex min-h-[150px] items-center justify-center overflow-hidden rounded-2xl bg-[#0a0618]">
                  {alertPreview > 0 && data.alerts.enabled && templateById(data.alerts.template) ? (
                    <AlertTemplatePreview
                      template={templateById(data.alerts.template)!}
                      lang={lang}
                      big
                      replayKey={alertPreview}
                    />
                  ) : alertPreview > 0 && data.alerts.enabled ? (
                    <div key={alertPreview} className={`card-in rounded-2xl px-6 py-4 text-center ${
                      data.alerts.style === "neon"
                        ? "border border-[#bfff3c]/70 bg-black/70 shadow-[0_0_35px_rgba(191,255,60,0.35)]"
                        : data.alerts.style === "gold"
                          ? "border border-amber-300/70 bg-black/70 shadow-[0_0_35px_rgba(252,211,77,0.35)]"
                          : "bg-white text-black"
                    }`}>
                      <p className="text-[22px]">🌹</p>
                      <p className="mt-1 text-[16px] font-bold">{t.giftName}</p>
                      <p className={`text-sm ${data.alerts.style === "minimal" ? "text-black/60" : "text-[#b8b8bc]"}`}>{t.giftFrom}</p>
                    </div>
                  ) : (
                    <p className="px-4 text-center text-sm text-[#9a9aa0]">{data.alerts.enabled ? t.testAlert : t.disabled}</p>
                  )}
                </div>
              </section>
              {(() => {
                const query = gallerySearch.trim().toLowerCase();
                const visible = ALERT_TEMPLATES.filter((tpl) => {
                  if (galleryTab === "library" && !data.alerts.library.includes(tpl.id)) return false;
                  if (galleryTab === "favorites" && !data.alerts.favorites.includes(tpl.id)) return false;
                  if (galleryFilter === "popular" && !tpl.popular) return false;
                  if (galleryFilter === "new" && !tpl.isNew) return false;
                  if (galleryFilter === "favorites" && !data.alerts.favorites.includes(tpl.id)) return false;
                  if (galleryEvent !== "all" && tpl.event !== galleryEvent) return false;
                  if (galleryStyle !== "all" && tpl.style !== galleryStyle) return false;
                  if (query) {
                    const st = TEMPLATE_STYLES.find((x) => x.key === tpl.style);
                    const ev = TEMPLATE_EVENTS.find((x) => x.key === tpl.event);
                    const hay = `${st?.nameAr} ${st?.nameEn} ${st?.ar} ${st?.en} ${ev?.ar} ${ev?.en}`.toLowerCase();
                    if (!hay.includes(query)) return false;
                  }
                  return true;
                });
                const chip = (active: boolean) =>
                  `h-10 shrink-0 rounded-full px-4 text-[13px] font-semibold transition ${
                    active ? "bg-[#bfff3c] text-black" : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.08]"
                  }`;
                const previewTemplate = previewTpl ? templateById(previewTpl) : null;
                return (
                  <section className={cardClass} aria-label={t.galleryTitle}>
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <h2 className="text-[20px] font-bold">{t.galleryTitle}</h2>
                        <p className="mt-1 text-[14px] text-[#b8b8bc]">{t.gallerySub}</p>
                      </div>
                      <span className="rounded-full bg-[#bfff3c]/12 px-3 py-1 text-[13px] font-bold text-[#bfff3c]">
                        {ALERT_TEMPLATES.length} {t.templatesCount}
                      </span>
                    </div>
                    <div className="mt-4 flex gap-2" role="tablist" aria-label={t.galleryTitle}>
                      {(
                        [
                          ["gallery", t.tabGallery],
                          ["library", t.tabLibrary],
                          ["favorites", t.tabFavorites],
                        ] as const
                      ).map(([tab, label]) => (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={galleryTab === tab}
                          onClick={() => setGalleryTab(tab)}
                          className={chip(galleryTab === tab)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <input
                      aria-label={t.searchTemplates}
                      placeholder={t.searchTemplates}
                      value={gallerySearch}
                      onChange={(e) => setGallerySearch(e.target.value)}
                      className={`${inputClass} mt-4`}
                    />
                    <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t.filterAll}>
                      {(
                        [
                          ["all", t.filterAll],
                          ["popular", t.filterPopular],
                          ["favorites", t.tabFavorites],
                          ["new", t.filterNew],
                        ] as const
                      ).map(([filter, label]) => (
                        <button
                          key={filter}
                          type="button"
                          role="radio"
                          aria-checked={galleryFilter === filter}
                          onClick={() => setGalleryFilter(filter)}
                          className={chip(galleryFilter === filter)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={t.galleryTitle}>
                      <button type="button" role="radio" aria-checked={galleryEvent === "all"} onClick={() => setGalleryEvent("all")} className={chip(galleryEvent === "all")}>
                        {t.filterAll}
                      </button>
                      {TEMPLATE_EVENTS.map((ev) => (
                        <button
                          key={ev.key}
                          type="button"
                          role="radio"
                          aria-checked={galleryEvent === ev.key}
                          onClick={() => setGalleryEvent(ev.key)}
                          className={chip(galleryEvent === ev.key)}
                        >
                          {ev.icon} {lang === "ar" ? ev.ar : ev.en}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={t.styleLabel}>
                      <button type="button" role="radio" aria-checked={galleryStyle === "all"} onClick={() => setGalleryStyle("all")} className={chip(galleryStyle === "all")}>
                        {t.filterAll}
                      </button>
                      {TEMPLATE_STYLES.map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          role="radio"
                          aria-checked={galleryStyle === st.key}
                          onClick={() => setGalleryStyle(st.key)}
                          className={chip(galleryStyle === st.key)}
                        >
                          {lang === "ar" ? st.ar : st.en}
                        </button>
                      ))}
                    </div>
                    {previewTemplate && (
                      <div className="mt-5 flex min-h-[150px] flex-col items-center justify-center gap-4 rounded-2xl bg-[#0a0618] p-6" aria-label={t.preview}>
                        <AlertTemplatePreview template={previewTemplate} lang={lang} big replayKey={previewReplay} />
                        <button
                          type="button"
                          onClick={() => setPreviewReplay((n) => n + 1)}
                          className="h-10 rounded-full border border-white/20 px-5 text-[13px] font-semibold transition hover:bg-white/10"
                        >
                          ↻ {t.previewTemplate}
                        </button>
                      </div>
                    )}
                    {visible.length === 0 ? (
                      <p className="mt-6 text-center text-[14px] text-[#9a9aa0]">
                        {galleryTab === "library" ? t.libraryEmpty : galleryTab === "favorites" ? t.favoritesEmpty : t.noTemplates}
                      </p>
                    ) : (
                      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {visible.map((tpl) => {
                          const st = TEMPLATE_STYLES.find((x) => x.key === tpl.style)!;
                          const ev = TEMPLATE_EVENTS.find((x) => x.key === tpl.event)!;
                          const isFav = data.alerts.favorites.includes(tpl.id);
                          const isUsed = data.alerts.template === tpl.id;
                          const name = (lang === "ar" ? `${st.nameAr} — ${ev.ar}` : `${st.nameEn} — ${ev.en}`) + (tpl.special ? (lang === "ar" ? " · إصدار خاص" : " · Special edition") : "");
                          return (
                            <article
                              key={tpl.id}
                              className={`rounded-2xl border bg-white/[0.03] p-3.5 ${isUsed ? "border-[#bfff3c]/70" : "border-white/10"}`}
                              aria-label={name}
                            >
                              <div className="flex min-h-[92px] items-center justify-center rounded-xl bg-[#0a0618] p-3">
                                <AlertTemplatePreview template={tpl} lang={lang} />
                              </div>
                              <div className="mt-3 flex items-start justify-between gap-2">
                                <h3 className="text-[14px] font-bold leading-snug">{name}</h3>
                                <button
                                  type="button"
                                  aria-label={`${t.favorite} ${name}`}
                                  aria-pressed={isFav}
                                  onClick={() =>
                                    patch({
                                      alerts: {
                                        ...data.alerts,
                                        favorites: isFav
                                          ? data.alerts.favorites.filter((f) => f !== tpl.id)
                                          : [...data.alerts.favorites, tpl.id],
                                      },
                                    })
                                  }
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[16px] transition ${
                                    isFav ? "bg-rose-500/20 text-rose-400" : "bg-white/5 text-[#9a9aa0] hover:text-rose-400"
                                  }`}
                                >
                                  {isFav ? "♥" : "♡"}
                                </button>
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                                <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[#d6d6d9]">
                                  {ev.icon} {lang === "ar" ? ev.ar : ev.en}
                                </span>
                                <span
                                  className="rounded-full px-2.5 py-0.5"
                                  style={{ backgroundColor: `${st.accent}22`, color: st.accent }}
                                >
                                  {lang === "ar" ? st.ar : st.en}
                                </span>
                                {tpl.isNew && (
                                  <span className="rounded-full bg-violet-500/25 px-2.5 py-0.5 text-violet-300">{t.filterNew}</span>
                                )}
                                {tpl.popular && (
                                  <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-amber-300">★ {t.filterPopular}</span>
                                )}
                              </div>
                              <div className="mt-3 flex gap-2">
                                <button
                                  type="button"
                                  aria-label={`${t.previewTemplate} ${name}`}
                                  onClick={() => {
                                    setPreviewTpl(tpl.id);
                                    setPreviewReplay((n) => n + 1);
                                  }}
                                  className="h-10 flex-1 rounded-xl border border-white/15 text-[13px] font-semibold transition hover:bg-white/8"
                                >
                                  ▶ {t.previewTemplate}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`${t.useTemplate} ${name}`}
                                  disabled={isUsed}
                                  onClick={() =>
                                    patch({
                                      alerts: {
                                        ...data.alerts,
                                        template: tpl.id,
                                        library: data.alerts.library.includes(tpl.id)
                                          ? data.alerts.library
                                          : [...data.alerts.library, tpl.id],
                                      },
                                    })
                                  }
                                  className={`h-10 flex-1 rounded-xl text-[13px] font-bold transition ${
                                    isUsed
                                      ? "bg-[#bfff3c]/15 text-[#bfff3c]"
                                      : "bg-[#bfff3c] text-black hover:brightness-110"
                                  }`}
                                >
                                  {isUsed ? t.inUse : t.useTemplate}
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })()}
            </main>
          ) : section === "overlays" ? (
            <main className="card-in space-y-5 pt-1">
              <div>
                <h1 className="text-[26px] font-black sm:text-[32px]">
                  <span className="bg-gradient-to-l from-[#fde68a] via-[#facc15] to-white bg-clip-text text-transparent">{t.overlaysTitle}</span>
                </h1>
                <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[#b8b8bc]">{t.overlaysSub}</p>
              </div>
              {(() => {
                const supporters = supportersFromEvents(data.events);
                const widget1: WidgetKey = widgetTab1 === "all" ? "podium" : widgetTab1;
                const widget2: WidgetKey = widgetTab2 === "all" ? "goalbar" : widgetTab2;
                const linkFor = (key: WidgetKey) =>
                  overlayToken
                    ? `${inFrame ? "https://tik-fynum.onrender.com" : window.location.origin}${inFrame ? "/" : window.location.pathname}#overlay=${overlayToken}&widget=${key}`
                    : null;
                const copyWidget = async (key: WidgetKey) => {
                  const link = linkFor(key);
                  if (!link) return;
                  try {
                    await navigator.clipboard.writeText(link);
                    setWidgetCopied(key);
                    setTimeout(() => setWidgetCopied(null), 2000);
                  } catch { /* clipboard unavailable */ }
                };
                const stageLabels = { test: t.widgetTest, sound: t.widgetSound, copy: t.copyLink, copied: t.copied, peek: t.widgetPeek, loading: t.overlayLoading };
                return (
                  <>
                    <WidgetStageCard
                      lang={lang}
                      tabs={WIDGET_GROUP_1}
                      active={widgetTab1}
                      onTab={(key) => { setWidgetTab1(key); setWidgetDemo1(false); }}
                      designName={WIDGET_NAMES[widget1][lang]}
                      link={linkFor(widget1)}
                      copied={widgetCopied === widget1}
                      onCopy={() => void copyWidget(widget1)}
                      onTest={() => { setWidgetDemo1(true); setWidgetTest1((n) => n + 1); if (widgetSound) playWidgetChime(); }}
                      soundOn={widgetSound}
                      onToggleSound={() => setWidgetSound((v) => !v)}
                      revealed
                      onReveal={() => {}}
                      labels={stageLabels}
                    >
                      <WidgetPreview widget={widget1} lang={lang} supporters={supporters} demo={widgetDemo1} replayKey={widgetTest1} goal={data.goal} displayName={data.bio.displayName} accent={ACCENTS[data.overlays.accent]} />
                    </WidgetStageCard>
                    <WidgetStageCard
                      lang={lang}
                      tabs={WIDGET_GROUP_2}
                      active={widgetTab2}
                      onTab={(key) => { setWidgetTab2(key); setWidgetDemo2(false); setWidgetRevealed2(true); }}
                      designName={WIDGET_NAMES[widget2][lang]}
                      link={linkFor(widget2)}
                      copied={widgetCopied === widget2}
                      onCopy={() => void copyWidget(widget2)}
                      onTest={() => { setWidgetRevealed2(true); setWidgetDemo2(true); setWidgetTest2((n) => n + 1); if (widgetSound) playWidgetChime(); }}
                      soundOn={widgetSound}
                      onToggleSound={() => setWidgetSound((v) => !v)}
                      revealed={widgetRevealed2}
                      onReveal={() => setWidgetRevealed2(true)}
                      labels={stageLabels}
                    >
                      <WidgetPreview widget={widget2} lang={lang} supporters={supporters} demo={widgetDemo2} replayKey={widgetTest2} goal={data.goal} displayName={data.bio.displayName} accent={ACCENTS[data.overlays.accent]} />
                    </WidgetStageCard>
                  </>
                );
              })()}
              <section className={cardClass}>
                {([["chat", t.ovChat], ["goals", t.ovGoals], ["followers", t.ovFollowers]] as const).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between gap-3 border-b border-white/5 py-3.5 last:border-0">
                    <span className="text-[15px] font-medium">{label}</span>
                    <Toggle label={label} on={data.overlays[key]} onChange={(v) => patch({ overlays: { ...data.overlays, [key]: v } })} />
                  </div>
                ))}
                <p className="mb-2 mt-4 text-sm font-medium text-[#e8e8ea]">{t.accent}</p>
                <div className="flex gap-3" role="radiogroup" aria-label={t.accent}>
                  {(Object.keys(ACCENTS) as (keyof typeof ACCENTS)[]).map((accent) => (
                    <button key={accent} type="button" role="radio" aria-checked={data.overlays.accent === accent} aria-label={accent}
                      onClick={() => patch({ overlays: { ...data.overlays, accent } })}
                      className={`h-11 w-11 rounded-full transition ${data.overlays.accent === accent ? "ring-2 ring-white ring-offset-2 ring-offset-[#101013]" : ""}`}
                      style={{ backgroundColor: ACCENTS[accent] }} />
                  ))}
                </div>
              </section>
              {(() => {
                const query = ovSearch.trim().toLowerCase();
                const visible = OVERLAY_DESIGNS.filter((d) => {
                  if (ovFilter === "popular" && !d.popular) return false;
                  if (ovFilter === "new" && !d.isNew) return false;
                  if (ovFilter === "favorites" && !data.overlays.favorites.includes(d.id)) return false;
                  if (ovCategory !== "all" && d.category !== ovCategory) return false;
                  if (query) {
                    const cat = OVERLAY_CATEGORIES.find((x) => x.key === d.category);
                    const th = OVERLAY_THEMES.find((x) => x.key === d.theme);
                    const hay = `${cat?.ar} ${cat?.en} ${th?.ar} ${th?.en} ${th?.nameAr} ${th?.nameEn}`.toLowerCase();
                    if (!hay.includes(query)) return false;
                  }
                  return true;
                });
                const chip = (active: boolean) =>
                  `h-10 shrink-0 rounded-full px-4 text-[13px] font-semibold transition ${
                    active ? "bg-[#bfff3c] text-black" : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.08]"
                  }`;
                const previewDesign = ovPreview ? overlayDesignById(ovPreview) : overlayDesignById(data.overlays.design);
                return (
                  <>
                    <section className={cardClass} aria-label={t.overlayGalleryTitle}>
                      <div className="flex flex-wrap items-end justify-between gap-2">
                        <div>
                          <h2 className="text-[20px] font-bold">{t.overlayGalleryTitle}</h2>
                          <p className="mt-1 text-[14px] text-[#b8b8bc]">{t.overlayGallerySub}</p>
                        </div>
                        <span className="rounded-full bg-[#bfff3c]/12 px-3 py-1 text-[13px] font-bold text-[#bfff3c]">
                          {OVERLAY_DESIGNS.length} {t.designsCount}
                        </span>
                      </div>
                      <input
                        aria-label={t.searchDesigns}
                        placeholder={t.searchDesigns}
                        value={ovSearch}
                        onChange={(e) => setOvSearch(e.target.value)}
                        className={`${inputClass} mt-4`}
                      />
                      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t.filterAll}>
                        {(
                          [
                            ["all", t.filterAll],
                            ["popular", t.filterPopular],
                            ["favorites", t.tabFavorites],
                            ["new", t.filterNew],
                          ] as const
                        ).map(([filter, label]) => (
                          <button key={filter} type="button" role="radio" aria-checked={ovFilter === filter} onClick={() => setOvFilter(filter)} className={chip(ovFilter === filter)}>
                            {label}
                          </button>
                        ))}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={t.overlayGalleryTitle}>
                        <button type="button" role="radio" aria-checked={ovCategory === "all"} onClick={() => setOvCategory("all")} className={chip(ovCategory === "all")}>
                          {t.filterAll}
                        </button>
                        {OVERLAY_CATEGORIES.map((cat) => (
                          <button key={cat.key} type="button" role="radio" aria-checked={ovCategory === cat.key} onClick={() => setOvCategory(cat.key)} className={chip(ovCategory === cat.key)}>
                            {lang === "ar" ? cat.ar : cat.en}
                          </button>
                        ))}
                      </div>
                      {previewDesign && (
                        <div className="mt-5 rounded-2xl bg-[#0a0618] p-4" aria-label={t.preview}>
                          <div
                            className={`flex ${data.overlays.position === "top" ? "items-start" : data.overlays.position === "bottom" ? "items-end" : "items-center"} min-h-[150px]`}
                          >
                            <div className={`w-full max-w-[420px] ${data.overlays.position === "end" ? "ms-auto" : data.overlays.position === "start" ? "me-auto" : "mx-auto"}`}>
                              <OverlayDesignPreview design={previewDesign} lang={lang} colorOverride={data.overlays.color} scale={data.overlays.size / 100} />
                            </div>
                          </div>
                        </div>
                      )}
                      {visible.length === 0 ? (
                        <p className="mt-6 text-center text-[14px] text-[#9a9aa0]">{t.noDesigns}</p>
                      ) : (
                        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          {visible.map((d) => {
                            const cat = OVERLAY_CATEGORIES.find((x) => x.key === d.category)!;
                            const th = OVERLAY_THEMES.find((x) => x.key === d.theme)!;
                            const isFav = data.overlays.favorites.includes(d.id);
                            const isUsed = data.overlays.design === d.id;
                            const name = lang === "ar" ? `${th.nameAr} — ${cat.ar}` : `${th.nameEn} — ${cat.en}`;
                            return (
                              <article key={d.id} className={`rounded-2xl border bg-white/[0.03] p-3.5 ${isUsed ? "border-[#bfff3c]/70" : "border-white/10"}`} aria-label={name}>
                                <OverlayDesignPreview design={d} lang={lang} />
                                <div className="mt-3 flex items-start justify-between gap-2">
                                  <h3 className="text-[14px] font-bold leading-snug">{name}</h3>
                                  <button
                                    type="button"
                                    aria-label={`${t.favorite} ${name}`}
                                    aria-pressed={isFav}
                                    onClick={() =>
                                      patch({
                                        overlays: {
                                          ...data.overlays,
                                          favorites: isFav
                                            ? data.overlays.favorites.filter((f) => f !== d.id)
                                            : [...data.overlays.favorites, d.id],
                                        },
                                      })
                                    }
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[16px] transition ${
                                      isFav ? "bg-rose-500/20 text-rose-400" : "bg-white/5 text-[#9a9aa0] hover:text-rose-400"
                                    }`}
                                  >
                                    {isFav ? "♥" : "♡"}
                                  </button>
                                </div>
                                <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                                  <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[#d6d6d9]">{lang === "ar" ? cat.ar : cat.en}</span>
                                  <span className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: `${th.color}22`, color: th.color }}>
                                    {lang === "ar" ? th.ar : th.en}
                                  </span>
                                  {d.isNew && <span className="rounded-full bg-violet-500/25 px-2.5 py-0.5 text-violet-300">{t.filterNew}</span>}
                                  {d.popular && <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-amber-300">★ {t.filterPopular}</span>}
                                </div>
                                <div className="mt-3 flex gap-2">
                                  <button
                                    type="button"
                                    aria-label={`${t.previewTemplate} ${name}`}
                                    onClick={() => setOvPreview(d.id)}
                                    className="h-10 flex-1 rounded-xl border border-white/15 text-[13px] font-semibold transition hover:bg-white/8"
                                  >
                                    ▶ {t.previewTemplate}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`${t.useTemplate} ${name}`}
                                    disabled={isUsed}
                                    onClick={() => {
                                      setOvPreview(d.id);
                                      patch({ overlays: { ...data.overlays, design: d.id, color: th.color } });
                                    }}
                                    className={`h-10 flex-1 rounded-xl text-[13px] font-bold transition ${
                                      isUsed ? "bg-[#bfff3c]/15 text-[#bfff3c]" : "bg-[#bfff3c] text-black hover:brightness-110"
                                    }`}
                                  >
                                    {isUsed ? t.inUse : t.useTemplate}
                                  </button>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </section>
                    <section className={cardClass} aria-label={t.customizeOverlay}>
                      <h2 className="text-[17px] font-semibold">{t.customizeOverlay}</h2>
                      <div className="mt-4 grid gap-5 sm:grid-cols-3">
                        <div>
                          <label htmlFor="ov-color" className={labelClass}>{t.overlayColor}</label>
                          <div className="flex items-center gap-2.5">
                            <input
                              id="ov-color"
                              aria-label={t.overlayColor}
                              type="color"
                              value={data.overlays.color}
                              onChange={(e) => patch({ overlays: { ...data.overlays, color: e.target.value } })}
                              className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-white/15 bg-transparent p-1"
                            />
                            <span dir="ltr" className="font-mono text-[13px] text-[#d6d6d9]">{data.overlays.color}</span>
                          </div>
                        </div>
                        <div>
                          <label htmlFor="ov-size" className={labelClass}>{t.overlaySize}: {data.overlays.size}%</label>
                          <input
                            id="ov-size"
                            aria-label={t.overlaySize}
                            type="range"
                            min={60}
                            max={140}
                            step={5}
                            value={data.overlays.size}
                            onChange={(e) => patch({ overlays: { ...data.overlays, size: Number(e.target.value) } })}
                            className="w-full accent-[#bfff3c]"
                          />
                        </div>
                        <div>
                          <p className="mb-2 text-sm font-medium text-[#e8e8ea]">{t.overlayPosition}</p>
                          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.overlayPosition}>
                            {(
                              [
                                ["top", t.posTop],
                                ["bottom", t.posBottom],
                                ["start", t.posStart],
                                ["end", t.posEnd],
                              ] as const
                            ).map(([pos, label]) => (
                              <button
                                key={pos}
                                type="button"
                                role="radio"
                                aria-checked={data.overlays.position === pos}
                                onClick={() => patch({ overlays: { ...data.overlays, position: pos } })}
                                className={`h-10 rounded-full px-4 text-[13px] font-semibold transition ${
                                  data.overlays.position === pos
                                    ? "bg-[#bfff3c] text-black"
                                    : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.08]"
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </section>
                  </>
                );
              })()}
              <section className={cardClass} aria-label={t.preview}>
                <h2 className="text-[16px] font-semibold">{t.preview}</h2>
                <div className="relative mt-4 min-h-[190px] overflow-hidden rounded-2xl bg-[#0a0618] p-4">
                  {data.overlays.goals && (
                    <div className="absolute inset-x-4 top-4">
                      <div className="flex justify-between text-[13px] font-medium">
                        <span>{data.goal.title || t.goalsTitle}</span>
                        <span dir="ltr">{data.goal.current}/{data.goal.target}</span>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/15">
                        <div className="h-full rounded-full transition-all" style={{ width: `${goalPct}%`, backgroundColor: ACCENTS[data.overlays.accent] }} />
                      </div>
                    </div>
                  )}
                  {data.overlays.chat && (
                    <div className="absolute bottom-4 start-4 space-y-1.5 text-[13px]">
                      <p className="rounded-lg bg-black/55 px-2.5 py-1.5"><span style={{ color: ACCENTS[data.overlays.accent] }} className="font-semibold">viewer</span> 🔥🔥</p>
                      <p className="rounded-lg bg-black/55 px-2.5 py-1.5"><span style={{ color: ACCENTS[data.overlays.accent] }} className="font-semibold">fan</span> 🌹</p>
                    </div>
                  )}
                  {data.overlays.followers && (
                    <p className="absolute bottom-4 end-4 rounded-lg bg-black/55 px-2.5 py-1.5 text-[13px]">
                      {t.ovFollowers}: <span className="font-semibold" style={{ color: ACCENTS[data.overlays.accent] }}>new_fan</span>
                    </p>
                  )}
                </div>
                <div className="mt-4 border-t border-white/5 pt-4">
                  <h3 className="text-[15px] font-semibold">{t.overlayLinkTitle}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#9a9aa0]">{t.overlayNote}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#9a9aa0]">{t.overlayLimits}</p>
                  {!overlayToken ? (
                    <p className="mt-2 text-sm text-[#9a9aa0]">{t.overlayLoading}</p>
                  ) : inFrame ? (
                    <p className="mt-2 break-all text-sm text-[#d6d6d9]">
                      {t.overlayInApp}{" "}
                      <span dir="ltr" className="font-mono text-[#bfff3c]">#overlay={overlayToken}</span>
                    </p>
                  ) : (
                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                      <input readOnly dir="ltr" aria-label={t.overlayLinkTitle} value={overlayLink ?? ""}
                        className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 font-mono text-[13px] text-[#d6d6d9]" />
                      <button type="button"
                        onClick={async () => {
                          if (!overlayLink) return;
                          try { await navigator.clipboard.writeText(overlayLink); setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2000); } catch { /* clipboard unavailable */ }
                        }}
                        className="h-11 shrink-0 rounded-xl bg-[#bfff3c] px-5 text-[15px] font-bold text-black transition hover:brightness-110">
                        {linkCopied ? t.copied : t.copyLink}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </main>
          ) : section === "goals" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.goalsTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.goalsSub}</p>
              </div>
              <section className={cardClass}>
                <label htmlFor="goal-title" className={labelClass}>{t.goalTitleLabel}</label>
                <input id="goal-title" aria-label={t.goalTitleLabel} placeholder={t.goalTitlePlaceholder} value={data.goal.title}
                  onChange={(e) => patch({ goal: { ...data.goal, title: e.target.value } })} className={inputClass} />
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="goal-target" className={labelClass}>{t.goalTarget}</label>
                    <input id="goal-target" aria-label={t.goalTarget} type="number" min={1} value={data.goal.target}
                      onChange={(e) => patch({ goal: { ...data.goal, target: Math.max(1, Number(e.target.value) || 1) } })} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="goal-current" className={labelClass}>{t.goalCurrent}</label>
                    <input id="goal-current" aria-label={t.goalCurrent} type="number" min={0} value={data.goal.current}
                      onChange={(e) => patch({ goal: { ...data.goal, current: Math.max(0, Number(e.target.value) || 0) } })} className={inputClass} />
                  </div>
                </div>
                <div className="mt-5">
                  <div className="flex justify-between text-sm font-medium">
                    <span>{data.goal.title || t.goalsTitle}</span>
                    <span dir="ltr">{data.goal.current}/{data.goal.target} · {goalPct}%</span>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label={t.goalsTitle}>
                    <div className="h-full rounded-full bg-[#bfff3c] transition-all" style={{ width: `${goalPct}%` }} />
                  </div>
                </div>
                <div className="mt-5 flex gap-3">
                  <button type="button" onClick={() => patch({ goal: { ...data.goal, current: data.goal.current + 1 } })}
                    className="h-[48px] flex-1 rounded-xl bg-white text-[15px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99]">
                    {t.goalAdd}
                  </button>
                  <button type="button" onClick={() => patch({ goal: { ...data.goal, current: 0 } })}
                    className="h-[48px] rounded-xl border border-[#3a3a3f] px-6 text-[15px] font-medium transition hover:bg-white/5">
                    {t.goalReset}
                  </button>
                </div>
              </section>
              <section className={cardClass} aria-label={t.goalsListTitle}>
                <h2 className="text-[20px] font-bold">{t.goalsListTitle}</h2>
                <p className="mt-1 text-[14px] text-[#b8b8bc]">{t.goalObsNote}</p>
                <p className="mb-2 mt-5 text-sm font-medium text-[#e8e8ea]">{t.goalType}</p>
                <div className="flex flex-wrap gap-2">
                  {GOAL_TYPES.map((gt) => (
                    <button
                      key={gt.key}
                      type="button"
                      aria-label={`${t.addGoal} ${lang === "ar" ? gt.ar : gt.en}`}
                      disabled={data.goalList.length >= 12}
                      onClick={() =>
                        patch({
                          goalList: [
                            ...data.goalList,
                            {
                              id: `g${Date.now()}`,
                              type: gt.key,
                              title: "",
                              current: 0,
                              target: 100,
                              style: "neon",
                              color: "#bfff3c",
                            },
                          ],
                        })
                      }
                      className="h-11 rounded-full border border-white/15 bg-white/[0.04] px-4 text-[14px] font-semibold transition hover:border-[#bfff3c]/60 hover:bg-[#bfff3c]/10 disabled:opacity-40"
                    >
                      {gt.icon} {lang === "ar" ? gt.ar : gt.en} +
                    </button>
                  ))}
                </div>
                {data.goalList.length === 0 ? (
                  <p className="mt-6 text-center text-[14px] text-[#9a9aa0]">{t.goalsEmpty}</p>
                ) : (
                  <div className="mt-5 grid gap-4 lg:grid-cols-2">
                    {data.goalList.map((goal) => {
                      const setGoal = (next: GoalItem) =>
                        patch({ goalList: data.goalList.map((g) => (g.id === goal.id ? next : g)) });
                      const gt = GOAL_TYPES.find((x) => x.key === goal.type);
                      return (
                        <article key={goal.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" aria-label={goal.title || (lang === "ar" ? gt?.ar : gt?.en)}>
                          <div className="rounded-xl bg-[#0a0618] p-3.5">
                            <GoalBar goal={goal} lang={lang} />
                          </div>
                          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
                            <input
                              aria-label={t.goalTitleLabel}
                              placeholder={lang === "ar" ? gt?.ar : gt?.en}
                              value={goal.title}
                              onChange={(e) => setGoal({ ...goal, title: e.target.value })}
                              className={inputClass}
                            />
                            <input
                              aria-label={t.goalCurrent}
                              type="number"
                              min={0}
                              value={goal.current}
                              onChange={(e) => setGoal({ ...goal, current: Math.max(0, Number(e.target.value) || 0) })}
                              className={`${inputClass} sm:w-24`}
                            />
                            <input
                              aria-label={t.goalTarget}
                              type="number"
                              min={1}
                              value={goal.target}
                              onChange={(e) => setGoal({ ...goal, target: Math.max(1, Number(e.target.value) || 1) })}
                              className={`${inputClass} sm:w-24`}
                            />
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="text-[12px] font-medium text-[#9a9aa0]">{t.barStyle}</span>
                            {(
                              [
                                ["neon", t.barNeon],
                                ["striped", t.barStriped],
                                ["glow", t.barGlow],
                                ["minimal", t.barMinimal],
                              ] as const
                            ).map(([style, label]) => (
                              <button
                                key={style}
                                type="button"
                                role="radio"
                                aria-checked={goal.style === style}
                                aria-label={`${t.barStyle} ${label}`}
                                onClick={() => setGoal({ ...goal, style })}
                                className={`h-9 rounded-full px-3.5 text-[12px] font-semibold transition ${
                                  goal.style === style
                                    ? "bg-[#bfff3c] text-black"
                                    : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.08]"
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                            <input
                              aria-label={t.overlayColor}
                              type="color"
                              value={goal.color}
                              onChange={(e) => setGoal({ ...goal, color: e.target.value })}
                              className="h-9 w-12 cursor-pointer rounded-lg border border-white/15 bg-transparent p-0.5"
                            />
                          </div>
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              aria-label={`${t.goalAdd} ${goal.title || gt?.ar}`}
                              onClick={() => setGoal({ ...goal, current: goal.current + 1 })}
                              className="h-10 flex-1 rounded-xl bg-white text-[14px] font-bold text-black transition hover:bg-[#e8e8e8]"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              aria-label={`+10 ${goal.title || gt?.ar}`}
                              onClick={() => setGoal({ ...goal, current: goal.current + 10 })}
                              className="h-10 flex-1 rounded-xl bg-[#bfff3c] text-[14px] font-bold text-black transition hover:brightness-110"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              aria-label={`${t.goalReset} ${goal.title || gt?.ar}`}
                              onClick={() => setGoal({ ...goal, current: 0 })}
                              className="h-10 rounded-xl border border-white/15 px-4 text-[13px] font-semibold transition hover:bg-white/8"
                            >
                              {t.goalReset}
                            </button>
                            <button
                              type="button"
                              aria-label={`${t.removeGoal} ${goal.title || gt?.ar}`}
                              onClick={() => patch({ goalList: data.goalList.filter((g) => g.id !== goal.id) })}
                              className="h-10 rounded-xl border border-red-500/40 px-4 text-[13px] font-semibold text-red-400 transition hover:bg-red-500/10"
                            >
                              {t.removeGoal}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
                <div className="mt-5 border-t border-white/5 pt-4">
                  <h3 className="text-[15px] font-semibold">{t.obsLinkLabel}</h3>
                  {!overlayToken ? (
                    <p className="mt-2 text-sm text-[#9a9aa0]">{t.overlayLoading}</p>
                  ) : inFrame ? (
                    <div className="mt-2">
                      <p className="break-all text-sm text-[#d6d6d9]">
                        {t.overlayInApp}{" "}
                        <span dir="ltr" className="font-mono text-[#bfff3c]">#overlay={overlayToken}</span>
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(`https://tik-fynum.onrender.com/#overlay=${overlayToken}`);
                            setLinkCopied(true);
                            setTimeout(() => setLinkCopied(false), 2000);
                          } catch { /* clipboard unavailable */ }
                        }}
                        className="mt-2.5 h-11 rounded-xl bg-[#bfff3c] px-4 text-[14px] font-bold text-black transition hover:brightness-110"
                      >
                        {linkCopied ? t.copied : t.copyLink}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                      <input readOnly dir="ltr" aria-label={t.obsLinkLabel} value={overlayLink ?? ""}
                        className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 font-mono text-[13px] text-[#d6d6d9]" />
                      <button type="button"
                        onClick={async () => {
                          if (!overlayLink) return;
                          try { await navigator.clipboard.writeText(overlayLink); setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2000); } catch { /* clipboard unavailable */ }
                        }}
                        className="h-11 shrink-0 rounded-xl bg-[#bfff3c] px-5 text-[15px] font-bold text-black transition hover:brightness-110">
                        {linkCopied ? t.copied : t.copyLink}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </main>
          ) : section === "commentator" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.commentatorTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.commentatorSub}</p>
              </div>
              <section className={cardClass}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[16px] font-semibold">{t.commentator}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-sm text-[#b8b8bc]">{data.commentator.enabled ? t.enabled : t.disabled}</span>
                    <Toggle label={t.commentator} on={data.commentator.enabled} onChange={(v) => patch({ commentator: { ...data.commentator, enabled: v } })} />
                  </span>
                </div>
                <p className="mb-2 mt-5 text-sm font-medium text-[#e8e8ea]">{t.voice}</p>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.voice}>
                  {([["energetic", t.voiceEnergetic], ["calm", t.voiceCalm], ["funny", t.voiceFunny]] as const).map(([voice, label]) => (
                    <button key={voice} type="button" role="radio" aria-checked={data.commentator.voice === voice}
                      onClick={() => patch({ commentator: { ...data.commentator, voice } })}
                      className={`rounded-xl border py-3 text-[15px] font-medium transition ${data.commentator.voice === voice ? "border-[#bfff3c] bg-[#bfff3c]/10 text-white" : "border-white/15 text-[#b8b8bc] hover:bg-white/5"}`}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="mt-5">
                  <label htmlFor="commentator-frequency" className={labelClass}>{t.frequency}: {data.commentator.frequency}</label>
                  <input id="commentator-frequency" aria-label={t.frequency} type="range" min={1} max={10} value={data.commentator.frequency}
                    onChange={(e) => patch({ commentator: { ...data.commentator, frequency: Number(e.target.value) } })}
                    className="w-full accent-[#bfff3c]" />
                  <p className="mt-1 text-[13px] text-[#9a9aa0]">{t.frequencyHint}</p>
                </div>
                <div className="mt-5 rounded-2xl bg-[#0a0618] p-4">
                  <p className="text-[15px] leading-relaxed">🎙️ {t.testPhrase}</p>
                  <button type="button" onClick={testVoice} className="mt-3 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.98]">
                    {t.testVoice}
                  </button>
                </div>
              </section>
            </main>
          ) : section === "bio" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.socialTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.socialSub}</p>
              </div>
              <div className="grid gap-4 lg:grid-cols-3">
                {(
                  [
                    ["spin", t.designSpin],
                    ["halo", t.designHalo],
                    ["fire", t.designFire],
                  ] as const
                ).map(([design, label]) => {
                  const badgeLink = overlayToken
                    ? `${window.location.origin}${window.location.pathname}#overlay=${overlayToken}&badge=${design}`
                    : null;
                  const hasActive = SOCIAL_PLATFORMS.some((pl) => {
                    const acc = data.social.accounts[pl.key];
                    return acc?.enabled && acc.username.trim();
                  });
                  return (
                    <section
                      key={design}
                      className={`${cardClass} ${data.social.design === design ? "!border-[#bfff3c]/60" : ""}`}
                      aria-label={label}
                    >
                      <button
                        type="button"
                        aria-pressed={data.social.design === design}
                        onClick={() => patch({ social: { ...data.social, design } })}
                        className="w-full text-start"
                      >
                        <h2 className="text-[16px] font-semibold">{label}</h2>
                      </button>
                      <div className="mt-4 flex min-h-[84px] items-center justify-center rounded-2xl bg-[#0a0618] p-4">
                        {hasActive ? (
                          <SocialBadge social={data.social} design={design} lang={lang} />
                        ) : (
                          <p className="text-center text-[13px] leading-relaxed text-[#9a9aa0]">{t.socialEmpty}</p>
                        )}
                      </div>
                      <p className="mb-1.5 mt-4 text-[13px] font-medium text-[#9a9aa0]">{t.obsLinkLabel}</p>
                      {!overlayToken ? (
                        <p className="text-sm text-[#9a9aa0]">{t.overlayLoading}</p>
                      ) : inFrame ? (
                        <div>
                          <p className="break-all text-[13px] leading-relaxed text-[#d6d6d9]">
                            {t.overlayInApp}{" "}
                            <span dir="ltr" className="font-mono text-[#bfff3c]">
                              #overlay={overlayToken}&badge={design}
                            </span>
                          </p>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(
                                  `https://tik-fynum.onrender.com/#overlay=${overlayToken}&badge=${design}`,
                                );
                                setBadgeCopied(design);
                                setTimeout(() => setBadgeCopied(null), 2000);
                              } catch { /* clipboard unavailable */ }
                            }}
                            className="mt-2.5 h-11 rounded-xl bg-[#bfff3c] px-4 text-[14px] font-bold text-black transition hover:brightness-110"
                          >
                            {badgeCopied === design ? t.copied : t.copyLink}
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            readOnly
                            dir="ltr"
                            aria-label={`${t.obsLinkLabel} ${label}`}
                            value={badgeLink ?? ""}
                            className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 font-mono text-[12px] text-[#d6d6d9]"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!badgeLink) return;
                              try {
                                await navigator.clipboard.writeText(badgeLink);
                                setBadgeCopied(design);
                                setTimeout(() => setBadgeCopied(null), 2000);
                              } catch { /* clipboard unavailable */ }
                            }}
                            className="h-11 shrink-0 rounded-xl bg-[#bfff3c] px-4 text-[14px] font-bold text-black transition hover:brightness-110"
                          >
                            {badgeCopied === design ? t.copied : t.copyLink}
                          </button>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
              <section className={cardClass} aria-label={t.customize}>
                <h2 className="text-[17px] font-semibold">{t.customize}</h2>
                <h3 className="mb-2 mt-5 text-[15px] font-semibold">{t.socialAccounts}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SOCIAL_PLATFORMS.map((pl) => {
                    const acc = data.social.accounts[pl.key] ?? { username: "", enabled: false };
                    const setAcc = (next: { username: string; enabled: boolean }) =>
                      patch({
                        social: {
                          ...data.social,
                          accounts: { ...data.social.accounts, [pl.key]: next },
                        },
                      });
                    return (
                      <div key={pl.key} className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] font-black"
                          style={{ backgroundColor: pl.color, color: pl.key === "snapchat" ? "#111" : "#fff" }}
                        >
                          {pl.glyph}
                        </span>
                        <input
                          aria-label={lang === "ar" ? pl.nameAr : pl.nameEn}
                          dir="ltr"
                          placeholder={lang === "ar" ? pl.nameAr : pl.nameEn}
                          value={acc.username}
                          onChange={(e) =>
                            setAcc({ ...acc, username: e.target.value.replace(/^@/, "").replace(/\s/g, "") })
                          }
                          className={inputClass}
                        />
                        <Toggle
                          label={lang === "ar" ? pl.nameAr : pl.nameEn}
                          on={acc.enabled}
                          onChange={(v) => setAcc({ ...acc, enabled: v })}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="social-font" className={labelClass}>
                      {t.fontSizeLabel}: {data.social.fontSize}
                    </label>
                    <input
                      id="social-font"
                      aria-label={t.fontSizeLabel}
                      type="range"
                      min={13}
                      max={26}
                      step={1}
                      value={data.social.fontSize}
                      onChange={(e) => patch({ social: { ...data.social, fontSize: Number(e.target.value) } })}
                      className="w-full accent-[#bfff3c]"
                    />
                  </div>
                  <div>
                    <label htmlFor="social-speed" className={labelClass}>
                      {t.speedLabel}: {data.social.speed}
                    </label>
                    <input
                      id="social-speed"
                      aria-label={t.speedLabel}
                      type="range"
                      min={2}
                      max={12}
                      step={1}
                      value={data.social.speed}
                      onChange={(e) => patch({ social: { ...data.social, speed: Number(e.target.value) } })}
                      className="w-full accent-[#bfff3c]"
                    />
                  </div>
                </div>
                <p className="mb-2 mt-6 text-sm font-medium text-[#e8e8ea]">{t.styleLabel}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.styleLabel}>
                  {(
                    [
                      ["glass", t.styleGlass],
                      ["dark", t.styleDark],
                      ["light", t.styleLight],
                      ["neon", t.badgeStyleNeon],
                    ] as const
                  ).map(([style, label]) => (
                    <button
                      key={style}
                      type="button"
                      role="radio"
                      aria-checked={data.social.style === style}
                      onClick={() => patch({ social: { ...data.social, style } })}
                      className={`h-11 rounded-full px-5 text-[14px] font-semibold transition ${
                        data.social.style === style
                          ? "bg-[#bfff3c] text-black"
                          : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.08]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  {(
                    [
                      ["bgColor", t.bgColorLabel],
                      ["borderColor", t.borderColorLabel],
                      ["textColor", t.textColorLabel],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label htmlFor={`social-${key}`} className={labelClass}>{label}</label>
                      <div className="flex items-center gap-2.5">
                        <input
                          id={`social-${key}`}
                          aria-label={label}
                          type="color"
                          value={data.social[key]}
                          onChange={(e) => patch({ social: { ...data.social, [key]: e.target.value } })}
                          className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-white/15 bg-transparent p-1"
                        />
                        <span dir="ltr" className="font-mono text-[13px] text-[#d6d6d9]">{data.social[key]}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.bioTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.bioSub}</p>
              </div>
              <div className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
                <section className={cardClass}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="bio-username" className={labelClass}>{t.bioUsername}</label>
                      <input id="bio-username" aria-label={t.bioUsername} dir="ltr" placeholder={t.usernamePlaceholder} value={data.bio.username}
                        onChange={(e) => patch({ bio: { ...data.bio, username: e.target.value.replace(/^@/, "").replace(/\s/g, "") } })} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="bio-display" className={labelClass}>{t.bioDisplayName}</label>
                      <input id="bio-display" aria-label={t.bioDisplayName} value={data.bio.displayName}
                        onChange={(e) => patch({ bio: { ...data.bio, displayName: e.target.value } })} className={inputClass} />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label htmlFor="bio-text" className={labelClass}>{t.bioText}</label>
                    <input id="bio-text" aria-label={t.bioText} placeholder={t.bioTextPlaceholder} value={data.bio.bio}
                      onChange={(e) => patch({ bio: { ...data.bio, bio: e.target.value } })} className={inputClass} />
                  </div>
                  <h2 className="mb-3 mt-6 text-[16px] font-semibold">{t.links}</h2>
                  {data.bio.links.length === 0 && <p className="text-sm text-[#9a9aa0]">{t.noLinks}</p>}
                  <div className="space-y-3">
                    {data.bio.links.map((link, i) => (
                      <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                        <input aria-label={`${t.linkTitle} ${i + 1}`} placeholder={t.linkTitle} value={link.title}
                          onChange={(e) => {
                            const links = data.bio.links.map((l, j) => (j === i ? { ...l, title: e.target.value } : l));
                            patch({ bio: { ...data.bio, links } });
                          }} className={inputClass} />
                        <input aria-label={`${t.linkUrl} ${i + 1}`} dir="ltr" placeholder="https://…" value={link.url}
                          onChange={(e) => {
                            const links = data.bio.links.map((l, j) => (j === i ? { ...l, url: e.target.value } : l));
                            patch({ bio: { ...data.bio, links } });
                          }} className={inputClass} />
                        <button type="button" aria-label={`${t.removeLink} ${i + 1}`}
                          onClick={() => patch({ bio: { ...data.bio, links: data.bio.links.filter((_, j) => j !== i) } })}
                          className="h-[48px] rounded-xl border border-[#3a3a3f] px-4 text-sm font-medium transition hover:bg-white/5">
                          {t.removeLink}
                        </button>
                      </div>
                    ))}
                  </div>
                  {data.bio.links.length < 8 && (
                    <button type="button"
                      onClick={() => patch({ bio: { ...data.bio, links: [...data.bio.links, { title: "", url: "" }] } })}
                      className="mt-4 h-[48px] w-full rounded-xl border border-dashed border-white/25 text-[15px] font-medium transition hover:bg-white/5">
                      + {t.addLink}
                    </button>
                  )}
                </section>
                <section className="mx-auto w-full max-w-[320px] rounded-[28px] border border-white/15 bg-[#0a0618] p-5 text-center" aria-label={t.preview}>
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#bfff3c]/15 text-[26px] font-bold text-[#bfff3c]">
                    {(data.bio.displayName || session.name).slice(0, 1)}
                  </div>
                  <p className="mt-3 text-[17px] font-bold">{data.bio.displayName || session.name}</p>
                  {data.bio.username && <p className="text-sm text-[#9a9aa0]" dir="ltr">@{data.bio.username}</p>}
                  {data.bio.bio && <p className="mt-2 text-sm leading-relaxed text-[#d6d6d9]">{data.bio.bio}</p>}
                  <div className="mt-4 space-y-2">
                    {data.bio.links.filter((l) => l.title.trim()).map((link, i) => (
                      <a key={i} href={link.url.startsWith("http") ? link.url : `https://${link.url}`} target="_blank" rel="noreferrer"
                        className="block rounded-xl bg-white px-4 py-3 text-[15px] font-semibold text-black transition hover:bg-[#e8e8e8]">
                        {link.title}
                      </a>
                    ))}
                  </div>
                  <p className="mt-5 flex items-center justify-center gap-2 text-[12px] text-[#9a9aa0]">
                    <LogoMark className="h-4 w-4" /> {t.brand}
                  </p>
                </section>
              </div>
            </main>
          ) : section === "actions" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.actionsTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.actionsSub}</p>
              </div>
              <section className={cardClass}>
                {([["giftSound", t.actGiftSound], ["followThanks", t.actFollowThanks], ["likeMilestone", t.actLikeMilestone]] as const).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between gap-3 border-b border-white/5 py-4 last:border-0">
                    <span className="text-[15px] font-medium">{label}</span>
                    <Toggle label={label} on={data.actions[key]} onChange={(v) => patch({ actions: { ...data.actions, [key]: v } })} />
                  </div>
                ))}
              </section>
            </main>
          ) : section === "tts" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.ttsTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.ttsSub}</p>
              </div>
              <section className={cardClass}>
                <label htmlFor="tts-text" className={labelClass}>{t.ttsTitle}</label>
                <input id="tts-text" aria-label={t.ttsTitle} placeholder={t.ttsPlaceholder} value={ttsText}
                  onChange={(e) => setTtsText(e.target.value)} className={inputClass} />
                <div className="mt-5">
                  <label htmlFor="tts-rate" className={labelClass}>{t.ttsRate}: {data.tts.rate.toFixed(1)}</label>
                  <input id="tts-rate" aria-label={t.ttsRate} type="range" min={0.5} max={2} step={0.1} value={data.tts.rate}
                    onChange={(e) => patch({ tts: { ...data.tts, rate: Number(e.target.value) } })} className="w-full accent-[#bfff3c]" />
                </div>
                <div className="mt-4">
                  <label htmlFor="tts-pitch" className={labelClass}>{t.ttsPitch}: {data.tts.pitch.toFixed(1)}</label>
                  <input id="tts-pitch" aria-label={t.ttsPitch} type="range" min={0} max={2} step={0.1} value={data.tts.pitch}
                    onChange={(e) => patch({ tts: { ...data.tts, pitch: Number(e.target.value) } })} className="w-full accent-[#bfff3c]" />
                </div>
                <button type="button"
                  onClick={() => {
                    try {
                      const utterance = new SpeechSynthesisUtterance(ttsText.trim() || t.testPhrase);
                      utterance.lang = lang === "ar" ? "ar-SA" : "en-US";
                      utterance.rate = data.tts.rate;
                      utterance.pitch = data.tts.pitch;
                      window.speechSynthesis.cancel();
                      window.speechSynthesis.speak(utterance);
                    } catch { /* preview text stays visible */ }
                  }}
                  className="mt-5 h-[52px] w-full rounded-xl bg-white text-[16px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99]">
                  {t.ttsSpeak}
                </button>
              </section>
            </main>
          ) : section === "chat" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.chatTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.chatSub}</p>
              </div>
              <section className={cardClass}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[15px] font-medium">{t.ovChat}</span>
                  <Toggle label={t.ovChat} on={data.overlays.chat} onChange={(v) => patch({ overlays: { ...data.overlays, chat: v } })} />
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[15px] font-medium">{t.chatShowNames}</span>
                  <Toggle label={t.chatShowNames} on={data.chat.showNames} onChange={(v) => patch({ chat: { ...data.chat, showNames: v } })} />
                </div>
                <div className="mt-5">
                  <label htmlFor="chat-font" className={labelClass}>{t.chatFontSize}: {data.chat.fontSize}</label>
                  <input id="chat-font" aria-label={t.chatFontSize} type="range" min={12} max={28} value={data.chat.fontSize}
                    onChange={(e) => patch({ chat: { ...data.chat, fontSize: Number(e.target.value) } })} className="w-full accent-[#bfff3c]" />
                </div>
              </section>
              <section className={cardClass} aria-label={t.preview}>
                <h2 className="text-[16px] font-semibold">{t.preview}</h2>
                <div className="mt-4 space-y-2 rounded-2xl bg-[#0a0618] p-4" style={{ fontSize: data.chat.fontSize }}>
                  <p className="w-fit rounded-lg bg-black/55 px-3 py-2">{data.chat.showNames && <span className="font-semibold text-[#bfff3c]">viewer </span>}🔥🔥🔥</p>
                  <p className="w-fit rounded-lg bg-black/55 px-3 py-2">{data.chat.showNames && <span className="font-semibold text-[#bfff3c]">fan </span>}🌹</p>
                </div>
              </section>
            </main>
          ) : section === "events" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.eventsTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.eventsSub}</p>
              </div>
              <section className={cardClass}>
                {data.events.length === 0 ? (
                  <p className="text-[15px] text-[#9a9aa0]">{t.eventsEmpty}</p>
                ) : (
                  <ul className="space-y-2">
                    {[...data.events].reverse().map((event) => (
                      <li key={event.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-4 py-3">
                        <span className="text-[15px]">{event.label}</span>
                        <span className="shrink-0 text-[13px] text-[#9a9aa0]">
                          {new Date(event.at).toLocaleTimeString(lang === "ar" ? "ar" : "en", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-5 flex gap-3">
                  <button type="button"
                    onClick={() => patch({ events: [...data.events.slice(-19), { id: `${Date.now()}`, label: t.testEventLabel, at: Date.now() }] })}
                    className="h-[48px] flex-1 rounded-xl bg-white text-[15px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99]">
                    {t.eventsTest}
                  </button>
                  {data.events.length > 0 && (
                    <button type="button" onClick={() => patch({ events: [] })}
                      className="h-[48px] rounded-xl border border-[#3a3a3f] px-6 text-[15px] font-medium transition hover:bg-white/5">
                      {t.eventsClear}
                    </button>
                  )}
                </div>
              </section>
            </main>
          ) : section === "games" || section === "wheel" || section === "gamesArena" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.gamesTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.gamesSub}</p>
              </div>
              <section className={`${cardClass} text-center`}>
                <div className={`mx-auto flex h-44 w-44 items-center justify-center rounded-full border-4 border-[#bfff3c]/60 bg-[#0a0618] text-[44px] ${spinning ? "animate-spin" : ""}`} aria-hidden="true">
                  🎡
                </div>
                {spinResult && !spinning && (
                  <p className="mt-4 text-[18px] font-bold" role="status">{t.spinResult}: {spinResult}</p>
                )}
                <button type="button" disabled={spinning}
                  onClick={() => {
                    setSpinning(true);
                    setSpinResult(null);
                    const prizes = lang === "ar"
                      ? ["وردة 🌹", "قلب ❤️", "نجمة ⭐", "تاج 👑", "حظ أوفر", "هدية كبيرة 🎁"]
                      : ["Rose 🌹", "Heart ❤️", "Star ⭐", "Crown 👑", "Better luck", "Big gift 🎁"];
                    window.setTimeout(() => {
                      setSpinResult(prizes[Math.floor(Math.random() * prizes.length)] ?? prizes[0] ?? "");
                      setSpinning(false);
                    }, 1200);
                  }}
                  className="mt-5 h-[52px] w-full rounded-xl bg-white text-[16px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99] disabled:opacity-60">
                  {spinning ? t.spinning : t.spin}
                </button>
              </section>
            </main>
          ) : section === "streamlabs" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.streamlabsTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.streamlabsSub}</p>
              </div>
              <section className={cardClass}>
                <label htmlFor="streamlabs-user" className={labelClass}>{t.streamlabsUser}</label>
                <input id="streamlabs-user" aria-label={t.streamlabsUser} dir="ltr" placeholder={t.usernamePlaceholder} value={data.streamlabsUsername}
                  onChange={(e) => patch({ streamlabsUsername: e.target.value.replace(/^@/, "") })} className={inputClass} />
                <p className="mt-1.5 text-[13px] text-[#9a9aa0]">{data.streamlabsUsername.trim() ? t.savedChannel : t.notSavedChannel}</p>
              </section>
            </main>
          ) : SUBTOOLS.some((x) => x.id === section) ? (
            <main className="card-in space-y-4 pt-1">
              {(() => {
                const tool = SUBTOOLS.find((x) => x.id === section) ?? SUBTOOLS[0]!;
                const enabled = data.tools[tool.id] ?? true;
                return (
                  <>
                    <div>
                      <h1 className="text-[24px] font-bold sm:text-[28px]">{lang === "ar" ? tool.ar : tool.en}</h1>
                      <p className="mt-1 text-[15px] text-[#b8b8bc]">{lang === "ar" ? tool.descAr : tool.descEn}</p>
                    </div>
                    <section className={`${cardClass} space-y-5`}>
                      <div className="flex items-center gap-4">
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#bfff3c]/25 to-[#8b5cf6]/25 text-[#d8f34e]">
                          <Icon className="h-7 w-7">{icons[tool.id]}</Icon>
                        </span>
                        <span className="text-[16px] font-bold">{lang === "ar" ? tool.ar : tool.en}</span>
                        {tool.badge && (
                          <span className="ms-auto rounded-md bg-gradient-to-l from-[#8b5cf6] to-[#c084fc] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white" dir="ltr">
                            {tool.badge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[15px] font-semibold">{t.toolEnabled}</span>
                        <Toggle
                          on={enabled}
                          onChange={(v) => patch({ tools: { ...data.tools, [tool.id]: v } })}
                          label={t.toolEnabled}
                        />
                      </div>
                      {tool.id === "kickLink" ? (
                        <div>
                          <label htmlFor="kick-link-user" className={labelClass}>{t.kickUser}</label>
                          <input id="kick-link-user" aria-label={t.kickUser} dir="ltr" placeholder={t.usernamePlaceholder} value={data.kickUsername} {...FIELDS.checkChannels.kickUsername}
                            onChange={(e) => patch({ kickUsername: e.target.value.replace(/^@/, "") })} className={inputClass} />
                          <p className="mt-1.5 text-[13px] text-[#9a9aa0]">{data.kickUsername.trim() ? t.savedChannel : t.notSavedChannel}</p>
                        </div>
                      ) : tool.id === "streamDoctor" ? (
                        <ul className="space-y-2.5 text-[15px]">
                          {[
                            { ok: Boolean(data.tiktokUsername.trim() || data.kickUsername.trim()), label: t.checkChannel },
                            { ok: data.alerts.enabled, label: t.checkAlerts },
                            { ok: Boolean(data.goal.title.trim()), label: t.checkGoal },
                            { ok: data.bio.links.length > 0, label: t.checkBio },
                          ].map((c) => (
                            <li key={c.label} className="flex items-center gap-2.5">
                              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-black ${c.ok ? "bg-[#bfff3c] text-black" : "bg-white/10 text-[#9a9aa0]"}`}>
                                {c.ok ? "✓" : "!"}
                              </span>
                              <span className={c.ok ? "text-white" : "text-[#c9c9cd]"}>{c.label}</span>
                            </li>
                          ))}
                        </ul>
                      ) : tool.id === "streamSummary" ? (
                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="rounded-2xl bg-white/[0.05] px-2 py-4">
                            <p className="text-[22px] font-black text-[#bfff3c]">{data.events.length}</p>
                            <p className="text-[12.5px] text-[#a8a29e]">{t.events}</p>
                          </div>
                          <div className="rounded-2xl bg-white/[0.05] px-2 py-4">
                            <p className="text-[22px] font-black text-[#bfff3c]">{data.goal.current}/{data.goal.target}</p>
                            <p className="text-[12.5px] text-[#a8a29e]">{t.goals}</p>
                          </div>
                          <div className="rounded-2xl bg-white/[0.05] px-2 py-4">
                            <p className="text-[22px] font-black text-[#bfff3c]">{data.bio.links.length}</p>
                            <p className="text-[12.5px] text-[#a8a29e]">{t.bio}</p>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label htmlFor="tool-text" className={labelClass}>{t.toolTextLabel}</label>
                          <input id="tool-text" aria-label={t.toolTextLabel} value={data.toolTexts[tool.id] ?? ""}
                            onChange={(e) => patch({ toolTexts: { ...data.toolTexts, [tool.id]: e.target.value } })}
                            className={inputClass} />
                        </div>
                      )}
                      <p className="text-[13.5px] leading-6 text-[#9a9aa0]">{t.toolNote}</p>
                    </section>
                  </>
                );
              })()}
            </main>
          ) : (
            <main className="card-in space-y-4 pt-1">
              <h1 className="text-[24px] font-bold sm:text-[28px]">{t.settingsTitle}</h1>
              <section className={cardClass} aria-label={t.account}>
                <h2 className="text-[16px] font-semibold">{t.account}</h2>
                <dl className="mt-4 space-y-3 text-[15px]">
                  <div className="flex justify-between gap-4"><dt className="text-[#9a9aa0]">{t.name}</dt><dd className="font-medium">{session.name}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-[#9a9aa0]">{t.email}</dt><dd className="font-medium" dir="ltr">{session.email}</dd></div>
                </dl>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/5 pt-4">
                  <span className="text-[15px] font-medium">{t.language}</span>
                  <button type="button" onClick={onSwitchLang} aria-label={t.switchLang} className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium transition hover:bg-white/5">
                    {t.switchLang}
                  </button>
                </div>
                <button type="button" onClick={onLogout} className="mt-5 h-[52px] w-full rounded-xl bg-white text-[16px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99]">
                  {t.logout}
                </button>
              </section>
            </main>
          )}
        </div>
      </div>
    </div>
  );
}





/* ---- Overlay designs gallery (all designs original to Tik Fynum) ---- */

export type OverlayCategory =
  | "frame" | "lower" | "waiting" | "break" | "ending" | "chat" | "goal" | "counter" | "social";

export const OVERLAY_CATEGORIES: { key: OverlayCategory; ar: string; en: string }[] = [
  { key: "frame", ar: "إطار كاميرا", en: "Camera frame" },
  { key: "lower", ar: "شريط سفلي", en: "Lower third" },
  { key: "waiting", ar: "شاشة انتظار", en: "Waiting screen" },
  { key: "break", ar: "شاشة استراحة", en: "Break screen" },
  { key: "ending", ar: "شاشة نهاية", en: "Ending screen" },
  { key: "chat", ar: "دردشة", en: "Chat" },
  { key: "goal", ar: "هدف", en: "Goal" },
  { key: "counter", ar: "عدّاد", en: "Counter" },
  { key: "social", ar: "سوشل", en: "Social" },
];

export const OVERLAY_THEMES = [
  { key: "lime", ar: "ليموني", en: "Lime", nameAr: "نبض الليمون", nameEn: "Lime Pulse", color: "#bfff3c", bg: "#0d1f05" },
  { key: "violet", ar: "بنفسجي", en: "Violet", nameAr: "سحر البنفسج", nameEn: "Violet Magic", color: "#a78bfa", bg: "#160b2e" },
  { key: "gold", ar: "ذهبي", en: "Gold", nameAr: "لمعة الذهب", nameEn: "Golden Shine", color: "#fbbf24", bg: "#1c1403" },
  { key: "cyan", ar: "سماوي", en: "Cyan", nameAr: "موجة سماوية", nameEn: "Sky Wave", color: "#22d3ee", bg: "#02141f" },
  { key: "pink", ar: "وردي", en: "Pink", nameAr: "سكر وردي", nameEn: "Pink Sugar", color: "#f472b6", bg: "#2b0716" },
  { key: "fire", ar: "ناري", en: "Fire", nameAr: "لهب الحماس", nameEn: "Flame Rush", color: "#fb923c", bg: "#1f0a00" },
] as const;

export type OverlayDesign = {
  id: string;
  category: OverlayCategory;
  theme: string;
  popular: boolean;
  isNew: boolean;
};

export const OVERLAY_DESIGNS: OverlayDesign[] = OVERLAY_CATEGORIES.flatMap((cat, ci) =>
  OVERLAY_THEMES.map((theme, ti) => ({
    id: `${cat.key}-${theme.key}`,
    category: cat.key,
    theme: theme.key,
    popular: (ci * 2 + ti) % 4 === 0,
    isNew: (ci + ti * 3) % 6 === 0,
  })),
);

export function overlayDesignById(id: string | null | undefined): OverlayDesign | null {
  return OVERLAY_DESIGNS.find((d) => d.id === id) ?? null;
}

export function OverlayDesignPreview({
  design,
  lang,
  colorOverride,
  scale = 1,
}: {
  design: OverlayDesign;
  lang: Lang;
  colorOverride?: string | null;
  scale?: number;
}) {
  const theme = OVERLAY_THEMES.find((x) => x.key === design.theme) ?? OVERLAY_THEMES[0];
  const color = colorOverride || theme.color;
  const label = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const inner = (() => {
    switch (design.category) {
      case "frame":
        return (
          <div className="relative h-full w-full" style={{ border: `3px solid ${color}`, borderRadius: 14, boxShadow: `inset 0 0 24px ${color}44` }}>
            <span className="absolute bottom-1.5 start-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-black" style={{ backgroundColor: color }}>
              ● LIVE
            </span>
            <span className="absolute end-2 top-1.5 text-[10px] font-semibold" style={{ color }}>Tik Fynum</span>
          </div>
        );
      case "lower":
        return (
          <div className="flex h-full items-end p-2.5">
            <div className="w-full rounded-xl px-3 py-2" style={{ background: `linear-gradient(90deg, ${color}33, transparent)`, borderInlineStart: `4px solid ${color}` }}>
              <p className="text-[12px] font-bold text-white">{label("اسمك هنا", "Your name")}</p>
              <p className="text-[10px]" style={{ color }}>{label("بث مباشر كل يوم", "Live every day")}</p>
            </div>
          </div>
        );
      case "waiting":
        return (
          <div className="flex h-full flex-col items-center justify-center gap-1.5">
            <span className="badge-halo flex h-9 w-9 items-center justify-center rounded-full text-[15px]" style={{ backgroundColor: `${color}2e`, border: `2px solid ${color}` }}>▶</span>
            <p className="text-[13px] font-bold text-white">{label("البث بيبدأ قريباً", "Stream starting soon")}</p>
            <p className="text-[10px]" style={{ color }}>05:00</p>
          </div>
        );
      case "break":
        return (
          <div className="flex h-full flex-col items-center justify-center gap-1.5">
            <span className="text-[22px]">☕</span>
            <p className="text-[13px] font-bold text-white">{label("استراحة قصيرة", "Short break")}</p>
            <p className="text-[10px]" style={{ color }}>{label("راجعين بعد شوي", "Back in a moment")}</p>
          </div>
        );
      case "ending":
        return (
          <div className="flex h-full flex-col items-center justify-center gap-1.5">
            <span className="text-[22px]">🙏</span>
            <p className="text-[13px] font-bold text-white">{label("شكراً لحضوركم", "Thanks for watching")}</p>
            <p className="text-[10px]" style={{ color }}>{label("نشوفكم بالبث الجاي", "See you next stream")}</p>
          </div>
        );
      case "chat":
        return (
          <div className="flex h-full flex-col justify-end gap-1 p-2.5 text-[10px]">
            <p className="w-fit rounded-lg bg-black/60 px-2 py-1"><span className="font-bold" style={{ color }}>viewer</span> 🔥🔥</p>
            <p className="w-fit rounded-lg bg-black/60 px-2 py-1"><span className="font-bold" style={{ color }}>fan</span> 🌹 {label("رائع!", "Amazing!")}</p>
          </div>
        );
      case "goal":
        return (
          <div className="flex h-full flex-col justify-center gap-1.5 p-3">
            <div className="flex justify-between text-[11px] font-semibold text-white">
              <span>{label("هدف المتابعين", "Follower goal")}</span>
              <span dir="ltr">750/1000</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
              <div className="tpl-glow h-full rounded-full" style={{ width: "75%", backgroundColor: color }} />
            </div>
          </div>
        );
      case "counter":
        return (
          <div className="flex h-full items-center justify-center">
            <div className="rounded-2xl px-4 py-2 text-center" style={{ border: `2px solid ${color}`, backgroundColor: "#00000088" }}>
              <p className="text-[18px] font-black leading-none" style={{ color }}>1,248</p>
              <p className="mt-0.5 text-[9px] text-white/70">{label("مشاهد الآن", "watching now")}</p>
            </div>
          </div>
        );
      case "social":
        return (
          <div className="flex h-full items-center justify-center p-2">
            <div className="badge-in flex items-center gap-2 rounded-full border-2 py-1.5 pe-4 ps-2" style={{ borderColor: color, backgroundColor: "#000000aa" }}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-black text-black" style={{ backgroundColor: color }}>♪</span>
              <span className="leading-tight">
                <span className="block text-[9px] text-white/70">TikTok</span>
                <span className="block text-[12px] font-bold text-white" dir="ltr">@username</span>
              </span>
            </div>
          </div>
        );
    }
  })();
  return (
    <div
      className="h-[104px] w-full overflow-hidden rounded-xl"
      style={{
        background: `radial-gradient(120% 140% at 80% 0%, ${theme.bg} 0%, #07070c 70%)`,
        transform: scale !== 1 ? `scale(${scale})` : undefined,
      }}
    >
      {inner}
    </div>
  );
}

export type GoalItem = {
  id: string;
  type: "followers" | "gifts" | "likes" | "viewers" | "subs" | "custom";
  title: string;
  current: number;
  target: number;
  style: "neon" | "striped" | "glow" | "minimal";
  color: string;
};

export const GOAL_TYPES: { key: GoalItem["type"]; ar: string; en: string; icon: string }[] = [
  { key: "followers", ar: "متابعين", en: "Followers", icon: "👥" },
  { key: "gifts", ar: "هدايا/عملات", en: "Gifts/coins", icon: "🎁" },
  { key: "likes", ar: "إعجاب", en: "Likes", icon: "❤️" },
  { key: "viewers", ar: "مشاهدين", en: "Viewers", icon: "👀" },
  { key: "subs", ar: "اشتراكات", en: "Subscriptions", icon: "⭐" },
  { key: "custom", ar: "مخصص", en: "Custom", icon: "🎯" },
];

export function GoalBar({ goal, lang }: { goal: GoalItem; lang: Lang }) {
  const pct = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;
  const type = GOAL_TYPES.find((x) => x.key === goal.type);
  const fill: React.CSSProperties =
    goal.style === "striped"
      ? { width: `${pct}%`, background: `repeating-linear-gradient(45deg, ${goal.color} 0 10px, ${goal.color}99 10px 20px)` }
      : goal.style === "glow"
        ? { width: `${pct}%`, backgroundColor: goal.color, boxShadow: `0 0 16px ${goal.color}` }
        : goal.style === "minimal"
          ? { width: `${pct}%`, backgroundColor: "#ffffff" }
          : { width: `${pct}%`, backgroundColor: goal.color, boxShadow: `0 0 10px ${goal.color}88` };
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[14px] font-semibold">
        <span className="min-w-0 truncate">
          {type?.icon} {goal.title || (lang === "ar" ? type?.ar : type?.en)}
        </span>
        <span dir="ltr" className="shrink-0 text-[13px] text-[#d6d6d9]">
          {goal.current.toLocaleString()}/{goal.target.toLocaleString()} · {pct}%
        </span>
      </div>
      <div
        className={`mt-2 overflow-hidden rounded-full bg-white/10 ${goal.style === "minimal" ? "h-1.5" : "h-3.5"}`}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={goal.title}
      >
        <div className={`h-full rounded-full transition-all duration-500 ${goal.style === "glow" ? "tpl-glow" : ""}`} style={fill} />
      </div>
    </div>
  );
}


/* ---- Alert templates gallery (all designs original to Tik Fynum) ---- */

export type TemplateEvent = "gift" | "follow" | "like" | "comment" | "share" | "join" | "subscribe" | "welcome";
export type TemplateStyle =
  | "gaming" | "cinematic" | "horror" | "classic" | "pink" | "fire"
  | "ice" | "gold" | "cyberpunk" | "anime" | "luxury" | "royal"
  | "space" | "ocean" | "forest" | "desert" | "crystal" | "neonNight"
  | "pastel" | "retro" | "arabesque";

export const TEMPLATE_EVENTS: { key: TemplateEvent; ar: string; en: string; icon: string; sampleAr: string; sampleEn: string }[] = [
  { key: "gift", ar: "هدية", en: "Gift", icon: "🎁", sampleAr: "وردة ×10", sampleEn: "Rose ×10" },
  { key: "follow", ar: "متابعة", en: "Follow", icon: "➕", sampleAr: "متابع جديد", sampleEn: "New follower" },
  { key: "like", ar: "إعجاب", en: "Like", icon: "❤️", sampleAr: "1000 إعجاب", sampleEn: "1000 likes" },
  { key: "comment", ar: "تعليق", en: "Comment", icon: "💬", sampleAr: "تعليق مميز", sampleEn: "Top comment" },
  { key: "share", ar: "مشاركة", en: "Share", icon: "↗️", sampleAr: "شارك البث", sampleEn: "Shared the stream" },
  { key: "join", ar: "دخول", en: "Join", icon: "🚪", sampleAr: "دخل البث", sampleEn: "Joined the stream" },
  { key: "subscribe", ar: "اشتراك", en: "Subscribe", icon: "⭐", sampleAr: "مشترك جديد", sampleEn: "New subscriber" },
  { key: "welcome", ar: "ترحيب", en: "Welcome", icon: "👋", sampleAr: "أهلاً وسهلاً", sampleEn: "Welcome in" },
];

export const TEMPLATE_STYLES: {
  key: TemplateStyle; ar: string; en: string; nameAr: string; nameEn: string;
  from: string; to: string; accent: string; text: string; anim: string; shape: "pill" | "card" | "banner" | "orb";
}[] = [
  { key: "gaming", ar: "قيمنق", en: "Gaming", nameAr: "نبض الليمون", nameEn: "Lime Pulse", from: "#0d1f05", to: "#1d3a08", accent: "#bfff3c", text: "#ffffff", anim: "tpl-pop", shape: "pill" },
  { key: "cinematic", ar: "سينمائي", en: "Cinematic", nameAr: "شاشة العرض", nameEn: "Big Screen", from: "#05070f", to: "#101a33", accent: "#7dd3fc", text: "#f0f7ff", anim: "tpl-slide", shape: "banner" },
  { key: "horror", ar: "رعب", en: "Horror", nameAr: "همس الظلام", nameEn: "Dark Whisper", from: "#0a0000", to: "#2b0505", accent: "#ef4444", text: "#fecaca", anim: "tpl-shake", shape: "card" },
  { key: "classic", ar: "كلاسيكي", en: "Classic", nameAr: "الكلاسيك الأنيق", nameEn: "Elegant Classic", from: "#171717", to: "#262626", accent: "#e5e5e5", text: "#ffffff", anim: "tpl-slide", shape: "card" },
  { key: "pink", ar: "وردي", en: "Pink", nameAr: "سكر وردي", nameEn: "Pink Sugar", from: "#2b0716", to: "#4a0e2a", accent: "#f472b6", text: "#ffe4f1", anim: "tpl-float", shape: "pill" },
  { key: "fire", ar: "ناري", en: "Fire", nameAr: "لهب الحماس", nameEn: "Flame Rush", from: "#1f0a00", to: "#431407", accent: "#fb923c", text: "#ffedd5", anim: "tpl-glow", shape: "card" },
  { key: "ice", ar: "ثلجي", en: "Ice", nameAr: "بلّور الثلج", nameEn: "Ice Crystal", from: "#02141f", to: "#083344", accent: "#67e8f9", text: "#ecfeff", anim: "tpl-float", shape: "orb" },
  { key: "gold", ar: "ذهبي", en: "Gold", nameAr: "لمعة الذهب", nameEn: "Golden Shine", from: "#1c1403", to: "#3a2a05", accent: "#fbbf24", text: "#fef3c7", anim: "tpl-glow", shape: "banner" },
  { key: "cyberpunk", ar: "سايبربانك", en: "Cyberpunk", nameAr: "نيون المدينة", nameEn: "City Neon", from: "#0d0221", to: "#2a0a4a", accent: "#e879f9", text: "#fae8ff", anim: "tpl-pop", shape: "card" },
  { key: "anime", ar: "أنمي", en: "Anime", nameAr: "نجمة الأنمي", nameEn: "Anime Star", from: "#160b2e", to: "#312e81", accent: "#a78bfa", text: "#ede9fe", anim: "tpl-pop", shape: "orb" },
  { key: "luxury", ar: "فاخر", en: "Luxury", nameAr: "الحرير الأسود", nameEn: "Black Silk", from: "#000000", to: "#1a1a1a", accent: "#d4af37", text: "#f5f0e1", anim: "tpl-slide", shape: "banner" },
  { key: "royal", ar: "ملكي", en: "Royal", nameAr: "تاج الملك", nameEn: "Royal Crown", from: "#12071f", to: "#2e1065", accent: "#c084fc", text: "#f3e8ff", anim: "tpl-glow", shape: "pill" },
  { key: "space", ar: "فضائي", en: "Space", nameAr: "مدار النجوم", nameEn: "Star Orbit", from: "#020617", to: "#1e1b4b", accent: "#818cf8", text: "#e0e7ff", anim: "tpl-float", shape: "orb" },
  { key: "ocean", ar: "بحري", en: "Ocean", nameAr: "موجة الأعماق", nameEn: "Deep Wave", from: "#022c3a", to: "#075985", accent: "#38bdf8", text: "#e0f2fe", anim: "tpl-slide", shape: "pill" },
  { key: "forest", ar: "غابة", en: "Forest", nameAr: "ظل الغابة", nameEn: "Forest Shade", from: "#052e16", to: "#14532d", accent: "#4ade80", text: "#dcfce7", anim: "tpl-float", shape: "card" },
  { key: "desert", ar: "صحراوي", en: "Desert", nameAr: "رمال الغروب", nameEn: "Sunset Sands", from: "#2a1503", to: "#7c2d12", accent: "#f59e0b", text: "#fef3c7", anim: "tpl-slide", shape: "banner" },
  { key: "crystal", ar: "كريستال", en: "Crystal", nameAr: "لمعان الكريستال", nameEn: "Crystal Gleam", from: "#0f172a", to: "#164e63", accent: "#a5f3fc", text: "#ecfeff", anim: "tpl-glow", shape: "orb" },
  { key: "neonNight", ar: "نيون ليلي", en: "Neon Night", nameAr: "أضواء الليل", nameEn: "Night Lights", from: "#090014", to: "#1e0033", accent: "#22d3ee", text: "#cffafe", anim: "tpl-pop", shape: "pill" },
  { key: "pastel", ar: "باستيل", en: "Pastel", nameAr: "حلوى الباستيل", nameEn: "Pastel Candy", from: "#2e1065", to: "#701a3d", accent: "#f9a8d4", text: "#fdf2f8", anim: "tpl-float", shape: "pill" },
  { key: "retro", ar: "ريترو", en: "Retro", nameAr: "شريط الثمانينات", nameEn: "Eighties Tape", from: "#1a0b2e", to: "#4a1042", accent: "#fb7185", text: "#ffe4e6", anim: "tpl-shake", shape: "card" },
  { key: "arabesque", ar: "عربي مزخرف", en: "Arabesque", nameAr: "زخرفة الشرق", nameEn: "Eastern Ornament", from: "#0c1a12", to: "#134e2e", accent: "#d4af37", text: "#fef9e7", anim: "tpl-glow", shape: "banner" },
];

export type AlertTemplate = {
  id: string;
  event: TemplateEvent;
  style: TemplateStyle;
  popular: boolean;
  isNew: boolean;
  special?: boolean;
};

export const ALERT_TEMPLATES: AlertTemplate[] = [
  ...TEMPLATE_STYLES.flatMap((style, si) =>
    TEMPLATE_EVENTS.map((event, ei) => ({
      id: `${style.key}-${event.key}`,
      event: event.key,
      style: style.key,
      popular: (si * 3 + ei) % 5 === 0,
      isNew: (si + ei * 2) % 7 === 0,
    })),
  ),
  // 4 special-edition originals (21 styles x 8 events = 168, +4 = 172)
  { id: "special-gaming-gift", event: "gift" as TemplateEvent, style: "gaming" as TemplateStyle, popular: true, isNew: true, special: true },
  { id: "special-gold-subscribe", event: "subscribe" as TemplateEvent, style: "gold" as TemplateStyle, popular: true, isNew: true, special: true },
  { id: "special-arabesque-welcome", event: "welcome" as TemplateEvent, style: "arabesque" as TemplateStyle, popular: false, isNew: true, special: true },
  { id: "special-space-follow", event: "follow" as TemplateEvent, style: "space" as TemplateStyle, popular: false, isNew: true, special: true },
];

export function templateById(id: string | null | undefined): AlertTemplate | null {
  return ALERT_TEMPLATES.find((tpl) => tpl.id === id) ?? null;
}

export function AlertTemplatePreview({
  template,
  lang,
  big = false,
  replayKey = 0,
}: {
  template: AlertTemplate;
  lang: Lang;
  big?: boolean;
  replayKey?: number;
}) {
  const style = TEMPLATE_STYLES.find((s) => s.key === template.style) ?? TEMPLATE_STYLES[0]!;
  const SPECIAL_LOOKS: Record<string, { from: string; to: string; accent: string; anim: string; shape: "pill" | "card" | "banner" | "orb" }> = {
    "special-gaming-gift": { from: "#101a00", to: "#365314", accent: "#d9f99d", anim: "tpl-glow", shape: "orb" },
    "special-gold-subscribe": { from: "#291a00", to: "#713f12", accent: "#fde68a", anim: "tpl-pop", shape: "pill" },
    "special-arabesque-welcome": { from: "#1a0f00", to: "#14532d", accent: "#fbbf24", anim: "tpl-float", shape: "card" },
    "special-space-follow": { from: "#0b0620", to: "#312e81", accent: "#c4b5fd", anim: "tpl-shake", shape: "banner" },
  };
  const specialLook = template.special ? SPECIAL_LOOKS[template.id] : undefined;
  const look = specialLook ? { ...style, ...specialLook } : style;
  const event = TEMPLATE_EVENTS.find((e) => e.key === template.event) ?? TEMPLATE_EVENTS[0]!;
  const radius =
    look.shape === "pill" ? "999px" : look.shape === "orb" ? "28px" : look.shape === "banner" ? "10px" : "18px";
  return (
    <div
      key={replayKey}
      className={`${look.anim} flex items-center gap-3 border-2 ${big ? "px-7 py-5" : "px-4 py-3"}`}
      style={{
        background: `linear-gradient(135deg, ${look.from}, ${look.to})`,
        borderColor: look.accent,
        borderRadius: radius,
        color: look.text,
        boxShadow: template.special
          ? `0 0 ${big ? 56 : 34}px ${look.accent}99, inset 0 0 18px ${look.accent}44`
          : `0 0 ${big ? 42 : 24}px ${look.accent}55`,
      }}
    >
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-full ${big ? "h-14 w-14 text-[28px]" : "h-10 w-10 text-[19px]"}`}
        style={{ backgroundColor: `${look.accent}2e`, border: `2px solid ${look.accent}` }}
      >
        {event.icon}
      </span>
      <span className="min-w-0 leading-tight">
        <span className={`block font-bold ${big ? "text-[21px]" : "text-[15px]"}`}>
          {lang === "ar" ? event.sampleAr : event.sampleEn}
        </span>
        <span className={`block opacity-75 ${big ? "text-[15px]" : "text-[12px]"}`}>
          {lang === "ar" ? "من مشاهدك المميز" : "from your top viewer"}
        </span>
      </span>
    </div>
  );
}


/** Animated social badge (Tik Fynum original designs) rotating enabled accounts. */
export function SocialBadge({
  social,
  design,
  lang,
}: {
  social: SocialSettings;
  design: SocialDesign;
  lang: Lang;
}) {
  const active = SOCIAL_PLATFORMS.filter((pl) => {
    const acc = social.accounts[pl.key];
    return acc?.enabled && acc.username.trim();
  });
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (active.length <= 1) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % active.length),
      Math.max(2, social.speed) * 1000,
    );
    return () => window.clearInterval(timer);
  }, [active.length, social.speed]);
  if (active.length === 0) return null;
  const platform = active[index % active.length] ?? active[0];
  if (!platform) return null;
  const username = social.accounts[platform.key]?.username.trim() ?? "";
  const styleBase: React.CSSProperties =
    social.style === "light"
      ? { backgroundColor: "#ffffff", color: "#111111", borderColor: social.borderColor }
      : social.style === "neon"
        ? {
            backgroundColor: "#050505",
            color: social.textColor,
            borderColor: social.borderColor,
            boxShadow: `0 0 22px ${social.borderColor}88, inset 0 0 14px ${social.borderColor}33`,
          }
        : social.style === "dark"
          ? { backgroundColor: social.bgColor, color: social.textColor, borderColor: social.borderColor }
          : {
              backgroundColor: `${social.bgColor}b8`,
              color: social.textColor,
              borderColor: social.borderColor,
              backdropFilter: "blur(10px)",
            };
  return (
    <div
      key={`${platform.key}-${index}`}
      dir="ltr"
      className={`badge-in inline-flex items-center gap-3 rounded-full border-2 py-2.5 pe-6 ps-3 ${
        design === "halo" ? "badge-halo" : design === "fire" ? "badge-fire" : ""
      }`}
      style={{
        ...styleBase,
        borderColor: design === "fire" ? "#ff6a00" : styleBase.borderColor,
        fontSize: social.fontSize,
      }}
    >
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center">
        {design === "spin" && (
          <span
            aria-hidden="true"
            className="badge-spin-ring absolute inset-0 rounded-full"
            style={{
              background: `conic-gradient(from 0deg, transparent 0 25%, ${platform.color} 50%, transparent 75% 100%)`,
              mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
            }}
          />
        )}
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full text-[17px] font-black"
          style={{ backgroundColor: platform.color, color: platform.key === "snapchat" ? "#111" : "#fff" }}
        >
          {platform.glyph}
        </span>
      </span>
      <span className="leading-tight">
        <span className="block text-[0.72em] font-medium opacity-75">
          {lang === "ar" ? platform.nameAr : platform.nameEn}
        </span>
        <span className="block font-bold">@{username.replace(/^@/, "")}</span>
      </span>
      {design === "fire" && <span aria-hidden="true" className="text-[1.1em]">🔥</span>}
    </div>
  );
}

export function OverlayPage({ token, badge, widget }: { token: string; badge?: SocialDesign | null; widget?: WidgetKey | null }) {
  const query = useQuery({
    queryKey: ["overlay-state", token],
    queryFn: () => api.getOverlayState({ token }),
    refetchInterval: 5000,
  });
  const state = query.data?.state ?? null;
  if (badge) {
    return (
      <div dir="ltr" className="flex min-h-dvh items-end justify-start p-8">
        {state?.social ? <SocialBadge social={state.social} design={badge} lang="ar" /> : null}
      </div>
    );
  }
  if (widget) {
    return (
      <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6 font-sans text-white">
        {state ? (
          <WidgetPreview
            widget={widget}
            lang="ar"
            supporters={supportersFromEvents(state.events)}
            demo={false}
            goal={state.goal}
            displayName={state.displayName}
            accent={ACCENTS[state.overlays.accent]}
          />
        ) : (
          <p className="text-[15px] text-white/70">{query.isLoading ? "…" : "رابط الأوفرلاي غير صالح"}</p>
        )}
      </div>
    );
  }
  const accent = state ? ACCENTS[state.overlays.accent] : "#bfff3c";
  const pct = state && state.goal.target > 0
    ? Math.min(100, Math.round((state.goal.current / state.goal.target) * 100))
    : 0;
  return (
    <div dir="rtl" className="relative min-h-dvh bg-transparent font-sans text-white">
      {state && overlayDesignById(state.overlays.design) && (
        <div
          className={`absolute inset-x-6 flex ${
            state.overlays.position === "top" ? "top-24" : state.overlays.position === "bottom" ? "bottom-24" : "top-1/3"
          } ${state.overlays.position === "end" ? "justify-start" : state.overlays.position === "start" ? "justify-end" : "justify-center"}`}
        >
          <div className="w-full max-w-[460px]">
            <OverlayDesignPreview
              design={overlayDesignById(state.overlays.design)!}
              lang="ar"
              colorOverride={state.overlays.color}
              scale={state.overlays.size / 100}
            />
          </div>
        </div>
      )}
      {state && state.goalList.length > 0 && (
        <div className="absolute inset-x-6 bottom-6 space-y-3 rounded-2xl bg-black/55 p-4 backdrop-blur-sm">
          {state.goalList.map((g) => (
            <GoalBar key={g.id} goal={g as GoalItem} lang="ar" />
          ))}
        </div>
      )}
      {state?.alerts.enabled && templateById(state.alerts.template) && (
        <div className="absolute inset-x-0 top-24 flex justify-center px-6">
          <AlertTemplatePreview template={templateById(state.alerts.template)!} lang="ar" big />
        </div>
      )}
      {state?.overlays.goals && (
        <div className="absolute inset-x-6 top-6 rounded-2xl bg-black/55 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-[15px] font-semibold">
            <span>{state.goal.title || "هدف البث"}</span>
            <span dir="ltr">{state.goal.current}/{state.goal.target}</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: accent }} />
          </div>
        </div>
      )}
      {state && (state.tiktokUsername || state.kickUsername) && (
        <div className="absolute bottom-6 start-6 flex items-center gap-2.5 rounded-2xl bg-black/55 px-4 py-2.5 backdrop-blur-sm">
          <span className="text-[15px] font-bold">{state.displayName || "Tik Fynum"}</span>
          {state.tiktokUsername && (
            <span dir="ltr" className="text-[13px] text-white/75">TikTok @{state.tiktokUsername}</span>
          )}
          {state.kickUsername && (
            <span dir="ltr" className="text-[13px] text-white/75">Kick @{state.kickUsername}</span>
          )}
          {state.kickLive?.live && (
            <span className="text-[13px] font-bold text-red-400">
              ● مباشر{state.kickLive.viewers !== null && <> · {state.kickLive.viewers.toLocaleString()} مشاهد</>}
            </span>
          )}
        </div>
      )}
      {!state && (
        <p className="absolute inset-x-0 top-6 text-center text-[15px] text-white/70">
          {query.isLoading ? "…" : "رابط الأوفرلاي غير صالح"}
        </p>
      )}
    </div>
  );
}
