import type { KpmCorpusItem, RphFormInput } from '../types/rph.ts';

export const KPM_FORMS = [
  'Tingkatan 1',
  'Tingkatan 2',
  'Tingkatan 3',
  'Tingkatan 4',
  'Tingkatan 5',
];

export const KPM_SUBJECTS = [
  'Bahasa Inggeris',
  'Bahasa Melayu',
  'Matematik',
  'Matematik Tambahan',
  'Sains',
  'Fizik',
  'Kimia',
  'Biologi',
  'Sejarah',
  'Geografi',
  'Pendidikan Islam',
  'Pendidikan Moral',
  'Reka Bentuk dan Teknologi (RBT)',
  'Asas Sains Komputer (ASK)',
  'Sains Komputer',
  'Prinsip Perakaunan',
  'Ekonomi',
  'Perniagaan',
  'Pendidikan Jasmani dan Kesihatan (PJK)',
  'Pendidikan Seni Visual (PSV)',
];

export const PAK21_OPTIONS = [
  'Think-Pair-Share',
  'Gallery Walk',
  'Jigsaw Reading',
  'Round Table',
  'Hot Seat',
  '3 Stray 1 Stay',
  'Exit Ticket',
  'Role Play',
  'Rally Robin',
  'One Stay Two Stray',
  'Pembentangan Kumpulan',
  'Peta i-THINK',
];

export const EMK_OPTIONS = [
  'Language / Bahasa',
  'Science & Technology / Sains dan Teknologi',
  'Environmental Sustainability / Kelestarian Alam Sekitar',
  'Values / Nilai Murni',
  'ICT / Teknologi Maklumat & Komunikasi (TMK)',
  'Creativity & Innovation / Kreativiti dan Inovasi',
  'Entrepreneurship / Keusahawanan',
  'Patriotism / Patriotisme',
  'Financial Education / Pendidikan Kewangan',
  'Global Sustainability / Kelestarian Global',
];

export const HOTS_OPTIONS = [
  'Applying / Mengaplikasi',
  'Analysing / Menganalisis',
  'Evaluating / Menilai',
  'Creating / Mencipta',
];

