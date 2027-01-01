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


// Minimal GIF89a encoder (3-3-2 palette + LZW) for free on-device export.
function encodeGif(frames: ImageData[], delayCs: number): Blob {
  const w = frames[0]!.width, h = frames[0]!.height;
  const bytes: number[] = [];
  const push = (...b: number[]) => { for (const x of b) bytes.push(x & 255); };
  const pushStr = (s: string) => { for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i)); };
  pushStr("GIF89a");
  push(w & 255, w >> 8, h & 255, h >> 8, 0xf7, 0, 0); // GCT 256 colors
  for (let i = 0; i < 256; i++) {
    const r = ((i >> 5) & 7) * 36, g = ((i >> 2) & 7) * 36, b = (i & 3) * 85;
    push(Math.min(255, r), Math.min(255, g), b);
  }
  // NETSCAPE2.0 loop
  push(0x21, 0xff, 11); pushStr("NETSCAPE2.0"); push(3, 1, 0, 0, 0);
  for (const frame of frames) {
    const d = frame.data;
    const indices = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      indices[p] = ((d[i]! >> 5) << 5) | ((d[i + 1]! >> 5) << 2) | (d[i + 2]! >> 6);
    }
    push(0x21, 0xf9, 4, 0, delayCs & 255, delayCs >> 8, 0, 0); // GCE
    push(0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0); // image descriptor
    push(8); // LZW min code size
    // LZW encode
    const out: number[] = [];
    let cur = 0, curBits = 0;
    let codeSize = 9;
    let dict = new Map<string, number>();
    let nextCode = 258;
    const resetDict = () => { dict = new Map(); nextCode = 258; codeSize = 9; };
    const emit = (code: number) => {
      cur |= code << curBits;
      curBits += codeSize;
      while (curBits >= 8) { out.push(cur & 255); cur >>= 8; curBits -= 8; }
    };
    resetDict();
    emit(256); // clear
    let prefix = String(indices[0]);
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i]!;
      const joined = prefix + "," + k;
      if (dict.has(joined)) { prefix = joined; continue; }
      emit(prefix.includes(",") ? dict.get(prefix)! : Number(prefix));
      if (nextCode < 4096) {
        dict.set(joined, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        emit(256);
        resetDict();
      }
      prefix = String(k);
    }
    emit(prefix.includes(",") ? dict.get(prefix)! : Number(prefix));
    emit(257); // EOI
    if (curBits > 0) out.push(cur & 255);
    for (let i = 0; i < out.length; i += 255) {
      const chunk = out.slice(i, i + 255);
      push(chunk.length, ...chunk);
    }
    push(0);
  }
  push(0x3b);
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

