export type SoundTopicId = 'final_ed' | 'final_s' | 'stress' | 'intonation' | 'silent';

export interface SoundExampleGroup {
  label: string;
  ruleEn: string;
  ruleAr: string;
  words: string[];
}

export interface SoundQuestion {
  id: string;
  prompt: string;
  target: string;
  options: string[];
  correctIndex: number;
  explanationEn: string;
  explanationAr: string;
}

export interface SoundTopic {
  id: SoundTopicId;
  title: string;
  titleAr: string;
  shortDesc: string;
  overviewEn: string;
  overviewAr: string;
  groups: SoundExampleGroup[];
  questions: SoundQuestion[];
}

const FINAL_ED_ITEMS: { word: string; sound: '/t/' | '/d/' | '/ɪd/'; why: string }[] = [
  { word: 'enforced', sound: '/t/', why: 'ends in voiceless /s/ sound' },
  { word: 'launched', sound: '/t/', why: 'ends in voiceless /tʃ/ (ch)' },
  { word: 'published', sound: '/t/', why: 'ends in voiceless /ʃ/ (sh)' },
  { word: 'punished', sound: '/t/', why: 'ends in voiceless /ʃ/ (sh)' },
  { word: 'established', sound: '/t/', why: 'ends in voiceless /ʃ/ (sh)' },
  { word: 'laughed', sound: '/t/', why: 'ends in voiceless /f/ sound' },
  { word: 'developed', sound: '/t/', why: 'ends in voiceless /p/' },
  { word: 'tracked', sound: '/t/', why: 'ends in voiceless /k/' },
  { word: 'helped', sound: '/t/', why: 'ends in voiceless /p/' },
  { word: 'hoped', sound: '/t/', why: 'ends in voiceless /p/' },
  { word: 'thanked', sound: '/t/', why: 'ends in voiceless /k/' },
  { word: 'collapsed', sound: '/t/', why: 'ends in voiceless /s/' },
  { word: 'vanished', sound: '/t/', why: 'ends in voiceless /ʃ/' },
  { word: 'researched', sound: '/t/', why: 'ends in voiceless /tʃ/' },
  { word: 'confessed', sound: '/t/', why: 'ends in voiceless /s/' },
  { word: 'bribed', sound: '/d/', why: 'ends in voiced /b/' },
  { word: 'embezzled', sound: '/d/', why: 'ends in voiced /l/' },
  { word: 'forged', sound: '/d/', why: 'ends in voiced /dʒ/' },
  { word: 'smuggled', sound: '/d/', why: 'ends in voiced /l/' },
  { word: 'laundered', sound: '/d/', why: 'ends in voiced /r/' },
  { word: 'exposed', sound: '/d/', why: 'ends in voiced /z/' },
  { word: 'deceived', sound: '/d/', why: 'ends in voiced /v/' },
  { word: 'banned', sound: '/d/', why: 'ends in voiced /n/' },
  { word: 'curbed', sound: '/d/', why: 'ends in voiced /b/' },
  { word: 'discovered', sound: '/d/', why: 'ends in voiced /r/' },
  { word: 'preserved', sound: '/d/', why: 'ends in voiced /v/' },
  { word: 'improved', sound: '/d/', why: 'ends in voiced /v/' },
  { word: 'achieved', sound: '/d/', why: 'ends in voiced /v/' },
  { word: 'explored', sound: '/d/', why: 'ends in voiced /r/' },
  { word: 'prosecuted', sound: '/ɪd/', why: 'ends in /t/ sound' },
  { word: 'eradicated', sound: '/ɪd/', why: 'ends in /t/ sound' },
  { word: 'boycotted', sound: '/ɪd/', why: 'ends in /t/ sound' },
  { word: 'audited', sound: '/ɪd/', why: 'ends in /t/ sound' },
  { word: 'evaded', sound: '/ɪd/', why: 'ends in /d/ sound' },
  { word: 'exploited', sound: '/ɪd/', why: 'ends in /t/ sound' },
  { word: 'defrauded', sound: '/ɪd/', why: 'ends in /d/ sound' },
  { word: 'excavated', sound: '/ɪd/', why: 'ends in /t/ sound' },
  { word: 'graduated', sound: '/ɪd/', why: 'ends in /t/ sound' },
  { word: 'orbited', sound: '/ɪd/', why: 'ends in /t/ sound' },
  { word: 'collided', sound: '/ɪd/', why: 'ends in /d/ sound' },
  { word: 'persuaded', sound: '/ɪd/', why: 'ends in /d/ sound' },
  { word: 'inspected', sound: '/ɪd/', why: 'ends in /t/ sound' },
];