export const KPM_DSKP_CORPUS: KpmCorpusItem[] = [
  {
    id: 'corpus-bi-f4-1',
    subject: 'Bahasa Inggeris',
    form: 'Tingkatan 4',
    language: 'EN',
    theme: 'Science and Technology',
    topic: 'Smart Devices & Digital Wellbeing',
    focusSkills: 'Writing & Speaking',
    contentStandards:
      '4.1 Communicate intelligibly through print and digital media on familiar topics\n4.2 Communicate with appropriate language, form and style',
    learningStandards:
      '4.1.3 Explain the main points of an idea or argument\n4.2.3 Produce an extended plan or draft and modify this appropriately in response to feedback or independently',
    suggestedPak21: ['Think-Pair-Share', 'Gallery Walk', 'Exit Ticket'],
    suggestedEmk: ['ICT / Teknologi Maklumat & Komunikasi (TMK)', 'Values / Nilai Murni'],
    summary:
      'CEFR-aligned Form 4 writing lesson focusing on drafting balanced argumentative paragraphs about teenage smartphone use and digital citizenship.',
  },
  {
    id: 'corpus-bi-f5-1',
    subject: 'Bahasa Inggeris',
    form: 'Tingkatan 5',
    language: 'EN',
    theme: 'People and Culture',
    topic: 'Community Volunteering & Cultural Heritage',
    focusSkills: 'Reading & Speaking',
    contentStandards:
      '3.1 Understand a variety of texts by using a range of appropriate reading strategies to construct meaning\n2.1 Communicate information, ideas, opinions and feelings intelligibly on familiar topics',
    learningStandards:
      '3.1.2 Understand specific details and information in extended texts on a wide range of familiar topics\n2.1.4 Explain and justify the point of view of classmates or others',
    suggestedPak21: ['Jigsaw Reading', 'Hot Seat'],
    suggestedEmk: ['Values / Nilai Murni', 'Patriotism / Patriotisme'],
    summary:
      'Form 5 reading comprehension and oral justification lesson exploring Malaysian youth volunteering initiatives and heritage preservation.',
  },
  {
    id: 'corpus-bi-f2-1',
    subject: 'Bahasa Inggeris',
    form: 'Tingkatan 2',
    language: 'EN',
    theme: 'Health and Environment',
    topic: 'Reducing Single-Use Plastics at School',
    focusSkills: 'Listening & Speaking',
    contentStandards:
      '1.1 Understand meaning in a variety of familiar contexts\n2.3 Use appropriate communication strategies',
    learningStandards:
      '1.1.2 Understand independently specific information and details in simple longer texts\n2.3.1 Keep interaction going in longer exchanges by checking understanding',
    suggestedPak21: ['Round Table', '3 Stray 1 Stay'],
    suggestedEmk: ['Environmental Sustainability / Kelestarian Alam Sekitar'],
    summary:
      'CEFR A2/B1 Form 2 listening and speaking lesson proposing practical plastic-reduction campaigns in the school canteen.',
  },
  {
    id: 'corpus-bm-f4-1',
    subject: 'Bahasa Melayu',
    form: 'Tingkatan 4',
    language: 'BM',
    theme: 'Kesihatan dan Kebersihan',
    topic: 'Amalan Gaya Hidup Sihat dalam Kalangan Remaja',
    focusSkills: 'Menulis & Bertutur',
    contentStandards:
      '3.4 Menulis untuk menghasilkan sesuatu penulisan secara terancang.\n1.6 Mempersembahkan maklumat secara lisan tentang sesuatu perkara dalam pelbagai situasi.',
    learningStandards:
      '3.4.2 Menulis pelbagai jenis perenggan pendahuluan yang menepati tema menggunakan laras bahasa yang sesuai dan gramatis.\n1.6.1 Menyampaikan maklumat yang betul dan tepat dalam bentuk pembentangan serta perbahasan dengan jelas.',
    suggestedPak21: ['Round Table', 'Gallery Walk', 'Pembentangan Kumpulan'],
    suggestedEmk: ['Values / Nilai Murni', 'Language / Bahasa'],
    summary:
      'PdPc Bahasa Melayu Tingkatan 4 berfokuskan teknik penulisan perenggan pendahuluan karangan respons terbuka dan pembentangan isi tersurat/tersirat.',
  },
  {
    id: 'corpus-math-f3-1',
    subject: 'Matematik',
    form: 'Tingkatan 3',
    language: 'BM',
    theme: 'Perkaitan dan Algebra',
    topic: 'Garis Lurus (Kecerunan dan Pintasan-y)',
    focusSkills: 'Penyelesaian Masalah & Penaakulan',
    contentStandards: '9.1 Garis Lurus',
    learningStandards:
      '9.1.1 Membuat perkaitan antara persamaan y = mx + c dengan kecerunan dan pintasan-y, dan seterusnya membuat generalisasi tentang persamaan garis lurus.\n9.1.2 Menyiasat dan mentafsir persamaan garis lurus dalam bentuk lain seperti ax + by = c.',
    suggestedPak21: ['Think-Pair-Share', 'Exit Ticket', 'Peta i-THINK'],
    suggestedEmk: ['Science & Technology / Sains dan Teknologi', 'ICT / Teknologi Maklumat & Komunikasi (TMK)'],
    summary:
      'Penerokaan hubungan kecerunan (m) dan pintasan-y (c) melalui graf interaktif dan latih tubi terbeza.',
  },
  {
    id: 'corpus-sci-f4-1',
    subject: 'Sains',
    form: 'Tingkatan 4',
    language: 'BM',
    theme: 'Penyenggaraan dan Kesinambungan Hidup',
    topic: 'Teknik Mengukur Parameter Kesihatan Badan (Suhu Badan & Kadar Denyutan Nadi)',
    focusSkills: 'Eksperimen & Inkuiri',
    contentStandards: '3.1 Suhu Badan\n3.2 Kadar Denyutan Nadi',
    learningStandards:
      '3.1.1 Mengukur suhu badan menggunakan teknik yang betul.\n3.2.1 Menjalankan eksperimen bagi menentukan kadar denyutan nadi manusia.',
    suggestedPak21: ['Jigsaw Reading', 'Gallery Walk'],
    suggestedEmk: ['Science & Technology / Sains dan Teknologi', 'Values / Nilai Murni'],
    summary:
      'Aktiviti amali pengukuran parameter kesihatan badan secara berkumpulan dengan analisis pemboleh ubah dan tafsiran data.',
  },
  {
    id: 'corpus-sej-f5-1',
    subject: 'Sejarah',
    form: 'Tingkatan 5',
    language: 'BM',
    theme: 'Kedaulatan Negara',
    topic: 'Konsep Kedaulatan dan Ciri Negara Berdaulat',
    focusSkills: 'Pemikiran Sejarah & Nilai Sivik',
    contentStandards: '12.1 Konsep Kedaulatan',
    learningStandards:
      '12.1.1 Menyatakan konsep kedaulatan.\n12.1.2 Menerangkan ciri negara berdaulat.\nK12.1.5 Menerangkan kepentingan mewujudkan negara berdaulat.',
    suggestedPak21: ['Peta i-THINK', 'Hot Seat', 'Exit Ticket'],
    suggestedEmk: ['Patriotism / Patriotisme', 'Values / Nilai Murni'],
    summary:
      'Pengajaran konsep kedaulatan negara Malaysia serta aplikasi nilai sivik dan semangat patriotisme melalui peta buih dan perbincangan kes.',
  },
];

