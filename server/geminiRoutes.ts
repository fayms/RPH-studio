import { Router, type Response } from 'express';
import multer from 'multer';
import JSZip from 'jszip';
import { GoogleGenAI } from '@google/genai';
import type { LocalStore } from './localStore.ts';
import type {
  CurriculumExtract,
  GeneratedRph,
  ResearchCitation,
  RphFormInput,
} from '../src/types/rph.ts';
import {
  calculateDurationBetweenTimes,
  deriveDayFromDate,
  generateId,
  normalizeRph,
  scoreLocalSearch,
} from '../src/lib/rphUtils.ts';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  },
});

function getGeminiModel(): string {
  return String(process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

function requireGemini(res: Response): GoogleGenAI | null {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY is not configured yet. Copy .env.example to .env, add a free key from https://aistudio.google.com/apikey, and restart the server.',
    });
    return null;
  }
  return ai;
}

function parseJsonFromText<T>(raw: string): T {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1)) as T;
    }
    throw new Error('AI returned malformed JSON.');
  }
}

function stripXmlTags(xml: string): string {
  return xml
    .replace(/<\/(w:p|a:p|row|si|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .trim();
}

async function extractOfficeText(buffer: Buffer, mimeType: string): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const chunks: string[] = [];

  if (mimeType.includes('wordprocessingml')) {
    const doc = zip.file('word/document.xml');
    if (doc) chunks.push(stripXmlTags(await doc.async('string')));
  } else if (mimeType.includes('spreadsheetml')) {
    const shared = zip.file('xl/sharedStrings.xml');
    if (shared) chunks.push(stripXmlTags(await shared.async('string')));
    const sheetNames = Object.keys(zip.files)
      .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
      .sort()
      .slice(0, 5);
    for (const name of sheetNames) {
      const f = zip.file(name);
      if (f) chunks.push(stripXmlTags(await f.async('string')));
    }
  } else if (mimeType.includes('presentationml')) {
    const slideNames = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort()
      .slice(0, 30);
    for (const name of slideNames) {
      const f = zip.file(name);
      if (f) chunks.push(`--- ${name} ---\n${stripXmlTags(await f.async('string'))}`);
    }
  }

  return chunks.join('\n\n').slice(0, 30000);
}

type ContentPart = string | { inlineData: { mimeType: string; data: string } };

async function fileToGeminiParts(file: Express.Multer.File): Promise<{ parts: ContentPart[]; rawExcerpt: string }> {
  if (file.mimetype === 'text/plain' || file.mimetype === 'text/csv') {
    const text = file.buffer.toString('utf-8').slice(0, 30000);
    return { parts: [`File "${file.originalname}" contents:\n${text}`], rawExcerpt: text.slice(0, 6000) };
  }
  if (
    file.mimetype.includes('wordprocessingml') ||
    file.mimetype.includes('spreadsheetml') ||
    file.mimetype.includes('presentationml')
  ) {
    const text = await extractOfficeText(file.buffer, file.mimetype);
    return {
      parts: [`Extracted text from Office file "${file.originalname}":\n${text}`],
      rawExcerpt: text.slice(0, 6000),
    };
  }
  // PDF or image sent directly as inlineData
  return {
    parts: [
      {
        inlineData: {
          mimeType: file.mimetype,
          data: file.buffer.toString('base64'),
        },
      },
    ],
    rawExcerpt: `Binary curriculum file (${file.mimetype}): ${file.originalname}`,
  };
}

const RPH_JSON_CONTRACT = `{
  "language": "EN" | "BM",
  "subject": string,
  "form": string,
  "className": string,
  "date": "YYYY-MM-DD",
  "day": string,
  "timeStart": "HH:MM",
  "timeEnd": "HH:MM",
  "week": string,
  "theme": string,
  "topic": string,
  "focusSkills": string,
  "contentStandards": string,
  "learningStandards": string,
  "learningObjectives": string[],
  "successCriteria": string[],
  "activities": [
    {
      "stage": string,
      "durationMinutes": number,
      "teacherActivity": string,
      "studentActivity": string,
      "pak21Method": string,
      "assessment": string
    }
  ],
  "bbm": string[],
  "emk": string[],
  "pak21": string[],
  "hots": string[],
  "differentiation": {
    "remedial": string,
    "enrichment": string
  },
  "reflection": string
}`;

export function createGeminiRouter(store: LocalStore): Router {
  const router = Router();

  router.post('/generate-rph', async (req, res) => {
    const ai = requireGemini(res);
    if (!ai) return;

    try {
      const { input, extractId } = req.body as { input?: RphFormInput; extractId?: string };
      if (!input || typeof input !== 'object') {
        res.status(400).json({ error: 'Missing RPH form input.' });
        return;
      }

      const state = await store.getState();
      const extract = extractId ? state.extracts.find((e) => e.id === extractId) : undefined;
      const durationMins = calculateDurationBetweenTimes(input.timeStart, input.timeEnd);
      const targetLang = input.language === 'BM' ? 'Bahasa Melayu (BM)' : 'English (EN)';
      const day = input.day || deriveDayFromDate(input.date, input.language);

      const prompt = [
        `You are an experienced Malaysian KPM secondary school curriculum specialist (KSSM / CEFR).`,
        `Generate a complete, practical, classroom-ready RPH (Rancangan Pengajaran Harian) strictly in ${targetLang}.`,
        `Return ONLY a valid JSON object matching this exact schema (no markdown fences, no commentary):`,
        RPH_JSON_CONTRACT,
        `Requirements:`,
        `- Total activity durationMinutes across all stages MUST sum to exactly ${durationMins} minutes.`,
        `- Include at least 3 distinct stages: Pre-Lesson (Set Induction), Lesson Delivery (1 or 2 parts), and Post-Lesson (Closure).`,
        `- Learning Objectives must be SMART and measurable.`,
        `- Success Criteria must specify clear pupil-observable outcomes.`,
        `- Include authentic PAK-21 strategies, EMK elements, KBAT/HOTS, and both remedial & enrichment differentiation.`,
        `- Leave reflection concise as a post-lesson template ready for teacher completion.`,
        `Teacher input:`,
        JSON.stringify({ ...input, day }, null, 2),
        extract
          ? `\nUploaded curriculum reference ("${extract.fileName}"):\nSummary: ${extract.summary}\nSK: ${extract.contentStandards}\nSP: ${extract.learningStandards}\nExcerpt:\n${extract.rawExcerpt.slice(0, 4000)}`
          : '',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: getGeminiModel(),
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });

      const parsed = parseJsonFromText<Partial<GeneratedRph>>(response.text || '{}');
      const normalized = normalizeRph(
        {
          ...parsed,
          id: generateId('rph'),
          status: 'ready',
          language: input.language,
          date: input.date || parsed.date,
          day,
          timeStart: input.timeStart || parsed.timeStart,
          timeEnd: input.timeEnd || parsed.timeEnd,
          className: input.className || parsed.className,
          week: input.week || parsed.week,
        },
        input
      );
      res.json(normalized);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to generate RPH with Gemini.' });
    }
  });

  router.post('/adapt-rph', async (req, res) => {
    try {
      const {
        sourceRph,
        targetClassName,
        targetForm,
        targetDate,
        targetTimeStart,
        targetTimeEnd,
        proficiencyLevel,
        customNotes,
        useAi,
      } = req.body as {
        sourceRph: GeneratedRph;
        targetClassName: string;
        targetForm: string;
        targetDate: string;
        targetTimeStart: string;
        targetTimeEnd: string;
        proficiencyLevel: 'remedial' | 'intermediate' | 'advanced';
        customNotes?: string;
        useAi?: boolean;
      };

      if (!sourceRph || typeof sourceRph !== 'object') {
        res.status(400).json({ error: 'Missing source RPH.' });
        return;
      }

      const day = deriveDayFromDate(targetDate || sourceRph.date, sourceRph.language);

      if (!useAi) {
        const cloned = normalizeRph({
          ...sourceRph,
          id: generateId('rph'),
          isSample: false,
          status: 'draft',
          className: targetClassName || sourceRph.className,
          form: targetForm || sourceRph.form,
          date: targetDate || sourceRph.date,
          day,
          timeStart: targetTimeStart || sourceRph.timeStart,
          timeEnd: targetTimeEnd || sourceRph.timeEnd,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          reflection: '',
          workspaceSync: undefined,
          notes: [sourceRph.notes, customNotes ? `Adapted: ${customNotes}` : ''].filter(Boolean).join('\n'),
        });
        res.json(cloned);
        return;
      }

      const ai = requireGemini(res);
      if (!ai) return;

      const durationMins = calculateDurationBetweenTimes(targetTimeStart, targetTimeEnd);
      const targetLang = sourceRph.language === 'BM' ? 'Bahasa Melayu (BM)' : 'English (EN)';
      const prompt = [
        `You are a Malaysian KPM secondary curriculum expert.`,
        `Adapt this existing RPH for a parallel/different class strictly in ${targetLang}.`,
        `Target class: ${targetClassName} (${targetForm}), Date: ${targetDate} (${day}), Time: ${targetTimeStart}-${targetTimeEnd} (${durationMins} mins).`,
        `Target proficiency level: ${proficiencyLevel}.`,
        customNotes ? `Teacher adaptation notes: ${customNotes}` : '',
        `Keep SK/SP aligned while adjusting scaffolding, pacing, activities, differentiation, and success criteria for the ${proficiencyLevel} level.`,
        `Total activity durationMinutes MUST sum to ${durationMins} minutes.`,
        `Return ONLY valid JSON matching this schema:\n${RPH_JSON_CONTRACT}`,
        `Source RPH:\n${JSON.stringify(sourceRph, null, 2)}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: getGeminiModel(),
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });

      const parsed = parseJsonFromText<Partial<GeneratedRph>>(response.text || '{}');
      const adapted = normalizeRph({
        ...sourceRph,
        ...parsed,
        id: generateId('rph'),
        isSample: false,
        status: 'draft',
        language: sourceRph.language,
        className: targetClassName || sourceRph.className,
        form: targetForm || sourceRph.form,
        date: targetDate || sourceRph.date,
        day,
        timeStart: targetTimeStart || sourceRph.timeStart,
        timeEnd: targetTimeEnd || sourceRph.timeEnd,
        reflection: '',
        workspaceSync: undefined,
      });
      res.json(adapted);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to adapt RPH.' });
    }
  });

  router.post('/extract-file', upload.single('file'), async (req, res) => {
    const ai = requireGemini(res);
    if (!ai) return;

    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please upload a PDF, Office document, image, or text file.' });
        return;
      }

      const { parts, rawExcerpt } = await fileToGeminiParts(file);
      const prompt = [
        `Extract Malaysian KPM secondary curriculum metadata from this uploaded document/image (DSKP, RPT, textbook page, or past RPH).`,
        `Return ONLY valid JSON with these exact keys:`,
        `{
          "subject": string,
          "form": string,
          "theme": string,
          "topic": string,
          "contentStandards": string,
          "learningStandards": string,
          "keyConcepts": string[],
          "summary": string
        }`,
        `If a field is not explicitly present, infer cautiously or leave as an empty string.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: getGeminiModel(),
        contents: [...parts, prompt],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const parsed = parseJsonFromText<Partial<CurriculumExtract>>(response.text || '{}');
      const extract: CurriculumExtract = {
        id: generateId('ext'),
        fileName: file.originalname,
        mimeType: file.mimetype,
        createdAt: new Date().toISOString(),
        summary: String(parsed.summary || 'Curriculum document extracted.'),
        subject: String(parsed.subject || ''),
        form: String(parsed.form || ''),
        theme: String(parsed.theme || ''),
        topic: String(parsed.topic || ''),
        contentStandards: String(parsed.contentStandards || ''),
        learningStandards: String(parsed.learningStandards || ''),
        keyConcepts: Array.isArray(parsed.keyConcepts)
          ? parsed.keyConcepts.map(String).filter(Boolean).slice(0, 12)
          : [],
        rawExcerpt,
      };
      await store.addExtract(extract);
      res.status(201).json(extract);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to extract curriculum file.' });
    }
  });

  router.post('/file-qa', upload.single('file'), async (req, res) => {
    const ai = requireGemini(res);
    if (!ai) return;

    try {
      const question = String(req.body?.question || '').trim();
      const extractId = String(req.body?.extractId || '').trim();
      if (!question) {
        res.status(400).json({ error: 'Please enter a question.' });
        return;
      }

      let contextParts: ContentPart[] = [];
      let fileName = 'Uploaded document';

      if (req.file) {
        const prepared = await fileToGeminiParts(req.file);
        contextParts = prepared.parts;
        fileName = req.file.originalname;
      } else if (extractId) {
        const state = await store.getState();
        const found = state.extracts.find((e) => e.id === extractId);
        if (!found) {
          res.status(404).json({ error: 'Saved curriculum extract not found.' });
          return;
        }
        fileName = found.fileName;
        contextParts = [
          `Saved extract "${found.fileName}":\nSubject: ${found.subject}\nForm: ${found.form}\nTheme: ${found.theme}\nTopic: ${found.topic}\nSK: ${found.contentStandards}\nSP: ${found.learningStandards}\nSummary: ${found.summary}\nKey Concepts: ${found.keyConcepts.join(', ')}\nExcerpt:\n${found.rawExcerpt}`,
        ];
      } else {
        res.status(400).json({ error: 'Please select a saved extract or attach a file.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: getGeminiModel(),
        contents: [
          ...contextParts,
          `Answer the teacher's question clearly and concisely, grounded strictly in the curriculum file above. If something is missing from the document, say so.\n\nQuestion: ${question}`,
        ],
      });

      res.json({
        answer: response.text || 'No response generated.',
        fileName,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to answer document question.' });
    }
  });

  router.post('/smart-search', upload.single('image'), async (req, res) => {
    try {
      const query = String(req.body?.query || '').trim();
      const sourceFilter = (req.body?.sourceFilter || 'all') as 'all' | 'rph' | 'extract' | 'corpus';
      const useAi = String(req.body?.useAi) === 'true' || req.body?.useAi === true;
      const state = await store.getState();

      let effectiveQuery = query;
      let aiNote: string | undefined;

      if (req.file && req.file.mimetype.startsWith('image/')) {
        const ai = requireGemini(res);
        if (!ai) return;
        const imgResp = await ai.models.generateContent({
          model: getGeminiModel(),
          contents: [
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: req.file.buffer.toString('base64'),
              },
            },
            'Identify the Malaysian KPM secondary school subject, form level, topic, and 4–6 key curriculum keywords visible in this textbook/worksheet image. Return a short plain-text phrase.',
          ],
        });
        const detected = (imgResp.text || '').trim();
        effectiveQuery = [query, detected].filter(Boolean).join(' ');
        aiNote = `Image keywords detected: ${detected}`;
      }

      const localResults = scoreLocalSearch(effectiveQuery, state.rphs, state.extracts, sourceFilter);

      if (useAi && query && !req.file) {
        const ai = getGeminiClient();
        if (ai) {
          try {
            const summaryList = localResults
              .slice(0, 8)
              .map((r, i) => `${i + 1}. [${r.source}] ${r.title} (${r.form} ${r.subject})`)
              .join('\n');
            const aiResp = await ai.models.generateContent({
              model: getGeminiModel(),
              contents: `You are helping a Malaysian secondary teacher pick the best DSKP/RPH match for: "${query}".\nLocal matches:\n${summaryList || 'None yet'}\nGive a concise 2-sentence recommendation on which SK/SP or PAK-21 focus fits best.`,
            });
            aiNote = (aiResp.text || '').trim();
          } catch {
            // Silently keep local search results if Gemini call fails
          }
        }
      }

      res.json({ results: localResults, aiNote });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Smart search failed.' });
    }
  });

  router.post('/research', async (req, res) => {
    const ai = requireGemini(res);
    if (!ai) return;

    try {
      const query = String(req.body?.query || '').trim();
      const language = req.body?.language === 'BM' ? 'BM' : 'EN';
      if (!query) {
        res.status(400).json({ error: 'Please enter a curriculum research prompt.' });
        return;
      }

      const langLabel = language === 'BM' ? 'Bahasa Melayu' : 'English';
      const prompt = [
        `You are a Malaysian KPM secondary curriculum (KSSM / CEFR / PAK-21 / PBD) research assistant.`,
        `Provide a structured, actionable curriculum brief in ${langLabel} with markdown headings, bullet points, classroom examples, and practical differentiation tips.`,
        `Query: ${query}`,
      ].join('\n');

      const model = getGeminiModel();
      let grounded = false;
      let citations: ResearchCitation[] = [];
      let answer = '';

      // Try free-tier Google Search grounding first; gracefully fall back if unavailable for the key/model.
      try {
        const resp = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
            temperature: 0.4,
          },
        });
        answer = resp.text || '';
        const groundingChunks = resp.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(groundingChunks)) {
          const seen = new Set<string>();
          for (const chunk of groundingChunks) {
            const uri = chunk.web?.uri;
            if (uri && !seen.has(uri) && /^https?:\/\//i.test(uri)) {
              seen.add(uri);
              citations.push({
                title: chunk.web?.title || uri,
                url: uri,
              });
            }
          }
        }
        grounded = citations.length > 0;
      } catch {
        const fallbackResp = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { temperature: 0.4 },
        });
        answer = fallbackResp.text || '';
        grounded = false;
      }

      res.json({
        query,
        answer,
        citations,
        grounded,
        model,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Curriculum research failed.' });
    }
  });

  // Multer error handler
  router.use((err: Error, _req: unknown, res: Response, next: (e?: unknown) => void) => {
    if (err instanceof multer.MulterError || err.message?.startsWith('Unsupported file type')) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });

  return router;
}