const FINAL_S_ITEMS: { word: string; sound: '/s/' | '/z/' | '/ɪz/'; why: string }[] = [
  { word: 'ethics', sound: '/s/', why: 'ends in voiceless /k/' },
  { word: 'audits', sound: '/s/', why: 'ends in voiceless /t/' },
  { word: 'markets', sound: '/s/', why: 'ends in voiceless /t/' },
  { word: 'contracts', sound: '/s/', why: 'ends in voiceless /t/' },
  { word: 'beliefs', sound: '/s/', why: 'ends in voiceless /f/' },
  { word: 'laughs', sound: '/s/', why: 'ends in voiceless /f/ sound' },
  { word: 'stops', sound: '/s/', why: 'ends in voiceless /p/' },
  { word: 'books', sound: '/s/', why: 'ends in voiceless /k/' },
  { word: 'planets', sound: '/s/', why: 'ends in voiceless /t/' },
  { word: 'proofs', sound: '/s/', why: 'ends in voiceless /f/' },
  { word: 'banks', sound: '/s/', why: 'ends in voiceless /k/' },
  { word: 'rights', sound: '/s/', why: 'ends in voiceless /t/' },
  { word: 'laws', sound: '/z/', why: 'ends in vowel sound' },
  { word: 'bribes', sound: '/z/', why: 'ends in voiced /b/' },
  { word: 'brands', sound: '/z/', why: 'ends in voiced /d/' },
  { word: 'stars', sound: '/z/', why: 'ends in voiced /r/' },
  { word: 'consumers', sound: '/z/', why: 'ends in voiced /r/' },
  { word: 'values', sound: '/z/', why: 'ends in vowel sound' },
  { word: 'ruins', sound: '/z/', why: 'ends in voiced /n/' },
  { word: 'schools', sound: '/z/', why: 'ends in voiced /l/' },
  { word: 'feelings', sound: '/z/', why: 'ends in voiced /ŋ/' },
  { word: 'bags', sound: '/z/', why: 'ends in voiced /g/' },
  { word: 'cities', sound: '/z/', why: 'ends in vowel sound' },
  { word: 'lives', sound: '/z/', why: 'ends in voiced /v/' },
  { word: 'taxes', sound: '/ɪz/', why: 'ends in sibilant /ks/' },
  { word: 'judges', sound: '/ɪz/', why: 'ends in sibilant /dʒ/' },
  { word: 'prices', sound: '/ɪz/', why: 'ends in sibilant /s/' },
  { word: 'churches', sound: '/ɪz/', why: 'ends in sibilant /tʃ/' },
  { word: 'washes', sound: '/ɪz/', why: 'ends in sibilant /ʃ/' },
  { word: 'matches', sound: '/ɪz/', why: 'ends in sibilant /tʃ/' },
  { word: 'bridges', sound: '/ɪz/', why: 'ends in sibilant /dʒ/' },
  { word: 'boxes', sound: '/ɪz/', why: 'ends in sibilant /ks/' },
  { word: 'causes', sound: '/ɪz/', why: 'ends in sibilant /z/' },
  { word: 'encourages', sound: '/ɪz/', why: 'ends in sibilant /dʒ/' },
  { word: 'watches', sound: '/ɪz/', why: 'ends in sibilant /tʃ/' },
  { word: 'practices', sound: '/ɪz/', why: 'ends in sibilant /s/' },
];