export interface KpmPreset {
  id: string;
  label: string;
  badge: string;
  data: Partial<RphFormInput>;
}

export const KPM_PRESETS: KpmPreset[] = [
  {
    id: 'preset-en-f4-writing',
    label: 'Form 4 English — Argumentative Writing',
    badge: 'EN • CEFR',
    data: {
      language: 'EN',
      subject: 'Bahasa Inggeris',
      form: 'Tingkatan 4',
      className: '4 Amanah',
      theme: 'Science and Technology',
      topic: 'Should Smartphones Be Allowed in Secondary Schools?',
      focusSkills: 'Writing & Speaking',
      contentStandards:
        '4.1 Communicate intelligibly through print and digital media on familiar topics\n4.2 Communicate with appropriate language, form and style',
      learningStandards:
        '4.1.3 Explain the main points of an idea or argument\n4.2.3 Produce an extended plan or draft and modify this appropriately',
      learningObjectives:
        'By the end of the lesson, pupils will be able to:\n1. Identify at least 3 pros and 3 cons of smartphone use in schools.\n2. Draft a structured 4-paragraph argumentative essay using cohesive devices.',
      successCriteria:
        'Pupils can:\n1. List relevant arguments with supporting examples on a mini whiteboard.\n2. Write an introduction, two body paragraphs, and a conclusion (180–220 words).',
      bbm: 'Textbook (Full Blast Plus 4), LCD Projector, Mini Whiteboards, Essay Checklist',
      emk: 'ICT / Teknologi Maklumat & Komunikasi (TMK), Values / Nilai Murni',
      pak21: 'Think-Pair-Share, Gallery Walk, Exit Ticket',
      hots: 'Analysing / Menganalisis, Evaluating / Menilai',
      differentiation:
        'Remedial: Sentence starters and word bank provided. Enrichment: Write a counter-argument rebuttal paragraph.',
    },
  },
  {
    id: 'preset-bm-f4-karangan',
    label: 'Tingkatan 4 BM — Karangan Gaya Hidup Sihat',
    badge: 'BM • KSSM',
    data: {
      language: 'BM',
      subject: 'Bahasa Melayu',
      form: 'Tingkatan 4',
      className: '4 Bestari',
      theme: 'Kesihatan dan Kebersihan',
      topic: 'Amalan Gaya Hidup Sihat dalam Kalangan Remaja',
      focusSkills: 'Menulis & Bertutur',
      contentStandards:
        '3.4 Menulis untuk menghasilkan sesuatu penulisan secara terancang.\n1.6 Mempersembahkan maklumat secara lisan dalam pelbagai situasi.',
      learningStandards:
        '3.4.2 Menulis perenggan pendahuluan yang menepati tema menggunakan laras bahasa yang sesuai.\n1.6.1 Menyampaikan maklumat dengan jelas dan bertatasusila.',
      learningObjectives:
        'Pada akhir PdPc, murid dapat:\n1. Mengenal pasti sekurang-kurangnya 3 isi utama berkaitan amalan gaya hidup sihat.\n2. Menghasilkan satu perenggan pendahuluan karangan respons terbuka menggunakan formula ARAS.',
      successCriteria:
        'Murid berjaya:\n1. Membentangkan peta minda kumpulan secara ringkas.\n2. Menulis pendahuluan 60–80 patah perkataan yang mengandungi ayat tema, isu, dan arah.',
      bbm: 'Buku Teks BM Tingkatan 4, Keratan Akhbar Digital, Kertas Sebak, Pen Penanda',
      emk: 'Values / Nilai Murni, Language / Bahasa',
      pak21: 'Round Table, Gallery Walk',
      hots: 'Mengaplikasi, Menganalisis',
      differentiation:
        'Pemulihan: Rangka ayat dan senarai penanda wacana disediakan. Pengayaan: Tambah satu peribahasa yang relevan secara tepat.',
    },
  },
  {
    id: 'preset-math-f3-linear',
    label: 'Tingkatan 3 Matematik — Garis Lurus',
    badge: 'BM • STEM',
    data: {
      language: 'BM',
      subject: 'Matematik',
      form: 'Tingkatan 3',
      className: '3 Cekal',
      theme: 'Perkaitan dan Algebra',
      topic: 'Kecerunan dan Pintasan-y bagi Garis Lurus y = mx + c',
      focusSkills: 'Penyelesaian Masalah & Penaakulan',
      contentStandards: '9.1 Garis Lurus',
      learningStandards:
        '9.1.1 Membuat perkaitan antara persamaan y = mx + c dengan kecerunan dan pintasan-y.\n9.1.2 Menukar persamaan bentuk ax + by = c kepada y = mx + c.',
      learningObjectives:
        'Pada akhir PdPc, murid dapat:\n1. Menentukan nilai kecerunan (m) dan pintasan-y (c) daripada 5 persamaan garis lurus.\n2. Melakar sekurang-kurangnya 2 graf garis lurus dengan tepat berdasarkan persamaan.',
      successCriteria:
        'Murid berjaya:\n1. Menyelesaikan 4 daripada 5 soalan penukaran bentuk persamaan secara berpasangan.\n2. Menanda titik pintasan-y dan melukis garis lurus dengan tepat pada satah Cartes.',
      bbm: 'Buku Teks Matematik T3, GeoGebra / Paparan LCD, Kertas Graf, Kad Tugasan',
      emk: 'Science & Technology / Sains dan Teknologi, ICT / Teknologi Maklumat & Komunikasi (TMK)',
      pak21: 'Think-Pair-Share, Exit Ticket',
      hots: 'Mengaplikasi, Menganalisis',
      differentiation:
        'Pemulihan: Lembaran kerja berpandu dengan persamaan kecerunan positif. Pengayaan: Soalan KBAT melibatkan garis selari.',
    },
  },
  {
    id: 'preset-sci-f4-pulse',
    label: 'Tingkatan 4 Sains — Kadar Denyutan Nadi',
    badge: 'BM • AMALI',
    data: {
      language: 'BM',
      subject: 'Sains',
      form: 'Tingkatan 4',
      className: '4 Dinamik',
      theme: 'Penyenggaraan dan Kesinambungan Hidup',
      topic: 'Faktor yang Mempengaruhi Kadar Denyutan Nadi Manusia',
      focusSkills: 'Eksperimen & Kemahiran Proses Sains',
      contentStandards: '3.2 Kadar Denyutan Nadi',
      learningStandards:
        '3.2.1 Menjalankan eksperimen bagi menentukan kadar denyutan nadi manusia.\n3.2.2 Berkomunikasi tentang faktor yang mempengaruhi kadar denyutan nadi.',
      learningObjectives:
        'Pada akhir PdPc, murid dapat:\n1. Mengukur kadar denyutan nadi semasa rehat dan selepas aktiviti cergas dengan tepat.\n2. Membuat kesimpulan tentang hubungan antara aktiviti fizikal dengan kadar denyutan nadi.',
      successCriteria:
        'Murid berjaya:\n1. Merekod bacaan nadi ahli kumpulan dalam jadual dengan unit bpm yang betul.\n2. Menyatakan sekurang-kurangnya 3 faktor lain yang mempengaruhi kadar denyutan nadi.',
      bbm: 'Jam randik, Lembaran Amali, Buku Teks Sains T4, Carta Graf Mini',
      emk: 'Science & Technology / Sains dan Teknologi, Values / Nilai Murni',
      pak21: 'Jigsaw Reading, Gallery Walk',
      hots: 'Menganalisis, Menilai',
      differentiation:
        'Pemulihan: Jadual data separa lengkap disediakan. Pengayaan: Bina graf bar perbandingan dan ramalkan kesan umur serta jantina.',
    },
  },
];
