import type {
  GeneratedRph,
  LocalDatabaseState,
  SchoolTeacherProfile,
} from '../types/rph.ts';
import { calculateTotalDuration, slugifyFilename } from './rphUtils.ts';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTrackerCsv(rphs: GeneratedRph[]): string {
  const headers = [
    'ID',
    'Week',
    'Date',
    'Day',
    'Time',
    'Form',
    'Class',
    'Subject',
    'Language',
    'Theme',
    'Topic',
    'Content Standards (SK)',
    'Learning Standards (SP)',
    'PAK-21',
    'EMK',
    'Status',
    'Present/Total',
    'Achieved',
    'Remedial',
    'TP1',
    'TP2',
    'TP3',
    'TP4',
    'TP5',
    'TP6',
    'Reflection',
  ];

  const rows = rphs.map((r) => [
    r.id,
    r.week,
    r.date,
    r.day,
    `${r.timeStart} - ${r.timeEnd}`,
    r.form,
    r.className,
    r.subject,
    r.language,
    r.theme,
    r.topic,
    r.contentStandards.replace(/\r?\n/g, ' | '),
    r.learningStandards.replace(/\r?\n/g, ' | '),
    r.pak21.join('; '),
    r.emk.join('; '),
    r.status,
    `${r.pbd.presentStudents}/${r.pbd.totalStudents}`,
    r.pbd.achievedCount,
    r.pbd.remedialCount,
    r.pbd.tp1,
    r.pbd.tp2,
    r.pbd.tp3,
    r.pbd.tp4,
    r.pbd.tp5,
    r.pbd.tp6,
    r.reflection.replace(/\r?\n/g, ' '),
  ]);

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  // Prefix UTF-8 BOM for proper Excel rendering of Malay/Unicode characters
  return `\uFEFF${csvBody}`;
}