const STRESS_ITEMS: { word: string; pattern: string; syllables: string; why: string }[] = [
  { word: 'corRUPtion', pattern: '2nd syllable', syllables: 'cor-RUP-tion', why: 'Words ending in -tion / -sion carry stress on the syllable just before the suffix.' },
  { word: 'inTEGrity', pattern: '2nd syllable', syllables: 'in-TEG-ri-ty', why: 'Words ending in -ity carry stress on the 3rd syllable from the end (ante-penultimate).' },
  { word: 'transPARency', pattern: '2nd syllable', syllables: 'trans-PAR-en-cy', why: 'Words ending in -cy / -ty / -phy / -gy stress the syllable before the ending group.' },
  { word: 'sciENtific', pattern: '3rd syllable', syllables: 'sci-en-TIF-ic', why: 'Words ending in -ic / -ical stress the syllable immediately preceding -ic.' },
  { word: 'eduCAtion', pattern: '3rd syllable', syllables: 'e-du-CA-tion', why: 'Stress always falls immediately before -tion.' },
  { word: 'ETHical', pattern: '1st syllable', syllables: 'ETH-i-cal', why: '3-syllable adjectives in -ical stress the syllable directly before -ic.' },
  { word: 'acCOUNTability', pattern: '4th syllable', syllables: 'ac-count-a-BIL-i-ty', why: 'Stress falls on the syllable right before -ity.' },
  { word: 'deCEPtion', pattern: '2nd syllable', syllables: 'de-CEP-tion', why: 'Stress falls immediately before -tion.' },
  { word: 'PROduct (noun)', pattern: '1st syllable', syllables: 'PRO-duct', why: 'Most 2-syllable nouns stress the FIRST syllable.' },
  { word: 'proDUCE (verb)', pattern: '2nd syllable', syllables: 'pro-DUCE', why: 'Most 2-syllable verbs stress the SECOND syllable.' },
  { word: 'EXport (noun)', pattern: '1st syllable', syllables: 'EX-port', why: '2-syllable noun → 1st syllable stress.' },
  { word: 'exPORT (verb)', pattern: '2nd syllable', syllables: 'ex-PORT', why: '2-syllable verb → 2nd syllable stress.' },
  { word: 'ecoNOMic', pattern: '3rd syllable', syllables: 'e-co-NOM-ic', why: 'Ending in -ic → stress right before -ic.' },
  { word: 'deMOcracy', pattern: '2nd syllable', syllables: 'de-MOC-ra-cy', why: 'Ending in -cy → 3rd syllable from the end.' },
  { word: 'arCHAEOlogy', pattern: '3rd syllable', syllables: 'ar-chae-OL-o-gy', why: 'Ending in -logy → stress the syllable before -logy.' },
  { word: 'asTROnomy', pattern: '2nd syllable', syllables: 'as-TRON-o-my', why: 'Ending in -nomy → 3rd syllable from the end.' },
  { word: 'soLIDarity', pattern: '3rd syllable', syllables: 'so-li-DAR-i-ty', why: 'Ending in -ity → stress immediately before -ity.' },
  { word: 'REcord (noun)', pattern: '1st syllable', syllables: 'RE-cord', why: '2-syllable noun → 1st syllable stress.' },
  { word: 'reCORD (verb)', pattern: '2nd syllable', syllables: 're-CORD', why: '2-syllable verb → 2nd syllable stress.' },
  { word: 'phiLOSophy', pattern: '2nd syllable', syllables: 'phi-LOS-o-phy', why: 'Ending in -phy → 3rd syllable from the end.' },
];

