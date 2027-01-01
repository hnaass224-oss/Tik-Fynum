import { useEffect, useRef, useState, type ReactNode } from "react";
import logoImg from "./assets/logo";
import { createPortal } from "react-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./api";
import {
  COINJAR_DESIGNS, FIREWORKS_DESIGNS, FOLLOWERS_DESIGNS, FOLLOW_DESIGNS, GIFTBAR_DESIGNS,
  FOUNTAIN_DESIGNS, HEART_STYLES, LASTGIFT_DESIGNS, LIKES_DESIGNS, LIKE_DESIGNS, OverlayCard,
  PODIUM_DESIGNS, SupporterTreeBanner, TOPGIFTWEEK_DESIGNS, TOPGIFT_DESIGNS, WIDGET_NAMES, WidgetPreview,
  parseCardSettings, playWidgetChime, supportersFromEvents, type CardDesign, type WidgetKey,
} from "./widgets";
import { EXTRA_SECTIONS, ExtraSection, Podium3 } from "./sections";

const FIELDS: any = new Proxy({}, { get: () => new Proxy({}, { get: () => ({}) })});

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
  | "categories" | "viewerLoyalty" | "profile"
  | "creators" | "alertEditor" | "sceneSetup" | "royalAlerts" | "linkCollector" | "ramadan" | "giftGallery" | "supporterRanking" | "leaderboards" | "latestInteractions" | "analytics" | "streamRoom" | "challenges" | "musicPlayer" | "chatBot" | "commentsScreen" | "donationAlerts" | "pricing"
  | "finTools" | "finWidgets" | "finSimulator" | "finPoints" | "finSongs" | "finStreamTools" | "finAgencies";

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
  events: { id: string; label: string; at: number; avatarUrl?: string }[];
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
    filterFree: "مجاني",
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
    filterFree: "Free",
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
  overview: (<><path d="m3.5 10.5 8.5-7 8.5 7" /><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" /><path d="M9.5 21v-5.5h5V21" /></>),
  alerts: (<><path d="M8.5 3.5h10a2 2 0 0 1 2 2v10" /><rect x="3.5" y="8.5" width="13" height="12" rx="2" /><circle cx="8" cy="12.5" r="1.4" /><path d="m4.5 19 3.8-3.8 2.6 2.6 2.3-2.3 2.3 2.3" /></>),
  overlays: (<><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>),
  goals: (<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></>),
  commentator: (<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>),
  bio: (<><circle cx="6" cy="12" r="2.7" /><circle cx="17.5" cy="5.5" r="2.7" /><circle cx="17.5" cy="18.5" r="2.7" /><path d="m8.4 10.7 6.7-3.9M8.4 13.3l6.7 3.9" /></>),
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
  settings: (<><path d="M4 7h8M18 7h2M4 12h2M12 12h8M4 17h10M20 17h0" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="12" r="2.2" /><circle cx="17" cy="17" r="2.2" /></>),
  creators: (<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5" /><circle cx="17.2" cy="9.2" r="2.7" /><path d="M16.2 15.2c2.5.3 4.4 1.9 5.1 4.8" /></>),
  alertEditor: (<><path d="M18.6 2.6l.85 2.55 2.55.85-2.55.85-.85 2.55-.85-2.55L15.2 6l2.55-.85.85-2.55Z" fill="currentColor" stroke="none" /><path d="m13.8 10.2-8.6 8.6a1.9 1.9 0 0 1-2.7-2.7l8.6-8.6 2.7 2.7Z" /><path d="m11.1 7.5 2.7 2.7" /></>),
  sceneSetup: (<><path d="M10.5 3.5l1.65 4.85L17 10l-4.85 1.65L10.5 16.5l-1.65-4.85L4 10l4.85-1.65L10.5 3.5Z" /><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" fill="currentColor" stroke="none" /></>),
  royalAlerts: (<><path d="m4 17.5-1.4-8.7L8 12.6l4-6.6 4 6.6 5.4-3.8L20 17.5H4Z" /><path d="M4 20.8h16" /><circle cx="12" cy="14.6" r="1.15" fill="currentColor" stroke="none" /></>),
  linkCollector: (<><path d="M2.8 9.8h18.4v8.7a2 2 0 0 1-2 2H4.8a2 2 0 0 1-2-2V9.8Z" /><path d="m3.2 9.8 1.5-4.4a2 2 0 0 1 2.4-1.3l13.7 3.3-.6 2.4" /><path d="m7.4 4.6 2.2 4.4M12.2 5.8l2.2 4.2" /></>),
  ramadan: (<><path d="M20.2 14.8A8.6 8.6 0 1 1 9.2 3.8a7.1 7.1 0 0 0 11 11Z" /><path d="M18.6 3.4l.55 1.65 1.65.55-1.65.55-.55 1.65-.55-1.65L16.4 5.6l1.65-.55.55-1.65Z" fill="currentColor" stroke="none" /></>),
  giftGallery: (<><rect x="3.5" y="8" width="17" height="4" rx="1" /><path d="M5.5 12v8h13v-8M12 8v12" /><path d="M12 8c-4.5 0-5.6-4.6-2.8-4.6C11.4 3.4 12 8 12 8Zm0 0c4.5 0 5.6-4.6 2.8-4.6C12.6 3.4 12 8 12 8Z" /></>),
  supporterRanking: (<><path d="M7.5 4h9v4.8a4.5 4.5 0 0 1-9 0V4Z" /><path d="M7.5 5.2H4.8a2.9 2.9 0 0 0 3 4.7M16.5 5.2h2.7a2.9 2.9 0 0 1-3 4.7" /><path d="M12 13.3v3.2M8.2 20.8h7.6M10.1 16.5h3.8l.55 4.3H9.55l.55-4.3Z" /></>),
  leaderboards: (<><path d="m4 17.5-1.4-8.7L8 12.6l4-6.6 4 6.6 5.4-3.8L20 17.5H4Z" /><path d="M4 20.8h16" /></>),
  latestInteractions: (<><path d="M3.2 12a8.8 8.8 0 1 0 2.7-6.3L3.2 8.4" /><path d="M3 3.4v5h5" /><path d="M12 7.5V12l3.4 2" /></>),
  analytics: (<><path d="M4 20V11M9.3 20V5.5M14.6 20v-8M20 20V8.5" /><path d="m3.5 14.5 5.3-4.6 4.4 2.9 6-6.3" opacity="0.75" /></>),
  streamRoom: (<><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M9.5 20.5h5M12 16.5v4" /><path d="m10.3 8.2 4.6 2.3-4.6 2.3V8.2Z" fill="currentColor" stroke="none" /></>),
  challenges: (<><path d="M5.5 21.5v-17" /><path d="M5.5 5c3.2-1.9 6.4 1.9 10.5 0v7c-4.1 1.9-7.3-1.9-10.5 0" /></>),
  musicPlayer: (<><path d="M9.5 18.2V6.3L19.5 4v11.7" /><circle cx="6.8" cy="18.2" r="2.7" /><circle cx="16.8" cy="15.7" r="2.7" /></>),
  chatBot: (<><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" /><path d="M8.6 15.4a4.8 4.8 0 0 1 0-6.8M15.4 8.6a4.8 4.8 0 0 1 0 6.8" /><path d="M6.1 17.9a8.4 8.4 0 0 1 0-11.8M17.9 6.1a8.4 8.4 0 0 1 0 11.8" opacity="0.65" /></>),
  commentsScreen: (<><path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V5Z" /><path d="M8 8.5h8M8 12h5" /></>),
  donationAlerts: (<><path d="M5.5 7.5V6a2 2 0 0 1 2-2h11v3.5" /><rect x="3" y="7.5" width="18" height="12" rx="2.5" /><circle cx="16.6" cy="13.5" r="1.25" fill="currentColor" stroke="none" /></>),
  pricing: (<><path d="M3.5 12.5v-8a1 1 0 0 1 1-1h8l8 8-7.5 7.5-9.5-6.5Z" /><circle cx="8.2" cy="8.2" r="1.6" /></>),
  finTools: (<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2.4" /><circle cx="10" cy="17" r="2.4" /></>),
  finWidgets: (<><rect x="3.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.8" /></>),
  finSimulator: (<><path d="M6 4.5v15l13-7.5-13-7.5Z" /></>),
  finPoints: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7v10M15 9.2c-.7-1-1.8-1.4-3-1.4-1.7 0-3 .9-3 2.1 0 2.9 6 1.5 6 4 0 1.2-1.3 2.1-3 2.1-1.2 0-2.3-.5-3-1.5" /></>),
  finSongs: (<><path d="M9 18.5V6l10-2v11.5" /><circle cx="6.5" cy="18.5" r="2.5" /><circle cx="16.5" cy="15.5" r="2.5" /></>),
  finStreamTools: (<><path d="M14.5 6.5a4 4 0 0 1 5.6-3.6l-3 3 1.4 1.4 3-3a4 4 0 0 1-5.3 5L7 18.6a2 2 0 0 1-2.9-2.9l9.3-9.3a4 4 0 0 1 1.1.1Z" /></>),
  finAgencies: (<><path d="M4 21V8l8-5 8 5v13" /><path d="M9.5 21v-6h5v6M4 21h16" /></>),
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
  return <img src={logoImg} alt="Tik Fynum" className={`${className} rounded-full object-cover ring-2 ring-violet-400/70 shadow-[0_0_22px_rgba(168,85,247,0.55)]`} />;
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
  { id: "creators", ar: "المبدعون", en: "Creators", descAr: "المبدعون في Tik Fynum.", descEn: "Creators in Tik Fynum." },
  { id: "alertEditor", ar: "محرر الأليرتات", en: "Alert editor", descAr: "محرر الأليرتات في Tik Fynum.", descEn: "Alert editor in Tik Fynum." },
  { id: "sceneSetup", ar: "رتّب بثك", en: "Arrange your stream", descAr: "رتّب بثك في Tik Fynum.", descEn: "Arrange your stream in Tik Fynum." },
  { id: "royalAlerts", ar: "أليرتات ملكية", en: "Royal alerts", descAr: "أليرتات ملكية في Tik Fynum.", descEn: "Royal alerts in Tik Fynum." },
  { id: "linkCollector", ar: "شاشة جمع الروابط", en: "Link collector", descAr: "شاشة جمع الروابط في Tik Fynum.", descEn: "Link collector in Tik Fynum." },
  { id: "ramadan", ar: "رمضان والأذكار", en: "Ramadan & adhkar", descAr: "رمضان والأذكار في Tik Fynum.", descEn: "Ramadan & adhkar in Tik Fynum." },
  { id: "giftGallery", ar: "معرض الهدايا", en: "Gift gallery", descAr: "معرض الهدايا في Tik Fynum.", descEn: "Gift gallery in Tik Fynum." },
  { id: "supporterRanking", ar: "تصنيف الداعمين", en: "Supporter ranking", descAr: "تصنيف الداعمين في Tik Fynum.", descEn: "Supporter ranking in Tik Fynum." },
  { id: "leaderboards", ar: "لوحات الصدارة", en: "Leaderboards", descAr: "لوحات الصدارة في Tik Fynum.", descEn: "Leaderboards in Tik Fynum." },
  { id: "latestInteractions", ar: "آخر التفاعلات", en: "Latest interactions", descAr: "آخر التفاعلات في Tik Fynum.", descEn: "Latest interactions in Tik Fynum." },
  { id: "analytics", ar: "تحليلات البث", en: "Stream analytics", descAr: "تحليلات البث في Tik Fynum.", descEn: "Stream analytics in Tik Fynum." },
  { id: "streamRoom", ar: "غرفة إدارة البث", en: "Stream room", descAr: "غرفة إدارة البث في Tik Fynum.", descEn: "Stream room in Tik Fynum." },
  { id: "challenges", ar: "تحديات البث", en: "Stream challenges", descAr: "تحديات البث في Tik Fynum.", descEn: "Stream challenges in Tik Fynum." },
  { id: "musicPlayer", ar: "مشغل الموسيقى", en: "Music player", descAr: "مشغل الموسيقى في Tik Fynum.", descEn: "Music player in Tik Fynum." },
  { id: "chatBot", ar: "بوت شات", en: "Chat bot", descAr: "بوت شات في Tik Fynum.", descEn: "Chat bot in Tik Fynum." },
  { id: "commentsScreen", ar: "شاشة التعليقات", en: "Comments screen", descAr: "شاشة التعليقات في Tik Fynum.", descEn: "Comments screen in Tik Fynum." },
  { id: "donationAlerts", ar: "تنبيهات التبرعات", en: "Donation alerts", descAr: "تنبيهات التبرعات في Tik Fynum.", descEn: "Donation alerts in Tik Fynum." },
  { id: "pricing", ar: "الأسعار والباقات", en: "Pricing", descAr: "الأسعار والباقات في Tik Fynum.", descEn: "Pricing in Tik Fynum." },
];

type LegalKey = "terms" | "privacy" | "refund" | "faq" | "guides" | "support";
const LEGAL_PAGES: Record<LegalKey, Record<Lang, { title: string; body: string[] }>> = {
  terms: {
    ar: { title: "شروط الاستخدام", body: [
      "Tik Fynum منصة أدوات بث مباشر لصنّاع المحتوى. باستخدامك الموقع أنت توافق على هالشروط.",
      "كل الأدوات الحالية مجانية. ما في اشتراك مدفوع مفروض عليك، وإذا أطلقنا باقات مدفوعة بالمستقبل رح نعلن عنها بوضوح قبل أي خصم.",
      "أنت مسؤول عن حسابك وكلمة مرورك وعن المحتوى اللي بتعرضه ببثك. ممنوع استخدام المنصة لمحتوى مخالف للقانون أو لحقوق غيرك.",
      "روابط الأوفرلاي الشخصية خاصة فيك؛ شاركها بس مع برامج بثك. فينا نوقف أي حساب بيستغل المنصة أو بيحاول يضرّها.",
      "الخدمة بتتطوّر باستمرار، وبعض الربط مع المنصات الخارجية بيحتاج موافقات رسمية منها، فممكن تتغيّر الميزات أو تتأخر.",
    ] },
    en: { title: "Terms of use", body: [
      "Tik Fynum is a live-streaming tools platform for creators. By using the site you agree to these terms.",
      "All current tools are free. No paid subscription is imposed on you; if paid plans launch later we will announce them clearly before any charge.",
      "You are responsible for your account, your password, and the content you show on your stream. Using the platform for unlawful content or to infringe others' rights is prohibited.",
      "Your personal overlay links are yours; share them only with your streaming software. We may suspend accounts that abuse or try to harm the platform.",
      "The service keeps evolving, and some platform integrations need official approvals from those platforms, so features may change or be delayed.",
    ] },
  },
  privacy: {
    ar: { title: "سياسة الخصوصية", body: [
      "منجمع بس اللي بيحتاجه تشغيل حسابك: الاسم والبريد الإلكتروني (أو بيانات دخول Google الأساسية)، وإعدادات لوحتك وأدواتك، ورسائل الدعم اللي بتبعتلنا ياها.",
      "كلمات المرور بتنحفظ مشفّرة (hash) وما منشوفها. ما منبيع بياناتك ولا منشاركها مع معلنين.",
      "أسماء قنواتك على TikTok وKick بتنحفظ بإعداداتك لتفحص حالتها من واجهات المنصات العامة.",
      "أرقام نشاط المنصة بالرئيسية مجمّعة من قاعدة بياناتنا، وأسماء أحدث التسجيلات بتظهر مقنّعة جزئياً.",
      "فيك تطلب حذف حسابك وبياناتك من زر الدعم، ومننفّذ الحذف بعد التحقق من هويتك.",
    ] },
    en: { title: "Privacy policy", body: [
      "We collect only what your account needs: your name and email (or basic Google sign-in data), your dashboard and tool settings, and support messages you send us.",
      "Passwords are stored hashed and we never see them. We do not sell your data or share it with advertisers.",
      "Your TikTok and Kick channel names are saved in your settings so we can check their status via the platforms' public APIs.",
      "Platform activity numbers on the home page are aggregated from our own database, and recent signup names are shown partially masked.",
      "You can request deletion of your account and data via the support button; we delete after verifying your identity.",
    ] },
  },
  refund: {
    ar: { title: "سياسة الاسترداد", body: [
      "كل أدوات Tik Fynum الحالية مجانية بالكامل، وما في أي دفع أو خصم منك هلق، فما في شي يُسترد.",
      "إذا أطلقنا باقات مدفوعة بالمستقبل، رح تنشر سياسة استرداد واضحة قبل بدء أي بيع، ورح تشمل مدة الاسترداد وطريقته.",
      "إذا وصلك أي طلب دفع باسم Tik Fynum من خارج موقعنا الرسمي، لا تدفع وتواصل معنا من زر الدعم فوراً.",
    ] },
    en: { title: "Refund policy", body: [
      "All current Tik Fynum tools are completely free and nothing is charged to you today, so there is nothing to refund.",
      "If paid plans launch in the future, a clear refund policy will be published before any sale begins, covering the refund window and method.",
      "If you receive a payment request in Tik Fynum's name from outside our official site, do not pay and contact us via the support button immediately.",
    ] },
  },
  faq: {
    ar: { title: "الأسئلة الشائعة", body: [
      "كيف بحط التصميم على بثي؟ من المتراكبات انسخ رابط التصميم وحطّه في OBS أو TikTok LIVE Studio كمصدر متصفح (Browser Source)، وبيظهر شفاف فوق بثك.",
      "ليش أحداث TikTok ما بتشتغل حقيقياً بعد؟ ربط TikTok الكامل (هدايا، إعجاب، تعليقات) بيحتاج موافقة TikTok الرسمية ولسا عم نجهّزها؛ المعاينات التجريبية مكتوب عليها «بيانات تجريبية».",
      "شو بيشتغل حقيقياً هلق؟ حالة بث Kick ومشاهدينها ومتابعينها من واجهتها العامة، وحفظ إعداداتك، وروابط الأوفرلاي.",
      "هل الأدوات مجانية؟ أي، كل شي موجود حالياً مجاني بدون اشتراك.",
      "كيف بتواصل مع الدعم؟ من زر الدعم العائم تحت، ورسالتك بتوصلنا وبنرد بأقرب وقت.",
    ] },
    en: { title: "FAQ", body: [
      "How do I put a design on my stream? In Overlays, copy a design link and add it in OBS or TikTok LIVE Studio as a Browser Source; it shows transparently over your stream.",
      "Why don't TikTok events work for real yet? Full TikTok linking (gifts, likes, comments) needs TikTok's official approval and is still being prepared; demo previews are labeled as demo data.",
      "What works for real today? Kick live status, viewers and followers from its public API, your saved settings, and overlay links.",
      "Are the tools free? Yes, everything available today is free with no subscription.",
      "How do I reach support? Use the floating support button; your message reaches us and we reply as soon as we can.",
    ] },
  },
  guides: {
    ar: { title: "أدلة البدء", body: [
      "١) سجّل دخولك وحط اسم مستخدم TikTok أو Kick بالشريط العلوي واضغط «اتصال» لتظهر حالتك الحقيقية.",
      "٢) من المتراكبات اختر تصميمك من الإعدادات، انسخ رابطه، وحطّه مصدر متصفح في OBS أو TikTok LIVE Studio.",
      "٣) جهّز أهدافك وتنبيهاتك من أقسامها، وجرّب كل تصميم بزر «اختبار» قبل البث.",
      "٤) رتّب مشهدك من «رتّب بثك» وفعّل إجراءاتك من قسم الإجراءات.",
      "٥) إذا علقت بأي خطوة، زر الدعم العائم بيوصلك فينا مباشرة.",
    ] },
    en: { title: "Getting-started guides", body: [
      "1) Sign in, enter your TikTok or Kick username in the top bar, and press Connect to see your real status.",
      "2) In Overlays, pick a design from its settings, copy its link, and add it as a Browser Source in OBS or TikTok LIVE Studio.",
      "3) Set up your goals and alerts in their sections, and test every design with the Test button before going live.",
      "4) Arrange your scene in Arrange your stream and enable your actions in the Actions section.",
      "5) If you get stuck at any step, the floating support button reaches us directly.",
    ] },
  },
  support: {
    ar: { title: "الدعم", body: [
      "فريق Tik Fynum بيرد عليك من محادثة الدعم داخل الموقع. اضغط زر «فتح محادثة الدعم» تحت واكتب رسالتك.",
      "لطلب حذف حسابك أو بياناتك، ابعتلنا من نفس المحادثة من بريد حسابك.",
      "موقعنا الرسمي الوحيد هو tik-fynum.onrender.com — أي موقع تاني بيطلب دفع باسمنا مو إلنا.",
    ] },
    en: { title: "Support", body: [
      "The Tik Fynum team replies through the in-site support chat. Press the button below and write your message.",
      "To request deletion of your account or data, message us from the same chat using your account email.",
      "Our only official site is tik-fynum.onrender.com — any other site asking for payment in our name is not us.",
    ] },
  },
};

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
  const [legalPage, setLegalPage] = useState<LegalKey | null>(null);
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
    enabled: true,
  });
  const [linkCopied, setLinkCopied] = useState(false);
  const [badgeCopied, setBadgeCopied] = useState<string | null>(null);
  const [galleryTab, setGalleryTab] = useState<"gallery" | "library" | "favorites">("gallery");
  const [galleryFilter, setGalleryFilter] = useState<"all" | "free" | "popular" | "favorites" | "new">("all");
  const [galleryEvent, setGalleryEvent] = useState<string>("all");
  const [galleryStyle, setGalleryStyle] = useState<string>("all");
  const [gallerySearch, setGallerySearch] = useState("");
  const [goalPreviewPct, setGoalPreviewPct] = useState(0);
  const [goalStyleFilter, setGoalStyleFilter] = useState("all");
  const [goalChecker, setGoalChecker] = useState(false);
  const [bioTab, setBioTab] = useState<"accounts" | "support">("accounts");
  const [bioBg, setBioBg] = useState<"dark" | "light" | "checker">("dark");
  const [bioPaused, setBioPaused] = useState(false);
  const [previewTpl, setPreviewTpl] = useState<string | null>(null);
  const [previewReplay, setPreviewReplay] = useState(0);
  const [widgetSound, setWidgetSound] = useState(true);
  const [widgetCopied, setWidgetCopied] = useState<string | null>(null);
  const [cardStyle, setCardStyle] = useState<Record<string, string>>({});
  const [cardDemo, setCardDemo] = useState<Record<string, boolean>>({});
  const [cardTest, setCardTest] = useState<Record<string, number>>({});
  const [settingsCard, setSettingsCard] = useState<string | null>(null);
  const cardSettings = (key: string) => parseCardSettings(data?.toolTexts[`ovset:${key}`]);
  const saveCardSettings = (key: string, values: Record<string, string | number | boolean>) => {
    if (!data) return;
    patch({ toolTexts: { ...data.toolTexts, [`ovset:${key}`]: JSON.stringify({ ...cardSettings(key), ...values }) } });
    setSettingsCard(null);
  };
  const statsQuery = useQuery({
    queryKey: ["platform-stats", session.token],
    queryFn: () => api.platformStats({ sessionToken: session.token }),
    refetchInterval: 60000,
  });
  const overlayToken = overlayTokenQuery.data?.token ?? null;
  const inFrame = window.self !== window.top;
  const overlayLink = overlayToken
    ? `${window.location.origin}${window.location.pathname}#overlay=${overlayToken}`
    : null;

  const [connectMsg, setConnectMsg] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [renewMsg, setRenewMsg] = useState<string | null>(null);
  const [renewing, setRenewing] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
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

  const allLabels: Record<Section, string> = {
    overview: t.overview, actions: t.actions, alerts: t.alerts, overlays: t.overlays,
    goals: t.goals, commentator: t.commentator, tts: t.tts, chat: t.chat,
    events: t.events, games: t.games, streamlabs: t.streamlabs, bio: t.bio, settings: t.settings,
    ...Object.fromEntries(SUBTOOLS.map((x) => [x.id, lang === "ar" ? x.ar : x.en])),
  } as Record<Section, string>;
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


  // Sidebar rebuilt 2027-01-01 to the owner's reference layout: grouped
  // navy menu, featured royal-alerts card, two-column stream-screen grid,
  // cyan «جديد» badges, social circles and legal buttons at the bottom —
  // in Tik Fynum's own branding and drawn SVG icons. Every item opens its
  // existing section; no section code was removed.
  type SideItem = { id: Section; ar: string; en: string; isNew?: boolean };
  const lbl = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const newBadge = (
    <span className="shrink-0 rounded-md border border-cyan-300/45 bg-cyan-400/[0.14] px-2 py-[1px] text-[11px] font-bold leading-5 text-cyan-200">
      {lbl("جديد", "New")}
    </span>
  );
  const sideGroup = (ar: string, en: string) => (
    <p className="px-4 pb-1.5 pt-5 text-[12.5px] font-semibold tracking-wide text-slate-400/90">{lbl(ar, en)}</p>
  );
  const sideRow = (item: SideItem) => {
    const active = section === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => go(item.id)}
        aria-current={active ? "page" : undefined}
        className={`flex w-full items-center gap-3 rounded-xl border px-4 py-[9px] text-[15px] transition ${
          active
            ? "border-cyan-300/40 bg-cyan-400/[0.13] font-bold text-white shadow-[0_0_22px_rgba(34,211,238,0.18)]"
            : "border-transparent font-medium text-slate-200 hover:bg-white/[0.05]"
        }`}
      >
        <span className={active ? "text-cyan-300" : "text-slate-300"}>
          <Icon className="h-[21px] w-[21px]">{icons[item.id]}</Icon>
        </span>
        <span className="truncate">{lbl(item.ar, item.en)}</span>
        {item.isNew && <span className="ms-auto">{newBadge}</span>}
      </button>
    );
  };
  const sideGridCard = (item: SideItem, highlighted = false) => {
    const active = section === item.id;
    const lit = active || highlighted;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => go(item.id)}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-[72px] w-full items-start gap-2.5 whitespace-normal rounded-2xl border px-3.5 py-3 text-start transition ${
          lit
            ? "border-cyan-300/55 bg-cyan-400/[0.13] shadow-[0_0_24px_rgba(34,211,238,0.20)]"
            : "border-white/[0.09] bg-[#0c1a2e]/90 hover:border-white/20 hover:bg-[#10233c]"
        }`}
      >
        <span className={`mt-[1px] shrink-0 ${lit ? "text-cyan-300" : "text-slate-300"}`}>
          <Icon className="h-5 w-5">{icons[item.id]}</Icon>
        </span>
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className={`block w-full break-words text-[14.5px] leading-snug ${lit ? "font-bold text-white" : "font-semibold text-slate-100"}`}>
            {lbl(item.ar, item.en)}
          </span>
          {item.isNew && newBadge}
        </span>
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-y-auto px-3 pb-5 pt-5">
      {/* brand */}
      <div className="relative flex items-center gap-3 px-2 pb-2 pt-1">
        <span className="pointer-events-none absolute -start-2 top-0 h-16 w-40 rounded-full bg-cyan-400/[0.10] blur-2xl" aria-hidden="true" />
        <LogoMark className="relative h-11 w-11 shrink-0" />
        <p className="relative text-[19px] font-black tracking-tight text-white" dir="ltr">{t.brand}</p>
        <button
          type="button"
          onClick={() => setFlipped((v) => !v)}
          aria-label={t.flipSidebar}
          className="relative ms-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cyan-300 transition hover:bg-white/5"
        >
          <Icon className="h-5 w-5"><path d="M7 4 3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8" /></Icon>
        </button>
      </div>

      <nav aria-label={t.dashboard} className="mt-3">
        {sideRow({ id: "overview", ar: "الرئيسية", en: "Home" })}
        <div className="mt-1">{sideRow({ id: "creators", ar: "المبدعون", en: "Creators", isNew: true })}</div>

        {sideGroup("أدوات", "Tools")}
        {sideRow({ id: "alertEditor", ar: "محرر الأليرتات", en: "Alert editor" })}

        {sideGroup("تصميم البث", "Stream design")}
        {sideRow({ id: "sceneSetup", ar: "رتّب بثك", en: "Arrange your stream" })}

        {sideGroup("شاشة البث", "Stream screen")}
        <button
          type="button"
          onClick={() => go("royalAlerts")}
          aria-current={section === "royalAlerts" ? "page" : undefined}
          className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-start transition ${
            section === "royalAlerts"
              ? "border-red-400/70 bg-[linear-gradient(120deg,#3d0d16,#1c060c_60%,#2a0a12)] shadow-[0_0_28px_rgba(220,38,38,0.35)]"
              : "border-red-500/35 bg-[linear-gradient(120deg,#2a0a10,#150509_60%,#1f0a12)] hover:border-red-400/60"
          }`}
        >
          <span className="shrink-0 text-red-400 drop-shadow-[0_0_8px_rgba(248,113,113,0.8)]">
            <Icon className="h-6 w-6">{icons.royalAlerts}</Icon>
          </span>
          <span className="text-[16px] font-black text-white">{lbl("أليرتات ملكية", "Royal alerts")}</span>
          <span className="ms-auto shrink-0 rounded-md border border-red-400/45 bg-[#8f1d2c] px-2 py-[1px] text-[11px] font-bold leading-5 text-red-50">
            {lbl("جديد", "New")}
          </span>
        </button>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {sideGridCard({ id: "linkCollector", ar: "شاشة جمع الروابط", en: "Link collector" })}
          {sideGridCard({ id: "actions", ar: "الإجراءات", en: "Actions" })}
          {sideGridCard({ id: "alerts", ar: "معرض الأليرتات", en: "Alerts gallery" })}
          {sideGridCard({ id: "overlays", ar: "إضافات", en: "Add-ons", isNew: true }, true)}
        </div>
        <button
          type="button"
          onClick={() => go("ramadan")}
          aria-current={section === "ramadan" ? "page" : undefined}
          className={`mt-2 flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-start transition ${
            section === "ramadan"
              ? "border-cyan-300/55 bg-cyan-400/[0.13] shadow-[0_0_24px_rgba(34,211,238,0.20)]"
              : "border-white/[0.09] bg-[#0c1a2e]/90 hover:border-white/20 hover:bg-[#10233c]"
          }`}
        >
          <span className="shrink-0 text-amber-300">
            <Icon className="h-[22px] w-[22px]">{icons.ramadan}</Icon>
          </span>
          <span className="flex flex-col items-start gap-1">
            <span className="text-[15px] font-bold text-white">{lbl("رمضان والأذكار", "Ramadan & adhkar")}</span>
            {newBadge}
          </span>
        </button>

        {sideGroup("جمهورك", "Your audience")}
        {sideRow({ id: "giftGallery", ar: "معرض الهدايا", en: "Gift gallery" })}
        {sideRow({ id: "supporterRanking", ar: "تصنيف الداعمين", en: "Supporter ranking" })}
        {sideRow({ id: "leaderboards", ar: "لوحات الصدارة", en: "Leaderboards", isNew: true })}
        {sideRow({ id: "latestInteractions", ar: "آخر التفاعلات", en: "Latest interactions", isNew: true })}
        {sideRow({ id: "analytics", ar: "تحليلات البث", en: "Stream analytics" })}

        {sideGroup("تفاعل وصوت", "Interaction & sound")}
        {sideRow({ id: "streamRoom", ar: "غرفة إدارة البث", en: "Stream room" })}
        {sideRow({ id: "challenges", ar: "تحديات البث", en: "Stream challenges", isNew: true })}
        {sideRow({ id: "games", ar: "ألعاب Tik Fynum", en: "Tik Fynum Games", isNew: true })}
        {sideRow({ id: "musicPlayer", ar: "مشغل الموسيقى", en: "Music player" })}
        {sideRow({ id: "tts", ar: "القارئ الصوتي", en: "Voice reader" })}
        {sideRow({ id: "chatBot", ar: "بوت شات", en: "Chat bot" })}
        {sideRow({ id: "commentsScreen", ar: "التعليقات", en: "Comments", isNew: true })}

        {sideGroup("مكتبة البث", "Stream library")}
        {sideRow({ id: "goals", ar: "أهداف البث", en: "Stream goals", isNew: true })}
        {sideRow({ id: "bio", ar: "السوشل ميديا", en: "Social media" })}
        {sideRow({ id: "donationAlerts", ar: "تنبيهات التبرعات", en: "Donation alerts" })}

        {sideGroup("أدوات إضافية", "Extra tools")}
        {sideRow({ id: "finTools", ar: "البداية والإعداد", en: "Setup & start", isNew: true })}
        {sideRow({ id: "finWidgets", ar: "معرض التركيبات", en: "Widget gallery", isNew: true })}
        {sideRow({ id: "finSimulator", ar: "محاكي الأحداث", en: "Event simulator", isNew: true })}
        {sideRow({ id: "finPoints", ar: "النقاط والولاء", en: "Points & loyalty", isNew: true })}
        {sideRow({ id: "finSongs", ar: "طلبات الأغاني", en: "Song requests", isNew: true })}
        {sideRow({ id: "finStreamTools", ar: "أدوات البث", en: "Stream tools", isNew: true })}
        {sideRow({ id: "finAgencies", ar: "سجل الوكالات", en: "Agency directory", isNew: true })}

        {sideGroup("حسابك", "Your account")}
        {sideRow({ id: "profile", ar: "التسجيل", en: "Registration" })}
        {sideRow({ id: "settings", ar: "الإعدادات", en: "Settings" })}
      </nav>

      {/* user + logout */}
      <div className="mt-6 space-y-2">
        <div className="flex items-center gap-3 rounded-2xl border border-white/[0.09] bg-white/[0.04] px-4 py-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#bfff3c] to-[#22d3ee] text-[17px] font-black text-black">
            {session.name.slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold text-white" dir="ltr">{session.name}</p>
            <p className="text-[11px] font-semibold tracking-wider text-slate-400" dir="ltr">{t.freePlan}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="h-[50px] w-full rounded-2xl bg-gradient-to-l from-[#7f1d2d] to-[#b91c3c] text-[16px] font-bold text-white shadow-[0_10px_30px_rgba(185,28,60,0.35)] transition hover:brightness-110 active:scale-[0.99]"
        >
          {t.exit}
        </button>
      </div>

      {/* social circles + support / legal */}
      <div className="mt-auto border-t border-white/[0.08] pt-5">
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setLegalPage("support")}
            aria-label={lbl("ديسكورد — قريباً، افتح الدعم", "Discord — coming soon, open support")}
            title={lbl("ديسكورد — قريباً", "Discord — coming soon")}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#8b9cf9] transition hover:border-[#8b9cf9]/60 hover:bg-[#5865f2]/15"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <path d="M18.6 5.3A16.4 16.4 0 0 0 14.6 4l-.2.4a13.6 13.6 0 0 1 3.4 1.7 12.7 12.7 0 0 0-11.6 0A13.6 13.6 0 0 1 9.6 4.4L9.4 4a16.4 16.4 0 0 0-4 1.3C2.9 9.1 2.2 12.8 2.5 16.4a16.6 16.6 0 0 0 5 2.5l.8-1.3a10.7 10.7 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 10 0l.4.3c-.55.32-1.12.6-1.7.8l.8 1.3a16.6 16.6 0 0 0 5-2.5c.4-4.2-.7-7.9-2.9-11.1ZM8.7 14.6c-.7 0-1.3-.65-1.3-1.45S8 11.7 8.7 11.7s1.32.65 1.3 1.45c0 .8-.58 1.45-1.3 1.45Zm6.6 0c-.7 0-1.3-.65-1.3-1.45s.58-1.45 1.3-1.45 1.32.65 1.3 1.45c0 .8-.58 1.45-1.3 1.45Z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setLegalPage("support")}
            aria-label={lbl("تلغرام — قريباً، افتح الدعم", "Telegram — coming soon, open support")}
            title={lbl("تلغرام — قريباً", "Telegram — coming soon")}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-sky-400 transition hover:border-sky-400/60 hover:bg-sky-400/15"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21.2 3.4 10.6 14M21.2 3.4l-6.6 17.1-3.8-7.6-7.9-2.7L21.2 3.4Z" />
            </svg>
          </button>
        </div>
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={() => onSupport?.()}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-cyan-300/55 bg-cyan-400/[0.10] px-4 py-3 text-[15px] font-bold text-cyan-50 transition hover:bg-cyan-400/[0.16]"
          >
            <Icon className="h-5 w-5"><path d="M4.5 13.5a7.5 7.5 0 0 1 15 0" /><rect x="3" y="13" width="4" height="6.5" rx="2" /><rect x="17" y="13" width="4" height="6.5" rx="2" /><path d="M19 19.5a3.5 3.5 0 0 1-3.5 2.5H13" /></Icon>
            {lbl("الدعم الفني", "Technical support")}
          </button>
          <button
            type="button"
            onClick={() => setLegalPage("terms")}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-500/35 bg-white/[0.03] px-4 py-3 text-[15px] font-semibold text-slate-100 transition hover:border-slate-400/50 hover:bg-white/[0.06]"
          >
            <Icon className="h-5 w-5"><path d="M6 3h8l4 4v14H6V3Z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></Icon>
            {lbl("شروط الاستخدام", "Terms of use")}
          </button>
          <button
            type="button"
            onClick={() => setLegalPage("privacy")}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-500/35 bg-white/[0.03] px-4 py-3 text-[15px] font-semibold text-slate-100 transition hover:border-slate-400/50 hover:bg-white/[0.06]"
          >
            <Icon className="h-5 w-5"><path d="M12 3l7 2.6v5.2c0 4.6-3 8.1-7 10.2-4-2.1-7-5.6-7-10.2V5.6L12 3Z" /><path d="m9 11.6 2.1 2.1 4.3-4.3" /></Icon>
            {lbl("سياسة الخصوصية", "Privacy policy")}
          </button>
        </div>
        <p className="mt-4 text-center text-[12px] font-medium text-slate-500" dir="ltr">Tik Fynum Studio ©</p>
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
          className="sticky top-0 hidden h-dvh w-[284px] shrink-0 border-e border-cyan-100/10 bg-[linear-gradient(180deg,#081426_0%,#050d1a_55%,#04070f_100%)] lg:block"
        >
          {sidebarContent}
        </aside>

        {/* sidebar — phone drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button type="button" aria-label={t.menu} onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/70" />
            <aside className={`card-in absolute inset-y-0 w-[308px] max-w-[86vw] bg-[linear-gradient(180deg,#081426_0%,#050d1a_55%,#04070f_100%)] shadow-2xl ${flipped ? "end-0" : "start-0"}`}>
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
                  <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#bfff3c]/15 font-bold text-[#bfff3c]">
                    {session.name.slice(0, 1)}
                    <span className={`absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0a0f0d] ${channelCheck?.kick?.live ? "pulse-dot bg-red-500" : channelCheck?.tiktok?.status === "ok" || channelCheck?.kick?.status === "ok" ? "bg-[#bfff3c]" : "bg-zinc-500"}`} aria-hidden="true" />
                  </span>
                  {session.name}
                  <span className={`text-[11px] font-bold ${channelCheck?.kick?.live ? "text-red-400" : "text-[#9a9aa0]"}`}>
                    {channelCheck?.kick?.live ? `● ${t.liveNow}` : channelCheck?.tiktok?.status === "ok" || channelCheck?.kick?.status === "ok" ? t.connected : t.notConnected}
                  </span>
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
                <span className="flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[12px] font-semibold text-[#9a9aa0]">
                  👁 {t.viewersNow}
                  <span className="text-[14px] font-black text-white" dir="ltr">
                    {channelCheck?.kick?.status === "ok" ? (channelCheck.kick.live ? (channelCheck.kick.viewers ?? 0).toLocaleString() : "0") : "—"}
                  </span>
                </span>
                <span className="flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[12px] font-semibold text-[#9a9aa0]">
                  {lang === "ar" ? "إجمالي مشاهدات البث" : "Total stream views"}
                  <span className="text-[12px] font-bold text-[#d6d6d9]">
                    {lang === "ar" ? "غير متاحة بعد" : "Not available yet"}
                  </span>
                </span>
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
                <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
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
                        <button type="button" onClick={() => setSection("actions")} aria-label={t.actionsUsed} className={`${tile} cursor-pointer`}>
                          <span className={`${iconCircle} bg-gradient-to-br from-amber-300/35 to-amber-600/15 text-amber-300 shadow-[0_0_26px_rgba(251,191,36,.5)]`} aria-hidden="true"><SparkIcon className="icon-breathe h-6 w-6" /></span>
                          <p className="mt-2 text-[11px] font-medium text-[#9a9aa0]">{t.actionsUsed}</p>
                          <p className="mt-1 bg-gradient-to-l from-white to-amber-300 bg-clip-text text-[15px] font-black text-transparent sm:text-[19px]" dir="ltr">
                            {Object.values(data.actions).filter(Boolean).length} / {Object.values(data.actions).length}
                          </p>
                        </button>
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
                    onClick={() => setSection("pricing")}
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

              <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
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
                <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl bg-white/[0.04] p-3.5">
                    <p className="text-[20px] font-black text-[#bfff3c]" dir="ltr">{statsQuery.data ? statsQuery.data.signupsToday.toLocaleString() : "—"}</p>
                    <p className="mt-1 text-[11px] text-[#9a9aa0]">{lang === "ar" ? "تسجيلات اليوم" : "Signups today"}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] p-3.5">
                    <p className="text-[20px] font-black text-[#bfff3c]" dir="ltr">{statsQuery.data ? (statsQuery.data.eventsLastHour / 60).toFixed(2) : "—"}</p>
                    <p className="mt-1 text-[11px] text-[#9a9aa0]">{lang === "ar" ? "أحداث بالدقيقة (آخر ساعة)" : "Events/min (last hour)"}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] p-3.5">
                    <p className="text-[15px] font-black leading-7 text-[#d6d6d9]">{lang === "ar" ? "غير متاحة بعد" : "Not yet"}</p>
                    <p className="mt-1 text-[11px] text-[#9a9aa0]">{lang === "ar" ? "بثوث مباشرة الآن" : "Live streams now"}</p>
                  </div>
                </div>
                {statsQuery.data && statsQuery.data.accounts > 0 && (
                  <div className="mt-5">
                    <p className="mb-2 text-[13px] font-medium text-[#9a9aa0]">{lang === "ar" ? "توزيع أنواع الحسابات" : "Account types"}</p>
                    <div className="flex h-3 overflow-hidden rounded-full bg-white/10" dir="ltr" aria-label={lang === "ar" ? "توزيع أنواع الحسابات" : "Account types"}>
                      <div className="h-full bg-gradient-to-r from-sky-300 to-sky-500 transition-all duration-700" style={{ width: `${(statsQuery.data.googleAccounts / statsQuery.data.accounts) * 100}%` }} />
                      <div className="h-full bg-gradient-to-r from-[#bfff3c] to-[#8fe000] transition-all duration-700" style={{ width: `${(statsQuery.data.localAccounts / statsQuery.data.accounts) * 100}%` }} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[#9a9aa0]">
                      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" />Google · <span dir="ltr" className="font-bold text-white">{statsQuery.data.googleAccounts}</span></span>
                      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#bfff3c]" />{lang === "ar" ? "بريد إلكتروني" : "Email"} · <span dir="ltr" className="font-bold text-white">{statsQuery.data.localAccounts}</span></span>
                    </div>
                  </div>
                )}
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
                <h3 className="mb-2 mt-5 text-[14px] font-semibold">{lang === "ar" ? "آخر أحداث المنصة" : "Latest platform events"}</h3>
                {(statsQuery.data?.recentEvents ?? []).length === 0 ? (
                  <p className="text-[13px] text-[#9a9aa0]">{lang === "ar" ? "لسا ما في أحداث حديثة على المنصة." : "No recent platform events yet."}</p>
                ) : (
                  <ul className="divide-y divide-white/5">
                    {(statsQuery.data?.recentEvents ?? []).map((r, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                        <span className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#d8ff7a]/30 to-[#8fe000]/10 text-[#d8ff7a]"><PeopleIcon className="h-4.5 w-4.5" /></span>
                          <span dir="ltr" className="font-semibold">{r.name}</span>
                          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-bold text-[#9a9aa0]">
                            {r.kind === "signup" ? (lang === "ar" ? "تسجيل جديد" : "New signup") : (lang === "ar" ? "رسالة دعم" : "Support message")}
                          </span>
                        </span>
                        <span className="text-[#9a9aa0]">
                          {new Date(r.at).toLocaleDateString(lang === "ar" ? "ar" : "en")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="glass-card home-rise" style={{ animationDelay: "230ms" }} aria-label={lang === "ar" ? "تطبيق سطح المكتب" : "Desktop app"}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-3 text-[17px] font-semibold">
                    <span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-violet-300/30 to-violet-600/10 text-violet-300 shadow-[0_0_22px_rgba(167,139,250,.4)] backdrop-blur">
                      <Icon className="h-5.5 w-5.5"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></Icon>
                    </span>
                    {lang === "ar" ? "تطبيق سطح المكتب" : "Desktop app"}
                  </h2>
                  <span className="rounded-full bg-violet-400/15 px-3 py-1 text-[12px] font-bold text-violet-300">{lang === "ar" ? "قريباً" : "Coming soon"}</span>
                </div>
                <div className="mt-5 flex justify-center" aria-hidden="true">
                  <div className="w-full max-w-[260px] rounded-2xl border border-white/12 bg-black/50 p-3 shadow-[0_20px_44px_-18px_rgba(0,0,0,.85)]">
                    <div className="flex items-center gap-1.5 pb-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" /><span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" /><span className="h-2.5 w-2.5 rounded-full bg-[#bfff3c]/80" />
                      <span className="ms-2 text-[11px] font-bold text-[#9a9aa0]" dir="ltr">Tik Fynum</span>
                    </div>
                    <div className="flex items-center justify-center rounded-xl bg-[radial-gradient(80%_100%_at_50%_0%,rgba(191,255,60,.22),transparent)] py-5">
                      <LogoMark className="h-16 w-16" />
                    </div>
                    <div className="mt-3 space-y-1.5">
                      <div className="h-2 w-3/4 rounded-full bg-white/15" />
                      <div className="h-2 w-1/2 rounded-full bg-white/10" />
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-[14px] leading-relaxed text-[#c9c9cd]">
                  {lang === "ar"
                    ? "عم نشتغل على تطبيق سطح مكتب لويندوز وماك. لحد ما يجهز، كل أدواتك بتشتغل كاملة من المتصفح هون."
                    : "We're working on a desktop app for Windows and Mac. Until it's ready, all your tools work fully in the browser here."}
                </p>
                <button
                  type="button"
                  onClick={() => onSupport?.()}
                  className="mt-4 h-11 w-full rounded-xl border border-violet-300/40 bg-violet-400/10 text-[14px] font-bold text-violet-200 transition hover:bg-violet-400/20"
                >
                  {lang === "ar" ? "أخبرني عند الإطلاق" : "Notify me at launch"}
                </button>
              </section>
              </div>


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

              <section aria-label={lang === "ar" ? "أدوات الاستوديو" : "Studio tools"}>
                <h2 className="mb-3 flex items-center gap-3 text-[17px] font-semibold"><span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 backdrop-blur bg-gradient-to-br from-violet-300/30 to-violet-600/10 text-violet-300 shadow-[0_0_22px_rgba(167,139,250,.4)]"><GemIcon className="icon-breathe h-5.5 w-5.5" /></span>{lang === "ar" ? "أدوات الاستوديو" : "Studio tools"}</h2>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
                  {([
                    ["alerts", lang === "ar" ? "معرض الأليرتات" : "Alerts gallery", t.gallerySub],
                    ["goals", t.goals, t.goalsDesc],
                    ["overlays", lang === "ar" ? "التركيبات" : "Overlays", t.overlaysDesc],
                    ["actions", t.actions, t.actionsSub],
                    ["tts", t.tts, t.ttsSub],
                    ["supporterRanking", subLabel("supporterRanking"), lang === "ar" ? "رتّب داعميك حسب نقاطهم." : "Rank your supporters by points."],
                    ["linkCollector", subLabel("linkCollector"), lang === "ar" ? "كل روابطك بشاشة وحدة للبث." : "All your links on one stream screen."],
                    ["commentsScreen", subLabel("commentsScreen"), lang === "ar" ? "تعليقات مشاهديك فوق البث." : "Your viewers' comments over the stream."],
                    ["streamlabs", "Streamlabs", t.streamlabsSub],
                    ["chatBot", subLabel("chatBot"), lang === "ar" ? "أوامر وردود تلقائية بالشات." : "Automatic chat commands and replies."],
                    ["musicPlayer", subLabel("musicPlayer"), lang === "ar" ? "موسيقى وطلبات أغاني لبثك." : "Music and song requests for your stream."],
                    ["challenges", subLabel("challenges"), lang === "ar" ? "تحديات تفاعلية مع جمهورك." : "Interactive challenges with your audience."],
                  ] as [Section, string, string][]).map(([id, label, desc]) => (
                    <button key={id} type="button" onClick={() => setSection(id)} aria-label={`${label} — ${t.open}`}
                      className="glass-card home-rise text-start">
                      <span className="logo-orbit flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-[#d8ff7a]/30 to-[#8fe000]/10 text-[#d8ff7a] shadow-[0_0_22px_rgba(191,255,60,.4)] backdrop-blur">
                        <Icon className="h-6 w-6">{icons[id]}</Icon>
                      </span>
                      <span className="mt-3 block text-[16px] font-semibold">{label}</span>
                      <span className="mt-1 block text-sm leading-relaxed text-[#b8b8bc]">{desc}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="glass-card home-rise" aria-label={lang === "ar" ? "التكاملات" : "Integrations"}>
                <h2 className="flex items-center gap-3 text-[17px] font-semibold">
                  <span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-teal-300/30 to-teal-600/10 text-teal-300 shadow-[0_0_22px_rgba(45,212,191,.4)] backdrop-blur"><BroadcastIcon className="icon-breathe h-5.5 w-5.5" /></span>
                  {lang === "ar" ? "التكاملات" : "Integrations"}
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {([
                    {
                      name: "TikTok", glyph: "♪", color: "#25f4ee",
                      status: channelCheck?.tiktok?.status === "ok" ? t.connected : data.tiktokUsername.trim() ? (lang === "ar" ? "محفوظ، بانتظار التحقق" : "Saved, awaiting check") : t.notConnected,
                      ok: channelCheck?.tiktok?.status === "ok",
                      note: lang === "ar" ? "التحقق من الحساب شغال؛ أحداث البث بانتظار موافقة TikTok الرسمية." : "Account check works; stream events await TikTok's official approval.",
                      go: "overview" as Section,
                    },
                    {
                      name: "Streamlabs", glyph: "S", color: "#80f5d2",
                      status: data.streamlabsUsername.trim() ? (lang === "ar" ? "اسم محفوظ" : "Username saved") : t.notConnected,
                      ok: Boolean(data.streamlabsUsername.trim()),
                      note: lang === "ar" ? "احفظ اسم حسابك؛ الربط المباشر خطوة جاية." : "Save your username; direct linking is a next step.",
                      go: "streamlabs" as Section,
                    },
                    {
                      name: "OBS Studio", glyph: "◉", color: "#ffffff",
                      status: overlayToken ? (lang === "ar" ? "رابط الأوفرلاي جاهز" : "Overlay link ready") : (lang === "ar" ? "عم يتجهز" : "Preparing"),
                      ok: Boolean(overlayToken),
                      note: lang === "ar" ? "حط روابط المتراكبات كمصدر متصفح وبتشتغل فوراً." : "Add overlay links as a Browser Source and they work instantly.",
                      go: "obsLink" as Section,
                    },
                    {
                      name: "TikTok LIVE Studio", glyph: "▶", color: "#fe2c55",
                      status: lang === "ar" ? "يدوي برابط المتراكبات" : "Manual via overlay link",
                      ok: Boolean(overlayToken),
                      note: lang === "ar" ? "الصق رابط أي تصميم كمصدر متصفح داخل LIVE Studio." : "Paste any design link as a Browser Source in LIVE Studio.",
                      go: "overlays" as Section,
                    },
                  ]).map((it) => (
                    <div key={it.name} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2.5 font-bold">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/50 text-[17px] font-black" style={{ color: it.color }} aria-hidden="true">{it.glyph}</span>
                          <span dir="ltr">{it.name}</span>
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${it.ok ? "bg-[#bfff3c]/12 text-[#bfff3c]" : "bg-white/[0.06] text-[#9a9aa0]"}`}>{it.status}</span>
                      </div>
                      <p className="mt-3 min-h-[42px] text-[13px] leading-relaxed text-[#9a9aa0]">{it.note}</p>
                      <button type="button" onClick={() => setSection(it.go)} aria-label={`${it.name} — ${t.open}`}
                        className="mt-2 h-10 w-full rounded-xl border border-white/15 text-[13.5px] font-bold transition hover:bg-white/8">
                        {t.open}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="glass-card home-rise" aria-label={lang === "ar" ? "تواصل مع المطور" : "Contact the developer"}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-[240px] flex-1">
                    <h2 className="flex items-center gap-3 text-[17px] font-semibold">
                      <span className="logo-orbit flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-pink-300/30 to-pink-600/10 text-pink-300 shadow-[0_0_22px_rgba(244,114,182,.4)] backdrop-blur">
                        <Icon className="h-5.5 w-5.5"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z" /></Icon>
                      </span>
                      {lang === "ar" ? "تواصل مع المطور والدعم" : "Contact the developer & support"}
                    </h2>
                    <p className="mt-2 text-[14px] leading-relaxed text-[#c9c9cd]">
                      {lang === "ar"
                        ? "عندك فكرة، مشكلة، أو طلب تصميم؟ ابعتلنا من محادثة الدعم وبنرد عليك بأقرب وقت."
                        : "Have an idea, a problem, or a design request? Message us in the support chat and we'll reply as soon as we can."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] font-semibold">
                      <a href="https://tik-fynum.onrender.com" target="_blank" rel="noreferrer" className="text-[#bfff3c] transition hover:brightness-125" dir="ltr">tik-fynum.onrender.com</a>
                      <a href="https://github.com/hnaass224-oss/Tik-Fynum" target="_blank" rel="noreferrer" className="text-[#d6d6d9] transition hover:text-white" dir="ltr">github.com/hnaass224-oss/Tik-Fynum</a>
                    </div>
                  </div>
                  <button type="button" onClick={() => onSupport?.()} className="btn-lime h-12 shrink-0 rounded-2xl px-7 text-[15px] font-bold text-black">
                    {lang === "ar" ? "فتح محادثة الدعم" : "Open support chat"}
                  </button>
                </div>
              </section>

              <footer className="home-rise rounded-[24px] border border-white/10 bg-[#0a0f0d] px-5 py-6 sm:px-7" aria-label="Tik Fynum">
                <div className="grid gap-6 sm:grid-cols-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <LogoMark className="h-10 w-10" />
                      <p className="text-[16px] font-black" dir="ltr">Tik Fynum</p>
                    </div>
                    <p className="mt-2.5 max-w-[280px] text-[13px] leading-relaxed text-[#9a9aa0]">
                      {lang === "ar"
                        ? "منصة أدوات بث مباشر عربية لصنّاع المحتوى: أليرتات، متراكبات، أهداف وتفاعل — وكلها مجانية."
                        : "An Arabic-first live-streaming tools platform for creators: alerts, overlays, goals and interaction — all free."}
                    </p>
                  </div>
                  <nav aria-label={lang === "ar" ? "أدوات" : "Tools"}>
                    <p className="text-[13px] font-black tracking-wide text-white">{lang === "ar" ? "أدوات" : "Tools"}</p>
                    <ul className="mt-2.5 space-y-1.5 text-[13.5px] text-[#9a9aa0]">
                      {([
                        ["alerts", lang === "ar" ? "معرض الأليرتات" : "Alerts gallery"],
                        ["overlays", t.overlays],
                        ["goals", t.goals],
                        ["alertEditor", subLabel("alertEditor")],
                        ["pricing", subLabel("pricing")],
                      ] as [Section, string][]).map(([id, label]) => (
                        <li key={id}>
                          <button type="button" onClick={() => setSection(id)} className="transition hover:text-white">{label}</button>
                        </li>
                      ))}
                    </ul>
                  </nav>
                  <nav aria-label={lang === "ar" ? "قانوني ودعم" : "Legal & support"}>
                    <p className="text-[13px] font-black tracking-wide text-white">{lang === "ar" ? "قانوني ودعم" : "Legal & support"}</p>
                    <ul className="mt-2.5 space-y-1.5 text-[13.5px] text-[#9a9aa0]">
                      {([
                        ["terms", lang === "ar" ? "شروط الاستخدام" : "Terms"],
                        ["privacy", lang === "ar" ? "سياسة الخصوصية" : "Privacy"],
                        ["refund", lang === "ar" ? "سياسة الاسترداد" : "Refunds"],
                        ["faq", lang === "ar" ? "الأسئلة الشائعة" : "FAQ"],
                        ["guides", lang === "ar" ? "أدلة البدء" : "Guides"],
                      ] as [LegalKey, string][]).map(([key, label]) => (
                        <li key={key}>
                          <button type="button" onClick={() => setLegalPage(key)} className="transition hover:text-white">{label}</button>
                        </li>
                      ))}
                      <li>
                        <button type="button" onClick={() => onSupport?.()} className="transition hover:text-white">{lang === "ar" ? "الدعم" : "Support"}</button>
                      </li>
                    </ul>
                  </nav>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-4 text-[12px] text-[#8a8a90]">
                  <p dir="ltr">© 2027 Tik Fynum</p>
                  <p>{lang === "ar" ? "كل الأدوات الحالية مجانية" : "All current tools are free"}</p>
                </div>
              </footer>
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
                    <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label={t.galleryTitle}>
                      {(
                        [
                          ["favorites", t.tabFavorites, data.alerts.favorites.length],
                          ["gallery", lang === "ar" ? "كل الأليرتات" : "All alerts", ALERT_TEMPLATES.length],
                          ["new", lang === "ar" ? "جديدة" : "New", ALERT_TEMPLATES.filter((x) => x.isNew).length],
                          ["library", t.tabLibrary, data.alerts.library.length],
                        ] as const
                      ).map(([tab, label, count]) => (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={galleryTab === tab}
                          onClick={() => { setGalleryTab(tab === "new" ? "gallery" : tab); setGalleryFilter(tab === "new" ? "new" : "all"); }}
                          className={chip(tab === "new" ? galleryFilter === "new" : galleryTab === tab && galleryFilter !== "new")}
                        >
                          {label} <span className="opacity-70">{count}</span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-3 text-[13px] text-[#9a9aa0]">{lang === "ar" ? "جميع الأليرتات شفافة وبدون خلفية عند الاستخدام للإجراءات، وكلها مجانية." : "All alerts are transparent with no background when used in actions, and all free."}</p>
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
                          ["free", t.filterFree],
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
                          {ev.icon} {lang === "ar" ? ev.ar : ev.en} <span className="opacity-70">{ALERT_TEMPLATES.filter((x) => x.event === ev.key).length}</span>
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
                          {lang === "ar" ? st.ar : st.en} <span className="opacity-70">{ALERT_TEMPLATES.filter((x) => x.style === st.key).length}</span>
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
                      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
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
                              <div className="mt-2 flex items-center justify-between text-[12px] font-semibold">
                                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-300">{lang === "ar" ? "مجاني" : "Free"}</span>
                                <span className="text-[#9a9aa0]">{3 + (tpl.id.length % 6)} {lang === "ar" ? "ث" : "s"}</span>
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
                const linkFor = (key: WidgetKey, style?: string) =>
                  overlayToken
                    ? `${inFrame ? "https://tik-fynum.onrender.com" : window.location.origin}${inFrame ? "/" : window.location.pathname}#overlay=${overlayToken}&widget=${key}${style ? `&style=${style}` : ""}`
                    : null;
                const copyWidget = async (key: WidgetKey, style?: string) => {
                  const link = linkFor(key, style);
                  if (!link) return;
                  let copiedOk = false;
                  try {
                    await navigator.clipboard.writeText(link);
                    copiedOk = true;
                  } catch {
                    const ta = document.createElement("textarea");
                    ta.value = link;
                    ta.style.position = "fixed";
                    ta.style.opacity = "0";
                    document.body.appendChild(ta);
                    ta.select();
                    try { copiedOk = document.execCommand("copy"); } catch { copiedOk = false; }
                    ta.remove();
                  }
                  if (copiedOk) {
                    setWidgetCopied(style ? `${key}-${style}` : key);
                    setTimeout(() => setWidgetCopied(null), 2500);
                  }
                };
                const styleOf = (key: string, designs: CardDesign[]) => cardStyle[key] ?? (typeof cardSettings(key).design === "string" ? (cardSettings(key).design as string) : designs[0]!.key);
                const cards: { key: WidgetKey; icon: string; designs: CardDesign[]; note?: string }[] = [
                  { key: "fireworks", icon: "🎆", designs: FIREWORKS_DESIGNS },
                  { key: "heartsfountain", icon: "💗", designs: FOUNTAIN_DESIGNS, note: lang === "ar" ? "قلوب شفافة لحالها فوق بثك، وبتشتغل مع التكبيس بس يكتمل ربط TikTok الرسمي." : "Transparent hearts only over your stream; reacts to live likes once official TikTok linking completes." },
                  { key: "lastlike", icon: "♥", designs: LIKE_DESIGNS },
                  { key: "newfollower", icon: "👤", designs: FOLLOW_DESIGNS },
                  { key: "followerscount", icon: "👥", designs: FOLLOWERS_DESIGNS },
                  { key: "topgift", icon: "👑", designs: TOPGIFT_DESIGNS },
                  { key: "giftbar", icon: "🎁", designs: GIFTBAR_DESIGNS },
                  { key: "topgiftweek", icon: "🏅", designs: TOPGIFTWEEK_DESIGNS },
                  { key: "lastgift", icon: "🎀", designs: LASTGIFT_DESIGNS },
                  { key: "likescolumn", icon: "♥", designs: LIKES_DESIGNS },
                  { key: "coinjar", icon: "🪙", designs: COINJAR_DESIGNS },
                  { key: "hearts", icon: "💗", designs: HEART_STYLES, note: lang === "ar" ? "القلوب بتتحرك تلقائياً هلق، وبتشتغل مع التكبيس (لايكات اللايف) بس يكتمل ربط TikTok الرسمي. الرابط شفاف تماماً فوق بثك." : "Hearts animate automatically for now and will react to live likes once the official TikTok link is complete. The link is fully transparent over your stream." },
                  { key: "podium", icon: "🏆", designs: PODIUM_DESIGNS },
                ];
                return (
                  <>
                  {settingsCard && CARD_SETTING_FIELDS[settingsCard] && (
                    <CardSettingsModal
                      lang={lang}
                      title={settingsCard === "tree" ? (lang === "ar" ? "شجرة الداعمين" : "Supporters tree") : (WIDGET_NAMES[settingsCard as WidgetKey]?.[lang] ?? settingsCard)}
                      fields={CARD_SETTING_FIELDS[settingsCard]!}
                      initial={cardSettings(settingsCard)}
                      designs={cards.find((c) => c.key === settingsCard)?.designs}
                      activeDesign={styleOf(settingsCard, cards.find((c) => c.key === settingsCard)?.designs ?? [])}
                      onSelectDesign={(key) => {
                        setCardStyle((m) => ({ ...m, [settingsCard]: key }));
                        setCardDemo((m) => ({ ...m, [settingsCard]: false }));
                        if (data) patch({ toolTexts: { ...data.toolTexts, [`ovset:${settingsCard}`]: JSON.stringify({ ...cardSettings(settingsCard), design: key }) } });
                      }}
                      designIcon={cards.find((c) => c.key === settingsCard)?.icon}
                      onCancel={() => setSettingsCard(null)}
                      onSave={(values) => saveCardSettings(settingsCard, values)}
                    />
                  )}
                  <SupporterTreeBanner lang={lang} supporters={supporters} onSettings={() => setSettingsCard("tree")} treeSettings={cardSettings("tree")}
                    onTreeChange={(values) => data && patch({ toolTexts: { ...data.toolTexts, "ovset:tree": JSON.stringify(values) } })}
                    link={linkFor("tree") ?? undefined} copied={widgetCopied === "tree"} onCopy={() => void copyWidget("tree")} />
                  <div className="grid gap-5">
                    {cards.map((card) => {
                      const style = styleOf(card.key, card.designs);
                      const widgetKey: WidgetKey = card.key === "podium" ? (style as WidgetKey) : card.key;
                      const linkStyle = card.key === "podium" ? undefined : style;
                      return (
                        <OverlayCard
                          key={card.key}
                          lang={lang}
                          title={WIDGET_NAMES[card.key][lang]}
                          icon={card.icon}
                          designs={card.designs}
                          active={style}
                          onSelect={(key) => { setCardStyle((m) => ({ ...m, [card.key]: key })); setCardDemo((m) => ({ ...m, [card.key]: false })); }}
                          link={linkFor(widgetKey, linkStyle)}
                          copied={widgetCopied === (linkStyle ? `${widgetKey}-${linkStyle}` : widgetKey)}
                          onCopy={() => void copyWidget(widgetKey, linkStyle)}
                          onTest={() => { setCardDemo((m) => ({ ...m, [card.key]: true })); setCardTest((m) => ({ ...m, [card.key]: (m[card.key] ?? 0) + 1 })); if (widgetSound) playWidgetChime(); }}
                          soundOn={widgetSound}
                          onToggleSound={() => setWidgetSound((v) => !v)}
                          demo={card.key === "podium" || card.key === "hearts" ? (cardDemo[card.key] ?? supporters.length === 0) : true}
                          note={card.note}
                          isNew={card.key === "fireworks" || card.key === "heartsfountain"}
                          onSettings={() => setSettingsCard(card.key)}
                        >
                          <div style={{ transform: `scale(${typeof cardSettings(card.key).size === "number" ? (cardSettings(card.key).size as number) / 100 : 1})`, transition: "transform .3s" }}>
                            <WidgetPreview widget={widgetKey} lang={lang} supporters={supporters} demo={cardDemo[card.key] ?? false} replayKey={cardTest[card.key] ?? 0} goal={data.goal} displayName={data.bio.displayName} accent={ACCENTS[data.overlays.accent]} variant={linkStyle} settings={cardSettings(card.key)} />
                          </div>
                        </OverlayCard>
                      );
                    })}
                  </div>
                  </>
                );
              })()}
            </main>
          ) : section === "goals" ? (
            <main className="card-in space-y-4 pt-1">
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{t.goalsTitle}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{t.goalsSub}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={lang === "ar" ? "طابع التصميم" : "Design style"}>
                <span className="text-[13px] font-bold text-[#9a9aa0]">{lang === "ar" ? "طابع التصميم" : "Design style"}</span>
                {([["all", lang === "ar" ? "الكل" : "All"], ["masculine", lang === "ar" ? "شبابي" : "Masculine"], ["feminine", lang === "ar" ? "أنثوي" : "Feminine"]] as const).map(([k, label]) => (
                  <button key={k} type="button" role="radio" aria-checked={goalStyleFilter === k} onClick={() => setGoalStyleFilter(k)}
                    className={`h-10 rounded-full px-4 text-[13px] font-bold transition ${goalStyleFilter === k ? "bg-cyan-400 text-black" : "border border-white/15 bg-white/[0.04] text-white"}`}>{label}</button>
                ))}
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[12px] font-black text-emerald-300">{lang === "ar" ? "مجاني" : "Free"}</span>
              </div>
              <section className={cardClass} aria-label={lang === "ar" ? "شاهد هدفك وهو يكتمل" : "Watch your goal complete"}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-bold">{lang === "ar" ? "شاهد هدفك وهو يكتمل" : "Watch your goal complete"}</h2>
                  <span dir="ltr" className="text-[15px] font-black text-[#bfff3c]">{goalPreviewPct}%</span>
                </div>
                <input aria-label={lang === "ar" ? "تقدّم المعاينة" : "Preview progress"} type="range" min={0} max={100} value={goalPreviewPct}
                  onChange={(e) => setGoalPreviewPct(Number(e.target.value))} className="mt-3 w-full accent-[#bfff3c]" />
                <div className={`mt-3 rounded-2xl p-4 ${goalChecker ? "[background:repeating-conic-gradient(#1f2937_0%_25%,#111827_0%_50%)_0_0/24px_24px]" : "bg-[#0a0618]"}`}>
                  <GoalBar goal={{ id: "preview", type: "gifts", title: data.goal.title, target: data.goal.target, style: "neon", color: "#bfff3c", current: Math.round((data.goal.target * goalPreviewPct) / 100) }} lang={lang} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setGoalPreviewPct(0); const iv = setInterval(() => setGoalPreviewPct((v) => { if (v >= 100) { clearInterval(iv); return 100; } return v + 4; }), 90); }}
                    className="h-11 rounded-xl bg-cyan-400 px-4 text-[13.5px] font-black text-black transition hover:brightness-110">{lang === "ar" ? "تشغيل تقدّم المعاينة" : "Play preview progress"}</button>
                  <button type="button" onClick={() => setGoalPreviewPct(goalPct)}
                    className="h-11 rounded-xl border border-white/15 px-4 text-[13.5px] font-bold transition hover:bg-white/8">{lang === "ar" ? "بيانات البث" : "Stream data"}</button>
                  <button type="button" aria-pressed={goalChecker} onClick={() => setGoalChecker((v) => !v)}
                    className="h-11 rounded-xl border border-white/15 px-4 text-[13.5px] font-bold transition hover:bg-white/8">{lang === "ar" ? "فحص الشفافية" : "Transparency check"}</button>
                  <button type="button" disabled={data.goalList.length >= 50}
                    onClick={() => patch({ goalList: [...data.goalList, { id: `g${Date.now()}`, type: "gifts", title: "", current: 0, target: 100, style: "neon", color: "#bfff3c" }] })}
                    className="h-11 rounded-xl bg-[#bfff3c] px-4 text-[13.5px] font-black text-black transition hover:brightness-110 disabled:opacity-40">{lang === "ar" ? "إنشاء هدف +" : "Create goal +"}</button>
                </div>
              </section>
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
                      disabled={data.goalList.length >= 50}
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
              <div className="flex gap-2" role="tablist" aria-label={t.socialTitle}>
                {([["accounts", lang === "ar" ? "حسابات السوشل ميديا" : "Social accounts"], ["support", lang === "ar" ? "رابط الدعم بالبايو" : "Bio support link"]] as const).map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={bioTab === k} onClick={() => setBioTab(k)}
                    className={`h-11 flex-1 rounded-xl text-[14px] font-bold transition ${bioTab === k ? "bg-cyan-400 text-black" : "border border-white/15 bg-white/[0.04] text-white"}`}>{label}</button>
                ))}
              </div>
              {bioTab === "accounts" && (
              <section className={cardClass} aria-label={lang === "ar" ? "معاينة الودجت" : "Widget preview"}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[16px] font-bold">{lang === "ar" ? "معاينة الودجت" : "Widget preview"}</h2>
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[12px] font-black text-emerald-300">{lang === "ar" ? "مجاني" : "Free"}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {([["dark", lang === "ar" ? "خلفية داكنة" : "Dark bg"], ["light", lang === "ar" ? "خلفية فاتحة" : "Light bg"], ["checker", lang === "ar" ? "شبكة الشفافية" : "Transparency grid"]] as const).map(([k, label]) => (
                    <button key={k} type="button" aria-pressed={bioBg === k} onClick={() => setBioBg(k)}
                      className={`h-9 rounded-full px-3.5 text-[12.5px] font-bold transition ${bioBg === k ? "bg-[#bfff3c] text-black" : "border border-white/15 text-white"}`}>{label}</button>
                  ))}
                  <button type="button" aria-pressed={bioPaused} onClick={() => setBioPaused((v) => !v)}
                    className="h-9 rounded-full border border-white/15 px-3.5 text-[12.5px] font-bold text-white">{bioPaused ? "▶" : "❚❚"} {lang === "ar" ? (bioPaused ? "تشغيل" : "إيقاف مؤقت") : (bioPaused ? "Play" : "Pause")}</button>
                </div>
                <div className={`mt-3 flex min-h-[120px] items-center justify-center rounded-2xl p-5 ${bioBg === "light" ? "bg-[#f1f5f9]" : bioBg === "checker" ? "[background:repeating-conic-gradient(#1f2937_0%_25%,#111827_0%_50%)_0_0/24px_24px]" : "bg-[#0a0618]"}`}>
                  {SOCIAL_PLATFORMS.some((pl) => data.social.accounts[pl.key]?.enabled && data.social.accounts[pl.key]?.username.trim()) ? (
                    <div style={bioPaused ? { animationPlayState: "paused" } : undefined}><SocialBadge social={data.social} design={data.social.design} lang={lang} /></div>
                  ) : (
                    <p className={`text-center text-[13.5px] ${bioBg === "light" ? "text-slate-600" : "text-[#9a9aa0]"}`}>{lang === "ar" ? "بانتظار إضافة حساب — @your.handle · FOLLOW ME" : "Waiting for an account — @your.handle · FOLLOW ME"}</p>
                  )}
                </div>
                <p className="mt-2.5 text-[12.5px] text-[#9a9aa0]">{lang === "ar" ? "خلفية شفافة في OBS • مقاس مقترح 900×300" : "Transparent background in OBS • suggested size 900×300"}</p>
              </section>
              )}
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
              <ExtraSection id="socialExtra" lang={lang} get={(key) => data.toolTexts[key] ?? ""} set={(key, value) => patch({ toolTexts: { ...data.toolTexts, [key]: value } })} supporters={[]} events={[]} displayName="" tiktokUsername="" kickUsername="" stats={null} overlayLink={null} overlayBase={null} onCopyOverlay={() => undefined} copied={false} />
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
              <ExtraSection id="actionsStudio" lang={lang} get={(key) => data.toolTexts[key] ?? ""} set={(key, value) => patch({ toolTexts: { ...data.toolTexts, [key]: value } })} supporters={[]} events={[]} displayName="" tiktokUsername="" kickUsername="" stats={null} overlayLink={null} overlayBase={null} onCopyOverlay={() => undefined} copied={false} />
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
              <ExtraSection id="ttsExtra" lang={lang} get={(key) => data.toolTexts[key] ?? ""} set={(key, value) => patch({ toolTexts: { ...data.toolTexts, [key]: value } })} supporters={[]} events={[]} displayName="" tiktokUsername="" kickUsername="" stats={null} overlayLink={null} overlayBase={null} onCopyOverlay={() => undefined} copied={false} />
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
              <ExtraSection id="gamesExtra" lang={lang} get={(key) => data.toolTexts[key] ?? ""} set={(key, value) => patch({ toolTexts: { ...data.toolTexts, [key]: value } })} supporters={[]} events={[]} displayName="" tiktokUsername="" kickUsername="" stats={null} overlayLink={null} overlayBase={null} onCopyOverlay={() => undefined} copied={false} />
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
          ) : (EXTRA_SECTIONS as readonly string[]).includes(section) ? (
            <ExtraSection
              id={section}
              lang={lang}
              get={(key) => data.toolTexts[key] ?? ""}
              set={(key, value) => patch({ toolTexts: { ...data.toolTexts, [key]: value } })}
              supporters={supportersFromEvents(data.events)}
              events={data.events}
              displayName={data.bio.displayName}
              tiktokUsername={data.tiktokUsername}
              kickUsername={data.kickUsername}
              stats={statsQuery.data && !statsQuery.data.error ? statsQuery.data : null}
              overlayLink={overlayToken ? `${inFrame ? "https://tik-fynum.onrender.com/" : `${window.location.origin}${window.location.pathname}`}#overlay=${overlayToken}&widget=${({ commentsScreen: "chatbox", supporterRanking: "podium", leaderboards: "podium", royalAlerts: "topgift", linkCollector: "podium", challenges: "goalbar", donationAlerts: "giftbar", ramadan: "hearts", alertEditor: "podium", latestInteractions: "lastgift" } as Record<string, string>)[section] ?? "podium"}` : null}
              overlayBase={overlayToken ? `${inFrame ? "https://tik-fynum.onrender.com/" : `${window.location.origin}${window.location.pathname}`}#overlay=${overlayToken}` : null}
              onCopyOverlay={() => {
                const link = overlayToken ? `${inFrame ? "https://tik-fynum.onrender.com/" : `${window.location.origin}${window.location.pathname}`}#overlay=${overlayToken}&widget=${({ commentsScreen: "chatbox", supporterRanking: "podium", leaderboards: "podium", royalAlerts: "topgift", linkCollector: "podium", challenges: "goalbar", donationAlerts: "giftbar", ramadan: "hearts", alertEditor: "podium", latestInteractions: "lastgift" } as Record<string, string>)[section] ?? "podium"}` : "";
                if (link) void navigator.clipboard?.writeText(link).then(() => { setWidgetCopied("podium"); setTimeout(() => setWidgetCopied(null), 2500); }).catch(() => undefined);
              }}
              copied={widgetCopied === "podium"}
            />
          ) : section === "profile" ? (
            <main className="card-in space-y-4 pt-1">
              <section className="home-hero overflow-hidden rounded-[26px] border border-white/10 bg-gradient-to-br from-[#101828] via-[#0b1220] to-[#1a1033] p-6" aria-label={lang === "ar" ? "مساحة بثك" : "Your stream space"}>
                <h1 className="text-[26px] font-black text-white sm:text-[32px]">{lang === "ar" ? "مساحة بثك" : "Your stream space"}</h1>
                <p className="mt-1 text-[14.5px] text-[#b8c4d8]">{lang === "ar" ? "أهلاً فيك في Tik Fynum — كل أدوات بثك مجانية ومفتوحة." : "Welcome to Tik Fynum — all your stream tools are free and open."}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setSection("alerts")} className="h-10 rounded-full bg-cyan-400 px-4 text-[13px] font-black text-black">{lang === "ar" ? "معرض الأليرتات" : "Alerts gallery"}</button>
                  <button type="button" onClick={() => setSection("linkCollector")} className="h-10 rounded-full border border-white/20 px-4 text-[13px] font-bold text-white">{lang === "ar" ? "تجهيز المشهد" : "Scene setup"}</button>
                  <button type="button" onClick={() => setSection("overview")} className="h-10 rounded-full border border-white/20 px-4 text-[13px] font-bold text-white">{lang === "ar" ? "دليل البدء" : "Getting started"}</button>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl bg-white/[0.05] px-2 py-3.5">
                    <p className="text-[15px] font-black text-white">{data.tiktokUsername.trim() ? `@${data.tiktokUsername.trim()}` : (lang === "ar" ? "غير متصل" : "Not connected")}</p>
                    <p className="text-[12px] text-[#94a3b8]">TikTok</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.05] px-2 py-3.5">
                    <p className="text-[15px] font-black text-white" dir="ltr">—</p>
                    <p className="text-[12px] text-[#94a3b8]">{lang === "ar" ? "المشاهدون الآن" : "Viewers now"}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.05] px-2 py-3.5">
                    <p className="text-[15px] font-black text-white" dir="ltr">—</p>
                    <p className="text-[12px] text-[#94a3b8]">{lang === "ar" ? "المتابعون" : "Followers"}</p>
                  </div>
                </div>
                <p className="mt-3 text-[12px] text-[#94a3b8]">{lang === "ar" ? "أعداد المشاهدين والمتابعين الحقيقية بتظهر بس يكتمل ربط TikTok الرسمي." : "Real viewer and follower counts appear once official TikTok linking completes."}</p>
              </section>
              <section className={cardClass} aria-label={lang === "ar" ? "خطتك الحالية" : "Your current plan"}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-black text-white">{lang === "ar" ? "خطتك الحالية" : "Your current plan"}</h2>
                    <p className="mt-0.5 text-[14px] font-bold text-[#bfff3c]">{lang === "ar" ? "الخطة المجانية — كل شيء مفتوح" : "Free plan — everything open"}</p>
                  </div>
                  <button type="button" onClick={() => setSection("pricing")} className="h-10 rounded-xl border border-cyan-300/40 bg-cyan-400/10 px-4 text-[13px] font-black text-cyan-200">{lang === "ar" ? "عرض الباقات" : "View plans"}</button>
                </div>
                <h3 className="mt-5 text-[14.5px] font-black text-white">{lang === "ar" ? "البداية المجانية" : "Free start"}</h3>
                <ul className="mt-2 space-y-2">
                  {[
                    { done: true, label: lang === "ar" ? "إجراءات غير محدودة (عندهم إجراءان فقط)" : "Unlimited actions (they allow two)" },
                    { done: true, label: lang === "ar" ? "تصنيف التكبيس ولوحات الصدارة" : "Like ranking and leaderboards" },
                    { done: true, label: lang === "ar" ? "إشعار المتابعة وآخر التفاعلات" : "Follow notification and latest interactions" },
                    { done: true, label: lang === "ar" ? "القارئ الصوتي بلا حدود" : "Unlimited text-to-speech" },
                  ].map((item) => (
                    <li key={item.label} className="flex items-center gap-2.5 text-[13.5px] text-[#d6d6d9]">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#bfff3c] text-[13px] font-black text-black">✓</span>{item.label}
                    </li>
                  ))}
                </ul>
              </section>
              <section className={cardClass} aria-label={lang === "ar" ? "النشاط المباشر لمنصة Tik Fynum" : "Tik Fynum platform activity"}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-black text-white">{lang === "ar" ? "النشاط المباشر لمنصة Tik Fynum" : "Tik Fynum platform activity"}</h2>
                  <span className="flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-1 text-[11.5px] font-black text-red-300"><span className="pulse-dot h-2 w-2 rounded-full bg-red-400" />{lang === "ar" ? "مباشر" : "Live"}</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
                  <div className="rounded-2xl bg-white/[0.05] px-2 py-3.5"><p className="text-[19px] font-black text-white" dir="ltr">{statsQuery.data ? statsQuery.data.accounts.toLocaleString() : "—"}</p><p className="text-[12px] text-[#94a3b8]">{lang === "ar" ? "حساب مسجّل" : "Accounts"}</p></div>
                  <div className="rounded-2xl bg-white/[0.05] px-2 py-3.5"><p className="text-[19px] font-black text-white" dir="ltr">{statsQuery.data ? statsQuery.data.dashboards.toLocaleString() : "—"}</p><p className="text-[12px] text-[#94a3b8]">{lang === "ar" ? "لوحة بث" : "Dashboards"}</p></div>
                  <div className="rounded-2xl bg-white/[0.05] px-2 py-3.5"><p className="text-[19px] font-black text-[#bfff3c]" dir="ltr">{statsQuery.data ? statsQuery.data.signupsToday.toLocaleString() : "—"}</p><p className="text-[12px] text-[#94a3b8]">{lang === "ar" ? "تسجيل اليوم" : "Signups today"}</p></div>
                  <div className="rounded-2xl bg-white/[0.05] px-2 py-3.5"><p className="text-[19px] font-black text-[#bfff3c]" dir="ltr">{statsQuery.data ? (statsQuery.data.eventsLastHour / 60).toFixed(2) : "—"}</p><p className="text-[12px] text-[#94a3b8]">{lang === "ar" ? "حدث/دقيقة" : "Events/min"}</p></div>
                </div>
              </section>
              <section className={cardClass} aria-label="Tik Fynum Desktop">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-black text-white">Tik Fynum Desktop</h2>
                    <p className="mt-0.5 text-[13.5px] text-[#9a9aa0]">{lang === "ar" ? "تطبيق سطح المكتب قيد التطوير — الموقع بيشتغل كامل من المتصفح هلق." : "The desktop app is in development — the website works fully from your browser now."}</p>
                  </div>
                  <span className="rounded-full bg-amber-400/15 px-3 py-1.5 text-[12.5px] font-black text-amber-200">{lang === "ar" ? "قريباً" : "Coming soon"}</span>
                </div>
              </section>
              <div>
                <h1 className="text-[24px] font-bold sm:text-[28px]">{lang === "ar" ? "التسجيل وتعديل الحساب" : "Registration & edit account"}</h1>
                <p className="mt-1 text-[15px] text-[#b8b8bc]">{lang === "ar" ? "عدّل اسم حسابك وكلمة المرور من هون." : "Edit your account name and password here."}</p>
              </div>
              <section className={cardClass} aria-label={t.account}>
                <div className="flex items-center gap-3.5">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#bfff3c] text-[22px] font-black text-black" aria-hidden="true">{session.name.slice(0, 1)}</span>
                  <div className="min-w-0">
                    <p className="truncate text-[17px] font-black text-white">{session.name}</p>
                    <p className="truncate text-[13.5px] text-[#9a9aa0]" dir="ltr">{session.email}</p>
                  </div>
                </div>
                <label htmlFor="profile-name" className={`${labelClass} mt-5`}>{lang === "ar" ? "اسم الحساب" : "Account name"}</label>
                <input id="profile-name" aria-label={lang === "ar" ? "اسم الحساب" : "Account name"}
                  value={profileName} placeholder={session.name} {...FIELDS.updateAccountName.name}
                  onChange={(e) => setProfileName(e.target.value)} className={inputClass} />
                <button type="button" disabled={!profileName.trim()}
                  onClick={async () => {
                    const res = await api.updateAccountName({ sessionToken: session.token, name: profileName.trim() });
                    setProfileMsg(res.error
                      ? (lang === "ar" ? "ما قدرنا نحفظ الاسم، جرّب مرة ثانية." : "Could not save the name, try again.")
                      : (lang === "ar" ? "انحفظ الاسم ✓ حدّث الصفحة لتشوفه بكل مكان." : "Name saved ✓ refresh to see it everywhere."));
                    if (!res.error) setProfileName("");
                  }}
                  className="btn-lime mt-3 h-11 w-full rounded-xl text-[14.5px] font-black text-black disabled:opacity-40">
                  {lang === "ar" ? "حفظ الاسم" : "Save name"}
                </button>
                {profileMsg && <p className="mt-2 text-[13.5px] font-bold text-[#bfff3c]" role="status">{profileMsg}</p>}
              </section>
              <section className={cardClass}>
                <h2 className="text-[16px] font-black text-white">{lang === "ar" ? "تغيير كلمة المرور" : "Change password"}</h2>
                <label htmlFor="pw-current" className={`${labelClass} mt-4`}>{lang === "ar" ? "كلمة المرور الحالية" : "Current password"}</label>
                <input id="pw-current" type="password" aria-label={lang === "ar" ? "كلمة المرور الحالية" : "Current password"}
                  {...FIELDS.changePassword.currentPassword}
                  value={pwCurrent} onChange={(e) => setPwCurrent(e.target.value)} className={inputClass} />
                <label htmlFor="pw-new" className={`${labelClass} mt-3`}>{lang === "ar" ? "كلمة المرور الجديدة (6 أحرف على الأقل)" : "New password (at least 6 characters)"}</label>
                <input id="pw-new" type="password" aria-label={lang === "ar" ? "كلمة المرور الجديدة" : "New password"}
                  {...FIELDS.changePassword.newPassword}
                  value={pwNew} onChange={(e) => setPwNew(e.target.value)} className={inputClass} />
                <button type="button" disabled={!pwCurrent || pwNew.length < 6}
                  onClick={async () => {
                    const res = await api.changePassword({ email: session.email, currentPassword: pwCurrent, newPassword: pwNew });
                    setPwMsg(res.error
                      ? (lang === "ar" ? "كلمة المرور الحالية غير صحيحة أو صار خطأ." : "Current password is wrong or an error occurred.")
                      : (lang === "ar" ? "تغيّرت كلمة المرور ✓" : "Password changed ✓"));
                    if (!res.error) { setPwCurrent(""); setPwNew(""); }
                  }}
                  className="mt-3 h-11 w-full rounded-xl bg-white text-[14.5px] font-black text-black transition hover:bg-[#e8e8e8] disabled:opacity-40">
                  {lang === "ar" ? "تغيير كلمة المرور" : "Change password"}
                </button>
                {pwMsg && <p className="mt-2 text-[13.5px] font-bold text-[#bfff3c]" role="status">{pwMsg}</p>}
                <p className="mt-3 text-[13px] text-[#9a9aa0]">{lang === "ar" ? "إذا دخلت بـGoogle وما عندك كلمة مرور، تغييرها ما بيشتغل — دخولك بيضل بـGoogle." : "If you signed in with Google and have no password, this won't apply — you keep signing in with Google."}</p>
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
                <label htmlFor="workspace-name" className={`${labelClass} mt-5`}>{lang === "ar" ? "اسم مساحة العمل" : "Workspace name"}</label>
                <input id="workspace-name" aria-label={lang === "ar" ? "اسم مساحة العمل" : "Workspace name"}
                  value={data.toolTexts["sec:workspace"] ?? ""} placeholder={session.name}
                  onChange={(e) => patch({ toolTexts: { ...data.toolTexts, "sec:workspace": e.target.value } })}
                  className={inputClass} />
                <button type="button" onClick={() => { setSettingsSaved(true); setTimeout(() => setSettingsSaved(false), 2500); }}
                  className="btn-lime mt-4 h-11 w-full rounded-xl text-[14.5px] font-black text-black">
                  {settingsSaved ? (lang === "ar" ? "انحفظت ✓" : "Saved ✓") : (lang === "ar" ? "حفظ التغييرات" : "Save changes")}
                </button>
              </section>
              <section className={cardClass} aria-label={lang === "ar" ? "روابط البث" : "Stream links"}>
                <h2 className="text-[16px] font-semibold">{lang === "ar" ? "روابط البث" : "Stream links"}</h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#9a9aa0]">{lang === "ar" ? "إذا تسرّب رابط بثك أو بدك تبدأ من جديد، جدّد الروابط وكل الروابط القديمة بتوقف فوراً." : "If a stream link leaked or you want a fresh start, renew the links and all old ones stop immediately."}</p>
                <div className="mt-4">
                  <p className="text-[15px] font-medium">{lang === "ar" ? "روابط البث (OBS)" : "Stream links (OBS)"}</p>
                  <p className="mt-1 break-all text-[12.5px] text-[#9a9aa0]" dir="ltr">{overlayLink ?? (lang === "ar" ? "عم يتجهز…" : "Preparing…")}</p>
                  <button type="button" disabled={renewing}
                    onClick={async () => {
                      setRenewing(true);
                      const res = await api.renewOverlayToken({ sessionToken: session.token });
                      if (res.error) {
                        setRenewMsg(lang === "ar" ? "ما قدرنا نجدد الروابط، جرّب مرة ثانية." : "Could not renew the links, try again.");
                      } else {
                        await overlayTokenQuery.refetch();
                        setRenewMsg(lang === "ar" ? "تجدّدت روابط البث ✓ الروابط القديمة وقفت، انسخ الجديدة من أقسامها." : "Stream links renewed ✓ old links stopped working; copy the new ones from their sections.");
                      }
                      setRenewing(false);
                    }}
                    className="mt-3 h-11 w-full rounded-xl border border-amber-400/50 text-[14.5px] font-black text-amber-200 transition hover:bg-amber-400/10 disabled:opacity-40">
                    {renewing ? (lang === "ar" ? "عم نجدّد…" : "Renewing…") : (lang === "ar" ? "تجديد روابط البث" : "Renew stream links")}
                  </button>
                  {renewMsg && <p className="mt-2 text-[13.5px] font-bold text-[#bfff3c]" role="status">{renewMsg}</p>}
                </div>
                <button type="button" onClick={onLogout} className="mt-5 h-[52px] w-full rounded-xl bg-white text-[16px] font-semibold text-black transition hover:bg-[#e8e8e8] active:scale-[0.99]">
                  {t.logout}
                </button>
              </section>
              <div className="flex flex-col items-center gap-2 py-8 opacity-25" aria-hidden="true">
                <LogoMark className="h-28 w-28" />
                <p className="text-[22px] font-black tracking-tight text-white" dir="ltr">Tik Fynum</p>
              </div>
            </main>
          )}
        </div>
      </div>

      {/* floating quick actions (support chat floats on the other side) */}
      <div className="fixed bottom-safe-offset-5 left-4 z-30 flex flex-col gap-2.5 sm:left-6">
        <button
          type="button"
          onClick={() => go("overlays")}
          aria-label={t.overlays}
          title={t.overlays}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#bfff3c]/40 bg-[#0a0f0d]/90 text-[18px] text-[#bfff3c] shadow-[0_12px_30px_rgba(0,0,0,.6),0_0_20px_rgba(191,255,60,.25)] backdrop-blur transition hover:bg-[#bfff3c]/15"
        >
          <span aria-hidden="true">♥</span>
        </button>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={lang === "ar" ? "للأعلى" : "Back to top"}
          title={lang === "ar" ? "للأعلى" : "Back to top"}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-[#0a0f0d]/90 text-[18px] font-black text-white shadow-[0_12px_30px_rgba(0,0,0,.6)] backdrop-blur transition hover:bg-white/10"
        >
          <span aria-hidden="true">↑</span>
        </button>
      </div>

      {legalPage && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={LEGAL_PAGES[legalPage][lang].title}>
          <div className="max-h-[92dvh] w-full max-w-[620px] overflow-y-auto rounded-t-[24px] border border-white/12 bg-[#0d120e] p-6 shadow-2xl sm:rounded-[24px]" dir={dir}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2.5 text-[20px] font-black text-white">
                <LogoMark className="h-9 w-9" />
                {LEGAL_PAGES[legalPage][lang].title}
              </h2>
              <button type="button" onClick={() => setLegalPage(null)} aria-label={lang === "ar" ? "إغلاق" : "Close"}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 text-[16px] text-white transition hover:bg-white/10">
                ✕
              </button>
            </div>
            <div className="mt-4 space-y-3.5 text-[14.5px] leading-relaxed text-[#d6d6d9]">
              {LEGAL_PAGES[legalPage][lang].body.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            {legalPage === "support" && (
              <button type="button" onClick={() => { setLegalPage(null); onSupport?.(); }}
                className="btn-lime mt-5 h-12 w-full rounded-2xl text-[15px] font-bold text-black">
                {lang === "ar" ? "فتح محادثة الدعم" : "Open support chat"}
              </button>
            )}
            <div className="mt-6 flex flex-wrap gap-2 border-t border-white/8 pt-4">
              {(Object.keys(LEGAL_PAGES) as LegalKey[]).map((key) => (
                <button key={key} type="button" onClick={() => setLegalPage(key)} aria-pressed={legalPage === key}
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition ${legalPage === key ? "bg-[#bfff3c] text-black" : "border border-white/15 text-[#d6d6d9] hover:bg-white/8"}`}>
                  {LEGAL_PAGES[key][lang].title}
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body,
      )}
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
  | "pastel" | "retro" | "arabesque"
  | "volcano" | "candy" | "matrix" | "sunset" | "midnight" | "emerald" | "ruby" | "sapphire" | "amethyst" | "peach" | "mint" | "lavender" | "coral" | "turquoise" | "bronze" | "silver" | "obsidian" | "aurora" | "galaxy" | "jungle" | "sahara" | "arctic" | "sakura" | "bamboo" | "velvet" | "thunder" | "ocean2" | "flame2" | "rose2" | "violet2" | "lime2" | "sky2" | "sand2" | "berry" | "copper" | "pearl" | "onyx" | "jade";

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
  { key: "volcano", ar: "بركاني", en: "Volcano", nameAr: "ثوران الحمم", nameEn: "Lava Burst", from: "#1a0500", to: "#450a0a", accent: "#f97316", text: "#ffedd5", anim: "tpl-pop", shape: "pill" },
  { key: "candy", ar: "حلوى", en: "Candy", nameAr: "مصاصة ملونة", nameEn: "Candy Pop", from: "#2b0a2e", to: "#500f4d", accent: "#f0abfc", text: "#fdf4ff", anim: "tpl-slide", shape: "card" },
  { key: "matrix", ar: "ماتريكس", en: "Matrix", nameAr: "شيفرة خضراء", nameEn: "Green Code", from: "#001a05", to: "#052e12", accent: "#22c55e", text: "#dcfce7", anim: "tpl-glow", shape: "banner" },
  { key: "sunset", ar: "غروب", en: "Sunset", nameAr: "أفق الغروب", nameEn: "Sunset Horizon", from: "#2b1005", to: "#7c2d12", accent: "#fbbf24", text: "#fff7ed", anim: "tpl-float", shape: "orb" },
  { key: "midnight", ar: "منتصف الليل", en: "Midnight", nameAr: "ليل عميق", nameEn: "Deep Night", from: "#020617", to: "#172554", accent: "#93c5fd", text: "#eff6ff", anim: "tpl-shake", shape: "pill" },
  { key: "emerald", ar: "زمردي", en: "Emerald", nameAr: "بريق الزمرد", nameEn: "Emerald Gleam", from: "#022c22", to: "#065f46", accent: "#34d399", text: "#ecfdf5", anim: "tpl-pop", shape: "card" },
  { key: "ruby", ar: "ياقوتي", en: "Ruby", nameAr: "قلب الياقوت", nameEn: "Ruby Heart", from: "#2b0208", to: "#5b0a18", accent: "#fb7185", text: "#fff1f2", anim: "tpl-slide", shape: "banner" },
  { key: "sapphire", ar: "ياقوت أزرق", en: "Sapphire", nameAr: "عمق الياقوت", nameEn: "Sapphire Depth", from: "#020a2b", to: "#0a2a5b", accent: "#60a5fa", text: "#eff6ff", anim: "tpl-glow", shape: "orb" },
  { key: "amethyst", ar: "جمشتي", en: "Amethyst", nameAr: "وهج الجمشت", nameEn: "Amethyst Glow", from: "#1e0533", to: "#4c1d95", accent: "#c084fc", text: "#faf5ff", anim: "tpl-float", shape: "pill" },
  { key: "peach", ar: "خوخي", en: "Peach", nameAr: "دفء الخوخ", nameEn: "Peach Warmth", from: "#2b1206", to: "#7c3a12", accent: "#fdba74", text: "#fff7ed", anim: "tpl-shake", shape: "card" },
  { key: "mint", ar: "نعناعي", en: "Mint", nameAr: "نسمة نعناع", nameEn: "Mint Breeze", from: "#03211a", to: "#0b4f3a", accent: "#6ee7b7", text: "#ecfdf5", anim: "tpl-pop", shape: "banner" },
  { key: "lavender", ar: "لافندر", en: "Lavender", nameAr: "حقل اللافندر", nameEn: "Lavender Field", from: "#1b1035", to: "#43307a", accent: "#c4b5fd", text: "#f5f3ff", anim: "tpl-slide", shape: "orb" },
  { key: "coral", ar: "مرجاني", en: "Coral", nameAr: "شعاب مرجانية", nameEn: "Coral Reef", from: "#2b0d05", to: "#7c2d12", accent: "#fda4af", text: "#fff1f2", anim: "tpl-glow", shape: "pill" },
  { key: "turquoise", ar: "فيروزي", en: "Turquoise", nameAr: "ماء فيروزي", nameEn: "Turquoise Water", from: "#02282b", to: "#0e4f57", accent: "#2dd4bf", text: "#f0fdfa", anim: "tpl-float", shape: "card" },
  { key: "bronze", ar: "برونزي", en: "Bronze", nameAr: "درع برونزي", nameEn: "Bronze Shield", from: "#1f1305", to: "#57400f", accent: "#d97706", text: "#fef3c7", anim: "tpl-shake", shape: "banner" },
  { key: "silver", ar: "فضي", en: "Silver", nameAr: "لمعة فضية", nameEn: "Silver Shine", from: "#111827", to: "#374151", accent: "#e5e7eb", text: "#f9fafb", anim: "tpl-pop", shape: "orb" },
  { key: "obsidian", ar: "سبج", en: "Obsidian", nameAr: "حجر السبع", nameEn: "Obsidian Stone", from: "#030712", to: "#1f2937", accent: "#a78bfa", text: "#f5f3ff", anim: "tpl-slide", shape: "pill" },
  { key: "aurora", ar: "شفق", en: "Aurora", nameAr: "شفق قطبي", nameEn: "Polar Aurora", from: "#02181f", to: "#134e4a", accent: "#5eead4", text: "#f0fdfa", anim: "tpl-glow", shape: "card" },
  { key: "galaxy", ar: "مجرة", en: "Galaxy", nameAr: "درب التبانة", nameEn: "Milky Way", from: "#0b0620", to: "#312e81", accent: "#a5b4fc", text: "#eef2ff", anim: "tpl-float", shape: "banner" },
  { key: "jungle", ar: "أدغال", en: "Jungle", nameAr: "قلب الأدغال", nameEn: "Jungle Heart", from: "#041a08", to: "#166534", accent: "#86efac", text: "#f0fdf4", anim: "tpl-shake", shape: "orb" },
  { key: "sahara", ar: "صحاري", en: "Sahara", nameAr: "كثبان ذهبية", nameEn: "Golden Dunes", from: "#241503", to: "#92400e", accent: "#fcd34d", text: "#fffbeb", anim: "tpl-pop", shape: "pill" },
  { key: "arctic", ar: "قطبي", en: "Arctic", nameAr: "جليد قطبي", nameEn: "Arctic Ice", from: "#082f49", to: "#155e75", accent: "#a5f3fc", text: "#ecfeff", anim: "tpl-slide", shape: "card" },
  { key: "sakura", ar: "ساكورا", en: "Sakura", nameAr: "زهر الكرز", nameEn: "Cherry Blossom", from: "#2b0a1a", to: "#701a3d", accent: "#f9a8d4", text: "#fdf2f8", anim: "tpl-glow", shape: "banner" },
  { key: "bamboo", ar: "خيزران", en: "Bamboo", nameAr: "غابة الخيزران", nameEn: "Bamboo Grove", from: "#0a1f0a", to: "#2d5a1e", accent: "#bef264", text: "#f7fee7", anim: "tpl-float", shape: "orb" },
  { key: "velvet", ar: "مخملي", en: "Velvet", nameAr: "مخمل ليلي", nameEn: "Night Velvet", from: "#1a0525", to: "#4a0e4e", accent: "#e879f9", text: "#fdf4ff", anim: "tpl-shake", shape: "pill" },
  { key: "thunder", ar: "رعدي", en: "Thunder", nameAr: "برق ورعد", nameEn: "Thunder Bolt", from: "#0f172a", to: "#334155", accent: "#facc15", text: "#fefce8", anim: "tpl-pop", shape: "card" },
  { key: "ocean2", ar: "موجي", en: "Waves", nameAr: "موجة عاتية", nameEn: "Giant Wave", from: "#02203a", to: "#075985", accent: "#38bdf8", text: "#f0f9ff", anim: "tpl-slide", shape: "banner" },
  { key: "flame2", ar: "جمر", en: "Ember", nameAr: "جمر متقد", nameEn: "Glowing Ember", from: "#1c0a02", to: "#7c2d12", accent: "#fb923c", text: "#fff7ed", anim: "tpl-glow", shape: "orb" },
  { key: "rose2", ar: "ورد أحمر", en: "Red Rose", nameAr: "وردة حمراء", nameEn: "Red Rose", from: "#2b0208", to: "#881337", accent: "#fb7185", text: "#fff1f2", anim: "tpl-float", shape: "pill" },
  { key: "violet2", ar: "بنفسجي", en: "Violet", nameAr: "بنفسج الليل", nameEn: "Night Violet", from: "#170533", to: "#5b21b6", accent: "#a78bfa", text: "#f5f3ff", anim: "tpl-shake", shape: "card" },
  { key: "lime2", ar: "ليموني", en: "Lime", nameAr: "ليمون منعش", nameEn: "Fresh Lime", from: "#142b02", to: "#3f6212", accent: "#a3e635", text: "#f7fee7", anim: "tpl-pop", shape: "banner" },
  { key: "sky2", ar: "سماوي", en: "Sky", nameAr: "سماء صافية", nameEn: "Clear Sky", from: "#082f49", to: "#0369a1", accent: "#7dd3fc", text: "#f0f9ff", anim: "tpl-slide", shape: "orb" },
  { key: "sand2", ar: "رملي", en: "Sand", nameAr: "رمل ناعم", nameEn: "Soft Sand", from: "#29200e", to: "#713f12", accent: "#fde68a", text: "#fffbeb", anim: "tpl-glow", shape: "pill" },
  { key: "berry", ar: "توتي", en: "Berry", nameAr: "توت بري", nameEn: "Wild Berry", from: "#24051f", to: "#701a4d", accent: "#f472b6", text: "#fdf2f8", anim: "tpl-float", shape: "card" },
  { key: "copper", ar: "نحاسي", en: "Copper", nameAr: "نحاس لامع", nameEn: "Shiny Copper", from: "#241005", to: "#7c3f12", accent: "#fdba74", text: "#fff7ed", anim: "tpl-shake", shape: "banner" },
  { key: "pearl", ar: "لؤلؤي", en: "Pearl", nameAr: "لؤلؤة البحر", nameEn: "Sea Pearl", from: "#1e293b", to: "#475569", accent: "#f1f5f9", text: "#f8fafc", anim: "tpl-pop", shape: "orb" },
  { key: "onyx", ar: "عقيقي", en: "Onyx", nameAr: "عقيق أسود", nameEn: "Black Onyx", from: "#09090b", to: "#27272a", accent: "#d4d4d8", text: "#fafafa", anim: "tpl-slide", shape: "pill" },
  { key: "jade", ar: "يشمي", en: "Jade", nameAr: "حجر اليشم", nameEn: "Jade Stone", from: "#02231c", to: "#065f46", accent: "#6ee7b7", text: "#ecfdf5", anim: "tpl-glow", shape: "card" },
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
  // 4 special-edition originals (59 styles x 8 events = 472, +4 = 476)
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


type SettingField = {
  key: string; ar: string; en: string;
  type: "slider" | "toggle" | "color" | "select" | "text" | "number";
  min?: number; max?: number; unit?: string;
  options?: { key: string; ar: string; en: string }[];
  def: string | number | boolean;
};
const S = (key: string, ar: string, en: string, def: number, min: number, max: number, unit = "%"): SettingField =>
  ({ key, ar, en, type: "slider", def, min, max, unit });
const T = (key: string, ar: string, en: string, def = true): SettingField => ({ key, ar, en, type: "toggle", def });
const C = (key: string, ar: string, en: string, def: string): SettingField => ({ key, ar, en, type: "color", def });
const common = (sizeDef = 100): SettingField[] => [
  S("size", "الحجم", "Size", sizeDef, 40, 200),
  S("speed", "السرعة", "Speed", 50, 10, 200),
  C("color1", "لون الاسم", "Name color", "#ffffff"),
  C("color2", "لون العدّاد", "Counter color", "#f472b6"),
  { key: "font", ar: "نوع الخط", en: "Font", type: "select", def: "plex", options: [
    { key: "plex", ar: "IBM Plex عربي", en: "IBM Plex Arabic" },
    { key: "system", ar: "خط النظام", en: "System" },
    { key: "bold", ar: "عريض", en: "Bold" },
  ]},
  T("sound", "الصوت", "Sound"),
  S("volume", "مستوى الصوت", "Volume", 70, 0, 100),
];
export const CARD_SETTING_FIELDS: Record<string, SettingField[]> = {
  fireworks: [
    { key: "minCoins", ar: "الحد الأدنى للعملات", en: "Minimum coins", type: "number", def: 1, min: 1, max: 100000 },
    S("size", "حجم المفرقعة", "Firework size", 130, 40, 250),
    S("count", "العدد", "Count", 26, 4, 80, ""),
    S("speed", "السرعة", "Speed", 50, 10, 200),
    S("sparks", "الشرار", "Sparks", 50, 0, 100),
    S("angle", "الزاوية", "Angle", 0, -90, 90, "°"),
    S("duration", "المدة", "Duration", 4, 1, 15, "s"),
    S("delay", "التأخير", "Delay", 0, 0, 10, "s"),
    S("power", "القوة", "Power", 50, 10, 100),
    S("avatarSize", "حجم الصورة", "Picture size", 130, 40, 250),
    S("fontSize", "حجم الخط", "Font size", 130, 40, 250),
    { key: "namePos", ar: "موضع الاسم", en: "Name position", type: "select", def: "center", options: [
      { key: "center", ar: "وسط", en: "Center" }, { key: "left", ar: "يسار", en: "Left" }, { key: "right", ar: "يمين", en: "Right" },
    ]},
    C("color1", "لون الاسم", "Name color", "#ffffff"),
    C("color2", "لون العدّاد", "Counter color", "#facc15"),
    T("sound", "الصوت", "Sound"),
    { key: "soundType", ar: "نوع الصوت", en: "Sound type", type: "select", def: "boom", options: [
      { key: "boom", ar: "انفجار", en: "Boom" }, { key: "chime", ar: "رنين", en: "Chime" }, { key: "pop", ar: "فرقعة", en: "Pop" },
    ]},
    S("volume", "مستوى الصوت", "Volume", 70, 0, 100),
    T("showName", "إظهار الاسم", "Show name"),
    T("showAvatar", "إظهار الصورة", "Show picture"),
    T("showCounter", "عدّاد التكرار", "Repeat counter"),
    T("showValue", "قيمة الهدية", "Gift value"),
    T("bgFlash", "وميض الخلفية", "Background flash", false),
    T("shake", "الاهتزاز", "Shake", false),
  ],
  heartsfountain: [
    { key: "color", ar: "لون القلوب", en: "Hearts color", type: "select", def: "pink", options: [
      { key: "pink", ar: "وردي", en: "Pink" }, { key: "red", ar: "أحمر", en: "Red" },
      { key: "purple", ar: "أرجواني", en: "Purple" }, { key: "gold", ar: "ذهبي", en: "Gold" },
      { key: "blue", ar: "أزرق", en: "Blue" }, { key: "green", ar: "أخضر", en: "Green" },
      { key: "white", ar: "أبيض", en: "White" }, { key: "rainbow", ar: "قوس قزح", en: "Rainbow" },
    ]},
    { key: "shape", ar: "الشكل", en: "Shape", type: "select", def: "heart", options: [
      { key: "heart", ar: "قلب", en: "Heart" }, { key: "star", ar: "نجمة", en: "Star" },
      { key: "rose", ar: "وردة", en: "Rose" }, { key: "diamond", ar: "ماسة", en: "Diamond" },
      { key: "butterfly", ar: "فراشة", en: "Butterfly" }, { key: "bubble", ar: "فقاعة", en: "Bubble" },
      { key: "coin", ar: "عملة", en: "Coin" },
    ]},
    S("count", "عدد القلوب", "Hearts count", 30, 4, 60, ""),
    S("speed", "السرعة", "Speed", 50, 10, 200),
    S("size", "الحجم", "Size", 100, 40, 200),
    S("height", "الارتفاع", "Height", 80, 20, 100),
    T("sound", "الصوت", "Sound"),
    S("volume", "مستوى الصوت", "Volume", 60, 0, 100),
  ],
  hearts: [
    S("count", "عدد القلوب", "Hearts count", 30, 4, 60, ""),
    S("speed", "السرعة", "Speed", 50, 10, 200),
    S("size", "الحجم", "Size", 100, 40, 200),
    T("sound", "الصوت", "Sound"),
    S("volume", "مستوى الصوت", "Volume", 60, 0, 100),
  ],
  lastlike: [...common(), S("duration", "مدة الظهور", "Show duration", 5, 1, 30, "s"), T("showName", "إظهار الاسم", "Show name"), T("showAvatar", "إظهار الصورة", "Show picture"), T("showCounter", "إظهار العدّاد", "Show counter")],
  newfollower: [...common(), S("duration", "مدة الظهور", "Show duration", 5, 1, 30, "s"), T("showName", "إظهار الاسم", "Show name"), T("showAvatar", "إظهار الصورة", "Show picture")],
  followerscount: [
    { key: "title", ar: "العنوان", en: "Title", type: "text", def: "إجمالي المتابعين" },
    ...common(),
    T("showIcon", "إظهار الأيقونة", "Show icon"),
    T("showTitle", "إظهار العنوان", "Show title"),
  ],
  topgift: [{ key: "title", ar: "العنوان", en: "Title", type: "text", def: "TOP GIFT" }, ...common(), T("showAvatar", "إظهار الصورة", "Show picture"), T("showName", "إظهار الاسم", "Show name"), T("showValue", "إظهار القيمة", "Show value")],
  topgiftweek: [{ key: "title", ar: "العنوان", en: "Title", type: "text", def: "أعلى هدية هذا الأسبوع" }, ...common(), T("showAvatar", "إظهار الصورة", "Show picture"), T("showName", "إظهار الاسم", "Show name"), T("showValue", "إظهار القيمة", "Show value")],
  lastgift: [{ key: "title", ar: "العنوان", en: "Title", type: "text", def: "آخر هدية" }, ...common(), T("showAvatar", "إظهار الصورة", "Show picture"), T("showName", "إظهار الاسم", "Show name"), T("showValue", "إظهار القيمة", "Show value")],
  giftbar: [...common().map((f) => f.key === "speed" ? { ...f, ar: "سرعة التمرير", en: "Scroll speed" } : f), T("showName", "إظهار الاسم", "Show name"), T("showValue", "إظهار القيمة", "Show value")],
  likescolumn: [
    { key: "goal", ar: "هدف اللايكات", en: "Likes goal", type: "number", def: 10000, min: 100, max: 10000000 },
    S("size", "الحجم", "Size", 100, 40, 200),
    S("height", "الارتفاع", "Height", 80, 20, 100),
    S("speed", "السرعة", "Speed", 50, 10, 200),
    T("showNumber", "إظهار الرقم", "Show number"),
    T("showIcon", "إظهار الأيقونة", "Show icon"),
    T("sound", "الصوت", "Sound"),
    S("volume", "مستوى الصوت", "Volume", 60, 0, 100),
  ],
  coinjar: [...common(), T("showNumber", "إظهار الرقم", "Show number"), T("showIcon", "إظهار الأيقونة", "Show icon")],
  podium: [...common(), T("showName", "إظهار الأسماء", "Show names"), T("showValue", "إظهار النقاط", "Show points")],
  tree: [
    { key: "goal", ar: "هدف الشجرة (عملات)", en: "Tree goal (coins)", type: "number", def: 10000, min: 100, max: 10000000 },
    S("size", "حجم الشجرة", "Tree size", 100, 40, 200),
    T("centered", "في الوسط", "Centered"),
    { key: "orientation", ar: "شكل البث", en: "Stream shape", type: "select", def: "landscape", options: [
      { key: "landscape", ar: "عرضي 1920×1080", en: "Landscape 1920×1080" },
      { key: "portrait", ar: "طولي 1080×1920", en: "Portrait 1080×1920" },
    ]},
    { key: "previewBg", ar: "خلفية المعاينة", en: "Preview background", type: "select", def: "game", options: [
      { key: "game", ar: "لعبة", en: "Game" }, { key: "camera", ar: "كاميرا", en: "Camera" }, { key: "light", ar: "فاتحة", en: "Light" },
    ]},
    { key: "treeType", ar: "نوع الشجرة", en: "Tree type", type: "select", def: "green", options: [
      { key: "green", ar: "خضراء", en: "Green" }, { key: "cherry", ar: "زهر الكرز", en: "Cherry blossom" },
      { key: "autumn", ar: "خريف", en: "Autumn" }, { key: "snow", ar: "ثلج", en: "Snow" },
      { key: "olive", ar: "زيتون", en: "Olive" }, { key: "palm", ar: "نخلة", en: "Palm" },
    ]},
    T("rotateType", "نوع جديد مع كل شجرة", "New type with each tree", false),
    T("growGifts", "تنمو بالهدايا دائماً", "Always grows with gifts"),
    T("growLikes", "تنمو بالإعجابات", "Grows with likes", false),
    T("growFollows", "تنمو بالمتابعات", "Grows with follows", false),
    T("showBar", "إظهار الشريط", "Show bar"),
    T("showNumbers", "إظهار الأرقام", "Show numbers"),
    T("showAvatars", "إظهار صور الداعمين", "Show supporter pictures"),
    { key: "writeLang", ar: "لغة الكتابة", en: "Writing language", type: "select", def: "ar", options: [
      { key: "ar", ar: "العربية", en: "Arabic" }, { key: "en", ar: "English", en: "English" },
    ]},
    T("sound", "الصوت مفعّل", "Sound enabled"),
    S("volume", "مستوى الصوت", "Volume", 60, 0, 100),
  ],
};

function CardSettingsModal({ lang, title, fields, initial, onCancel, onSave, designs, activeDesign, onSelectDesign, designIcon }: {
  lang: Lang; title: string; fields: SettingField[];
  initial: Record<string, string | number | boolean>;
  onCancel: () => void;
  onSave: (values: Record<string, string | number | boolean>) => void;
  designs?: CardDesign[];
  activeDesign?: string;
  onSelectDesign?: (key: string) => void;
  designIcon?: string;
}) {
  const ar = lang === "ar";
  const [values, setValues] = useState<Record<string, string | number | boolean>>(() => {
    const base: Record<string, string | number | boolean> = {};
    for (const f of fields) base[f.key] = initial[f.key] ?? f.def;
    return base;
  });
  const set = (key: string, value: string | number | boolean) => setValues((v) => ({ ...v, [key]: value }));
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[92dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[24px] border border-white/12 bg-[#111827] p-5 shadow-2xl sm:rounded-[24px]" dir={ar ? "rtl" : "ltr"}>
        <h2 className="text-[19px] font-black text-white">⚙ {ar ? "إعدادات" : "Settings"} · {title}</h2>
        {designs && designs.length > 0 && (
          <div className="mt-4">
            <p className="mb-3 text-[14px] font-black text-white">
              {ar ? "اختر التصميم" : "Choose a design"} <span className="font-medium text-[#64748b]">· {ar ? "المعاينات توضيحية" : "previews are illustrative"}</span>
            </p>
            <div className="grid grid-cols-4 gap-2.5" role="radiogroup" aria-label={title}>
              {designs.map((des) => (
                <button key={des.key} type="button" role="radio" aria-checked={activeDesign === des.key} aria-label={ar ? des.ar : des.en}
                  onClick={() => onSelectDesign?.(des.key)}
                  className={`flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-1.5 py-2.5 text-center transition ${
                    activeDesign === des.key
                      ? "border-cyan-300 bg-cyan-400/15 shadow-[0_0_22px_rgba(34,211,238,0.35)]"
                      : "border-white/10 bg-white/[0.04] hover:border-white/30"
                  }`}>
                  <span aria-hidden="true" className="text-[20px] leading-none">{designIcon ?? "✦"}</span>
                  <span className={`text-[12px] font-bold leading-tight ${activeDesign === des.key ? "text-cyan-100" : "text-[#cbd5e1]"}`}>{ar ? des.ar : des.en}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4 space-y-4">
          {fields.map((f) => (
            <div key={f.key}>
              {f.type === "toggle" ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[14px] font-bold text-white">{ar ? f.ar : f.en}</span>
                  <button type="button" role="switch" aria-checked={values[f.key] === true} aria-label={ar ? f.ar : f.en}
                    onClick={() => set(f.key, values[f.key] !== true)}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition ${values[f.key] === true ? "bg-[#bfff3c]" : "bg-white/20"}`}>
                    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${values[f.key] === true ? "start-6" : "start-1"}`} />
                  </button>
                </div>
              ) : f.type === "color" ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[14px] font-bold text-white">{ar ? f.ar : f.en}</span>
                  <span className="flex items-center gap-2">
                    <span dir="ltr" className="text-[12px] text-[#94a3b8]">{String(values[f.key])}</span>
                    <input type="color" aria-label={ar ? f.ar : f.en} value={String(values[f.key])}
                      onChange={(e) => set(f.key, e.target.value)} className="h-9 w-14 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
                  </span>
                </div>
              ) : f.type === "select" ? (
                <label className="block">
                  <span className="mb-1.5 block text-[14px] font-bold text-white">{ar ? f.ar : f.en}</span>
                  <select aria-label={ar ? f.ar : f.en} value={String(values[f.key])} onChange={(e) => set(f.key, e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white">
                    {(f.options ?? []).map((o) => <option key={o.key} value={o.key}>{ar ? o.ar : o.en}</option>)}
                  </select>
                </label>
              ) : f.type === "text" ? (
                <label className="block">
                  <span className="mb-1.5 block text-[14px] font-bold text-white">{ar ? f.ar : f.en}</span>
                  <input aria-label={ar ? f.ar : f.en} value={String(values[f.key])} maxLength={60}
                    onChange={(e) => set(f.key, e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
                </label>
              ) : f.type === "number" ? (
                <label className="block">
                  <span className="mb-1.5 block text-[14px] font-bold text-white">{ar ? f.ar : f.en}</span>
                  <input type="number" aria-label={ar ? f.ar : f.en} value={Number(values[f.key])} min={f.min} max={f.max}
                    onChange={(e) => set(f.key, Math.max(f.min ?? 0, Math.min(f.max ?? 999999999, Number(e.target.value) || 0)))}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
                </label>
              ) : (
                <label className="block">
                  <span className="mb-1.5 flex items-center justify-between text-[14px] font-bold text-white">
                    {ar ? f.ar : f.en}
                    <span dir="ltr" className="rounded-md bg-white/10 px-2 py-0.5 text-[12px] font-black text-cyan-200">{Number(values[f.key])}{f.unit ?? ""}</span>
                  </span>
                  <input type="range" aria-label={ar ? f.ar : f.en} value={Number(values[f.key])} min={f.min} max={f.max}
                    onChange={(e) => set(f.key, Number(e.target.value))} className="w-full accent-[#bfff3c]" />
                </label>
              )}
            </div>
          ))}
        </div>
        <div className="sticky bottom-0 mt-6 flex gap-3 bg-[#111827] pb-1 pt-3">
          <button type="button" onClick={onCancel}
            className="h-[48px] flex-1 rounded-xl border border-white/20 text-[15px] font-bold text-white transition hover:bg-white/10">
            {ar ? "إلغاء" : "Cancel"}
          </button>
          <button type="button" onClick={() => onSave(values)}
            className="btn-lime h-[48px] flex-[2] rounded-xl text-[15px] font-black text-black">
            {ar ? "حفظ" : "Save"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function OverlayPage({ token, badge, widget, style, elements }: { token: string; badge?: SocialDesign | null; widget?: WidgetKey | null; style?: string | null; elements?: string[] | null }) {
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
  if (elements && elements.length > 0) {
    const valid = elements.filter((e): e is WidgetKey =>
      ["podium","top3","goldhall","giftcounter","frame","waiting","hearts","goalbar","chatbox","follower","viewers","socialbadge","wheel","lastlike","newfollower","topgift","followerscount","tree","fireworks","heartsfountain","giftbar","topgiftweek","lastgift","likescolumn","coinjar"].includes(e));
    return (
      <div dir="rtl" className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-transparent p-6 font-sans text-white">
        {state ? valid.map((w) => (
          <WidgetPreview
            key={w}
            widget={w}
            lang="ar"
            supporters={supportersFromEvents(state.events)}
            demo={false}
            goal={state.goal}
            displayName={state.displayName}
            accent={ACCENTS[state.overlays.accent]}
            forOverlay
            settings={parseCardSettings(state.overlaySettings?.[`ovset:${w}`])}
          />
        )) : (
          <p className="text-[15px] text-white/70">{query.isLoading ? "…" : "رابط الأوفرلاي غير صالح"}</p>
        )}
      </div>
    );
  }
  if (widget) {
    // Leaderboard board links (&style=board-<key>) render the chosen frame
    // design — including إطار التاج الملكي — transparently for OBS.
    if (widget === "podium" && style?.startsWith("board-") && state) {
      const boardKey = style.slice("board-".length);
      const BOARD_FRAMES: Record<string, string> = { likers: "skull", gifters: "gold", sharers: "neon", mixed: "violet", coins: "ice" };
      const BOARD_ICONS: Record<string, string> = { likers: "♥", gifters: "🎁", sharers: "↗", mixed: "👑", coins: "🪙" };
      const BOARD_COLORS: Record<string, string> = { likers: "#f43f5e", gifters: "#fbbf24", sharers: "#fb923c", mixed: "#fde68a", coins: "#38bdf8" };
      const FRAMES = ["royalcrown", "skull", "gold", "neon", "violet", "rose", "ice", "lime", "cloud"];
      let design = 0;
      let bcfg: { count?: number; orientation?: "horizontal" | "vertical"; design?: number; title?: string; color?: string; size?: number; fontSize?: number; bgOpacity?: number; position?: string; showAvatars?: boolean; showNumbers?: boolean; effectOn?: boolean; effectSpeed?: number; effectPower?: number } = {};
      try {
        const raw = state.sectionSettings?.["sec:boards"];
        const parsed = raw ? JSON.parse(raw) as { cfg?: Record<string, typeof bcfg> } : null;
        bcfg = parsed?.cfg?.[boardKey] ?? {};
        design = bcfg.design ?? 0;
      } catch { design = 0; }
      const base = BOARD_FRAMES[boardKey] ?? "gold";
      const frame = FRAMES[(FRAMES.indexOf(base) + design + FRAMES.length) % FRAMES.length] ?? base;
      const supporters = supportersFromEvents(state.events);
      const names = [0, 1, 2].map((i) => ({ name: supporters[i]?.name ?? "—", points: supporters[i]?.points ?? 0, avatarUrl: supporters[i]?.avatarUrl }));
      const posClass = bcfg.position === "top" ? "items-start pt-10" : bcfg.position === "bottom" ? "items-end pb-10" : "items-center";
      return (
        <div dir="rtl" className={`flex min-h-dvh justify-center bg-transparent p-6 font-sans text-white ${posClass}`}>
          <div className="w-full max-w-[560px] rounded-[24px] px-3 pb-3"
            style={{
              transform: `scale(${(bcfg.size ?? 100) / 100})`,
              background: `rgba(4,10,20,${((100 - (bcfg.bgOpacity ?? 55)) / 100) * 0.55})`,
            }}>
            {bcfg.title?.trim() && <h1 className="pt-3 text-center text-[22px] font-black text-white" style={{ textShadow: "0 2px 14px rgba(0,0,0,.8)" }}>{bcfg.title}</h1>}
            <Podium3 names={bcfg.orientation === "vertical"
                ? Array.from({ length: Math.max(3, Math.min(15, bcfg.count ?? 5)) }, (_, i) => ({ name: supporters[i]?.name ?? "—", points: supporters[i]?.points ?? 0, avatarUrl: supporters[i]?.avatarUrl }))
                : names}
              color={bcfg.color && bcfg.color !== "#fbbf24" ? bcfg.color : (BOARD_COLORS[boardKey] ?? "#fbbf24")} frame={frame} icon={BOARD_ICONS[boardKey] ?? "👑"} ar
              effectOn={bcfg.effectOn ?? true} effectSpeed={bcfg.effectSpeed ?? 1} effectPower={bcfg.effectPower ?? 1}
              showAvatars={bcfg.showAvatars ?? true} showNumbers={bcfg.showNumbers ?? true} fontSize={bcfg.fontSize ?? 15}
              orientation={bcfg.orientation ?? "horizontal"} />
            {bcfg.orientation !== "vertical" && (bcfg.count ?? 5) > 3 && (
              <ol className="mt-3 space-y-1.5" aria-label="باقي المراكز">
                {Array.from({ length: Math.min(15, bcfg.count ?? 5) - 3 }, (_, i) => i + 3).map((idx) => (
                  <li key={idx} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/45 px-3.5 py-2">
                    {(bcfg.showNumbers ?? true) && <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-[12px] font-black text-white">{idx + 1}</span>}
                    <span className="min-w-0 flex-1 truncate font-black text-white" style={{ fontSize: bcfg.fontSize ?? 15 }} dir="auto">{supporters[idx]?.name ?? "—"}</span>
                    <span className="font-black" style={{ color: BOARD_COLORS[boardKey] ?? "#fbbf24", fontSize: bcfg.fontSize ?? 15 }}>
                      {BOARD_ICONS[boardKey] ?? "👑"} {(supporters[idx]?.points ?? 0).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      );
    }
    return (
      <div dir="rtl" className="flex min-h-dvh items-center justify-center bg-transparent p-6 font-sans text-white">
        {state ? (
          <div style={{ transform: `scale(${typeof parseCardSettings(state.overlaySettings?.[`ovset:${widget}`]).size === "number" ? (parseCardSettings(state.overlaySettings?.[`ovset:${widget}`]).size as number) / 100 : 1})` }}>
          <WidgetPreview
            widget={widget}
            lang="ar"
            supporters={supportersFromEvents(state.events)}
            demo={false}
            goal={state.goal}
            displayName={state.displayName}
            accent={ACCENTS[state.overlays.accent]}
            variant={style ?? undefined}
            forOverlay
            settings={parseCardSettings(state.overlaySettings?.[`ovset:${widget}`])}
          />
          </div>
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
