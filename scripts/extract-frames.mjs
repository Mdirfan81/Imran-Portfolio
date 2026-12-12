#!/usr/bin/env node
/**
 * Turns the background film (MP4) into the two WebP frame sets the scroll
 * film plays (PDF §6 / §7 "From clips to web frames").
 *
 *   public/frames/d/0001.webp …   desktop, 16:9, every `--dstep` source frame
 *   public/frames/m/0001.webp …   mobile, 9:16 crop centred on the building
 *   public/frames/manifest.json   counts, sizes and timing the player reads
 *
 * Zero dependencies. Decodes with ffmpeg if it is on PATH; otherwise drives a
 * local headless Chrome / Edge, which already ships an H.264 decoder.
 *
 *   node scripts/extract-frames.mjs [--src film.mp4] [--dstep 2] [--mstep 3]
 *        [--dwidth 1920] [--mheight 1280] [--mcenter 0.72] [--dq 0.8] [--mq 0.72]
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
}

const cfg = {
  src: path.resolve(ROOT, arg("src", "src/asserts/film_preview_720p.mp4")),
  out: path.resolve(ROOT, arg("out", "public/frames")),
  dStep: Number(arg("dstep", 2)),
  mStep: Number(arg("mstep", 3)),
  dWidth: Number(arg("dwidth", 1920)),
  mHeight: Number(arg("mheight", 1280)),
  mCenter: Number(arg("mcenter", 0.72)),
  /**
   * Mobile crop centre over time, [seconds, 0–1 of width]. The building sits
   * in the right third for most of the film but near the middle during the
   * VR fly-through and the construction shots, so the crop pans with it.
   * Only used by the browser path; ffmpeg uses the fixed --mcenter.
   */
  mKeys: JSON.parse(
    arg(
      "mkeys",
      "[[0,0.68],[8.5,0.7],[11,0.73],[13.6,0.73],[14.2,0.5],[17.2,0.5],[17.8,0.73],[19,0.7],[19.6,0.58],[20.5,0.5],[23.5,0.5],[24.5,0.72],[28,0.72]]",
    ),
  ),
  dQuality: Number(arg("dq", 0.8)),
  mQuality: Number(arg("mq", 0.72)),
};

/* ── Read duration + frame rate straight from the MP4 boxes ─────────────── */
function probeMp4(file) {
  const buf = fs.readFileSync(file);
  const kids = (start, end) => {
    const list = [];
    let off = start;
    while (off + 8 <= end) {
      let size = buf.readUInt32BE(off);
      const type = buf.toString("latin1", off + 4, off + 8);
      let header = 8;
      if (size === 1) {
        size = Number(buf.readBigUInt64BE(off + 8));
        header = 16;
      } else if (size === 0) size = end - off;
      list.push({ type, body: off + header, end: off + size });
      off += size;
    }
    return list;
  };
  const find = (start, end, p) =>
    kids(start, end)
      .filter((b) => b.type === p[0])
      .flatMap((b) => (p.length === 1 ? [b] : find(b.body, b.end, p.slice(1))));

  for (const trak of find(0, buf.length, ["moov", "trak"])) {
    const hdlr = find(trak.body, trak.end, ["mdia", "hdlr"])[0];
    if (buf.toString("latin1", hdlr.body + 8, hdlr.body + 12) !== "vide") continue;
    const mdhd = find(trak.body, trak.end, ["mdia", "mdhd"])[0];
    const v1 = buf[mdhd.body] === 1;
    const timescale = buf.readUInt32BE(mdhd.body + (v1 ? 20 : 12));
    const duration = v1
      ? Number(buf.readBigUInt64BE(mdhd.body + 24))
      : buf.readUInt32BE(mdhd.body + 16);
    const stsz = find(trak.body, trak.end, ["mdia", "minf", "stbl", "stsz"])[0];
    const samples = buf.readUInt32BE(stsz.body + 8);
    const seconds = duration / timescale;
    return { seconds, samples, fps: Math.round((samples / seconds) * 100) / 100 };
  }
  throw new Error("No video track found in " + file);
}

