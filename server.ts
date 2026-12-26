import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { isValidHungarianWord } from './src/data/hungarianLexicon';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readCliArg(name: string): string | undefined {
  const idx = process.argv.indexOf(name);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefix = `${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

const PORT = Number(readCliArg('--port') || process.env.PORT || 3000);
const HOST = readCliArg('--host') || '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';

function getErrorStatusAndCode(err: unknown): { status: number; code: string; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'PAID_KEY_REQUIRED',
      message:
        'A Genie 4 élő jutalomvilág indításához fizetős (számlázással rendelkező) Gemini API-kulcs szükséges a Beállítások > Titkok (Secrets) panelen.',
    };
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message:
        'Az API-kulcs nem érvényes vagy nem rendelkezik jogosultsággal ehhez a modellhez. Ellenőrizd a Beállítások > Titkok panelt.',
    };
  }
  return {
    status: 500,
    code: 'SERVER_ERROR',
    message: rawMessage || 'Váratlan szerverhiba történt.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const wordValidationCache = new Map<string, boolean>();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/words/validate', async (req, res) => {
    const raw = typeof req.body?.word === 'string' ? req.body.word.trim().toLocaleLowerCase('hu-HU') : '';
    if (raw.length < 3 || raw.length > 16 || !/^[a-záéíóöőúüű]+$/i.test(raw)) {
      res.json({ valid: false });
      return;
    }

    if (isValidHungarianWord(raw)) {
      wordValidationCache.set(raw, true);
      res.json({ valid: true });
      return;
    }

    if (wordValidationCache.has(raw)) {
      res.json({ valid: wordValidationCache.get(raw) === true });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.json({ valid: false, remoteUnavailable: true });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Magyar nyelvi szóellenőrző vagy. Döntsd el, hogy a megadott szó létező, értelmes, helyesen írt magyar szó-e (szótári alak, igekötős, többes számú, vagy szabályos ragozott magyar szóalak is elfogadható, kivéve értelmetlen betűsorok, tulajdonnevek vagy idegen szavak). Válaszolj kizárólag JSON formátumban: {"valid": true} vagy {"valid": false}.',
        input: `Szó: "${raw}"`,
        response_format: {
          type: 'object',
          properties: {
            valid: { type: 'boolean' },
          },
          required: ['valid'],
        },
        generation_config: {
          thinking_level: 'low',
        },
      });

      const parsed = JSON.parse(interaction.output_text || '{"valid":false}') as {
        valid?: boolean;
      };
      const isValid = parsed.valid === true;
      wordValidationCache.set(raw, isValid);
      res.json({ valid: isValid });
    } catch {
      res.json({ valid: false, remoteUnavailable: true });
    }
  });

  app.post('/api/world/prompt', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        code: 'MISSING_API_KEY',
        error: 'Hiányzik a szerveroldali GEMINI_API_KEY környezeti változó.',
      });
      return;
    }

    const rawWords = Array.isArray(req.body?.words) ? req.body.words : [];
    const words = rawWords
      .filter((w: unknown): w is string => typeof w === 'string' && w.trim().length >= 3 && w.trim().length <= 24)
      .slice(0, 30)
      .map((w: string) => w.trim().toLowerCase());

    if (words.length === 0) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Legalább egy kirakott magyar szó szükséges a jutalomvilág témájához.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Te a Betűliget magyar szókirakó játék költői tájépítője vagy. A játékos által kirakott magyar szavakból alkoss egy nyugodt, pasztell földszíneket idéző világleírást és egy Genie 4 első személyű kameramozgásos (first-person POV) angol nyelvű világpromptot. A worldPrompt legfeljebb 420 karakter legyen, tartalmazzon folyamatos lassú előrehaladást az első képkockától (gentle continuous forward walking POV, no camera cuts), és csak fizikai környezeti hangokat (soft footsteps on soil, breeze through leaves, water trickle), ne kérjen zenét vagy zümmögést. Válaszolj kizárólag érvényes JSON formátumban: {"hungarianThemeTitle":"...","hungarianDescription":"...","worldPrompt":"..."}.',
        input: `A játékos által ebben a körben kirakott magyar szavak: ${words.join(', ')}.`,
        response_format: {
          type: 'object',
          properties: {
            hungarianThemeTitle: { type: 'string' },
            hungarianDescription: { type: 'string' },
            worldPrompt: { type: 'string' },
          },
          required: ['hungarianThemeTitle', 'hungarianDescription', 'worldPrompt'],
        },
        generation_config: {
          thinking_level: 'low',
        },
      });

      const text = interaction.output_text || '';
      const parsed = JSON.parse(text) as {
        hungarianThemeTitle: string;
        hungarianDescription: string;
        worldPrompt: string;
      };
      res.json(parsed);
    } catch (err) {
      const info = getErrorStatusAndCode(err);
      res.status(info.status).json({ code: info.code, error: info.message });
    }
  });

  app.post('/api/world/session', async (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        code: 'MISSING_API_KEY',
        error: 'Hiányzik a szerveroldali GEMINI_API_KEY környezeti változó.',
      });
      return;
    }

    try {
      const serverAi = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const interaction = await serverAi.interactions.create({
        model: 'models/genie-4',
        api_version: 'v1beta',
      });

      const tokenResp = await serverAi.interactions.authTokens.create(interaction.id, {
        api_version: 'v1beta',
      });

      res.json({
        interactionId: interaction.id,
        authToken: tokenResp.auth_token,
      });
    } catch (err) {
      const info = getErrorStatusAndCode(err);
      res.status(info.status).json({ code: info.code, error: info.message });
    }
  });

  let viteServer: { close: () => Promise<void> } | null = null;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    viteServer = vite;
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const safeCode = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled */',
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(safeCode);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`Betűliget server listening on http://${HOST}:${PORT}`);
  });

  server.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    const forceExit = setTimeout(() => process.exit(0), 2500);
    forceExit.unref?.();
    server.closeAllConnections?.();
    server.close(async () => {
      try {
        await viteServer?.close();
      } catch {
        // ignore close errors
      }
      clearTimeout(forceExit);
      process.exit(0);
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
