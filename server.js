const express = require('express');
const multer  = require('multer');
const { spawn } = require('child_process');
const path  = require('path');
const fs    = require('fs');
const { v4: uuidv4 } = require('uuid');

const app  = express();
const PORT = process.env.PORT || 3000;

const UPLOAD_DIR  = process.env.UPLOAD_DIR  || '/tmp/uploads';
const CONVERT_DIR = process.env.CONVERT_DIR || '/tmp/converted';
const OUTPUT_TTL  = parseInt(process.env.OUTPUT_TTL_MS, 10) || 5 * 60 * 1000;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── Ensure temp dirs + purge leftover files from previous runs ────────────────
[UPLOAD_DIR, CONVERT_DIR].forEach(d => fs.mkdirSync(d, { recursive: true }));

[UPLOAD_DIR, CONVERT_DIR].forEach(dir => {
  let purged = 0;
  for (const file of fs.readdirSync(dir)) {
    try { fs.unlinkSync(path.join(dir, file)); purged++; } catch {}
  }
  if (purged) console.log(`[startup] purged ${purged} file(s) from ${dir}`);
});

// ── Multer ────────────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, _file, cb) => cb(null, `${uuidv4()}.tmp`),
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2 GB
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(mp4|mov|avi|mkv|webm|wmv|flv|m4v|ts|mts|m2ts)$/i;
    if (allowed.test(path.extname(file.originalname))) return cb(null, true);
    cb(new Error('Unsupported file format'));
  },
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function deleteFile(f) {
  try { if (fs.existsSync(f)) { fs.unlinkSync(f); console.log(`[cleanup] deleted ${f}`); } }
  catch (e) { console.error(`[cleanup] error deleting ${f}:`, e.message); }
}

function scheduleDelete(f, delayMs) {
  setTimeout(() => deleteFile(f), delayMs);
}

function getVideoDuration(filePath) {
  return new Promise(resolve => {
    const ff = spawn('ffprobe', [
      '-v', 'quiet', '-print_format', 'json', '-show_format', filePath,
    ]);
    let out = '';
    ff.stdout.on('data', d => (out += d));
    ff.on('close', () => {
      try { resolve(parseFloat(JSON.parse(out).format.duration) || 0); }
      catch { resolve(0); }
    });
    ff.on('error', () => resolve(0));
  });
}

function parseFFmpegTime(str) {
  const m = str.match(/time=(\d{2}):(\d{2}):(\d{2}\.?\d*)/);
  if (!m) return null;
  return parseInt(m[1]) * 3600 + parseInt(m[2]) * 60 + parseFloat(m[3]);
}

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// ── Static frontend ───────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ── POST /convert ─────────────────────────────────────────────────────────────
app.post('/convert', (req, res) => {
  upload.single('video')(req, res, async err => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const inputPath  = req.file.path;
    const outputId   = uuidv4();
    const outputPath = path.join(CONVERT_DIR, `${outputId}.mp4`);

    const ALLOWED_RES  = [80, 120, 240, 360, 480];
    const SIZE_TARGETS = { size30: 30, size50: 50, size100: 100, size700: 700 };
    const rawRes       = req.body.resolution;
    const sizeMB       = SIZE_TARGETS[rawRes] || null;
    const resolution   = sizeMB
      ? 480
      : (ALLOWED_RES.includes(parseInt(rawRes, 10)) ? parseInt(rawRes, 10) : 480);

    // ── SSE setup ──
    res.setHeader('Content-Type',  'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection',    'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const send = data => res.write(`data: ${JSON.stringify(data)}\n\n`);

    // ── Get duration for progress ──
    const duration = await getVideoDuration(inputPath);
    send({ type: 'progress', progress: 0 });

    // ── Build FFmpeg args ──
    const AUDIO_BPS = 128 * 1024;
    const ffArgs = ['-i', inputPath, '-vf', `scale=-2:${resolution}`, '-c:v', 'libx264'];

    if (sizeMB && duration > 0) {
      const targetBytes = sizeMB * 1024 * 1024;
      const videoBps = Math.max(Math.floor((targetBytes * 8) / duration - AUDIO_BPS), 100_000);
      ffArgs.push('-b:v', String(videoBps), '-maxrate', String(Math.floor(videoBps * 1.5)), '-bufsize', String(videoBps * 2));
    } else {
      ffArgs.push('-preset', 'fast', '-crf', '23');
    }

    ffArgs.push('-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-y', outputPath);

    // ── Run FFmpeg ──
    const ffmpeg = spawn('ffmpeg', ffArgs);

    ffmpeg.stderr.on('data', chunk => {
      const text = chunk.toString();
      if (duration > 0) {
        const t = parseFFmpegTime(text);
        if (t !== null) {
          const pct = Math.min(Math.floor((t / duration) * 100), 99);
          send({ type: 'progress', progress: pct });
        }
      }
    });

    ffmpeg.on('close', code => {
      if (code === 0) {
        deleteFile(inputPath);                    // input gone immediately
        scheduleDelete(outputPath, OUTPUT_TTL);   // output gone in 5 min
        send({ type: 'done', fileId: outputId });
      } else {
        deleteFile(inputPath);
        deleteFile(outputPath);
        send({ type: 'error', message: 'FFmpeg conversion failed.' });
      }
      res.end();
    });

    ffmpeg.on('error', err => {
      send({ type: 'error', message: err.message });
      res.end();
    });

    // Clean up if client disconnects mid-stream
    req.on('close', () => {
      ffmpeg.kill('SIGKILL');
      try { fs.unlinkSync(inputPath); } catch {}
    });
  });
});

// ── GET /file/:fileId ─────────────────────────────────────────────────────────
app.get('/file/:fileId', (req, res) => {
  const { fileId } = req.params;
  if (!UUID_RE.test(fileId)) return res.status(400).json({ error: 'Invalid file ID.' });

  const filePath = path.join(CONVERT_DIR, `${fileId}.mp4`);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found or expired.' });

  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');
  res.sendFile(filePath);
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => console.log(`🥔 Le Patator running → http://localhost:${PORT}`));