export function ChromaEditor({ lang }: { lang: "ar" | "en" }) {
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const srcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const procCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef(0);
  const demoRef = useRef(false);
  const settingsRef = useRef({
    key: { r: 0, g: 200, b: 0 } as RGB, strength: 45, feather: 35, spill: 70, keepInside: false,
    compare: 50, view: "result", bg: "transparent", eraseRect: false, exportBgColor: null as string | null, playing: false,
    rotation: 0, outW: 100, outH: 100, posX: 0, posY: 0,
    cropT: 0, cropB: 0, cropL: 0, cropR: 0,
    saturation: 100, contrast: 100, brightness: 100, sharpness: 0, blur: 0,
    grayscale: 0, invert: 0, sepia: 0, opacity: 100, blend: "source-over",
    text: "", textFont: "plex", textSize: 42, textColor: "#ffffff", textAlign: "center", textShadow: true,
  });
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
  const [landingCompare, setLandingCompare] = useState(50);
  const [rotation, setRotation] = useState(0);
  const [outW, setOutW] = useState(100);
  const [outH, setOutH] = useState(100);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [cropT, setCropT] = useState(0);
  const [cropB, setCropB] = useState(0);
  const [cropL, setCropL] = useState(0);
  const [cropR, setCropR] = useState(0);
  const [saturation, setSaturation] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [sharpness, setSharpness] = useState(0);
  const [blur, setBlur] = useState(0);
  const [grayscale, setGrayscale] = useState(0);
  const [invert, setInvert] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [opacity, setOpacity] = useState(100);
  const [blend, setBlend] = useState("source-over");
  const [overlayText, setOverlayText] = useState("");
  const [textFont, setTextFont] = useState("plex");
  const [textSize, setTextSize] = useState(42);
  const [textColor, setTextColor] = useState("#ffffff");
  const [textAlign, setTextAlign] = useState("center");
  const [textShadow, setTextShadow] = useState(true);
  const [exportBg, setExportBg] = useState("transparent");
  const [exportBgCustom, setExportBgCustom] = useState("#101828");
  const [quality, setQuality] = useState("high");
  const [recentWorks, setRecentWorks] = useState<{ name: string; at: number; info: string }[]>(() => {
    try { return JSON.parse(localStorage.getItem("tik-fynum-editor-works") ?? "[]") as { name: string; at: number; info: string }[]; }
    catch { return []; }
  });
  const rememberWork = (name: string, info: string) => {
    setRecentWorks((prev) => {
      const next = [{ name, at: Date.now(), info }, ...prev].slice(0, 8);
      try { localStorage.setItem("tik-fynum-editor-works", JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });
  };

  settingsRef.current = {
    key: hexToRgb(keyHex), strength, feather, spill, keepInside, compare, view, bg, eraseRect,
    exportBgColor: settingsRef.current.exportBgColor, playing,
    rotation, outW, outH, posX, posY, cropT, cropB, cropL, cropR,
    saturation, contrast, brightness, sharpness, blur, grayscale, invert, sepia, opacity, blend,
    text: overlayText, textFont, textSize, textColor, textAlign, textShadow,
  };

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
    const st2 = settingsRef.current;
    if (st2.sharpness > 0 && vw === "result") {
      const srcData = new Uint8ClampedArray(img.data);
      const k = st2.sharpness / 100;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) {
            const center = srcData[i + c]!;
            const neighbors = srcData[i - 4 + c]! + srcData[i + 4 + c]! + srcData[i - w * 4 + c]! + srcData[i + w * 4 + c]!;
            d[i + c] = Math.max(0, Math.min(255, center + (center * 4 - neighbors) * k * 0.5));
          }
        }
      }
    }
    if (!procCanvasRef.current) procCanvasRef.current = document.createElement("canvas");
    const proc = procCanvasRef.current;
    if (proc.width !== w || proc.height !== h) { proc.width = w; proc.height = h; }
    proc.getContext("2d")?.putImageData(img, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (st2.exportBgColor) {
      ctx.fillStyle = st2.exportBgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (vw !== "result") {
      ctx.drawImage(proc, 0, 0);
    } else {
      const sx = Math.floor((st2.cropL / 100) * w);
      const sy = Math.floor((st2.cropT / 100) * h);
      const sw = Math.max(2, w - sx - Math.floor((st2.cropR / 100) * w));
      const sh = Math.max(2, h - sy - Math.floor((st2.cropB / 100) * h));
      const dw = (canvas.width * st2.outW) / 100;
      const dh = (canvas.height * st2.outH) / 100;
      ctx.save();
      ctx.translate(canvas.width / 2 + (st2.posX / 100) * canvas.width, canvas.height / 2 + (st2.posY / 100) * canvas.height);
      ctx.rotate((st2.rotation * Math.PI) / 180);
      ctx.globalAlpha = st2.opacity / 100;
      ctx.globalCompositeOperation = st2.blend as GlobalCompositeOperation;
      ctx.filter = `brightness(${st2.brightness}%) contrast(${st2.contrast}%) saturate(${st2.saturation}%) grayscale(${st2.grayscale}%) sepia(${st2.sepia}%) invert(${st2.invert}%) blur(${st2.blur}px)`;
      ctx.drawImage(proc, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      if (st2.text.trim()) {
        ctx.save();
        const fontFamily = st2.textFont === "serif" ? "Georgia, serif" : st2.textFont === "mono" ? "ui-monospace, monospace" : "'IBM Plex Sans Arabic', sans-serif";
        ctx.font = `900 ${st2.textSize}px ${fontFamily}`;
        ctx.textAlign = st2.textAlign as CanvasTextAlign;
        ctx.textBaseline = "bottom";
        if (st2.textShadow) { ctx.shadowColor = "rgba(0,0,0,.75)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; }
        ctx.fillStyle = st2.textColor;
        const tx = st2.textAlign === "left" ? 24 : st2.textAlign === "right" ? canvas.width - 24 : canvas.width / 2;
        ctx.fillText(st2.text, tx, canvas.height - 24, canvas.width - 48);
        ctx.restore();
      }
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

  const exportVideo = async (format: "webm" | "webm-normal" | "mp4" | "gif") => {
    const canvas = canvasRef.current;
    if (!canvas || exporting) return;
    setExporting(true);
    setExportUrl(null);
    const dur = demoRef.current ? 4 : Math.max(0.5, (trimEnd || meta?.duration || 4) - trimStart);
    const bgColor = format === "webm" ? null
      : exportBg === "transparent" ? (format === "mp4" ? "#000000" : null)
      : exportBg === "black" ? "#000000"
      : exportBg === "white" ? "#ffffff"
      : exportBgCustom;
    settingsRef.current.exportBgColor = bgColor;
    if (!demoRef.current && videoRef.current) {
      videoRef.current.currentTime = trimStart;
      videoRef.current.volume = volume / 100;
      await videoRef.current.play().catch(() => undefined);
      setPlaying(true);
    }
    if (format === "gif") {
      const gw = 320;
      const gh = Math.max(2, Math.round((canvas.height / canvas.width) * gw));
      const grab = document.createElement("canvas");
      grab.width = gw; grab.height = gh;
      const gctx = grab.getContext("2d", { willReadFrequently: true });
      const frames: ImageData[] = [];
      const fps = quality === "low" ? 6 : quality === "medium" ? 8 : 10;
      const total = Math.min(120, Math.max(2, Math.round(dur * fps)));
      for (let i = 0; i < total; i++) {
        await new Promise((r) => setTimeout(r, 1000 / fps));
        if (gctx) {
          if (!bgColor) { gctx.fillStyle = "#000000"; gctx.fillRect(0, 0, gw, gh); }
          gctx.drawImage(canvas, 0, 0, gw, gh);
          frames.push(gctx.getImageData(0, 0, gw, gh));
        }
      }
      settingsRef.current.exportBgColor = null;
      if (!demoRef.current) videoRef.current?.pause();
      setPlaying(false);
      const blob = encodeGif(frames, Math.round(100 / fps));
      setExportUrl(URL.createObjectURL(blob));
      const info = `GIF · ${(blob.size / 1024 / 1024).toFixed(2)} MB · ${gw}×${gh} · ${frames.length} ${L("إطار", "frames")}`;
      setExportInfo(info);
      rememberWork(fileName || "Tik Fynum", info);
      setExporting(false);
      return;
    }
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
    const bitrate = quality === "low" ? 2_500_000 : quality === "medium" ? 5_000_000 : 10_000_000;
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });
    rec.start(200);
    if (fadeOut && videoRef.current && !demoRef.current) {
      setTimeout(() => {
        const iv = setInterval(() => {
          if (videoRef.current) videoRef.current.volume = Math.max(0, videoRef.current.volume - 0.08);
        }, 80);
        setTimeout(() => clearInterval(iv), 1100);
      }, Math.max(0, dur * 1000 - 1000));
    }
    await new Promise((r) => setTimeout(r, dur * 1000));
    settingsRef.current.exportBgColor = null;
    rec.stop();
    await done;
    if (!demoRef.current) videoRef.current?.pause();
    setPlaying(false);
    const blob = new Blob(chunks, { type: mime });
    setExportUrl(URL.createObjectURL(blob));
    const info = `${mime.includes("mp4") ? "MP4" : "WebM"}${format === "mp4" && !mime.includes("mp4") ? " (MP4 غير مدعوم بهالمتصفح)" : ""} · ${(blob.size / 1024 / 1024).toFixed(2)} MB · ${canvas.width}×${canvas.height} · ${dur.toFixed(1)}s`;
    setExportInfo(info);
    rememberWork(fileName || "Tik Fynum", info);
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
          <svg viewBox="0 0 24 24" className="mx-auto h-14 w-14 text-cyan-300" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4m0 0 4.5 4.5M12 4 7.5 8.5" /><path d="M4 16v3a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-3" /></svg>
          <h2 className="mt-3 text-[24px] font-black text-white">{L("اسحب الملف إلى هنا", "Drag the file here")}</h2>
          <p className="mx-auto mt-2 max-w-md text-[14.5px] leading-relaxed text-[#b8b8bc]">
            {L("فيديو بخلفية خضراء أو ملوّنة، ونشيل الخلفية ونصدّره شفافاً لبثك — والمعالجة كلها على جهازك بدون رفع لخادم.", "A green-screen or colored-background video — we remove the background and export it transparent for your stream, all on your device.")}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <label className="cursor-pointer rounded-xl bg-cyan-400 px-7 py-3 text-[15px] font-black text-black transition hover:brightness-110">
              {L("اختر ملفاً", "Choose a file")}
              <input type="file" accept="video/*" className="hidden" aria-label={L("اختر ملفاً", "Choose a file")}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); }} />
            </label>
            <button type="button" onClick={openDemo} className="rounded-xl border border-white/25 px-6 py-3 text-[15px] font-bold text-white transition hover:bg-white/10">
              ▶ {L("جرّب بفيديو تجريبي", "Try a demo video")}
            </button>
          </div>
          <div className="mx-auto mt-6 flex max-w-lg flex-wrap items-center justify-center gap-1.5" dir="ltr">
            <span className="text-[12px] font-bold text-[#9a9aa0]">{L("فيديو:", "Video:")}</span>
            {["MP4", "MOV", "ProRes", "WEBM", "MKV", "GIF"].map((f) => <span key={f} className="rounded-md bg-white/[0.07] px-2 py-0.5 text-[11.5px] font-black text-white/85">{f}</span>)}
            <span className="ms-2 text-[12px] font-bold text-[#9a9aa0]">{L("صورة أو لوغو:", "Image or logo:")}</span>
            {["PNG", "JPG", "WEBP", "AVIF"].map((f) => <span key={f} className="rounded-md bg-white/[0.07] px-2 py-0.5 text-[11.5px] font-black text-white/85">{f}</span>)}
          </div>
          <p className="mt-3 text-[12.5px] font-semibold text-[#9a9aa0]">{L("الفيديو حتى دقيقتين وبدقة 4K — والتصدير الشفاف مجاني بالكامل.", "Video up to two minutes at 4K — transparent export is fully free.")}</p>
          <div className="relative mx-auto mt-8 max-w-lg select-none overflow-hidden rounded-2xl border border-white/12" aria-label={L("مقارنة قبل وبعد", "Before and after compare")}>
            <div className="flex h-[190px] items-center justify-center bg-[linear-gradient(135deg,#16a34a,#15803d)]">
              <svg viewBox="0 0 24 24" className="h-24 w-24 text-amber-300 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]" fill="currentColor" aria-hidden="true"><path d="M3 18h18M4 16 2.8 7.5 8 11l4-6.5L16 11l5.2-3.5L20 16H4Z" /></svg>
            </div>
            <div className="absolute inset-0 flex h-[190px] items-center justify-center [background:repeating-conic-gradient(#1f2937_0%_25%,#111827_0%_50%)_0_0/22px_22px]" style={{ clipPath: `inset(0 ${100 - landingCompare}% 0 0)` }}>
              <svg viewBox="0 0 24 24" className="h-24 w-24 text-amber-300 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]" fill="currentColor" aria-hidden="true"><path d="M3 18h18M4 16 2.8 7.5 8 11l4-6.5L16 11l5.2-3.5L20 16H4Z" /></svg>
            </div>
            <span className="absolute start-3 top-3 rounded-md bg-black/65 px-2.5 py-1 text-[11.5px] font-black text-white">{L("قبل", "Before")}</span>
            <span className="absolute end-3 top-3 rounded-md bg-black/65 px-2.5 py-1 text-[11.5px] font-black text-white">{L("بعد", "After")}</span>
            <span className="absolute top-0 h-full w-[3px] bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]" style={{ insetInlineStart: `${landingCompare}%` }} aria-hidden="true" />
          </div>
          <input type="range" min={0} max={100} value={landingCompare} onChange={(e) => setLandingCompare(Number(e.target.value))}
            aria-label={L("مقبض مقارنة قبل وبعد", "Before after compare handle")} className="mx-auto mt-3 block w-full max-w-lg accent-cyan-300" />
          <div className="mx-auto mt-6 grid max-w-lg gap-2.5 text-start sm:grid-cols-3">
            {[
              { t: L("شفافية حقيقية", "Real transparency"), d: L("قناة ألفا نظيفة للبث بدون مربع أسود.", "Clean alpha channel for your stream, no black box.") },
              { t: L("أي خلفية تقريباً", "Almost any background"), d: L("أخضر أو أي لون تختاره بالقطّارة.", "Green or any color you pick with the eyedropper.") },
              { t: L("ملفك لا يغادر جهازك", "Your file stays on device"), d: L("المعالجة والتصدير محلياً، بدون رفع.", "Processing and export are local, no upload.") },
            ].map((f) => (
              <div key={f.t} className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5">
                <p className="text-[14px] font-black text-white">{f.t}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#9a9aa0]">{f.d}</p>
              </div>
            ))}
          </div>
          <ol className="mx-auto mt-8 grid max-w-lg gap-2 text-start text-[14px] text-white/85 sm:grid-cols-3">
            {[L("١ · ارفع الفيديو", "1 · Upload"), L("٢ · عدّل الإزالة", "2 · Tune removal"), L("٣ · صدّر شفافاً مجاناً", "3 · Export transparent, free")].map((s) => (
              <li key={s} className="rounded-xl bg-white/[0.05] px-3 py-2.5 text-center font-bold">{s}</li>
            ))}
          </ol>
          {recentWorks.length > 0 && (
            <div className="mx-auto mt-8 max-w-lg text-start">
              <h3 className="text-[15px] font-black text-white">{L("آخر أعمالك", "Your recent works")}</h3>
              <ul className="mt-2 space-y-1.5">
                {recentWorks.map((w, i) => (
                  <li key={`${w.at}-${i}`} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.05] px-3.5 py-2.5">
                    <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-white">{w.name}</span>
                    <span className="shrink-0 text-[12px] text-[#9a9aa0]" dir="ltr">{w.info}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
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
              <details open>
              <summary className="cursor-pointer text-[16px] font-black text-white">{L("إعدادات بسيطة — الإزالة", "Simple settings — removal")}</summary>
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
              </details>
              <details className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
              <summary className="cursor-pointer py-1.5 text-[15px] font-black text-white">{L("إعدادات متقدمة", "Advanced settings")}</summary>
              <h3 className="mt-2 text-[14.5px] font-black text-cyan-200">{L("الدوران والأبعاد والموضع", "Rotation, dimensions & position")}</h3>
              {slider(L("الدوران", "Rotation"), rotation, setRotation, -180, 180, "°")}
              {slider(L("العرض", "Width"), outW, setOutW, 20, 200, "%")}
              {slider(L("الارتفاع", "Height"), outH, setOutH, 20, 200, "%")}
              {slider(L("الموضع الأفقي", "Horizontal position"), posX, setPosX, -50, 50, "%")}
              {slider(L("الموضع العمودي", "Vertical position"), posY, setPosY, -50, 50, "%")}
              <h3 className="mt-3 text-[14.5px] font-black text-cyan-200">{L("القص من الحواف", "Edge crop")}</h3>
              {slider(L("قص من الأعلى", "Crop top"), cropT, setCropT, 0, 45, "%")}
              {slider(L("قص من الأسفل", "Crop bottom"), cropB, setCropB, 0, 45, "%")}
              {slider(L("قص من اليسار", "Crop left"), cropL, setCropL, 0, 45, "%")}
              {slider(L("قص من اليمين", "Crop right"), cropR, setCropR, 0, 45, "%")}
              <h3 className="mt-3 text-[14.5px] font-black text-cyan-200">{L("الفلاتر", "Filters")}</h3>
              {slider(L("التشبع", "Saturation"), saturation, setSaturation, 0, 300, "%")}
              {slider(L("التباين", "Contrast"), contrast, setContrast, 0, 300, "%")}
              {slider(L("السطوع", "Brightness"), brightness, setBrightness, 0, 300, "%")}
              {slider(L("الحدة", "Sharpness"), sharpness, setSharpness, 0, 100, "%")}
              {slider(L("الضبابية", "Blur"), blur, setBlur, 0, 20, "px")}
              {slider(L("الرمادي", "Grayscale"), grayscale, setGrayscale, 0, 100, "%")}
              {slider(L("العكس", "Invert"), invert, setInvert, 0, 100, "%")}
              {slider(L("سيبيا", "Sepia"), sepia, setSepia, 0, 100, "%")}
              {slider(L("العتامة", "Opacity"), opacity, setOpacity, 0, 100, "%")}
              {chips(L("وضع المزج", "Blend mode"), [
                { key: "source-over", label: L("عادي", "Normal") },
                { key: "multiply", label: L("ضرب", "Multiply") },
                { key: "screen", label: L("شاشة", "Screen") },
                { key: "overlay", label: L("تراكب", "Overlay") },
                { key: "darken", label: L("تغميق", "Darken") },
                { key: "lighten", label: L("تفتيح", "Lighten") },
                { key: "difference", label: L("فرق", "Difference") },
              ], blend, setBlend)}
              <h3 className="mt-3 text-[14.5px] font-black text-cyan-200">{L("نص فوق الفيديو", "Text over video")}</h3>
              <label className="block py-1.5">
                <span className="mb-1.5 block text-[14px] font-bold text-white">{L("النص", "Text")}</span>
                <input aria-label={L("نص فوق الفيديو", "Text over video")} value={overlayText} maxLength={120}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder={L("شكراً للداعمين!", "Thanks supporters!")}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-[14px] text-white" />
              </label>
              {chips(L("الخط", "Font"), [
                { key: "plex", label: L("عربي عصري", "Modern Arabic") },
                { key: "serif", label: L("كلاسيك", "Classic") },
                { key: "mono", label: L("أحادي", "Mono") },
              ], textFont, setTextFont)}
              {slider(L("حجم النص", "Text size"), textSize, setTextSize, 16, 120, "px")}
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-[14px] font-bold text-white">{L("لون النص", "Text color")}</span>
                <span className="flex items-center gap-2">
                  <span dir="ltr" className="text-[12px] text-[#94a3b8]">{textColor}</span>
                  <input type="color" aria-label={L("لون النص", "Text color")} value={textColor} onChange={(e) => setTextColor(e.target.value)}
                    className="h-9 w-14 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
                </span>
              </div>
              {chips(L("المحاذاة", "Alignment"), [
                { key: "right", label: L("يمين", "Right") },
                { key: "center", label: L("وسط", "Center") },
                { key: "left", label: L("يسار", "Left") },
              ], textAlign, setTextAlign)}
              {toggle(L("ظل النص", "Text shadow"), textShadow, setTextShadow)}
              </details>
              <h3 className="mt-4 text-[16px] font-black text-white">{L("الحجم والإطار والقص", "Size, frame & trim")}</h3>
              {slider(L("قص البداية (ثانية)", "Trim start (s)"), trimStart, setTrimStart, 0, Math.max(1, Math.round(meta.duration)))}
              {slider(L("قص النهاية (ثانية)", "Trim end (s)"), trimEnd, setTrimEnd, 0, Math.max(1, Math.round(meta.duration)))}
              <h3 className="mt-4 text-[16px] font-black text-white">{L("الصوت", "Audio")}</h3>
              {toggle(L("إبقاء الصوت", "Keep audio"), keepAudio, setKeepAudio)}
              {slider(L("مستوى الصوت", "Volume"), volume, setVolume, 0, 100, "%")}
              {toggle(L("خفض الصوت بالنهاية", "Fade out at end"), fadeOut, setFadeOut)}
              <h3 className="mt-4 text-[16px] font-black text-white">{L("التصدير المجاني", "Free export")}</h3>
              {chips(L("خلفية التصدير", "Export background"), [
                { key: "transparent", label: L("شفاف", "Transparent") },
                { key: "black", label: L("أسود", "Black") },
                { key: "white", label: L("أبيض", "White") },
                { key: "custom", label: L("لون مخصص", "Custom color") },
              ], exportBg, setExportBg)}
              {exportBg === "custom" && (
                <div className="flex items-center justify-between gap-3 py-1.5">
                  <span className="text-[14px] font-bold text-white">{L("لون الخلفية", "Background color")}</span>
                  <input type="color" aria-label={L("لون خلفية التصدير", "Export background color")} value={exportBgCustom}
                    onChange={(e) => setExportBgCustom(e.target.value)}
                    className="h-9 w-14 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
                </div>
              )}
              {chips(L("جودة التصدير", "Export quality"), [
                { key: "low", label: L("خفيفة", "Low") },
                { key: "medium", label: L("متوسطة", "Medium") },
                { key: "high", label: L("عالية", "High") },
              ], quality, setQuality)}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" disabled={exporting} onClick={() => void exportVideo("webm")}
                  className="btn-lime rounded-xl px-3 py-3 text-[13.5px] font-black text-black disabled:opacity-50">
                  {exporting ? L("عم يصدّر…", "Exporting…") : "WebM " + L("شفاف", "transparent")}
                </button>
                <button type="button" disabled={exporting} onClick={() => void exportVideo("webm-normal")}
                  className="rounded-xl border border-white/25 px-3 py-3 text-[13.5px] font-bold text-white hover:bg-white/10 disabled:opacity-50">
                  WebM {L("عادي", "normal")}
                </button>
                <button type="button" disabled={exporting} onClick={() => void exportVideo("mp4")}
                  className="rounded-xl border border-white/25 px-3 py-3 text-[13.5px] font-bold text-white hover:bg-white/10 disabled:opacity-50">
                  MP4
                </button>
                <button type="button" disabled={exporting} onClick={() => void exportVideo("gif")}
                  className="rounded-xl border border-white/25 px-3 py-3 text-[13.5px] font-bold text-white hover:bg-white/10 disabled:opacity-50">
                  GIF
                </button>
              </div>
              {exportUrl && (
                <div className="mt-3 rounded-xl bg-emerald-400/10 px-4 py-3">
                  <p className="text-[13px] font-bold text-emerald-200" dir="ltr">{exportInfo}</p>
                  <a href={exportUrl} download={exportInfo.startsWith("GIF") ? "tik-fynum.gif" : exportInfo.startsWith("MP4") ? "tik-fynum.mp4" : "tik-fynum-transparent.webm"}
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