const probe = probeMp4(cfg.src);
console.log(
  `film: ${probe.seconds.toFixed(2)} s, ${probe.samples} frames @ ${probe.fps} fps`,
);

for (const set of ["d", "m"]) {
  fs.rmSync(path.join(cfg.out, set), { recursive: true, force: true });
  fs.mkdirSync(path.join(cfg.out, set), { recursive: true });
}

function writeManifest(result) {
  const manifest = {
    source: path.basename(cfg.src),
    fps: probe.fps,
    duration: probe.seconds,
    sourceFrames: probe.samples,
    desktop: { dir: "/frames/d", step: cfg.dStep, ...result.desktop },
    mobile: { dir: "/frames/m", step: cfg.mStep, ...result.mobile },
    generated: new Date().toISOString(),
  };
  fs.writeFileSync(
    path.join(cfg.out, "manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  console.log(
    `wrote ${manifest.desktop.count} desktop + ${manifest.mobile.count} mobile frames → ${path.relative(ROOT, cfg.out)}`,
  );
}

/* ── Path A: ffmpeg on PATH ─────────────────────────────────────────────── */
const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;

if (hasFfmpeg) {
  const run = (args) => {
    const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", ...args], {
      stdio: "inherit",
    });
    if (r.status !== 0) throw new Error("ffmpeg failed");
  };
  run([
    "-i", cfg.src,
    "-vf", `select='not(mod(n\\,${cfg.dStep}))',scale='min(${cfg.dWidth},iw)':-2`,
    "-vsync", "vfr", "-c:v", "libwebp", "-quality", String(Math.round(cfg.dQuality * 100)),
    path.join(cfg.out, "d", "%04d.webp"),
  ]);
  run([
    "-i", cfg.src,
    "-vf",
    `select='not(mod(n\\,${cfg.mStep}))',crop=ih*9/16:ih:max(0\\,min(iw-ih*9/16\\,iw*${cfg.mCenter}-ih*9/32)):0,scale=-2:'min(${cfg.mHeight},ih)'`,
    "-vsync", "vfr", "-c:v", "libwebp", "-quality", String(Math.round(cfg.mQuality * 100)),
    path.join(cfg.out, "m", "%04d.webp"),
  ]);
  const count = (s) => fs.readdirSync(path.join(cfg.out, s)).length;
  writeManifest({ desktop: { count: count("d") }, mobile: { count: count("m") } });
  process.exit(0);
}

/* ── Path B: headless Chrome / Edge ─────────────────────────────────────── */
const BROWSERS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const browser = BROWSERS.find((p) => fs.existsSync(p));
if (!browser) {
  console.error("Neither ffmpeg nor Chrome/Edge found. Install ffmpeg or set CHROME_PATH.");
  process.exit(1);
}

