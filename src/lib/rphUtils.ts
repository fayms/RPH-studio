import type {
  CurriculumExtract,
  GeneratedRph,
  PbdMasteryTracker,
  RphActivityStage,
  RphFormInput,
  RphLanguage,
  SmartSearchResult,
} from '../types/rph.ts';
import { KPM_DSKP_CORPUS } from './kpmCorpus.ts';

const EN_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const BM_DAYS = [
  'Ahad',
  'Isnin',
  'Selasa',
  'Rabu',
  'Khamis',
  'Jumaat',
  'Sabtu',
];

export function generateId(prefix = 'rph'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function deriveDayFromDate(dateStr: string, lang: RphLanguage = 'EN'): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(dt.getTime())) return '';
  const idx = dt.getUTCDay();
  return lang === 'BM' ? BM_DAYS[idx] : EN_DAYS[idx];
}

export function calculateTotalDuration(activities: RphActivityStage[]): number {
  return activities.reduce((sum, item) => {
    const mins = Number(item.durationMinutes);
    return sum + (Number.isFinite(mins) && mins > 0 ? mins : 0);
  }, 0);
}

export function calculateDurationBetweenTimes(start: string, end: string): number {
  const matchS = /^(\d{2}):(\d{2})$/.exec(start || '');
  const matchE = /^(\d{2}):(\d{2})$/.exec(end || '');
  if (!matchS || !matchE) return 60;
  const startMin = Number(matchS[1]) * 60 + Number(matchS[2]);
  const endMin = Number(matchE[1]) * 60 + Number(matchE[2]);
  const diff = endMin - startMin;
  return diff > 0 ? diff : 60;
}

export function splitLines(value: string | string[] | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  return value
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s\-•*\d.)]+(?=\s|\S)/, (m) => (/^\d+[.)]\s/.test(m) || /^[-•*]\s/.test(m) ? '' : m)).trim())
    .filter(Boolean);
}

