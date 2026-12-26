import { Router, type NextFunction, type Request, type Response } from 'express';
import type { LocalStore } from './localStore.ts';
import type { GeneratedRph, SchoolTeacherProfile } from '../src/types/rph.ts';
import {
  calculateTotalDuration,
  sanitizeEmailHeader,
  sanitizeGoogleId,
} from '../src/lib/rphUtils.ts';

interface AuthedRequest extends Request {
  accessToken?: string;
}

function requireBearerToken(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = String(req.headers.authorization || '');
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  if (!match) {
    res.status(401).json({
      error: 'Google Workspace access token missing. Connect your Google account first.',
      code: 'AUTH_REQUIRED',
    });
    return;
  }
  req.accessToken = match[1];
  next();
}

async function googleFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  if (!res.ok) {
    const errObj = data.error as { message?: string } | undefined;
    throw new Error(errObj?.message || `Google API request failed (${res.status}).`);
  }
  return data as T;
}

function formatRphPlainText(r: GeneratedRph, profile: SchoolTeacherProfile): string {
  const isBm = r.language === 'BM';
  const totalMins = calculateTotalDuration(r.activities);
  const stages = r.activities
    .map(
      (s, i) =>
        `${i + 1}. ${s.stage} (${s.durationMinutes} min)\n   - ${isBm ? 'Guru' : 'Teacher'}: ${s.teacherActivity}\n   - ${isBm ? 'Murid' : 'Student'}: ${s.studentActivity}\n   - PAK-21: ${s.pak21Method || '-'} | ${isBm ? 'Pentaksiran' : 'Assessment'}: ${s.assessment || '-'}`
    )
    .join('\n\n');

  return [
    `${profile.schoolName} (${profile.schoolCode}) — ${profile.district}`,
    isBm ? 'RANCANGAN PENGAJARAN HARIAN (RPH)' : 'DAILY LESSON PLAN (RPH)',
    '================================================',
    `${isBm ? 'Mata Pelajaran' : 'Subject'}: ${r.subject}`,
    `${isBm ? 'Tingkatan / Kelas' : 'Form / Class'}: ${r.form} — ${r.className}`,
    `${isBm ? 'Minggu / Tarikh' : 'Week / Date'}: Week ${r.week} | ${r.date} (${r.day})`,
    `${isBm ? 'Masa' : 'Time'}: ${r.timeStart} - ${r.timeEnd} (${totalMins} min)`,
    `${isBm ? 'Tema' : 'Theme'}: ${r.theme}`,
    `${isBm ? 'Tajuk' : 'Topic'}: ${r.topic}`,
    '',
    `${isBm ? 'STANDARD KANDUNGAN (SK)' : 'CONTENT STANDARDS (SK)'}:`,
    r.contentStandards || '-',
    '',
    `${isBm ? 'STANDARD PEMBELAJARAN (SP)' : 'LEARNING STANDARDS (SP)'}:`,
    r.learningStandards || '-',
    '',
    `${isBm ? 'OBJEKTIF PEMBELAJARAN' : 'LEARNING OBJECTIVES'}:`,
    ...r.learningObjectives.map((o, i) => `${i + 1}. ${o}`),
    '',
    `${isBm ? 'KRITERIA KEJAYAAN' : 'SUCCESS CRITERIA'}:`,
    ...r.successCriteria.map((s) => `• ${s}`),
    '',
    `${isBm ? 'AKTIVITI PdPc' : 'LESSON ACTIVITIES'}:`,
    stages,
    '',
    `BBM: ${r.bbm.join(', ')}`,
    `EMK: ${r.emk.join(', ')}`,
    `PAK-21: ${r.pak21.join(', ')}`,
    `KBAT / HOTS: ${r.hots.join(', ')}`,
    `${isBm ? 'Pemulihan' : 'Remedial'}: ${r.differentiation.remedial}`,
    `${isBm ? 'Pengayaan' : 'Enrichment'}: ${r.differentiation.enrichment}`,
    '',
    `${isBm ? 'REFLEKSI / PBD' : 'REFLECTION / PBD'}:`,
    r.reflection || '-',
    '',
    `${isBm ? 'Disediakan oleh' : 'Prepared by'}: ${profile.teacherName} (${profile.teacherRole})`,
    `${isBm ? 'Disemak oleh' : 'Checked by'}: ${profile.headOfPanelName} (${profile.headOfPanelTitle})`,
  ].join('\n');
}