const PAGE = `<!doctype html><meta charset="utf-8"><body><script type="module">
const cfg = ${JSON.stringify({ ...cfg, fps: probe.fps, frames: probe.samples })};
const post = (url, body) => fetch(url, { method: "POST", body });
const log = (m) => post("/log", String(m));
try {
  const v = document.createElement("video");
  v.muted = true; v.preload = "auto"; v.src = "/video";
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error("video decode failed")); });
  const W = v.videoWidth, H = v.videoHeight;
  const dW = Math.min(cfg.dWidth, W), dH = Math.round((H * dW) / W / 2) * 2;
  const sw = Math.round((H * 9) / 16);
  const centreAt = (t) => {
    const k = cfg.mKeys;
    if (!k.length) return cfg.mCenter;
    let i = 0;
    while (i < k.length - 2 && t > k[i + 1][0]) i++;
    const [t0, c0] = k[i], [t1, c1] = k[i + 1];
    const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    const s = u * u * (3 - 2 * u);
    return c0 + (c1 - c0) * s;
  };
  const cropX = (t) => Math.max(0, Math.min(W - sw, Math.round(W * centreAt(t) - sw / 2)));
  const mH = Math.min(cfg.mHeight, H), mW = Math.round((mH * 9) / 16 / 2) * 2;
  const dc = new OffscreenCanvas(dW, dH), dx = dc.getContext("2d");
  const mc = new OffscreenCanvas(mW, mH), mx = mc.getContext("2d");
  dx.imageSmoothingQuality = mx.imageSmoothingQuality = "high";
  const seek = (t) => new Promise((ok) => { v.onseeked = () => requestAnimationFrame(() => ok()); v.currentTime = t; });
  let d = 0, m = 0;
  const pad = (n) => String(n).padStart(4, "0");
  for (let f = 0; f < cfg.frames; f++) {
    const needD = f % cfg.dStep === 0, needM = f % cfg.mStep === 0;
    if (!needD && !needM) continue;
    const t = Math.min(v.duration - 0.001, (f + 0.5) / cfg.fps);
    await seek(t);
    if (needD) {
      dx.drawImage(v, 0, 0, dW, dH);
      await post("/frame?f=d/" + pad(++d), await dc.convertToBlob({ type: "image/webp", quality: cfg.dQuality }));
    }
    if (needM) {
      mx.drawImage(v, cropX(t), 0, sw, H, 0, 0, mW, mH);
      await post("/frame?f=m/" + pad(++m), await mc.convertToBlob({ type: "image/webp", quality: cfg.mQuality }));
    }
    if (f % 48 === 0) log("frame " + f + "/" + cfg.frames);
  }
  await post("/done", JSON.stringify({ desktop: { count: d, width: dW, height: dH }, mobile: { count: m, width: mW, height: mH } }));
} catch (e) { await post("/fail", String(e && e.stack || e)); }
</script>`;

const videoSize = fs.statSync(cfg.src).size;
let child;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(PAGE);
  }
  if (req.method === "GET" && url.pathname === "/video") {
    // Range support so the decoder can seek without refetching.
    const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range || "");
    const start = m ? Number(m[1]) : 0;
    const end = m && m[2] ? Number(m[2]) : videoSize - 1;
    res.writeHead(m ? 206 : 200, {
      "content-type": "video/mp4",
      "accept-ranges": "bytes",
      "content-length": end - start + 1,
      ...(m ? { "content-range": `bytes ${start}-${end}/${videoSize}` } : {}),
    });
    return fs.createReadStream(cfg.src, { start, end }).pipe(res);
  }
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const body = Buffer.concat(chunks);
    res.end("ok");
    if (url.pathname === "/frame") {
      const rel = url.searchParams.get("f");
      if (!/^[dm]\/\d{4}$/.test(rel)) return;
      fs.writeFileSync(path.join(cfg.out, rel + ".webp"), body);
    } else if (url.pathname === "/log") {
      console.log("  " + body.toString());
    } else if (url.pathname === "/done") {
      writeManifest(JSON.parse(body.toString()));
      finish(0);
    } else if (url.pathname === "/fail") {
      console.error(body.toString());
      finish(1);
    }
  });
});

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "frames-"));
function finish(code) {
  server.close();
  if (child) child.kill();
  setTimeout(() => {
    fs.rmSync(profile, { recursive: true, force: true });
    process.exit(code);
  }, 500);
}
setTimeout(() => {
  console.error("Timed out after 15 minutes.");
  finish(1);
}, 15 * 60 * 1000).unref();

server.listen(0, "127.0.0.1", () => {
  const { port } = server.address();
  console.log(`decoding with ${path.basename(browser)} (headless)…`);
  child = spawn(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--mute-audio",
      "--no-first-run",
      "--no-default-browser-check",
      `--user-data-dir=${profile}`,
      `http://127.0.0.1:${port}/`,
    ],
    { stdio: "ignore" },
  );
});