export function splitCommaOrLine(value: string | string[] | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  return value
    .split(/[\r\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function createDefaultPbd(total = 32): PbdMasteryTracker {
  return {
    totalStudents: total,
    presentStudents: total,
    achievedCount: 0,
    remedialCount: 0,
    tp1: 0,
    tp2: 0,
    tp3: 0,
    tp4: 0,
    tp5: 0,
    tp6: 0,
    notes: '',
  };
}

export function generatePbdReflection(pbd: PbdMasteryTracker, lang: RphLanguage): string {
  const present = Math.max(0, Number(pbd.presentStudents) || 0);
  const total = Math.max(present, Number(pbd.totalStudents) || present);
  const achieved = Math.max(0, Math.min(present, Number(pbd.achievedCount) || 0));
  const remedial = Math.max(0, Number(pbd.remedialCount) || Math.max(0, present - achieved));
  const pct = present > 0 ? Math.round((achieved / present) * 100) : 0;

  const tpParts = [
    pbd.tp1 > 0 ? `TP1: ${pbd.tp1}` : '',
    pbd.tp2 > 0 ? `TP2: ${pbd.tp2}` : '',
    pbd.tp3 > 0 ? `TP3: ${pbd.tp3}` : '',
    pbd.tp4 > 0 ? `TP4: ${pbd.tp4}` : '',
    pbd.tp5 > 0 ? `TP5: ${pbd.tp5}` : '',
    pbd.tp6 > 0 ? `TP6: ${pbd.tp6}` : '',
  ].filter(Boolean);

  const tpSummary = tpParts.length > 0 ? tpParts.join(', ') : lang === 'BM' ? 'belum direkod' : 'not yet recorded';
  const extraNote = pbd.notes?.trim();

  if (lang === 'BM') {
    return [
      `Kehadiran: ${present}/${total} orang murid hadir.`,
      `${achieved}/${present} orang murid (${pct}%) berjaya mencapai objektif pembelajaran dan diberikan latihan pengayaan.`,
      `${remedial}/${present} orang murid belum menguasai objektif sepenuhnya dan akan diberikan bimbingan serta aktiviti pemulihan pada sesi PdPc berikutnya.`,
      `Taburan PBD: ${tpSummary}.`,
      extraNote ? `Catatan tambahan: ${extraNote}` : 'PdPc berjalan dengan lancar dan penglibatan murid amat menggalakkan.',
    ].join(' ');
  }

  return [
    `Attendance: ${present}/${total} pupils present.`,
    `${achieved}/${present} pupils (${pct}%) achieved the learning objectives and were assigned enrichment activities.`,
    `${remedial}/${present} pupils required further guidance and will receive targeted remedial support in the next lesson.`,
    `PBD mastery distribution: ${tpSummary}.`,
    extraNote ? `Additional notes: ${extraNote}` : 'The lesson progressed smoothly with active pupil participation.',
  ].join(' ');
}

export function createBlankRph(input?: Partial<RphFormInput>): GeneratedRph {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const language: RphLanguage = input?.language === 'BM' ? 'BM' : 'EN';
  const date = input?.date || today;
  const day = input?.day || deriveDayFromDate(date, language);
  const isBm = language === 'BM';

  const activities: RphActivityStage[] = [
    {
      id: generateId('stg'),
      stage: isBm ? 'Set Induksi (Pra-Pelajaran)' : 'Pre-Lesson (Set Induction)',
      durationMinutes: 10,
      teacherActivity: isBm
        ? 'Guru memaparkan rangsangan visual dan mengaitkan pengetahuan sedia ada murid dengan tajuk pelajaran.'
        : 'Teacher displays a visual prompt and activates pupils’ prior knowledge related to the topic.',
      studentActivity: isBm
        ? 'Murid memberi respons secara lisan dan berkongsi idea awal bersama pasangan.'
        : 'Pupils respond verbally and share initial ideas with a partner.',
      pak21Method: 'Think-Pair-Share',
      assessment: isBm ? 'Pemerhatian & Soal Jawab' : 'Observation & Q&A',
    },
    {
      id: generateId('stg'),
      stage: isBm ? 'Perkembangan PdPc (Langkah Utama)' : 'Lesson Delivery',
      durationMinutes: 40,
      teacherActivity: isBm
        ? 'Guru membimbing murid meneroka konsep utama dan memantau tugasan kumpulan.'
        : 'Teacher guides pupils through core concepts and facilitates collaborative group tasks.',
      studentActivity: isBm
        ? 'Murid berbincang dalam kumpulan, menghasilkan dapatan tugasan, dan membentangkannya.'
        : 'Pupils collaborate in groups to complete the core task and present their findings.',
      pak21Method: 'Gallery Walk',
      assessment: isBm ? 'Semakan Tugasan & Pentaksiran Rakan' : 'Task Check & Peer Assessment',
    },
    {
      id: generateId('stg'),
      stage: isBm ? 'Penutup (Pasca-Pelajaran)' : 'Post-Lesson (Closure)',
      durationMinutes: 10,
      teacherActivity: isBm
        ? 'Guru merumuskan isi pelajaran dan memberi maklum balas terhadap pencapaian objektif.'
        : 'Teacher consolidates key takeaways and provides feedback against the success criteria.',
      studentActivity: isBm
        ? 'Murid melengkapkan tiket keluar sebagai refleksi pembelajaran hari ini.'
        : 'Pupils complete an Exit Ticket summarising their main takeaway.',
      pak21Method: 'Exit Ticket',
      assessment: isBm ? 'Tiket Keluar (PBD Formatif)' : 'Exit Ticket (Formative PBD)',
    },
  ];

  const diffParts = (input?.differentiation || '').split(/Pengayaan:|Enrichment:/i);
  const remedialText = diffParts[0]?.replace(/Pemulihan:|Remedial:/i, '').trim() || (
    isBm
      ? 'Bimbingan berfokus dan rangka jawapan disediakan untuk murid yang memerlukan bantuan.'
      : 'Scaffolded sentence starters and guided vocabulary bank provided for developing learners.'
  );
  const enrichmentText = diffParts[1]?.trim() || (
    isBm
      ? 'Tugasan cabaran KBAT diberikan kepada murid yang menguasai awal.'
      : 'Extension HOTS challenge task provided for fast finishers.'
  );

  return {
    id: generateId('rph'),
    createdAt: now,
    updatedAt: now,
    status: 'draft',
    language,
    subject: input?.subject || 'Bahasa Inggeris',
    form: input?.form || 'Tingkatan 4',
    className: input?.className || '4 Amanah',
    date,
    day,
    timeStart: input?.timeStart || '08:00',
    timeEnd: input?.timeEnd || '09:00',
    week: input?.week || '1',
    theme: input?.theme || '',
    topic: input?.topic || (isBm ? 'Tajuk Pelajaran Baharu' : 'New Lesson Topic'),
    focusSkills: input?.focusSkills || '',
    contentStandards: input?.contentStandards || '',
    learningStandards: input?.learningStandards || '',
    learningObjectives: splitLines(input?.learningObjectives).length
      ? splitLines(input?.learningObjectives)
      : [
          isBm
            ? 'Pada akhir PdPc, murid dapat menerangkan konsep utama pelajaran dengan tepat.'
            : 'By the end of the lesson, pupils will be able to explain the core concept accurately.',
        ],
    successCriteria: splitLines(input?.successCriteria).length
      ? splitLines(input?.successCriteria)
      : [
          isBm
            ? 'Murid berjaya melengkapkan sekurang-kurangnya 3 tugasan latihan dengan betul.'
            : 'Pupils can complete at least 3 guided practice items correctly.',
        ],
    activities,
    bbm: splitCommaOrLine(input?.bbm).length ? splitCommaOrLine(input?.bbm) : [isBm ? 'Buku Teks' : 'Textbook', 'LCD Projector'],
    emk: splitCommaOrLine(input?.emk).length ? splitCommaOrLine(input?.emk) : ['Values / Nilai Murni'],
    pak21: splitCommaOrLine(input?.pak21).length ? splitCommaOrLine(input?.pak21) : ['Think-Pair-Share', 'Exit Ticket'],
    hots: splitCommaOrLine(input?.hots).length ? splitCommaOrLine(input?.hots) : ['Analysing / Menganalisis'],
    differentiation: {
      remedial: remedialText,
      enrichment: enrichmentText,
    },
    reflection: '',
    pbd: createDefaultPbd(32),
    notes: input?.notes || '',
  };
}

export function createSampleRph(): GeneratedRph {
  const now = new Date().toISOString();
  const date = '2026-04-13';
  const pbd: PbdMasteryTracker = {
    totalStudents: 32,
    presentStudents: 30,
    achievedCount: 25,
    remedialCount: 5,
    tp1: 0,
    tp2: 2,
    tp3: 3,
    tp4: 13,
    tp5: 9,
    tp6: 3,
    notes: 'Peer review checklist helped weaker writers structure topic sentences.',
  };

  return {
    id: 'sample-rph-f4-en-01',
    createdAt: now,
    updatedAt: now,
    status: 'completed',
    isSample: true,
    language: 'EN',
    subject: 'Bahasa Inggeris',
    form: 'Tingkatan 4',
    className: '4 Amanah',
    date,
    day: deriveDayFromDate(date, 'EN'),
    timeStart: '08:00',
    timeEnd: '09:00',
    week: '14',
    theme: 'Science and Technology',
    topic: 'Smart Devices & Digital Wellbeing (Argumentative Essay)',
    focusSkills: 'Writing & Speaking',
    contentStandards:
      '4.1 Communicate intelligibly through print and digital media on familiar topics\n4.2 Communicate with appropriate language, form and style',
    learningStandards:
      '4.1.3 Explain the main points of an idea or argument\n4.2.3 Produce an extended plan or draft and modify this appropriately in response to feedback or independently',
    learningObjectives: [
      'Identify at least 3 benefits and 3 drawbacks of smartphone use among secondary school pupils.',
      'Draft a coherent 4-paragraph argumentative essay (180–220 words) using appropriate cohesive devices.',
    ],
    successCriteria: [
      'State at least one supported argument orally during Think-Pair-Share.',
      'Complete an essay outline and write a draft with clear topic sentences, supporting evidence, and a concluding recommendation.',
      'Give 2 constructive peer-review comments using the KPM Writing Checklist.',
    ],
    activities: [
      {
        id: 'sample-stg-1',
        stage: 'Pre-Lesson (Set Induction)',
        durationMinutes: 10,
        teacherActivity:
          'Display a screen-time poll image showing 6.5 hours daily teenage usage. Ask pupils to predict their own screen time and state one positive and one negative effect.',
        studentActivity:
          'Pupils guess their daily screen time, turn to a partner (Think-Pair-Share), and share 1 key idea with the class.',
        pak21Method: 'Think-Pair-Share',
        assessment: 'Oral Response & Observation',
      },
      {
        id: 'sample-stg-2',
        stage: 'Lesson Delivery — Part 1 (Brainstorming)',
        durationMinutes: 15,
        teacherActivity:
          'Divide pupils into 6 mixed-ability groups. Distribute A3 T-charts ("Allowed in School" vs "Restricted"). Model how to pair a claim with a concrete school-life example.',
        studentActivity:
          'Groups brainstorm 3 strong arguments with examples on their T-chart. Teacher circulates to prompt deeper reasoning (KBAT).',
        pak21Method: 'Round Table',
        assessment: 'Group T-Chart Check',
      },
      {
        id: 'sample-stg-3',
        stage: 'Lesson Delivery — Part 2 (Drafting & Peer Review)',
        durationMinutes: 25,
        teacherActivity:
          'Display the PEEL paragraph frame and cohesive devices list (However, Furthermore, Consequently). Monitor individual drafting and provide targeted support to remedial learners.',
        studentActivity:
          'Pupils independently draft their 4-paragraph essay, then exchange books for a 2-star-and-a-wish peer check during a quick Gallery Walk.',
        pak21Method: 'Gallery Walk',
        assessment: 'Written Draft & Peer Assessment',
      },
      {
        id: 'sample-stg-4',
        stage: 'Post-Lesson (Closure)',
        durationMinutes: 10,
        teacherActivity:
          'Highlight 2 exemplary topic sentences from the room and recap the link between digital wellbeing and self-regulation.',
        studentActivity:
          'Pupils complete an Exit Ticket writing one cohesive device they used accurately and one area to improve next lesson.',
        pak21Method: 'Exit Ticket',
        assessment: 'Formative Exit Ticket (PBD)',
      },
    ],
    bbm: ['Full Blast Plus 4 Textbook', 'LCD Projector & Slides', 'A3 T-Chart Papers', 'PEEL Writing Frame', 'Peer-Review Checklist'],
    emk: ['ICT / Teknologi Maklumat & Komunikasi (TMK)', 'Values / Nilai Murni', 'Language / Bahasa'],
    pak21: ['Think-Pair-Share', 'Round Table', 'Gallery Walk', 'Exit Ticket'],
    hots: ['Analysing / Menganalisis', 'Evaluating / Menilai', 'Creating / Mencipta'],
    differentiation: {
      remedial:
        'Provide a printed word bank of cohesive devices and partially completed PEEL sentence starters for the two body paragraphs.',
      enrichment:
        'Challenge advanced writers to include a nuanced counter-argument paragraph with a rebuttal and formal concluding proposal.',
    },
    reflection: generatePbdReflection(pbd, 'EN'),
    pbd,
    notes: 'Sample KPM RPH pre-loaded for self-hosted testing. Feel free to edit, duplicate for another class, or delete.',
  };
}

export function sanitizeGoogleId(id: string): string {
  const cleaned = String(id || '').trim();
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(cleaned)) {
    throw new Error('Invalid Google resource ID format.');
  }
  return cleaned;
}

export function sanitizeEmailHeader(value: string): string {
  return String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E\u00A0-\u024F]/g, '')
    .trim()
    .slice(0, 240);
}

