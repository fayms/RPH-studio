import type { GeneratedRph, SchoolTeacherProfile } from '../types/rph.ts';
import { calculateTotalDuration } from '../lib/rphUtils.ts';

interface A4PrintSheetProps {
  rphs: GeneratedRph[];
  profile: SchoolTeacherProfile;
  packTitle?: string;
  previewMode?: boolean;
}

export function A4PrintSheet({
  rphs,
  profile,
  packTitle,
  previewMode = false,
}: A4PrintSheetProps) {
  if (rphs.length === 0) return null;

  const containerClass = previewMode
    ? 'bg-white text-slate-900 rounded-xl border border-slate-300 shadow-inner p-6 space-y-8'
    : 'print-only';

  return (
    <div className={containerClass}>
      {rphs.length > 1 && (
        <div className="print-page-break mb-8 pb-6 border-b-2 border-slate-800">
          <div className="text-center border-b-2 border-slate-900 pb-4 mb-5">
            <div className="text-xs uppercase tracking-widest text-slate-600 font-semibold">
              Kementerian Pendidikan Malaysia • Standard KSSM
            </div>
            <h1 className="text-xl font-bold uppercase mt-1">{profile.schoolName || 'SEKOLAH MENENGAH KEBANGSAAN'}</h1>
            <div className="text-xs text-slate-600">
              {[profile.schoolCode, profile.district].filter(Boolean).join(' • ')}
            </div>
            <div className="text-base font-bold text-emerald-800 mt-3">
              {packTitle || 'Weekly RPH Pack'}
            </div>
            <div className="text-xs text-slate-600 mt-1">
              {profile.teacherName} • {rphs.length} Lessons
            </div>
          </div>

          <table className="a4-table w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="border border-slate-700 px-2 py-1.5 text-left w-8">#</th>
                <th className="border border-slate-700 px-2 py-1.5 text-left">Date / Day</th>
                <th className="border border-slate-700 px-2 py-1.5 text-left">Time</th>
                <th className="border border-slate-700 px-2 py-1.5 text-left">Class</th>
                <th className="border border-slate-700 px-2 py-1.5 text-left">Subject</th>
                <th className="border border-slate-700 px-2 py-1.5 text-left">Topic</th>
                <th className="border border-slate-700 px-2 py-1.5 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {rphs.map((r, idx) => (
                <tr key={r.id}>
                  <td className="border border-slate-700 px-2 py-1.5">{idx + 1}</td>
                  <td className="border border-slate-700 px-2 py-1.5 whitespace-nowrap">
                    {r.date} ({r.day})
                  </td>
                  <td className="border border-slate-700 px-2 py-1.5 whitespace-nowrap">
                    {r.timeStart}–{r.timeEnd}
                  </td>
                  <td className="border border-slate-700 px-2 py-1.5">{r.className}</td>
                  <td className="border border-slate-700 px-2 py-1.5">{r.subject}</td>
                  <td className="border border-slate-700 px-2 py-1.5">{r.topic}</td>
                  <td className="border border-slate-700 px-2 py-1.5 uppercase text-[10px] font-semibold">
                    {r.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rphs.map((r, idx) => {
        const isBm = r.language === 'BM';
        const totalMins = calculateTotalDuration(r.activities);
        const isLast = idx === rphs.length - 1;

        return (
          <div
            key={r.id}
            className={`${!isLast ? 'print-page-break border-b-2 border-dashed border-slate-300 pb-8 mb-8 print:border-0 print:pb-0 print:mb-0' : ''}`}
          >
            <div className="text-center border-b-2 border-slate-900 pb-2 mb-3">
              <div className="text-sm font-bold uppercase tracking-wide">
                {profile.schoolName || 'SEKOLAH MENENGAH KEBANGSAAN'}
              </div>
              <div className="text-[10px] text-slate-600">
                {[profile.schoolCode, profile.district].filter(Boolean).join(' • ')}
              </div>
              <div className="text-xs font-bold text-emerald-800 mt-1">
                {isBm ? 'RANCANGAN PENGAJARAN HARIAN (RPH)' : 'DAILY LESSON PLAN (RPH)'}
              </div>
            </div>

            <table className="a4-table w-full border-collapse text-[11px] mb-2.5">
              <tbody>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1 w-[18%]">
                    {isBm ? 'Mata Pelajaran' : 'Subject'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1 w-[32%]">{r.subject}</td>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1 w-[18%]">
                    {isBm ? 'Minggu / Tarikh' : 'Week / Date'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1 w-[32%]">
                    {isBm ? 'Minggu' : 'Week'} {r.week} • {r.date} ({r.day})
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    {isBm ? 'Tingkatan / Kelas' : 'Form / Class'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1">
                    {r.form} — {r.className}
                  </td>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    {isBm ? 'Masa / Tempoh' : 'Time / Duration'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1">
                    {r.timeStart} – {r.timeEnd} ({totalMins} {isBm ? 'minit' : 'mins'})
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    {isBm ? 'Tema' : 'Theme'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1">{r.theme || '—'}</td>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    {isBm ? 'Kemahiran Fokus' : 'Focus Skills'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1">{r.focusSkills || '—'}</td>
                </tr>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    {isBm ? 'Tajuk' : 'Topic'}
                  </td>
                  <td colSpan={3} className="border border-slate-700 px-2 py-1 font-semibold">
                    {r.topic}
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="a4-table w-full border-collapse text-[11px] mb-2.5">
              <tbody>
                <tr className="print-avoid-break">
                  <td className="border border-slate-700 bg-emerald-50 font-bold px-2 py-1 w-[24%]">
                    {isBm ? 'Standard Kandungan (SK)' : 'Content Standards (SK)'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1 whitespace-pre-line">
                    {r.contentStandards || '—'}
                  </td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="border border-slate-700 bg-emerald-50 font-bold px-2 py-1">
                    {isBm ? 'Standard Pembelajaran (SP)' : 'Learning Standards (SP)'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1 whitespace-pre-line">
                    {r.learningStandards || '—'}
                  </td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="border border-slate-700 bg-emerald-50 font-bold px-2 py-1">
                    {isBm ? 'Objektif Pembelajaran' : 'Learning Objectives'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1">
                    <ol className="list-decimal pl-4 space-y-0.5">
                      {r.learningObjectives.map((obj, i) => (
                        <li key={i}>{obj}</li>
                      ))}
                    </ol>
                  </td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="border border-slate-700 bg-emerald-50 font-bold px-2 py-1">
                    {isBm ? 'Kriteria Kejayaan' : 'Success Criteria'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1">
                    <ul className="list-disc pl-4 space-y-0.5">
                      {r.successCriteria.map((sc, i) => (
                        <li key={i}>{sc}</li>
                      ))}
                    </ul>
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="a4-table w-full border-collapse text-[10.5px] mb-2.5">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="border border-slate-700 px-2 py-1 text-left w-[18%]">
                    {isBm ? 'Fasa / Masa' : 'Stage / Duration'}
                  </th>
                  <th className="border border-slate-700 px-2 py-1 text-left w-[30%]">
                    {isBm ? 'Aktiviti Guru' : 'Teacher Activity'}
                  </th>
                  <th className="border border-slate-700 px-2 py-1 text-left w-[30%]">
                    {isBm ? 'Aktiviti Murid' : 'Student Activity'}
                  </th>
                  <th className="border border-slate-700 px-2 py-1 text-left w-[22%]">
                    {isBm ? 'PAK-21 / Pentaksiran' : 'PAK-21 / Assessment'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {r.activities.map((stg) => (
                  <tr key={stg.id} className="print-avoid-break">
                    <td className="border border-slate-700 px-2 py-1.5">
                      <div className="font-bold">{stg.stage}</div>
                      <div className="text-[10px] text-slate-600">
                        {stg.durationMinutes} {isBm ? 'minit' : 'mins'}
                      </div>
                    </td>
                    <td className="border border-slate-700 px-2 py-1.5 whitespace-pre-line">
                      {stg.teacherActivity}
                    </td>
                    <td className="border border-slate-700 px-2 py-1.5 whitespace-pre-line">
                      {stg.studentActivity}
                    </td>
                    <td className="border border-slate-700 px-2 py-1.5 text-[10px]">
                      {stg.pak21Method && (
                        <div>
                          <span className="font-semibold">PAK-21:</span> {stg.pak21Method}
                        </div>
                      )}
                      {stg.assessment && (
                        <div className="mt-0.5">
                          <span className="font-semibold">
                            {isBm ? 'Pentaksiran' : 'Assessment'}:
                          </span>{' '}
                          {stg.assessment}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table className="a4-table w-full border-collapse text-[10.5px] mb-4 print-avoid-break">
              <tbody>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1 w-[20%]">
                    BBM / ABM
                  </td>
                  <td className="border border-slate-700 px-2 py-1 w-[30%]">{r.bbm.join(', ')}</td>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1 w-[20%]">
                    EMK
                  </td>
                  <td className="border border-slate-700 px-2 py-1 w-[30%]">{r.emk.join(', ')}</td>
                </tr>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">PAK-21</td>
                  <td className="border border-slate-700 px-2 py-1">{r.pak21.join(', ')}</td>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    KBAT / HOTS
                  </td>
                  <td className="border border-slate-700 px-2 py-1">{r.hots.join(', ')}</td>
                </tr>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    {isBm ? 'Pemulihan' : 'Remedial'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1">{r.differentiation.remedial}</td>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    {isBm ? 'Pengayaan' : 'Enrichment'}
                  </td>
                  <td className="border border-slate-700 px-2 py-1">{r.differentiation.enrichment}</td>
                </tr>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    PBD Mastery
                  </td>
                  <td colSpan={3} className="border border-slate-700 px-2 py-1">
                    {isBm ? 'Hadir' : 'Present'}: {r.pbd.presentStudents}/{r.pbd.totalStudents} •{' '}
                    {isBm ? 'Menguasai' : 'Achieved'}: {r.pbd.achievedCount} •{' '}
                    {isBm ? 'Pemulihan' : 'Remedial'}: {r.pbd.remedialCount} • TP1:{r.pbd.tp1} | TP2:{r.pbd.tp2} | TP3:{r.pbd.tp3} | TP4:{r.pbd.tp4} | TP5:{r.pbd.tp5} | TP6:{r.pbd.tp6}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-700 bg-slate-100 font-bold px-2 py-1">
                    {isBm ? 'Refleksi / Impak' : 'Reflection / Impact'}
                  </td>
                  <td colSpan={3} className="border border-slate-700 px-2 py-2 min-h-[42px]">
                    {r.reflection || '—'}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-2 gap-12 pt-8 text-[10.5px] print-avoid-break">
              <div>
                <div className="border-t border-slate-800 pt-1.5 w-4/5">
                  <div className="font-bold">
                    {isBm ? 'Disediakan oleh' : 'Prepared by'}: {profile.teacherName || '________________'}
                  </div>
                  <div className="text-slate-600">
                    {profile.teacherRole || (isBm ? 'Guru Mata Pelajaran' : 'Subject Teacher')}
                  </div>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-800 pt-1.5 w-4/5">
                  <div className="font-bold">
                    {isBm ? 'Disemak oleh' : 'Checked by'}: {profile.headOfPanelName || '________________'}
                  </div>
                  <div className="text-slate-600">
                    {profile.headOfPanelTitle || (isBm ? 'Ketua Panitia / GKMP' : 'Head of Panel / GKMP')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