const INTONATION_ITEMS: { sentence: string; arrow: 'Falling (↘)' | 'Rising (↗)' | 'Fall-Rise (↘↗)'; why: string }[] = [
  { sentence: 'Why is bribery dangerous for society?', arrow: 'Falling (↘)', why: 'Wh-questions (Who, What, Where, Why, How) take falling intonation.' },
  { sentence: 'Do you think corruption can be stopped?', arrow: 'Rising (↗)', why: 'Yes/No questions normally end with rising intonation.' },
  { sentence: 'What a remarkable achievement!', arrow: 'Falling (↘)', why: 'Exclamations fall at the end to show certainty or strong feeling.' },
  { sentence: 'Check the expiry date carefully.', arrow: 'Falling (↘)', why: 'Commands and direct advice take falling intonation.' },
  { sentence: 'Did she report the embezzlement?', arrow: 'Rising (↗)', why: 'Auxiliary-started Yes/No questions rise at the end.' },
  { sentence: 'We bought apples, dates, olives, and honey.', arrow: 'Fall-Rise (↘↗)', why: 'Unfinished items in a list rise, while the final item falls.' },
  { sentence: 'Honesty matters, doesn’t it? (seeking confirmation)', arrow: 'Falling (↘)', why: 'Question tags expecting agreement use falling intonation.' },
  { sentence: 'You haven’t forgotten your exam ID, have you? (real doubt)', arrow: 'Rising (↗)', why: 'Genuine uncertainty in a question tag uses rising intonation.' },
  { sentence: 'Where did ancient Phoenicians trade?', arrow: 'Falling (↘)', why: 'Wh-information questions fall at the end.' },
  { sentence: 'Is Mars larger than Earth?', arrow: 'Rising (↗)', why: 'Yes/No question → rising pitch.' },
  { sentence: 'Could you repeat that rule please?', arrow: 'Rising (↗)', why: 'Polite requests rise at the end.' },
  { sentence: 'Education transforms communities.', arrow: 'Falling (↘)', why: 'Simple declarative statements end with falling intonation.' },
  { sentence: 'When does the eclipse start?', arrow: 'Falling (↘)', why: 'Wh-question → falling intonation.' },
  { sentence: 'Are counterfeit drugs safe?', arrow: 'Rising (↗)', why: 'Yes/No question → rising intonation.' },
];

const SILENT_ITEMS: { word: string; letter: string; note: string }[] = [
  { word: 'knowledge', letter: 'k', note: 'k is silent before n at the start of a word.' },
  { word: 'honest', letter: 'h', note: 'h is silent in honest, honor, hour, and heir.' },
  { word: 'debt', letter: 'b', note: 'b is silent before t in debt, doubt, and subtle.' },
  { word: 'wrong', letter: 'w', note: 'w is silent before r (write, wrong, wrap).' },
  { word: 'castle', letter: 't', note: 't is silent in -stle / -sten (castle, listen, whistle).' },
  { word: 'whistleblower', letter: 't', note: 't is silent inside whistle.' },
  { word: 'listen', letter: 't', note: 't is silent in listen.' },
  { word: 'foreign', letter: 'g', note: 'g is silent before n (foreign, sign, design, campaign).' },
  { word: 'campaign', letter: 'g', note: 'g is silent before n.' },
  { word: 'doubt', letter: 'b', note: 'b is silent before t.' },
  { word: 'column', letter: 'n', note: 'n is silent after m at the end (column, autumn, condemn).' },
  { word: 'calm', letter: 'l', note: 'l is silent in calm, half, walk, talk, should, could.' },
  { word: 'should', letter: 'l', note: 'l is silent in modal verbs should, could, would.' },
  { word: 'psychology', letter: 'p', note: 'p is silent before s (psychology, receipt, pneumonia).' },
  { word: 'receipt', letter: 'p', note: 'p is silent inside receipt.' },
  { word: 'heir', letter: 'h', note: 'h is silent in heir (heritage).' },
  { word: 'knife', letter: 'k', note: 'k is silent before n.' },
  { word: 'write', letter: 'w', note: 'w is silent before r.' },
  { word: 'thumb', letter: 'b', note: 'b is silent after m (thumb, climb, bomb, comb).' },
  { word: 'island', letter: 's', note: 's is silent in island and aisle.' },
];