export function normalizeRph(raw: Partial<GeneratedRph>, fallbackInput?: Partial<RphFormInput>): GeneratedRph {
  const base = createBlankRph({
    language: raw.language || fallbackInput?.language || 'EN',
    subject: raw.subject || fallbackInput?.subject,
    form: raw.form || fallbackInput?.form,
    className: raw.className || fallbackInput?.className,
    date: raw.date || fallbackInput?.date,
    day: raw.day || fallbackInput?.day,
    timeStart: raw.timeStart || fallbackInput?.timeStart,
    timeEnd: raw.timeEnd || fallbackInput?.timeEnd,
    week: raw.week || fallbackInput?.week,
    theme: raw.theme || fallbackInput?.theme,
    topic: raw.topic || fallbackInput?.topic,
    focusSkills: raw.focusSkills || fallbackInput?.focusSkills,
    contentStandards: raw.contentStandards || fallbackInput?.contentStandards,
    learningStandards: raw.learningStandards || fallbackInput?.learningStandards,
    notes: raw.notes || fallbackInput?.notes,
  });

  const now = new Date().toISOString();
  const activities = Array.isArray(raw.activities) && raw.activities.length > 0
    ? raw.activities.map((stg, idx) => ({
        id: stg.id || generateId(`stg${idx + 1}`),
        stage: String(stg.stage || `Stage ${idx + 1}`),
        durationMinutes: Math.max(1, Number(stg.durationMinutes) || 10),
        teacherActivity: String(stg.teacherActivity || ''),
        studentActivity: String(stg.studentActivity || ''),
        pak21Method: String(stg.pak21Method || ''),
        assessment: String(stg.assessment || ''),
      }))
    : base.activities;

  const pbdRaw = raw.pbd || base.pbd;
  const pbd: PbdMasteryTracker = {
    totalStudents: Math.max(0, Number(pbdRaw.totalStudents) || 0),
    presentStudents: Math.max(0, Number(pbdRaw.presentStudents) || 0),
    achievedCount: Math.max(0, Number(pbdRaw.achievedCount) || 0),
    remedialCount: Math.max(0, Number(pbdRaw.remedialCount) || 0),
    tp1: Math.max(0, Number(pbdRaw.tp1) || 0),
    tp2: Math.max(0, Number(pbdRaw.tp2) || 0),
    tp3: Math.max(0, Number(pbdRaw.tp3) || 0),
    tp4: Math.max(0, Number(pbdRaw.tp4) || 0),
    tp5: Math.max(0, Number(pbdRaw.tp5) || 0),
    tp6: Math.max(0, Number(pbdRaw.tp6) || 0),
    notes: String(pbdRaw.notes || ''),
  };

  return {
    ...base,
    ...raw,
    id: raw.id || base.id,
    createdAt: raw.createdAt || now,
    updatedAt: now,
    status: raw.status === 'ready' || raw.status === 'completed' ? raw.status : 'draft',
    day: raw.day || deriveDayFromDate(raw.date || base.date, raw.language || base.language),
    learningObjectives: splitLines(raw.learningObjectives).length
      ? splitLines(raw.learningObjectives)
      : base.learningObjectives,
    successCriteria: splitLines(raw.successCriteria).length
      ? splitLines(raw.successCriteria)
      : base.successCriteria,
    activities,
    bbm: splitCommaOrLine(raw.bbm).length ? splitCommaOrLine(raw.bbm) : base.bbm,
    emk: splitCommaOrLine(raw.emk).length ? splitCommaOrLine(raw.emk) : base.emk,
    pak21: splitCommaOrLine(raw.pak21).length ? splitCommaOrLine(raw.pak21) : base.pak21,
    hots: splitCommaOrLine(raw.hots).length ? splitCommaOrLine(raw.hots) : base.hots,
    differentiation: {
      remedial: raw.differentiation?.remedial || base.differentiation.remedial,
      enrichment: raw.differentiation?.enrichment || base.differentiation.enrichment,
    },
    pbd,
    reflection: typeof raw.reflection === 'string' ? raw.reflection : base.reflection,
  };
}

