/**
 * API mínima: POST /converter { "url": "https://..." } → stream audio/mpeg (MP3).
 * Pensado para n8n: Response Format = File após baixar gravação MP4 do R2.
 */

const express = require('express');
const ffmpeg = require('fluent-ffmpeg');

const PORT = Number(process.env.PORT || 3000);
const API_KEY = (process.env.CONVERTER_API_KEY || '').trim();

const app = express();
app.use(express.json({ limit: '32kb' }));

function requireApiKey(req, res, next) {
  if (!API_KEY) return next();
  const header = req.get('x-api-key') || req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (header !== API_KEY) {
    return res.status(401).json({ error: 'API key inválida' });
  }
  next();
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'ffmpeg-conversor-api' });
});

app.post('/converter', requireApiKey, (req, res) => {
  const videoUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!videoUrl) {
    return res.status(400).json({ error: 'Campo "url" obrigatório (link HTTP/HTTPS do vídeo).' });
  }
  if (!/^https?:\/\//i.test(videoUrl)) {
    return res.status(400).json({ error: 'URL deve começar com http:// ou https://' });
  }

  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Content-Disposition', 'attachment; filename="audio.mp3"');

  const command = ffmpeg(videoUrl)
    .noVideo()
    .format('mp3')
    .audioCodec('libmp3lame')
    .audioBitrate(process.env.MP3_BITRATE || '64k')
    .audioFrequency(Number(process.env.MP3_SAMPLE_RATE || 16000))
    .audioChannels(Number(process.env.MP3_CHANNELS || 1))
    .on('error', (err) => {
      console.error('[converter] ffmpeg error:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Erro na conversão', detail: err.message });
      } else {
        res.end();
      }
    });

  req.on('close', () => {
    try {
      command.kill('SIGKILL');
    } catch {
      /* ignore */
    }
  });

  command.pipe(res, { end: true });
});

app.listen(PORT, () => {
  console.log(`[ffmpeg-conversor-api] listening on :${PORT}`);
});