export const SOUND_TOPICS: SoundTopic[] = [
  {
    id: 'final_ed',
    title: 'Final -ed Pronunciation',
    titleAr: 'نطق نهاية -ed في الأفعال الماضية',
    shortDesc: 'Classify regular past verbs into /t/, /d/, or /ɪd/ using final consonant sound rules.',
    overviewEn: 'In English, regular past endings "-ed" are pronounced in three exact ways depending on the FINAL SOUND of the base verb — not necessarily the spelling letter.',
    overviewAr: 'يُنطق المقطع -ed في نهاية الأفعال المنتظمة بثلاث طرق محددة تعتمد على الصوت الأخير للفعل المجرد، وليس على الحرف المكتوب دائماً.',
    groups: [
      {
        label: '/t/ — Voiceless Endings',
        ruleEn: 'After voiceless consonant sounds: /p/, /k/, /f/, /s/, /ʃ/ (sh), /tʃ/ (ch), /θ/.',
        ruleAr: 'بعد الأصوات المهموسة: p, k, f, s, sh, ch, th.',
        words: ['enforced', 'launched', 'published', 'punished', 'laughed', 'developed', 'tracked', 'collapsed', 'confessed', 'hoped'],
      },
      {
        label: '/d/ — Voiced Endings',
        ruleEn: 'After vowels and voiced sounds: /b/, /g/, /v/, /z/, /dʒ/, /l/, /m/, /n/, /r/.',
        ruleAr: 'بعد الحروف الصوتية والأصوات المجهورة الأخرى: b, g, v, z, j, l, m, n, r.',
        words: ['bribed', 'embezzled', 'forged', 'smuggled', 'exposed', 'deceived', 'banned', 'discovered', 'preserved', 'improved'],
      },
      {
        label: '/ɪd/ — Extra Syllable',
        ruleEn: 'ONLY after verbs ending in /t/ or /d/ sounds. Adds one extra spoken syllable.',
        ruleAr: 'فقط بعد الأفعال المنتهية بصوت /t/ أو /d/، ويضيف مقطعاً صوتياً جديداً.',
        words: ['prosecuted', 'eradicated', 'boycotted', 'audited', 'evaded', 'exploited', 'excavated', 'graduated', 'orbited', 'collided'],
      },
    ],
    questions: FINAL_ED_ITEMS.map((item, i) => ({
      id: `fed-${i}`,
      prompt: 'How is the final "-ed" pronounced?',
      target: item.word,
      options: ['/t/', '/d/', '/ɪd/'],
      correctIndex: ['/t/', '/d/', '/ɪd/'].indexOf(item.sound),
      explanationEn: `"${item.word}" → ${item.sound} (${item.why}).`,
      explanationAr: `الكلمة "${item.word}" تُنطق بـ ${item.sound} لأنها ${item.why}.`,
    })),
  },
  {
    id: 'final_s',
    title: 'Final -s / -es Pronunciation',
    titleAr: 'نطق نهاية -s و -es',
    shortDesc: 'Master /s/, /z/, and /ɪz/ endings on plural nouns and third-person singular verbs.',
    overviewEn: 'Whether adding "-s" or "-es" to form a plural noun or present-simple verb, look at the final sound right before the ending.',
    overviewAr: 'عند إضافة -s أو -es للجمع أو للفعل في المضارع مع he/she/it، يتحدد النطق بالصوت الأخير قبل الإضافة.',
    groups: [
      {
        label: '/s/ — Voiceless Endings',
        ruleEn: 'After /p/, /t/, /k/, /f/, /θ/.',
        ruleAr: 'بعد الأصوات المهموسة: p, t, k, f, th.',
        words: ['ethics', 'audits', 'markets', 'contracts', 'beliefs', 'laughs', 'stops', 'books', 'planets', 'banks'],
      },
      {
        label: '/z/ — Voiced & Vowel Endings',
        ruleEn: 'After vowels and voiced sounds /b/, /d/, /g/, /v/, /l/, /m/, /n/, /ŋ/, /r/.',
        ruleAr: 'بعد الحروف الصوتية والأصوات المجهورة الأخرى.',
        words: ['laws', 'bribes', 'brands', 'stars', 'consumers', 'values', 'ruins', 'schools', 'feelings', 'cities'],
      },
      {
        label: '/ɪz/ — Sibilant (Hissing) Sounds',
        ruleEn: 'After /s/, /z/, /ʃ/ (sh), /tʃ/ (ch), /dʒ/ (ge/dge), /ks/ (x). Adds a syllable.',
        ruleAr: 'بعد أصوات الصفير: s, z, sh, ch, ge, x — وتضيف مقطعاً صوتياً.',
        words: ['taxes', 'judges', 'prices', 'churches', 'washes', 'matches', 'bridges', 'boxes', 'causes', 'watches'],
      },
    ],
    questions: FINAL_S_ITEMS.map((item, i) => ({
      id: `fs-${i}`,
      prompt: 'How is the final "-s / -es" pronounced?',
      target: item.word,
      options: ['/s/', '/z/', '/ɪz/'],
      correctIndex: ['/s/', '/z/', '/ɪz/'].indexOf(item.sound),
      explanationEn: `"${item.word}" → ${item.sound} (${item.why}).`,
      explanationAr: `الكلمة "${item.word}" تُنطق بـ ${item.sound} لأنها ${item.why}.`,
    })),
  },
  {
    id: 'stress',
    title: 'Word Stress & Syllables',
    titleAr: 'النبْرة (الشدّة) والمقاطع الصوتية',
    shortDesc: 'Identify the stressed syllable using BAC suffix rules (-tion, -ity, -ic, noun vs verb pairs).',
    overviewEn: 'One syllable in every multi-syllable English word is pronounced louder, longer, and higher. Memorizing four suffix patterns solves over 80% of BAC stress questions.',
    overviewAr: 'يُشدَّد مقطع صوتي واحد في كل كلمة متعددة المقاطع. إتقان قواعد اللواحق الأربع يحل معظم أسئلة النبرة في البكالوريا.',
    groups: [
      {
        label: 'Before -tion / -sion / -ic / -ical',
        ruleEn: 'Stress the syllable immediately BEFORE the suffix (penultimate).',
        ruleAr: 'تقع النبرة على المقطع الذي يسبق اللاحقة مباشرة.',
        words: ['corRUPtion', 'eduCAtion', 'deCEPtion', 'sciENtific', 'ecoNOMic', 'eLECtrical'],
      },
      {
        label: 'Before -ity / -cy / -ty / -phy / -gy',
        ruleEn: 'Stress the 3rd syllable from the end (ante-penultimate).',
        ruleAr: 'تقع النبرة على المقطع الثالث من آخر الكلمة.',
        words: ['inTEGrity', 'transPARency', 'deMOcracy', 'asTROnomy', 'phiLOSophy', 'arCHAEOlogy'],
      },
      {
        label: 'Two-Syllable Nouns vs Verbs',
        ruleEn: 'Nouns & adjectives usually stress 1st syllable; verbs stress 2nd syllable.',
        ruleAr: 'الأسماء والصفات ذات المقطعين غالباً في الأول، والأفعال في الثاني.',
        words: ['PROduct / proDUCE', 'EXport / exPORT', 'REcord / reCORD', 'CONtract / conTRACT', 'IMport / imPORT'],
      },
    ],
    questions: STRESS_ITEMS.map((item, i) => ({
      id: `st-${i}`,
      prompt: 'Which syllable receives the PRIMARY stress?',
      target: item.syllables.toLowerCase(),
      options: ['1st syllable', '2nd syllable', '3rd syllable', '4th syllable'],
      correctIndex: ['1st syllable', '2nd syllable', '3rd syllable', '4th syllable'].indexOf(item.pattern),
      explanationEn: `${item.word} (${item.syllables}) — ${item.why}`,
      explanationAr: `النبرة في "${item.syllables}" تقع على: ${item.pattern}.`,
    })),
  },
  {
    id: 'intonation',
    title: 'Intonation Patterns',
    titleAr: 'التنغيم (صعود وهبوط الصوت)',
    shortDesc: 'Distinguish falling (↘), rising (↗), and fall-rise (↘↗) pitch in questions, statements, and lists.',
    overviewEn: 'Intonation conveys attitude and grammar: whether a speaker is stating a fact, asking a genuine yes/no question, listing items, or seeking polite confirmation.',
    overviewAr: 'يحدد التنغيم (صعود الصوت أو هبوطه) معنى الجملة ونبرة المتكلم بين الجزم، السؤال، التعجب، أو التعداد.',
    groups: [
      {
        label: 'Falling Intonation (↘)',
        ruleEn: 'Statements, Wh-questions (who, what, why, where, when), commands, exclamations, confirming tags.',
        ruleAr: 'الجمل الخبرية، أسئلة Wh، الأوامر، التعجب، وأسئلة التأكيد.',
        words: ['Why is bribery harmful?', 'Close the loophole.', 'What a great essay!', 'Education builds nations.'],
      },
      {
        label: 'Rising Intonation (↗)',
        ruleEn: 'Yes/No questions, polite requests, question tags showing genuine uncertainty.',
        ruleAr: 'أسئلة نعم/لا، الطلبات المهذبة، والتأكد الحقيقي عند الشك.',
        words: ['Do you revise daily?', 'Is Mars bigger than Earth?', 'Could you repeat that?'],
      },
      {
        label: 'Fall-Rise / Listing (↘↗)',
        ruleEn: 'Voice rises on unfinished list items, then falls on the very last item.',
        ruleAr: 'يرتفع الصوت عند تعداد العناصر الأولى ويهبط عند العنصر الأخير.',
        words: ['Apples (↗), dates (↗), olives (↗), and honey (↘).'],
      },
    ],
    questions: INTONATION_ITEMS.map((item, i) => ({
      id: `in-${i}`,
      prompt: 'Choose the correct intonation pattern for this sentence:',
      target: item.sentence,
      options: ['Falling (↘)', 'Rising (↗)', 'Fall-Rise (↘↗)'],
      correctIndex: ['Falling (↘)', 'Rising (↗)', 'Fall-Rise (↘↗)'].indexOf(item.arrow),
      explanationEn: `${item.arrow}: ${item.why}`,
      explanationAr: `التنغيم المناسب هو ${item.arrow} — ${item.why}`,
    })),
  },
  {
    id: 'silent',
    title: 'Silent Letters',
    titleAr: 'الحروف الصامتة (غير المنطوقة)',
    shortDesc: 'Spot tricky unpronounced consonants frequently tested in Algerian BAC exams.',
    overviewEn: 'English keeps historical spellings containing consonants that are completely silent when spoken aloud.',
    overviewAr: 'تحتفظ كثير من الكلمات الإنجليزية بحروف مكتوبة لا تُنطق أبداً عند القراءة، وهي سؤال متكرر في البكالوريا.',
    groups: [
      {
        label: 'Silent k, w, g, p (Initial clusters)',
        ruleEn: 'kn-, wr-, gn-, ps-, pn- drop the first consonant.',
        ruleAr: 'يسقط الحرف الأول في البدايات: kn, wr, gn, ps.',
        words: ['knowledge', 'knife', 'write', 'wrong', 'foreign', 'campaign', 'psychology'],
      },
      {
        label: 'Silent b, h, n',
        ruleEn: 'mb / bt (silent b), initial h in honest/hour/heir, mn (silent n).',
        ruleAr: 'يصمت b بعد m أو قبل t، و h في honest/hour/heir، و n بعد m.',
        words: ['debt', 'doubt', 'thumb', 'honest', 'heir', 'column', 'autumn'],
      },
      {
        label: 'Silent t, l, s',
        ruleEn: '-stle / -sten (silent t), should/could/calm/walk (silent l), island (silent s).',
        ruleAr: 'يصمت t في listen/castle، و l في should/calm، و s في island.',
        words: ['whistleblower', 'listen', 'castle', 'should', 'calm', 'receipt', 'island'],
      },
    ],
    questions: SILENT_ITEMS.map((item, i) => {
      const targetLetter = item.letter.toLowerCase();
      const lowerWord = item.word.toLowerCase();
      const endsWithSilentE =
        lowerWord.endsWith('e') && targetLetter !== 'e';
      const inWord = Array.from(
        new Set(
          lowerWord
            .split('')
            .filter(
              (ch) =>
                /[a-z]/.test(ch) &&
                ch !== targetLetter &&
                !(endsWithSilentE && ch === 'e') &&
                !(lowerWord === 'knowledge' && ch === 'd') &&
                !(lowerWord === 'whistleblower' && ch === 'h')
            )
        )
      );
      const distractors = inWord.slice(0, 3);
      const sorted = Array.from(new Set([targetLetter, ...distractors])).sort();
      return {
        id: `sl-${i}`,
        prompt: 'Which letter is SILENT in this word?',
        target: item.word,
        options: sorted,
        correctIndex: sorted.indexOf(targetLetter),
        explanationEn: `${item.word}: silent "${item.letter}". ${item.note}`,
        explanationAr: `في كلمة "${item.word}" الحرف الصامت هو "${item.letter}".`,
      };
    }),
  },
];