export function buildWordDocHtml(
  rphs: GeneratedRph[],
  profile: SchoolTeacherProfile,
  packTitle?: string
): string {
  const title = packTitle || (rphs.length === 1 ? `RPH — ${rphs[0].topic}` : 'KPM Weekly RPH Pack');

  const renderLessonHtml = (r: GeneratedRph, idx: number): string => {
    const isBm = r.language === 'BM';
    const totalMins = calculateTotalDuration(r.activities);

    const activityRows = r.activities
      .map(
        (stg) => `
        <tr>
          <td style="border:1px solid #334155;padding:6px;vertical-align:top;width:18%;">
            <strong>${escapeHtml(stg.stage)}</strong><br/>
            <span style="color:#475569;font-size:9pt;">${escapeHtml(stg.durationMinutes)} ${isBm ? 'minit' : 'mins'}</span>
          </td>
          <td style="border:1px solid #334155;padding:6px;vertical-align:top;width:30%;">${escapeHtml(stg.teacherActivity)}</td>
          <td style="border:1px solid #334155;padding:6px;vertical-align:top;width:30%;">${escapeHtml(stg.studentActivity)}</td>
          <td style="border:1px solid #334155;padding:6px;vertical-align:top;width:22%;font-size:9pt;">
            ${stg.pak21Method ? `<strong>PAK-21:</strong> ${escapeHtml(stg.pak21Method)}<br/>` : ''}
            ${stg.assessment ? `<strong>${isBm ? 'Pentaksiran' : 'Assessment'}:</strong> ${escapeHtml(stg.assessment)}` : ''}
          </td>
        </tr>`
      )
      .join('');

    const pageBreakStyle = idx < rphs.length - 1 ? 'page-break-after:always;' : '';

    return `
      <div style="${pageBreakStyle}margin-bottom:24px;">
        <div style="text-align:center;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;">
          <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;">${escapeHtml(profile.schoolName || 'SEKOLAH MENENGAH KEBANGSAAN')}</div>
          <div style="font-size:9pt;color:#475569;">${escapeHtml([profile.schoolCode, profile.district].filter(Boolean).join(' • '))}</div>
          <div style="font-size:11pt;font-weight:bold;margin-top:4px;color:#065f46;">
            ${isBm ? 'RANCANGAN PENGAJARAN HARIAN (RPH)' : 'DAILY LESSON PLAN (RPH)'}
          </div>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:9.5pt;margin-bottom:8px;">
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;width:18%;">${isBm ? 'Mata Pelajaran' : 'Subject'}</td>
            <td style="border:1px solid #334155;padding:5px;width:32%;">${escapeHtml(r.subject)}</td>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;width:18%;">${isBm ? 'Minggu / Tarikh' : 'Week / Date'}</td>
            <td style="border:1px solid #334155;padding:5px;width:32%;">${isBm ? 'Minggu' : 'Week'} ${escapeHtml(r.week)} • ${escapeHtml(r.date)} (${escapeHtml(r.day)})</td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">${isBm ? 'Tingkatan / Kelas' : 'Form / Class'}</td>
            <td style="border:1px solid #334155;padding:5px;">${escapeHtml(r.form)} — ${escapeHtml(r.className)}</td>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">${isBm ? 'Masa / Tempoh' : 'Time / Duration'}</td>
            <td style="border:1px solid #334155;padding:5px;">${escapeHtml(r.timeStart)} – ${escapeHtml(r.timeEnd)} (${escapeHtml(totalMins)} ${isBm ? 'min' : 'mins'})</td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">${isBm ? 'Tema' : 'Theme'}</td>
            <td style="border:1px solid #334155;padding:5px;">${escapeHtml(r.theme || '-')}</td>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">${isBm ? 'Kemahiran Fokus' : 'Focus Skills'}</td>
            <td style="border:1px solid #334155;padding:5px;">${escapeHtml(r.focusSkills || '-')}</td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">${isBm ? 'Tajuk' : 'Topic'}</td>
            <td colspan="3" style="border:1px solid #334155;padding:5px;font-weight:bold;">${escapeHtml(r.topic)}</td>
          </tr>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:9.5pt;margin-bottom:8px;">
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#ecfdf5;font-weight:bold;width:24%;">${isBm ? 'Standard Kandungan (SK)' : 'Content Standards (SK)'}</td>
            <td style="border:1px solid #334155;padding:5px;white-space:pre-line;">${escapeHtml(r.contentStandards || '-')}</td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#ecfdf5;font-weight:bold;">${isBm ? 'Standard Pembelajaran (SP)' : 'Learning Standards (SP)'}</td>
            <td style="border:1px solid #334155;padding:5px;white-space:pre-line;">${escapeHtml(r.learningStandards || '-')}</td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#ecfdf5;font-weight:bold;">${isBm ? 'Objektif Pembelajaran' : 'Learning Objectives'}</td>
            <td style="border:1px solid #334155;padding:5px;">
              <ol style="margin:0;padding-left:18px;">
                ${r.learningObjectives.map((obj) => `<li>${escapeHtml(obj)}</li>`).join('')}
              </ol>
            </td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#ecfdf5;font-weight:bold;">${isBm ? 'Kriteria Kejayaan' : 'Success Criteria'}</td>
            <td style="border:1px solid #334155;padding:5px;">
              <ul style="margin:0;padding-left:18px;">
                ${r.successCriteria.map((sc) => `<li>${escapeHtml(sc)}</li>`).join('')}
              </ul>
            </td>
          </tr>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:9pt;margin-bottom:8px;">
          <thead>
            <tr style="background:#0f172a;color:#ffffff;">
              <th style="border:1px solid #334155;padding:6px;text-align:left;">${isBm ? 'Fasa / Masa' : 'Stage / Duration'}</th>
              <th style="border:1px solid #334155;padding:6px;text-align:left;">${isBm ? 'Aktiviti Guru' : 'Teacher Activity'}</th>
              <th style="border:1px solid #334155;padding:6px;text-align:left;">${isBm ? 'Aktiviti Murid' : 'Student Activity'}</th>
              <th style="border:1px solid #334155;padding:6px;text-align:left;">${isBm ? 'PAK-21 / Pentaksiran' : 'PAK-21 / Assessment'}</th>
            </tr>
          </thead>
          <tbody>
            ${activityRows}
          </tbody>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:9pt;margin-bottom:8px;">
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;width:20%;">BBM / ABM</td>
            <td style="border:1px solid #334155;padding:5px;width:30%;">${escapeHtml(r.bbm.join(', '))}</td>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;width:20%;">EMK</td>
            <td style="border:1px solid #334155;padding:5px;width:30%;">${escapeHtml(r.emk.join(', '))}</td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">PAK-21</td>
            <td style="border:1px solid #334155;padding:5px;">${escapeHtml(r.pak21.join(', '))}</td>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">KBAT / HOTS</td>
            <td style="border:1px solid #334155;padding:5px;">${escapeHtml(r.hots.join(', '))}</td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">${isBm ? 'Pembezaan (Pemulihan)' : 'Differentiation (Remedial)'}</td>
            <td style="border:1px solid #334155;padding:5px;">${escapeHtml(r.differentiation.remedial)}</td>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">${isBm ? 'Pembezaan (Pengayaan)' : 'Differentiation (Enrichment)'}</td>
            <td style="border:1px solid #334155;padding:5px;">${escapeHtml(r.differentiation.enrichment)}</td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">PBD Mastery</td>
            <td colspan="3" style="border:1px solid #334155;padding:5px;">
              ${isBm ? 'Hadir' : 'Present'}: ${r.pbd.presentStudents}/${r.pbd.totalStudents} •
              ${isBm ? 'Menguasai' : 'Achieved'}: ${r.pbd.achievedCount} •
              ${isBm ? 'Pemulihan' : 'Remedial'}: ${r.pbd.remedialCount} •
              TP1:${r.pbd.tp1} | TP2:${r.pbd.tp2} | TP3:${r.pbd.tp3} | TP4:${r.pbd.tp4} | TP5:${r.pbd.tp5} | TP6:${r.pbd.tp6}
            </td>
          </tr>
          <tr>
            <td style="border:1px solid #334155;padding:5px;background:#f1f5f9;font-weight:bold;">${isBm ? 'Refleksi / Impak' : 'Reflection / Impact'}</td>
            <td colspan="3" style="border:1px solid #334155;padding:8px;min-height:40px;">${escapeHtml(r.reflection || '—')}</td>
          </tr>
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:9pt;margin-top:20px;">
          <tr>
            <td style="width:50%;padding-top:28px;border:none;">
              <div style="border-top:1px solid #334155;width:75%;padding-top:4px;">
                <strong>${isBm ? 'Disediakan oleh' : 'Prepared by'}:</strong> ${escapeHtml(profile.teacherName || '____________________')}<br/>
                <span style="color:#475569;">${escapeHtml(profile.teacherRole || (isBm ? 'Guru Mata Pelajaran' : 'Subject Teacher'))}</span>
              </div>
            </td>
            <td style="width:50%;padding-top:28px;border:none;">
              <div style="border-top:1px solid #334155;width:75%;padding-top:4px;">
                <strong>${isBm ? 'Disemak oleh' : 'Checked by'}:</strong> ${escapeHtml(profile.headOfPanelName || '____________________')}<br/>
                <span style="color:#475569;">${escapeHtml(profile.headOfPanelTitle || (isBm ? 'Ketua Panitia / GKMP' : 'Head of Panel / GKMP'))}</span>
              </div>
            </td>
          </tr>
        </table>
      </div>
    `;
  };

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: Calibri, Arial, sans-serif; color: #0f172a; font-size: 10pt; line-height: 1.35; }
  </style>
</head>
<body>
  ${rphs.map((r, i) => renderLessonHtml(r, i)).join('\n')}
</body>
</html>`;
}

function triggerBlobDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadWordDoc(filename: string, html: string): void {
  const safeName = filename.endsWith('.doc') ? filename : `${slugifyFilename(filename)}.doc`;
  triggerBlobDownload(safeName, html, 'application/msword;charset=utf-8');
}

export function downloadCsv(filename: string, csv: string): void {
  const safeName = filename.endsWith('.csv') ? filename : `${slugifyFilename(filename)}.csv`;
  triggerBlobDownload(safeName, csv, 'text/csv;charset=utf-8');
}

export function downloadJsonBackup(data: LocalDatabaseState): void {
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(
    `rph-studio-backup-${dateStr}.json`,
    JSON.stringify(data, null, 2),
    'application/json;charset=utf-8'
  );
}
