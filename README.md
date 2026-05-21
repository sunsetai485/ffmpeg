# ffmpeg-conversor-api

Microserviço para o **Easypanel**: recebe a URL de um vídeo (ex.: MP4 no R2 bucket `temporario`), extrai o áudio em **MP3** via FFmpeg em streaming (sem gravar disco) e devolve o arquivo para o **n8n**.

Deploy **separado** do backend Sunset — pode ser um repositório GitHub próprio só com esta pasta.

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/health` | Health check |
| `POST` | `/converter` | Body JSON `{ "url": "https://..." }` → resposta `audio/mpeg` |

## Variáveis de ambiente (Easypanel)

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `PORT` | `3000` | Porta HTTP |
| `CONVERTER_API_KEY` | (vazio) | Se definido, exige header `X-Api-Key` ou `Authorization: Bearer` |
| `MP3_BITRATE` | `64k` | Bitrate do MP3 (fala) |
| `MP3_SAMPLE_RATE` | `16000` | Sample rate |
| `MP3_CHANNELS` | `1` | Canais (mono) |

## Deploy no Easypanel

1. Crie um repositório no GitHub com **o conteúdo desta pasta** (raiz = `Dockerfile` + `package.json` + `index.js`).
2. Easypanel → **+ Service** → **App** → Source **GitHub** → selecione o repo.
3. **Domains**: ex. `https://converter.seudominio.com`
4. **Environment** (opcional): `CONVERTER_API_KEY=segredo-forte`
5. **Deploy** — a imagem instala Node 18 + FFmpeg automaticamente.

Teste local:

```bash
cd ffmpeg-conversor-api
npm install
# requer ffmpeg no PATH: brew install ffmpeg / apt install ffmpeg
PORT=3000 node index.js
```

```bash
curl -X POST http://localhost:3000/converter \
  -H "Content-Type: application/json" \
  -d '{"url":"https://exemplo.com/video.mp4"}' \
  --output teste.mp3
```

## n8n (após gravação no R2)

1. Node **HTTP Request**
   - **Method:** `POST`
   - **URL:** `https://converter.seudominio.com/converter`
   - **Body:** JSON → `url` = `recordingUrl` do webhook Sunset (MP4 no bucket `temporario`)
   - **Options → Response Format:** `File`
2. Se usar `CONVERTER_API_KEY`, adicione header `X-Api-Key`.
3. Próximo node: transcrição (Whisper, etc.) usando o arquivo MP3.
4. Depois: `POST` no `transcriptCallbackUrl` do Sunset com `{ appointmentId, transcript }`.

## Fluxo com Sunset

```
Jibri → upload MP4 → R2 (bucket temporario)
       → webhook n8n (recordingUrl)
       → n8n POST /converter (esta API) → MP3
       → transcrição → POST /api/v1/internal/teleconsult/transcript
```

## Repositório GitHub (só esta pasta)

```bash
cd ffmpeg-conversor-api
git init
git add Dockerfile package.json index.js .dockerignore .gitignore README.md
git commit -m "feat: API FFmpeg MP3 para n8n"
git remote add origin git@github.com:SUA_ORG/ffmpeg-conversor-api.git
git push -u origin main
```

No Easypanel, aponte o serviço para esse repositório (branch `main`, build Dockerfile na raiz).
