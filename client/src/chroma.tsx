import { useEffect, useRef, useState } from "react";

// Tik Fynum chroma-key video editor: on-device canvas processing, free export.

type RGB = { r: number; g: number; b: number };

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgbToHex(c: RGB): string {
  return "#" + [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}

export function ChromaEditor({ lang }: { lang: "ar" | "en" }) {
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const srcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef(0);
  const demoRef = useRef(false);
  const settingsRef = useRef({ key: { r: 0, g: 200, b: 0 } as RGB, strength: 45, feather: 35, spill: 70, keepInside: false, compare: 50, view: "result", bg: "transparent", eraseRect: false, blackBg: false, playing: false });
  const demoTimeRef = useRef(0);
  const lastTickRef = useRef(0);

  const [fileName, setFileName] = useState("");
  const [meta, setMeta] = useState<{ duration: number; w: number; h: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [keyHex, setKeyHex] = useState("#00c800");
  const [strength, setStrength] = useState(45);
  const [feather, setFeather] = useState(35);
  const [spill, setSpill] = useState(70);
  const [keepInside, setKeepInside] = useState(false);
  const [compare, setCompare] = useState(50);
  const [view, setView] = useState("result");
  const [bg, setBg] = useState("transparent");
  const [zoom, setZoom] = useState(100);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [keepAudio, setKeepAudio] = useState(true);
  const [volume, setVolume] = useState(80);
  const [fadeOut, setFadeOut] = useState(false);
  const [eraseRect, setEraseRect] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [exportInfo, setExportInfo] = useState("");
  const [dragOver, setDragOver] = useState(false);

  settingsRef.current = { key: hexToRgb(keyHex), strength, feather, spill, keepInside, compare, view, bg, eraseRect, blackBg: settingsRef.current.blackBg, playing };

  const drawDemoSource = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
    ctx.fillStyle = "#00c800";
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2 + Math.sin(t * 1.4) * w * 0.18;
    const cy = h / 2 + Math.cos(t * 2.1) * h * 0.14;
    ctx.font = `${Math.round(h * 0.42)}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("👑", cx, cy);
    ctx.font = `${Math.round(h * 0.16)}px serif`;
    ctx.fillText("💗", cx + w * 0.22, cy - h * 0.24 + Math.sin(t * 3) * 8);
    ctx.fillText("⭐", cx - w * 0.22, cy + h * 0.22 + Math.cos(t * 2.6) * 8);
  };

  const processFrame = () => {
    const canvas = canvasRef.current;
    const src = srcCanvasRef.current;
    if (!canvas || !src) return;
    const sctx = src.getContext("2d", { willReadFrequently: true });
    const ctx = canvas.getContext("2d");
    if (!sctx || !ctx) return;
    const w = src.width, h = src.height;
    if (!w || !h) return;
    if (demoRef.current) {
      const now = performance.now();
      if (settingsRef.current.playing && lastTickRef.current) demoTimeRef.current += (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;
      setTime(demoTimeRef.current % 6);
      drawDemoSource(sctx, w, h, demoTimeRef.current);
    } else if (videoRef.current && videoRef.current.readyState >= 2) {
      sctx.drawImage(videoRef.current, 0, 0, w, h);
      setTime(videoRef.current.currentTime);
    } else {
      return;
    }
    const img = sctx.getImageData(0, 0, w, h);
    const orig = new Uint8ClampedArray(img.data);
    const d = img.data;
    const { key, strength: st, feather: fe, spill: sp, keepInside: keep, compare: cmp, view: vw } = settingsRef.current;
    const threshold = 30 + st * 2.2;
    const soft = 10 + fe * 1.6;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i]!, g = d[i + 1]!, b = d[i + 2]!;
      const dist = Math.sqrt((r - key.r) ** 2 + (g - key.g) ** 2 + (b - key.b) ** 2);
      let alpha = 255;
      if (dist < threshold) alpha = 0;
      else if (dist < threshold + soft) alpha = Math.round(((dist - threshold) / soft) * 255);
      if (keep && alpha === 0) {
        // keep strongly saturated interior colors that differ in hue direction
        const maxc = Math.max(r, g, b), minc = Math.min(r, g, b);
        if (maxc - minc > 120 && Math.abs(r - key.r) > 90) alpha = 255;
      }
      if (alpha > 0 && alpha < 255 && sp > 0) {
        // spill cleanup: pull dominant key channel toward the others
        const f = sp / 100;
        if (key.g >= key.r && key.g >= key.b) d[i + 1] = Math.round(g - (g - Math.max(r, b)) * f);
        else if (key.b >= key.r) d[i + 2] = Math.round(b - (b - Math.max(r, g)) * f);
        else d[i] = Math.round(r - (r - Math.max(g, b)) * f);
      }
      if (vw === "mask") {
        d[i] = d[i + 1] = d[i + 2] = alpha;
        d[i + 3] = 255;
      } else {
        d[i + 3] = alpha;
      }
    }
    if (vw === "compare") {
      const splitX = Math.floor((cmp / 100) * w);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < splitX; x++) {
          const i = (y * w + x) * 4;
          d[i] = orig[i]!; d[i + 1] = orig[i + 1]!; d[i + 2] = orig[i + 2]!; d[i + 3] = 255;
        }
      }
    }
    if (settingsRef.current.eraseRect && vw !== "mask") {
      const rx = Math.floor(w * 0.35), ry = Math.floor(h * 0.35), rw = Math.floor(w * 0.3), rh = Math.floor(h * 0.3);
      for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) d[(y * w + x) * 4 + 3] = 0;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.putImageData(img, 0, 0);
    if (settingsRef.current.blackBg) {
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
    }
    if (vw === "compare") {
      ctx.fillStyle = "#bfff3c";
      ctx.fillRect(Math.floor((cmp / 100) * w) - 1, 0, 2, h);
    }
  };

  const loop = () => {
    processFrame();
    rafRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setupCanvas = (w: number, h: number) => {
    const maxW = 854;
    const scale = Math.min(1, maxW / w);
    const cw = Math.max(2, Math.round(w * scale)), ch = Math.max(2, Math.round(h * scale));
    if (srcCanvasRef.current) { srcCanvasRef.current.width = cw; srcCanvasRef.current.height = ch; }
    if (canvasRef.current) { canvasRef.current.width = cw; canvasRef.current.height = ch; }
  };

  const autoDetectKey = () => {
    const src = srcCanvasRef.current;
    const sctx = src?.getContext("2d", { willReadFrequently: true });
    if (!src || !sctx || !src.width) return;
    if (demoRef.current) drawDemoSource(sctx, src.width, src.height, 0);
    else if (videoRef.current && videoRef.current.readyState >= 2) sctx.drawImage(videoRef.current, 0, 0, src.width, src.height);
    const pts = [[4, 4], [src.width - 5, 4], [4, src.height - 5], [src.width - 5, src.height - 5]];
    let r = 0, g = 0, b = 0;
    for (const [x, y] of pts) {
      const p = sctx.getImageData(x!, y!, 1, 1).data;
      r += p[0]!; g += p[1]!; b += p[2]!;
    }
    setKeyHex(rgbToHex({ r: r / 4, g: g / 4, b: b / 4 }));
  };

  const openFile = (file: File) => {
    demoRef.current = false;
    setFileName(file.name);
    setExportUrl(null);
    const url = URL.createObjectURL(file);
    const v = videoRef.current;
    if (!v) return;
    v.src = url;
    v.onloadedmetadata = () => {
      setMeta({ duration: v.duration || 0, w: v.videoWidth, h: v.videoHeight });
      setTrimEnd(Math.round(v.duration || 0));
      setupCanvas(v.videoWidth, v.videoHeight);
      v.currentTime = 0.05;
      setTimeout(autoDetectKey, 250);
    };
  };

  const openDemo = () => {
    demoRef.current = true;
    setFileName(L("فيديو تجريبي — تاج على خلفية خضراء", "Demo video — crown on green screen"));
    setMeta({ duration: 6, w: 854, h: 480 });
    setTrimEnd(6);
    setExportUrl(null);
    setupCanvas(854, 480);
    setPlaying(true);
    setTimeout(autoDetectKey, 100);
  };

  const togglePlay = () => {
    if (demoRef.current) { setPlaying((p) => !p); return; }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { void v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); }
  };

  const pickColor = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const src = srcCanvasRef.current;
    const canvas = canvasRef.current;
    if (!src || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * src.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * src.height);
    const sctx = src.getContext("2d", { willReadFrequently: true });
    if (!sctx) return;
    if (demoRef.current) drawDemoSource(sctx, src.width, src.height, performance.now() / 1000);
    else if (videoRef.current) sctx.drawImage(videoRef.current, 0, 0, src.width, src.height);
    const p = sctx.getImageData(Math.max(0, Math.min(src.width - 1, x)), Math.max(0, Math.min(src.height - 1, y)), 1, 1).data;
    setKeyHex(rgbToHex({ r: p[0]!, g: p[1]!, b: p[2]! }));
  };

  const exportVideo = async (format: "webm" | "mp4") => {
    const canvas = canvasRef.current;
    if (!canvas || exporting) return;
    setExporting(true);
    setExportUrl(null);
    const stream = canvas.captureStream(30);
    if (keepAudio && !demoRef.current && videoRef.current) {
      try {
        const vs = (videoRef.current as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.();
        vs?.getAudioTracks().forEach((t) => stream.addTrack(t));
      } catch { /* video-only export */ }
    }
    const mime = format === "mp4"
      ? (MediaRecorder.isTypeSupported("video/mp4") ? "video/mp4" : "video/webm")
      : (MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm");
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });
    const dur = demoRef.current ? 4 : Math.max(0.5, (trimEnd || meta?.duration || 4) - trimStart);
    if (!demoRef.current && videoRef.current) {
      videoRef.current.currentTime = trimStart;
      videoRef.current.volume = volume / 100;
      await videoRef.current.play().catch(() => undefined);
      setPlaying(true);
    }
    if (format === "mp4") settingsRef.current.blackBg = true;
    rec.start(200);
    if (fadeOut && videoRef.current && !demoRef.current) {
      const fadeTimer = setTimeout(() => {
        const iv = setInterval(() => {
          if (videoRef.current) videoRef.current.volume = Math.max(0, videoRef.current.volume - 0.08);
        }, 80);
        setTimeout(() => clearInterval(iv), 1100);
      }, Math.max(0, dur * 1000 - 1000));
      void fadeTimer;
    }
    await new Promise((r) => setTimeout(r, dur * 1000));
    settingsRef.current.blackBg = false;
    rec.stop();
    await done;
    if (!demoRef.current) videoRef.current?.pause();
    setPlaying(false);
    const blob = new Blob(chunks, { type: mime });
    setExportUrl(URL.createObjectURL(blob));
    setExportInfo(`${mime.includes("mp4") ? "MP4" : "WebM"}${format === "mp4" && !mime.includes("mp4") ? " (MP4 غير مدعوم بهالمتصفح)" : ""} · ${(blob.size / 1024 / 1024).toFixed(2)} MB · ${canvas.width}×${canvas.height} · ${dur.toFixed(1)}s`);
    setExporting(false);
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const bgStyle: React.CSSProperties =
    bg === "black" ? { background: "#000" }
    : bg === "white" ? { background: "#fff" }
    : bg === "portrait" ? { background: "linear-gradient(180deg,#1e1b4b,#7c3aed)" }
    : bg === "landscape" ? { background: "linear-gradient(90deg,#082f49,#0ea5e9)" }
    : { backgroundImage: "repeating-conic-gradient(#2a2a2e 0% 25%, #17171a 0% 50%)", backgroundSize: "22px 22px" };

  const slider = (label: string, value: number, set: (v: number) => void, min = 0, max = 100, unit = "") => (
    <label className="block py-1.5">
      <span className="mb-1.5 flex items-center justify-between text-[14px] font-bold text-white">
        {label}
        <span dir="ltr" className="rounded-md bg-white/10 px-2 py-0.5 text-[12px] font-black text-cyan-200">{value}{unit}</span>
      </span>
      <input type="range" aria-label={label} value={value} min={min} max={max} onChange={(e) => set(Number(e.target.value))} className="w-full accent-[#bfff3c]" />
    </label>
  );
  const chips = (label: string, options: { key: string; label: string }[], value: string, set: (v: string) => void) => (
    <div className="py-1.5">
      <p className="mb-2 text-[14px] font-bold text-white">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => set(o.key)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${value === o.key ? "bg-[#bfff3c] text-black" : "bg-white/10 text-white hover:bg-white/20"}`}>{o.label}</button>
        ))}
      </div>
    </div>
  );
  const toggle = (label: string, on: boolean, set: (v: boolean) => void) => (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-[14px] font-bold text-white">{label}</span>
      <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-[#bfff3c]" : "bg-white/20"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
      </button>
    </div>
  );

  return (
    <div>
      <video ref={videoRef} className="hidden" playsInline loop muted={!keepAudio} />
      <canvas ref={srcCanvasRef} className="hidden" width={854} height={480} />
      {!meta ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) openFile(f); }}
          className={`rounded-[24px] border-2 border-dashed px-6 py-14 text-center transition ${dragOver ? "border-[#bfff3c] bg-[#bfff3c]/10" : "border-white/20 bg-white/[0.03]"}`}
        >
          <p className="text-[52px]" aria-hidden="true">🎬</p>
          <h2 className="mt-2 text-[22px] font-black text-white">{L("إزالة خلفية الفيديو", "Remove video background")}</h2>
          <p className="mx-auto mt-2 max-w-md text-[14.5px] leading-relaxed text-[#b8b8bc]">
            {L("اسحب فيديو بخلفية خضراء أو ملوّنة وحطه هون، والمعالجة كلها على جهازك بدون رفع لخادم.", "Drag a green-screen or colored-background video here — all processing stays on your device, nothing is uploaded.")}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <label className="btn-lime cursor-pointer rounded-xl px-6 py-3 text-[15px] font-black text-black">
              {L("اختيار ملف فيديو", "Choose a video file")}
              <input type="file" accept="video/*" className="hidden" aria-label={L("اختيار ملف فيديو", "Choose a video file")}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); }} />
            </label>
            <button type="button" onClick={openDemo} className="rounded-xl border border-white/25 px-6 py-3 text-[15px] font-bold text-white transition hover:bg-white/10">
              ▶ {L("فيديو تجريبي", "Demo video")}
            </button>
          </div>
          <ol className="mx-auto mt-8 grid max-w-lg gap-2 text-start text-[14px] text-white/85 sm:grid-cols-3">
            {[L("١ · ارفع الفيديو", "1 · Upload"), L("٢ · عدّل الإزالة", "2 · Tune removal"), L("٣ · صدّر شفافاً مجاناً", "3 · Export transparent, free")].map((s) => (
              <li key={s} className="rounded-xl bg-white/[0.05] px-3 py-2.5 text-center font-bold">{s}</li>
            ))}
          </ol>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-black text-white">{fileName}</p>
              <p className="text-[12.5px] text-[#9a9aa0]" dir="ltr">{meta.w}×{meta.h} · {fmt(meta.duration)}</p>
            </div>
            <button type="button" onClick={() => { setMeta(null); setFileName(""); demoRef.current = false; videoRef.current?.pause(); }}
              className="rounded-xl border border-white/25 px-4 py-2.5 text-[13.5px] font-bold text-white hover:bg-white/10">
              {L("ملف آخر", "Another file")}
            </button>
            <button type="button" disabled={exporting} onClick={() => void exportVideo("webm")}
              className="btn-lime rounded-xl px-5 py-2.5 text-[14px] font-black text-black disabled:opacity-50">
              {exporting ? L("عم يصدّر…", "Exporting…") : L("تصدير WebM شفاف", "Export transparent WebM")}
            </button>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
            <section className="glass-card">
              <div className="overflow-hidden rounded-2xl" style={bgStyle}>
                <canvas ref={canvasRef} width={854} height={480} onClick={pickColor}
                  aria-label={L("معاينة إزالة الخلفية — اضغط لاختيار لون الخلفية بالقطّارة", "Background removal preview — click to pick the background color")}
                  className="mx-auto block max-h-[52dvh] w-full cursor-crosshair object-contain transition-transform"
                  style={{ transform: `scale(${zoom / 100})` }} />
              </div>
              {view === "compare" && slider(L("مقارنة قبل / بعد", "Before / after compare"), compare, setCompare)}
              <div className="mt-3 flex items-center gap-3">
                <button type="button" onClick={togglePlay} aria-label={playing ? L("إيقاف", "Pause") : L("تشغيل", "Play")}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#bfff3c] text-[16px] font-black text-black">
                  {playing ? "⏸" : "▶"}
                </button>
                <input type="range" aria-label={L("زمن الفيديو", "Video time")} min={0} max={Math.max(1, meta.duration)} step={0.1} value={time}
                  onChange={(e) => { if (videoRef.current) videoRef.current.currentTime = Number(e.target.value); setTime(Number(e.target.value)); }}
                  className="flex-1 accent-[#bfff3c]" />
                <span className="text-[13px] font-bold text-white/80" dir="ltr">{fmt(time)} / {fmt(meta.duration)}</span>
              </div>
              {chips(L("وضع العرض", "View mode"), [
                { key: "compare", label: L("قبل وبعد", "Before/after") },
                { key: "result", label: L("النتيجة", "Result") },
                { key: "mask", label: L("القناع", "Mask") },
              ], view, setView)}
              {chips(L("خلفية المعاينة", "Preview background"), [
                { key: "transparent", label: L("شفاف", "Transparent") },
                { key: "black", label: L("أسود", "Black") },
                { key: "white", label: L("أبيض", "White") },
                { key: "portrait", label: L("عمودي", "Portrait") },
                { key: "landscape", label: L("أفقي", "Landscape") },
              ], bg, setBg)}
              {slider(L("تكبير المعاينة", "Preview zoom"), zoom, setZoom, 50, 200, "%")}
            </section>

            <section className="glass-card">
              <h3 className="text-[16px] font-black text-white">{L("إعدادات الإزالة", "Removal settings")}</h3>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-[14px] font-bold text-white">{L("لون الخلفية", "Background color")}</span>
                <span className="flex items-center gap-2">
                  <span dir="ltr" className="text-[12px] text-[#94a3b8]">{keyHex}</span>
                  <input type="color" aria-label={L("لون الخلفية", "Background color")} value={keyHex} onChange={(e) => setKeyHex(e.target.value)}
                    className="h-9 w-14 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
                </span>
              </div>
              <div className="mt-1 flex gap-2">
                <button type="button" onClick={autoDetectKey} className="flex-1 rounded-xl bg-white/10 px-3 py-2 text-[13px] font-bold text-white hover:bg-white/20">
                  {L("كشف تلقائي", "Auto-detect")}
                </button>
                <span className="flex-1 rounded-xl bg-white/[0.04] px-3 py-2 text-center text-[12.5px] text-[#9a9aa0]">
                  {L("أو اضغط على المعاينة بالقطّارة", "Or click the preview (eyedropper)")}
                </span>
              </div>
              {slider(L("قوة الإزالة", "Removal strength"), strength, setStrength)}
              {slider(L("نعومة الحواف", "Edge feather"), feather, setFeather)}
              {slider(L("تنظيف لون الأطراف", "Spill cleanup"), spill, setSpill)}
              {toggle(L("إبقاء اللون داخل العنصر", "Keep color inside subject"), keepInside, setKeepInside)}
              {toggle(L("مسح مستطيل", "Rectangle erase"), eraseRect, setEraseRect)}
              <h3 className="mt-4 text-[16px] font-black text-white">{L("الحجم والإطار والقص", "Size, frame & trim")}</h3>
              {slider(L("قص البداية (ثانية)", "Trim start (s)"), trimStart, setTrimStart, 0, Math.max(1, Math.round(meta.duration)))}
              {slider(L("قص النهاية (ثانية)", "Trim end (s)"), trimEnd, setTrimEnd, 0, Math.max(1, Math.round(meta.duration)))}
              <h3 className="mt-4 text-[16px] font-black text-white">{L("الصوت", "Audio")}</h3>
              {toggle(L("إبقاء الصوت", "Keep audio"), keepAudio, setKeepAudio)}
              {slider(L("مستوى الصوت", "Volume"), volume, setVolume, 0, 100, "%")}
              {toggle(L("خفض الصوت بالنهاية", "Fade out at end"), fadeOut, setFadeOut)}
              <h3 className="mt-4 text-[16px] font-black text-white">{L("التصدير المجاني", "Free export")}</h3>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" disabled={exporting} onClick={() => void exportVideo("webm")}
                  className="btn-lime rounded-xl px-3 py-3 text-[13.5px] font-black text-black disabled:opacity-50">
                  {exporting ? L("عم يصدّر…", "Exporting…") : "WebM " + L("شفاف", "transparent")}
                </button>
                <button type="button" disabled={exporting} onClick={() => void exportVideo("mp4")}
                  className="rounded-xl border border-white/25 px-3 py-3 text-[13.5px] font-bold text-white hover:bg-white/10 disabled:opacity-50">
                  MP4
                </button>
              </div>
              {exportUrl && (
                <div className="mt-3 rounded-xl bg-emerald-400/10 px-4 py-3">
                  <p className="text-[13px] font-bold text-emerald-200" dir="ltr">{exportInfo}</p>
                  <a href={exportUrl} download="tik-fynum-transparent.webm"
                    className="mt-2 inline-block rounded-lg bg-emerald-400 px-4 py-2 text-[13.5px] font-black text-black">
                    ⬇ {L("تنزيل الملف", "Download file")}
                  </a>
                </div>
              )}
              <p className="mt-3 text-[12.5px] leading-relaxed text-[#9a9aa0]">
                {L("المعالجة والتصدير على جهازك بالكامل، بدون رفع وبدون اشتراك.", "Processing and export happen fully on your device — no upload, no subscription.")}
              </p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