export function scoreLocalSearch(
  query: string,
  rphs: GeneratedRph[],
  extracts: CurriculumExtract[],
  sourceFilter: 'all' | 'rph' | 'extract' | 'corpus' = 'all'
): SmartSearchResult[] {
  const tokens = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const calcScore = (text: string): number => {
    if (tokens.length === 0) return 1;
    const hay = text.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (hay.includes(token)) {
        score += 10;
        // Exact word bonus
        const re = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(hay)) score += 4;
      }
    }
    return score;
  };

  const results: SmartSearchResult[] = [];

  if (sourceFilter === 'all' || sourceFilter === 'rph') {
    for (const r of rphs) {
      const hay = [
        r.subject,
        r.form,
        r.className,
        r.theme,
        r.topic,
        r.focusSkills,
        r.contentStandards,
        r.learningStandards,
        r.learningObjectives.join(' '),
        r.pak21.join(' '),
      ].join(' ');
      const score = calcScore(hay);
      if (score > 0) {
        results.push({
          id: `res-rph-${r.id}`,
          rphId: r.id,
          source: 'rph',
          title: r.topic || `${r.subject} (${r.className})`,
          subtitle: `${r.form} • ${r.subject} • Class ${r.className} • ${r.date}`,
          snippet: r.learningStandards || r.learningObjectives.join(' • '),
          subject: r.subject,
          form: r.form,
          language: r.language,
          theme: r.theme,
          topic: r.topic,
          contentStandards: r.contentStandards,
          learningStandards: r.learningStandards,
          focusSkills: r.focusSkills,
          score: score + 2,
        });
      }
    }
  }

  if (sourceFilter === 'all' || sourceFilter === 'extract') {
    for (const ex of extracts) {
      const hay = [
        ex.fileName,
        ex.subject,
        ex.form,
        ex.theme,
        ex.topic,
        ex.contentStandards,
        ex.learningStandards,
        ex.summary,
        ex.keyConcepts.join(' '),
      ].join(' ');
      const score = calcScore(hay);
      if (score > 0) {
        results.push({
          id: `res-ext-${ex.id}`,
          source: 'extract',
          title: ex.topic || ex.fileName,
          subtitle: `${ex.form || 'Secondary'} • ${ex.subject || 'Document'} • ${ex.fileName}`,
          snippet: ex.summary || ex.learningStandards,
          subject: ex.subject,
          form: ex.form,
          language: 'EN',
          theme: ex.theme,
          topic: ex.topic,
          contentStandards: ex.contentStandards,
          learningStandards: ex.learningStandards,
          score: score + 1,
        });
      }
    }
  }

  if (sourceFilter === 'all' || sourceFilter === 'corpus') {
    for (const c of KPM_DSKP_CORPUS) {
      const hay = [
        c.subject,
        c.form,
        c.theme,
        c.topic,
        c.focusSkills,
        c.contentStandards,
        c.learningStandards,
        c.summary,
        c.suggestedPak21.join(' '),
        c.suggestedEmk.join(' '),
      ].join(' ');
      const score = calcScore(hay);
      if (score > 0) {
        results.push({
          id: `res-corp-${c.id}`,
          source: 'corpus',
          title: c.topic,
          subtitle: `${c.form} • ${c.subject} • ${c.theme}`,
          snippet: `${c.summary} — ${c.learningStandards.split('\n')[0]}`,
          subject: c.subject,
          form: c.form,
          language: c.language,
          theme: c.theme,
          topic: c.topic,
          contentStandards: c.contentStandards,
          learningStandards: c.learningStandards,
          focusSkills: c.focusSkills,
          score,
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export function slugifyFilename(value: string): string {
  return String(value || 'rph')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'rph';
}