export function createWorkspaceRouter(store: LocalStore): Router {
  const router = Router();
  router.use(requireBearerToken);

  router.post('/docs', async (req: AuthedRequest, res: Response) => {
    try {
      const token = req.accessToken!;
      const { rph, profile, folderId } = req.body as {
        rph: GeneratedRph;
        profile: SchoolTeacherProfile;
        folderId?: string;
      };
      if (!rph) {
        res.status(400).json({ error: 'Missing RPH payload.' });
        return;
      }

      const state = await store.getState();
      const effectiveProfile = profile || state.profile;
      const docTitle = `RPH W${rph.week} - ${rph.className} - ${rph.subject} (${rph.date})`;

      const created = await googleFetch<{ documentId: string }>(
        'https://docs.googleapis.com/v1/documents',
        token,
        {
          method: 'POST',
          body: JSON.stringify({ title: docTitle }),
        }
      );

      const docId = sanitizeGoogleId(created.documentId);
      const bodyText = formatRphPlainText(rph, effectiveProfile);

      await googleFetch(`https://docs.googleapis.com/v1/documents/${docId}:batchUpdate`, token, {
        method: 'POST',
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                location: { index: 1 },
                text: bodyText,
              },
            },
          ],
        }),
      });

      if (folderId && folderId.trim()) {
        const cleanFolderId = sanitizeGoogleId(folderId);
        await googleFetch(
          `https://www.googleapis.com/drive/v3/files/${docId}?addParents=${cleanFolderId}&fields=id,parents`,
          token,
          { method: 'PATCH', body: JSON.stringify({}) }
        );
      }

      const docUrl = `https://docs.google.com/document/d/${docId}/edit`;
      await store.incrementSyncCount(1);
      res.json({ docId, docUrl });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to create Google Doc.' });
    }
  });

  router.post('/sheets/append', async (req: AuthedRequest, res: Response) => {
    try {
      const token = req.accessToken!;
      const { rphs, spreadsheetId: rawId } = req.body as {
        rphs: GeneratedRph[];
        spreadsheetId?: string;
      };
      if (!Array.isArray(rphs) || rphs.length === 0) {
        res.status(400).json({ error: 'Provide at least one RPH to append.' });
        return;
      }

      let spreadsheetId = rawId ? sanitizeGoogleId(rawId) : '';
      let createdNew = false;

      if (!spreadsheetId) {
        const created = await googleFetch<{ spreadsheetId: string }>(
          'https://sheets.googleapis.com/v4/spreadsheets',
          token,
          {
            method: 'POST',
            body: JSON.stringify({
              properties: { title: 'RPH Studio Tracker Sheet' },
              sheets: [{ properties: { title: 'RPH Log' } }],
            }),
          }
        );
        spreadsheetId = sanitizeGoogleId(created.spreadsheetId);
        createdNew = true;
      }

      const rows = rphs.map((r) => [
        r.week,
        r.date,
        r.day,
        `${r.timeStart} - ${r.timeEnd}`,
        r.form,
        r.className,
        r.subject,
        r.topic,
        r.learningStandards.replace(/\r?\n/g, ' | '),
        r.status,
        `${r.pbd.achievedCount}/${r.pbd.presentStudents}`,
        r.reflection,
      ]);

      const values = createdNew
        ? [
            [
              'Week',
              'Date',
              'Day',
              'Time',
              'Form',
              'Class',
              'Subject',
              'Topic',
              'Learning Standards (SP)',
              'Status',
              'PBD Achieved',
              'Reflection',
            ],
            ...rows,
          ]
        : rows;

      await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:append?valueInputOption=USER_ENTERED`,
        token,
        {
          method: 'POST',
          body: JSON.stringify({ values }),
        }
      );

      await store.incrementSyncCount(1);
      res.json({
        spreadsheetId,
        spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
        rowsAppended: rphs.length,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to sync Google Sheet.' });
    }
  });

  router.post('/gmail/draft', async (req: AuthedRequest, res: Response) => {
    try {
      const token = req.accessToken!;
      const { to, subject, rph, docUrl, sendNow } = req.body as {
        to: string;
        subject?: string;
        rph: GeneratedRph;
        docUrl?: string;
        sendNow?: boolean;
      };
      const cleanTo = sanitizeEmailHeader(to);
      if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
        res.status(400).json({ error: 'Please enter a valid recipient email address.' });
        return;
      }
      if (!rph) {
        res.status(400).json({ error: 'Missing RPH payload.' });
        return;
      }

      const cleanSubject = sanitizeEmailHeader(
        subject || `RPH Summary: Week ${rph.week} — ${rph.subject} (${rph.className}, ${rph.date})`
      );
      const state = await store.getState();
      const bodyLines = [
        `Dear Recipient,`,
        '',
        `Please find the RPH summary below:`,
        `• School: ${state.profile.schoolName}`,
        `• Teacher: ${state.profile.teacherName}`,
        `• Subject: ${rph.subject} (${rph.form} — ${rph.className})`,
        `• Date / Time: ${rph.date} (${rph.day}), ${rph.timeStart} – ${rph.timeEnd}`,
        `• Topic: ${rph.topic}`,
        `• Status: ${rph.status}`,
        docUrl ? `• Google Doc Link: ${docUrl}` : '',
        '',
        `Reflection:`,
        rph.reflection || '(Not yet completed)',
      ].filter((line) => line !== undefined);

      const rawMime = [
        `To: ${cleanTo}`,
        `Subject: ${cleanSubject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset="UTF-8"',
        '',
        bodyLines.join('\r\n'),
      ].join('\r\n');

      const encoded = Buffer.from(rawMime, 'utf-8')
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      if (sendNow) {
        const sent = await googleFetch<{ id: string }>(
          'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
          token,
          { method: 'POST', body: JSON.stringify({ raw: encoded }) }
        );
        await store.incrementSyncCount(1);
        res.json({ id: sent.id, mode: 'sent' });
        return;
      }

      const draft = await googleFetch<{ id: string }>(
        'https://gmail.googleapis.com/gmail/v1/users/me/drafts',
        token,
        { method: 'POST', body: JSON.stringify({ message: { raw: encoded } }) }
      );
      await store.incrementSyncCount(1);
      res.json({ id: draft.id, mode: 'draft' });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to create Gmail draft.' });
    }
  });

  return router;
}
