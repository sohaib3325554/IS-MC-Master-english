import { BacUnit, GrammarRule, GrammarTask } from '../types';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeTask(
  id: string,
  promptEn: string,
  sentence: string,
  correct: string,
  distractors: string[],
  explanationEn: string,
  explanationAr: string
): GrammarTask {
  const options = shuffle([correct, ...distractors]);
  return {
    id,
    type: 'mcq',
    promptEn,
    sentence,
    options,
    correctIndex: options.indexOf(correct),
    explanationEn,
    explanationAr,
  };
}

interface GrammarTopicBank {
  match: string[];
  deepExplanationEn: string;
  deepExplanationAr: string;
  traps: string[];
  build50: (rule: GrammarRule, unit: BacUnit) => GrammarTask[];
}

const CONDITION_PROVIDED_SUBJECTS = [
  ['governments enforce strict laws', 'corruption will decline'],
  ['companies publish transparent audits', 'investors will stay loyal'],
  ['citizens report bribery early', 'public services will improve'],
  ['schools teach civic ethics', 'fraud will decrease'],
  ['regulators punish fake dealers', 'consumers will feel safer'],
  ['officials declare their assets', 'trust will grow rapidly'],
  ['factories respect labor rules', 'workers will stay motivated'],
  ['banks monitor dirty transfers', 'money laundering will shrink'],
  ['inspectors test imported drugs', 'patients will stay protected'],
  ['youth value honest merit', 'nepotism will fade away'],
  ['courts remain truly independent', 'justice will prevail'],
  ['shops label ingredients clearly', 'buyers will choose wisely'],
  ['students revise every day', 'their exam scores will rise'],
  ['nations fund primary education', 'literacy will expand fast'],
  ['engineers protect ancient ruins', 'heritage will survive longer'],
  ['farmers conserve scarce water', 'harvests will stay reliable'],
  ['agencies track near-Earth rocks', 'cities will stay warned'],
  ['brands reject child labor', 'families will support them'],
  ['parents limit fast food', 'children will grow healthier'],
  ['neighbors help one another', 'solidarity will remain strong'],
  ['leaders act with integrity', 'citizens will trust democracy'],
  ['auditors review budgets yearly', 'embezzlement will drop'],
  ['customs check border cargo', 'smuggling will diminish'],
  ['buyers boycott fake products', 'counterfeiters will lose profits'],
  ['universities reward real research', 'plagiarism will decline'],
];

const WISH_SCENARIOS = [
  ['honest firms faced less corruption', 'honest firms face less corruption', 'present'],
  ['officials acted with transparency', 'officials act with transparency', 'present'],
  ['I knew more English synonyms', 'I know more English synonyms', 'present'],
  ['factories stopped child labor', 'factories stop child labor', 'present'],
  ['fake medicines did not exist', 'fake medicines do not exist', 'present'],
  ['students had quieter libraries', 'students have quieter libraries', 'present'],
  ['prices were fairer for families', 'prices are fairer for families', 'present'],
  ['meritocracy replaced nepotism', 'meritocracy replaces nepotism', 'present'],
  ['we lived closer to the museum', 'we live closer to the museum', 'present'],
  ['every city protected its heritage', 'every city protects its heritage', 'present'],
  ['they had reported the fraud earlier', 'they reported the fraud too late', 'past'],
  ['she had checked the expiry date', 'she did not check the expiry date', 'past'],
  ['he had kept the official warranty', 'he lost the official warranty', 'past'],
  ['we had revised all past tenses', 'we skipped revising past tenses', 'past'],
  ['the council had closed the loophole', 'the council left the loophole open', 'past'],
  ['the empire had avoided civil war', 'the empire fell into civil war', 'past'],
  ['I had read the question carefully', 'I rushed past the question', 'past'],
  ['the firm had passed the audit', 'the firm failed the audit', 'past'],
  ['authorities had banned the toxic ad', 'authorities allowed the toxic ad', 'past'],
  ['he had saved more before university', 'he spent everything before university', 'past'],
  ['citizens had stayed more vigilant', 'citizens ignored the warning signs', 'past'],
  ['the buyer had avoided fake goods', 'the buyer bought fake goods', 'past'],
  ['schools had hired more mentors', 'schools lacked mentors', 'past'],
  ['scientists had warned them sooner', 'scientists warned them too late', 'past'],
  ['they had forgiven each other', 'they remained angry for years', 'past'],
];

const HIGH_TIME_ACTIONS = [
  ['governments', 'enforced', 'strict anti-bribery laws'],
  ['authorities', 'closed', 'offshore tax loopholes'],
  ['factories', 'stopped', 'polluting local rivers'],
  ['retailers', 'removed', 'expired products from shelves'],
  ['schools', 'modernized', 'science laboratories'],
  ['citizens', 'rejected', 'unfair nepotism completely'],
  ['banks', 'tightened', 'anti-money-laundering checks'],
  ['companies', 'adopted', 'clear codes of ethics'],
  ['officials', 'published', 'public project budgets'],
  ['parents', 'encouraged', 'balanced home cooking'],
  ['students', 'started', 'daily revision schedules'],
  ['regulators', 'fined', 'deceptive advertising campaigns'],
  ['municipalities', 'restored', 'fragile historic arches'],
  ['universities', 'rewarded', 'original student research'],
  ['consumers', 'boycotted', 'unsafe counterfeit goods'],
  ['inspectors', 'audited', 'every public tender'],
  ['ministries', 'protected', 'brave whistleblowers legally'],
  ['communities', 'supported', 'rural dropout prevention'],
  ['engineers', 'upgraded', 'satellite weather sensors'],
  ['young graduates', 'pursued', 'practical vocational skills'],
  ['courts', 'prosecuted', 'repeat tax evaders'],
  ['brands', 'eliminated', 'sweatshop labor abroad'],
  ['broadcasters', 'banned', 'sugary junk-food ads'],
  ['managers', 'treated', 'every employee fairly'],
  ['learners', 'practiced', 'writing essays every week'],
];

const SO_SUCH_PAIRS: { type: 'so' | 'such'; adj: string; noun?: string; result: string }[] = [
  { type: 'so', adj: 'widespread', result: 'investors lost trust quickly' },
  { type: 'such', adj: 'major', noun: 'a scandal', result: 'the director resigned immediately' },
  { type: 'so', adj: 'corrupt', result: 'fair firms barely survived' },
  { type: 'such', adj: 'strict', noun: 'laws', result: 'tax evasion fell sharply' },
  { type: 'so', adj: 'tempting', result: 'shoppers ignored safety warnings' },
  { type: 'such', adj: 'cheap', noun: 'imitations', result: 'many buyers were deceived' },
  { type: 'so', adj: 'honest', result: 'every partner respected him' },
  { type: 'such', adj: 'clear', noun: 'an audit', result: 'donors doubled their support' },
  { type: 'so', adj: 'ancient', result: 'experts studied the stone carefully' },
  { type: 'such', adj: 'rich', noun: 'heritage', result: 'tourists visit all year long' },
  { type: 'so', adj: 'difficult', result: 'only disciplined students excelled' },
  { type: 'such', adj: 'helpful', noun: 'a mentor', result: 'the whole class passed' },
  { type: 'so', adj: 'distant', result: 'light travels for centuries' },
  { type: 'such', adj: 'vast', noun: 'a galaxy', result: 'we cannot count its stars' },
  { type: 'so', adj: 'misleading', result: 'regulators banned the campaign' },
  { type: 'such', adj: 'sugary', noun: 'snacks', result: 'doctors urged daily caution' },
  { type: 'so', adj: 'anxious', result: 'he struggled to sleep well' },
  { type: 'such', adj: 'warm', noun: 'solidarity', result: 'nobody felt abandoned' },
  { type: 'so', adj: 'severe', result: 'courts imposed record penalties' },
  { type: 'such', adj: 'a vital', noun: 'reform', result: 'citizens applauded the decree' },
  { type: 'so', adj: 'transparent', result: 'foreign firms invested eagerly' },
  { type: 'such', adj: 'strong', noun: 'evidence', result: 'the jury ruled unanimously' },
  { type: 'so', adj: 'urgent', result: 'parliament met over the weekend' },
  { type: 'such', adj: 'brave', noun: 'witnesses', result: 'the fraud network collapsed' },
  { type: 'so', adj: 'nutritious', result: 'athletes ate them daily' },
];

const CAUSE_EFFECT_PAIRS = [
  ['widespread bribery', 'investors lost confidence'],
  ['strict auditing', 'financial fraud decreased'],
  ['prolonged drought', 'the empire declined steadily'],
  ['free rural transport', 'fewer girls dropped out'],
  ['misleading advertisements', 'shoppers bought junk food'],
  ['regular exercise', 'exam anxiety dropped'],
  ['strong satellite warnings', 'coastal cities evacuated safely'],
  ['fake medicines', 'patients faced serious danger'],
  ['tax evasion', 'schools lacked essential funding'],
  ['honest leadership', 'the brand earned lasting loyalty'],
  ['community solidarity', 'families recovered faster'],
  ['poor nutrition', 'obesity rates climbed steadily'],
  ['clear warranty cards', 'buyers trusted local shops'],
  ['unfair nepotism', 'skilled graduates emigrated'],
  ['fertile river soil', 'ancient farms flourished'],
  ['heavy fines', 'illegal smuggling declined'],
  ['open recruitment exams', 'meritocracy strengthened'],
  ['chemical additives', 'parents preferred organic fruit'],
  ['careful daily revision', 'her Baccalaureate score soared'],
  ['independent courts', 'nobody acted with impunity'],
  ['digital invoicing', 'cash bribery became harder'],
  ['excessive screen time', 'teenagers slept poorly'],
  ['respectful humor', 'classroom tension faded fast'],
  ['deep-space telescopes', 'scientists mapped distant stars'],
  ['fair trade pricing', 'farmers earned dignified wages'],
];

const USED_FOR_ITEMS = [
  ['A telescope', 'observing', 'distant stars and galaxies'],
  ['A satellite', 'forecasting', 'storms and weather patterns'],
  ['GPS technology', 'guiding', 'drivers, ships, and aircraft'],
  ['An external audit', 'checking', 'corporate financial records'],
  ['A code of ethics', 'guiding', 'professional workplace conduct'],
  ['An irrigation canal', 'supplying', 'water to dry farmland'],
  ['A museum', 'preserving', 'fragile archaeological artifacts'],
  ['A scholarship', 'supporting', 'talented students financially'],
  ['A nutrition label', 'informing', 'shoppers about ingredients'],
  ['A warranty card', 'protecting', 'buyers against defective goods'],
  ['Digital invoicing', 'preventing', 'hidden cash payments'],
  ['A legal sanction', 'deterring', 'bribery and tax fraud'],
  ['Vocational training', 'preparing', 'youth for skilled trades'],
  ['A microscope', 'studying', 'tiny living organisms'],
  ['A space probe', 'collecting', 'samples from distant moons'],
  ['An observatory', 'tracking', 'near-Earth asteroids nightly'],
  ['A dictionary', 'clarifying', 'word meanings and usage'],
  ['A boycott', 'pressuring', 'unethical companies to reform'],
  ['Fair trade', 'guaranteeing', 'decent wages for farmers'],
  ['An aqueduct', 'carrying', 'fresh mountain water to cities'],
  ['A library', 'storing', 'books and historical manuscripts'],
  ['Solar panels', 'generating', 'clean renewable electricity'],
  ['Deep breathing', 'reducing', 'stress before big exams'],
  ['Plagiarism software', 'detecting', 'copied academic paragraphs'],
  ['An anti-fraud hotline', 'reporting', 'corrupt workplace practices'],
];

const PAST_PERFECT_PAIRS = [
  ['the Romans', 'had conquered', 'Carthage', 'they expanded across North Africa'],
  ['investigators', 'had gathered', 'invoices', 'they prosecuted the treasurer'],
  ['she', 'had read', 'the ingredients', 'she returned the expired box'],
  ['the empire', 'had suffered', 'droughts', 'its trade routes collapsed'],
  ['students', 'had revised', 'grammar rules', 'they passed the mock exam'],
  ['auditors', 'had uncovered', 'fake bills', 'the board fired the manager'],
  ['archaeologists', 'had excavated', 'the floor', 'they discovered mosaics'],
  ['astronomers', 'had tracked', 'the comet', 'it passed near Mars'],
  ['the firm', 'had improved', 'wages', 'worker morale increased sharply'],
  ['he', 'had saved', 'the receipt', 'the store refunded his purchase'],
  ['scholars', 'had studied', 'the Rosetta Stone', 'they deciphered hieroglyphs'],
  ['citizens', 'had protested', 'bribery', 'parliament passed new laws'],
  ['the rover', 'had analyzed', 'soil dust', 'it transmitted data to Earth'],
  ['parents', 'had removed', 'sugary snacks', 'healthy habits took root'],
  ['she', 'had apologized', 'sincerely', 'her friend forgave her quickly'],
  ['lawmakers', 'had closed', 'the loophole', 'tax revenue grew again'],
  ['merchants', 'had built', 'caravan routes', 'desert cities prospered'],
  ['the teacher', 'had explained', 'the pattern', 'everyone solved the quiz'],
  ['doctors', 'had warned', 'against trans fats', 'bakers changed recipes'],
  ['engineers', 'had checked', 'every valve', 'the rocket launched safely'],
  ['they', 'had packed', 'warm coats', 'they camped under starry skies'],
  ['the clerk', 'had refused', 'the kickback', 'she earned public praise'],
  ['scribes', 'had carved', 'the decree', 'villagers obeyed the rules'],
  ['volunteers', 'had collected', 'donations', 'flood victims received aid'],
  ['he', 'had finished', 'his essay', 'he proofread every sentence'],
];

const ED_ING_FEELINGS: [string, string, string, string][] = [
  ['inspired', 'inspiring', 'The graduation speech was very ______, so every student felt ______.', 'inspiring / inspired'],
  ['exhausted', 'exhausting', 'Revising six units felt ______, leaving the class totally ______.', 'exhausting / exhausted'],
  ['motivated', 'motivating', 'Her coach’s advice was ______ and kept the team deeply ______.', 'motivating / motivated'],
  ['anxious', 'stressful', 'Facing tough exams can feel ______, making learners ______.', 'stressful / anxious'],
  ['excited', 'exciting', 'Launching the satellite was ______; engineers felt ______.', 'exciting / excited'],
  ['shocked', 'shocking', 'The fraud scandal was ______ and left citizens ______.', 'shocking / shocked'],
  ['confused', 'confusing', 'The tiny food label looked ______ so shoppers felt ______.', 'confusing / confused'],
  ['amazed', 'amazing', 'The Timgad ruins are ______; visitors always feel ______.', 'amazing / amazed'],
  ['worried', 'worrying', 'Rising dropout figures are ______ and keep parents ______.', 'worrying / worried'],
  ['disappointed', 'disappointing', 'The fake discount was ______; loyal buyers felt ______.', 'disappointing / disappointed'],
  ['encouraged', 'encouraging', 'Higher literacy rates are ______ and make educators feel ______.', 'encouraging / encouraged'],
  ['frightened', 'frightening', 'Fake medicine risks are ______ and leave patients ______.', 'frightening / frightened'],
  ['satisfied', 'satisfying', 'Helping neighbors feels ______ and leaves volunteers ______.', 'satisfying / satisfied'],
  ['bored', 'boring', 'Memorizing without practice seems ______ so students get ______.', 'boring / bored'],
  ['interested', 'interesting', 'Ancient astronomy is ______; many teenagers are ______ in it.', 'interesting / interested'],
  ['relieved', 'relieving', 'Hearing good test results felt ______ and made him ______.', 'relieving / relieved'],
  ['surprised', 'surprising', 'The honest apology was ______ and left everyone ______.', 'surprising / surprised'],
  ['frustrated', 'frustrating', 'Unfair nepotism is ______ and makes graduates ______.', 'frustrating / frustrated'],
  ['fascinated', 'fascinating', 'Tassili cave paintings are ______; historians feel ______.', 'fascinating / fascinated'],
  ['touched', 'touching', 'The act of solidarity was ______ and left neighbors deeply ______.', 'touching / touched'],
];

const TOPIC_BANKS: GrammarTopicBank[] = [
  {
    match: ['provided that', 'as long as', 'unless', 'condition'],
    deepExplanationEn:
      'Conditional connectors ("Provided that", "As long as", "Unless") are staples of Algerian BAC exams. "Provided that" and "As long as" mean "ONLY IF" and take Present Simple in the condition clause followed by "will + base verb" in the main clause. "Unless" means "IF NOT", so the verb immediately following "unless" stays POSITIVE.',
    deepExplanationAr:
      'أدوات الشرط (Provided that / As long as / Unless) من أكثر قواعد البكالوريا تكراراً. تعني Provided that و As long as "شريطة أن / طالما أن"، ويأتي بعدها مضارع بسيط ثم will + الفعل في جواب الشرط. أما Unless فتعني "ما لم" وتحمل معنى النفي، لذلك يبقى الفعل بعدها مثبتاً دائماً.',
    traps: [
      'Never use "will" directly after "provided that", "as long as", or "unless".',
      'Never write "unless he doesn’t..." — "unless" already contains the negative meaning.',
      'When switching "If ... not" to "Unless", drop "don’t / doesn’t" and adjust third-person "-s".',
    ],
    build50: (rule) => {
      const tasks: GrammarTask[] = [];
      for (let i = 0; i < 25; i++) {
        const [cond, res] = CONDITION_PROVIDED_SUBJECTS[i];
        tasks.push(
          makeTask(
            `${rule.title}-p1-${i}`,
            'Choose the grammatically correct verb form:',
            `Provided that ${cond}, ${res.replace('will ', '______ ')}.`,
            'will',
            ['would', 'did', 'had'],
            'With "Provided that + Present Simple", use "will + base verb" in the result clause.',
            'مع Provided that + مضارع بسيط، نستخدم will + الفعل المجرد في جواب الشرط.'
          )
        );
      }
      for (let i = 0; i < 25; i++) {
        const [cond, res] = CONDITION_PROVIDED_SUBJECTS[i];
        const verbWords = cond.split(' ');
        const subject = verbWords[0];
        const rest = verbWords.slice(2).join(' ');
        const baseVerb = verbWords[1];
        const useUnless = i % 2 === 0;
        tasks.push(
          makeTask(
            `${rule.title}-p2-${i}`,
            useUnless
              ? 'Choose the connector meaning "IF ... NOT":'
              : 'Choose the connector meaning "ONLY IF":',
            useUnless
              ? `______ ${subject} ${baseVerb} ${rest}, the problem will persist.`
              : `______ ${subject} ${baseVerb} ${rest}, ${res}.`,
            useUnless ? 'Unless' : 'As long as',
            useUnless ? ['Provided that', 'As long as', 'Because of'] : ['Unless', 'Despite', 'Whereas'],
            useUnless
              ? '"Unless" introduces a negative condition ("if ... not").'
              : '"As long as" / "Provided that" introduces a positive condition ("only if").',
            useUnless
              ? 'تعبّر Unless عن شرط منفي بمعنى "ما لم".'
              : 'تعبّر As long as عن شرط إيجابي بمعنى "طالما أن".'
          )
        );
      }
      return shuffle(tasks).slice(0, 50);
    },
  },
  {
    match: ['wish', 'regret'],
    deepExplanationEn:
      'Use "wish / if only + Past Simple" to express dissatisfaction or a wish about a PRESENT situation (e.g., "I wish corruption didn’t exist"). Use "wish / if only + Past Perfect (had + V3)" to express regret about a PAST mistake that cannot be changed (e.g., "I wish I had checked the label").',
    deepExplanationAr:
      'نستخدم wish / if only + الماضي البسيط للتمني بتغيير وضع حالي غير مرضٍ. ونستخدم wish / if only + الماضي التام (had + V3) للتعبير عن الندم على فعل أو خطأ وقع في الماضي ولا يمكن تغييره.',
    traps: [
      'Always look at the time clue: "now / today" → Past Simple; "yesterday / last year / earlier" → Past Perfect.',
      'With "to be" in formal BAC English, use "were" for all subjects (e.g., "I wish it were fair").',
    ],
    build50: (rule) => {
      const tasks: GrammarTask[] = [];
      for (let i = 0; i < 50; i++) {
        const [wishClause, reality, tense] = WISH_SCENARIOS[i % WISH_SCENARIOS.length];
        const isPast = tense === 'past';
        if (i < 25) {
          const correct = isPast ? 'Past Perfect (had + V3)' : 'Past Simple (V2)';
          tasks.push(
            makeTask(
              `${rule.title}-w1-${i}`,
              'Which tense correctly follows "I wish" for this situation?',
              `Reality: ${reality}. → I wish ${wishClause}.`,
              correct,
              isPast
                ? ['Present Simple', 'Future Simple', 'Past Simple (V2)']
                : ['Present Simple', 'Future Simple', 'Past Perfect (had + V3)'],
              isPast
                ? 'Past regret requires "wish + Past Perfect (had + V3)".'
                : 'Present wish requires "wish + Past Simple (V2)".',
              isPast
                ? 'الندم على الماضي يستوجب الماضي التام (had + V3).'
                : 'التمني للحاضر يستوجب الماضي البسيط (V2).'
            )
          );
        } else {
          const prefix = isPast ? 'had' : 'were';
          tasks.push(
            makeTask(
              `${rule.title}-w2-${i}`,
              'Complete the wish / regret sentence accurately:',
              isPast
                ? `Regret about past: If only they ______ reported the issue earlier.`
                : `Present wish: I wish the market ______ fairer for small farmers today.`,
              prefix,
              isPast ? ['have', 'will', 'would'] : ['is', 'will be', 'had been'],
              isPast
                ? 'Use "had + past participle" for past regrets.'
                : 'Use "were" for present unreal wishes with the verb "be".',
              isPast ? 'نستخدم had مع اسم المفعول للندم الماضي.' : 'نستخدم were للتمني غير الواقعي في الحاضر.'
            )
          );
        }
      }
      return shuffle(tasks).slice(0, 50);
    },
  },
  {
    match: ['high time', 'about time'],
    deepExplanationEn:
      '"It is high time / It is about time + Subject + Past Simple" expresses urgent criticism that an important action should already have been taken. Although the meaning refers to the present/future, English strictly requires the Past Simple verb form!',
    deepExplanationAr:
      'يعبّر التركيب "It is high time / It is about time + الفاعل + الماضي البسيط" عن التأخر والحاجة الملحّة لإجراء ما. رغم أن المعنى يشير إلى الحاضر أو المستقبل، إلا أن القاعدة تفرض تصريف الفعل في الماضي البسيط.',
    traps: [
      'Never use the base verb or "should" after "It is high time + subject".',
      'Regular verbs take "-ed" (enforced, closed, audited); irregular verbs use V2 (took, made, built).',
    ],
    build50: (rule) => {
      const tasks: GrammarTask[] = [];
      for (let i = 0; i < 50; i++) {
        const [subj, pastVerb, rest] = HIGH_TIME_ACTIONS[i % HIGH_TIME_ACTIONS.length];
        const stemBase = pastVerb.replace(/ied$/, 'y').replace(/ed$/, '');
        const baseGuess = pastVerb === 'took' ? 'take' : stemBase.length >= 3 ? stemBase : 'act';
        const showForm = i < 25;
        tasks.push(
          makeTask(
            `${rule.title}-ht-${i}`,
            showForm
              ? 'Select the correct verb form after "It is high time":'
              : 'Select the best opening expression for this urgent advice:',
            showForm
              ? `It is high time ${subj} ______ ${rest}.`
              : `______ ${subj} ${pastVerb} ${rest}.`,
            showForm ? pastVerb : 'It is high time',
            showForm
              ? [baseGuess, `will ${baseGuess}`, `have ${pastVerb}`]
              : ['Provided that', 'Because of', 'Unless'],
            '"It is high time + subject" ALWAYS takes Past Simple (V2).',
            'يتبع تعبير It is high time + فاعل دائماً الفعل في الماضي البسيط.'
          )
        );
      }
      return shuffle(tasks).slice(0, 50);
    },
  },
  {
    match: ['so...that', 'such...that', 'result clause'],
    deepExplanationEn:
      'Result clauses connect an extreme cause to its outcome. Use "so + adjective/adverb + that" when there is NO noun attached to the adjective. Use "such + (a/an) + adjective + noun + that" whenever a noun follows the adjective.',
    deepExplanationAr:
      'تُستعمل so...that و such...that للربط بين السبب الشديد ونتيجته. نستخدم so مع الصفة أو الحال وحدهما، ونستخدم such عندما تتبع الصفة باسم (مع a/an للمفرد المعدود).',
    traps: [
      'Singular countable nouns require "such a/an" (e.g., "such a major scandal that...").',
      'Plural and uncountable nouns NEVER take "a/an" (e.g., "such strict laws that...").',
    ],
    build50: (rule) => {
      const tasks: GrammarTask[] = [];
      for (let i = 0; i < 50; i++) {
        const pair = SO_SUCH_PAIRS[i % SO_SUCH_PAIRS.length];
        const correct = pair.type === 'so' ? 'so' : 'such';
        if (pair.type === 'so') {
          tasks.push(
            makeTask(
              `${rule.title}-ss-${i}`,
              'Choose "so" or "such" (pay attention to whether a noun follows):',
              `The issue was ______ ${pair.adj} that ${pair.result}.`,
              correct,
              ['such', 'such a', 'too'],
              `Use "so" directly before the standalone adjective "${pair.adj}".`,
              `نستخدم so مباشرة قبل الصفة "${pair.adj}" دون اسم بعدها.`
            )
          );
        } else {
          tasks.push(
            makeTask(
              `${rule.title}-ss-${i}`,
              'Choose the right result connector before adjective + noun:',
              `It involved ______ ${pair.adj} ${pair.noun} that ${pair.result}.`,
              correct,
              ['so', 'so a', 'very'],
              `Use "such" before adjective + noun ("${pair.adj} ${pair.noun}").`,
              `نستخدم such قبل الصفة المتبوعة باسم ("${pair.adj} ${pair.noun}").`
            )
          );
        }
      }
      return shuffle(tasks).slice(0, 50);
    },
  },
  {
    match: ['because', 'cause', 'effect'],
    deepExplanationEn:
      'Use "because / since / as" before a full CLAUSE (subject + verb). Use "because of / due to / owing to" before a NOUN or NOUN PHRASE (no conjugated verb). Use "therefore / consequently / as a result" to introduce the EFFECT.',
    deepExplanationAr:
      'نستعمل because / since قبل جملة كاملة (فاعل + فعل)، ونستعمل because of / due to / owing to قبل اسم أو شبه جملة اسمية. أما therefore / consequently / as a result فتشير إلى النتيجة.',
    traps: [
      'Never write "because of he cheated" — use "because he cheated" or "because of cheating".',
      'Always check punctuation before "Therefore" or "Consequently".',
    ],
    build50: (rule) => {
      const tasks: GrammarTask[] = [];
      for (let i = 0; i < 50; i++) {
        const [causeNoun, effectClause] = CAUSE_EFFECT_PAIRS[i % CAUSE_EFFECT_PAIRS.length];
        if (i < 25) {
          tasks.push(
            makeTask(
              `${rule.title}-ce1-${i}`,
              'Choose the connector suitable before a NOUN phrase:',
              `______ ${causeNoun}, ${effectClause}.`,
              'Because of',
              ['Because', 'Since', 'Therefore'],
              `"${causeNoun}" is a noun phrase, so use "Because of" / "Due to" / "Owing to".`,
              `"${causeNoun}" عبارة اسمية، لذلك نستخدم Because of أو Due to.`
            )
          );
        } else {
          tasks.push(
            makeTask(
              `${rule.title}-ce2-${i}`,
              'Choose the connector introducing the RESULT / EFFECT:',
              `There was ${causeNoun}. ______, ${effectClause}.`,
              'Consequently',
              ['Because of', 'Due to', 'Although'],
              '"Consequently" / "Therefore" / "As a result" introduce the outcome.',
              'تعبر Consequently و Therefore عن النتيجة.'
            )
          );
        }
      }
      return shuffle(tasks).slice(0, 50);
    },
  },
  {
    match: ['used for', 'used to', 'function'],
    deepExplanationEn:
      'To express the purpose or function of an object/tool, use "is/are used FOR + verb-ing" OR "is/are used TO + base verb". Never mix them up by writing "used for observe" or "used to observing" (when expressing function).',
    deepExplanationAr:
      'لبيان وظيفة جهاز أو أداة، نستخدم أحد التركيبين: "is/are used for + V-ing" أو "is/are used to + الفعل المجرد". احذر من الخلط بينهما في الامتحان.',
    traps: [
      '"for" ALWAYS takes the gerund (-ing).',
      '"to" (for purpose) takes the base infinitive verb.',
    ],
    build50: (rule) => {
      const tasks: GrammarTask[] = [];
      for (let i = 0; i < 50; i++) {
        const [tool, gerund, obj] = USED_FOR_ITEMS[i % USED_FOR_ITEMS.length];
        const base = gerund.replace(/ying$/, 'y').replace(/ing$/, '');
        const useFor = i < 25;
        tasks.push(
          makeTask(
            `${rule.title}-uf-${i}`,
            useFor
              ? 'Choose the correct form after "is used for":'
              : 'Choose the right preposition before the gerund (-ing):',
            useFor
              ? `${tool} is used for ______ ${obj}.`
              : `${tool} is used ______ ${gerund} ${obj}.`,
            useFor ? gerund : 'for',
            useFor ? [base, `to ${base}`, `${base}ed`] : ['to', 'by', 'with'],
            '"be used for" is always followed by the -ing gerund form.',
            'يتبع حرف الجر for دائماً الفعل مضافاً إليه -ing.'
          )
        );
      }
      return shuffle(tasks).slice(0, 50);
    },
  },
  {
    match: ['past perfect', 'sequencing', 'after'],
    deepExplanationEn:
      'When two past actions happen one after the other, the FIRST (earlier) action uses Past Perfect (had + V3), and the SECOND (later) action uses Past Simple (V2). Connectors like "After / As soon as" introduce the earlier action; "Before / By the time" introduce the later action.',
    deepExplanationAr:
      'عندما يقع حدثان في الماضي بالتتابع، نضع الحدث الأول (الأقدم) في الماضي التام (had + V3)، والحدث الثاني (الأحدث) في الماضي البسيط (V2).',
    traps: [
      'After + Past Perfect, Past Simple.',
      'Before + Past Simple, Past Perfect.',
    ],
    build50: (rule) => {
      const tasks: GrammarTask[] = [];
      for (let i = 0; i < 50; i++) {
        const [subj, hadV3, obj, later] = PAST_PERFECT_PAIRS[i % PAST_PERFECT_PAIRS.length];
        const isFirstBlank = i < 25;
        tasks.push(
          makeTask(
            `${rule.title}-pp-${i}`,
            isFirstBlank
              ? 'Select the correct Past Perfect form for the earlier action:'
              : 'Select the best time connector for the earlier action:',
            isFirstBlank
              ? `After ${subj} ______ ${obj}, ${later}.`
              : `______ ${subj} ${hadV3} ${obj}, ${later}.`,
            isFirstBlank ? hadV3 : 'After',
            isFirstBlank
              ? ['have ' + hadV3.split(' ')[1], 'will ' + hadV3.split(' ')[1], 'is ' + hadV3.split(' ')[1]]
              : ['Before', 'Unless', 'Because of'],
            'Use "After / As soon as + had + V3" for the event that occurred first.',
            'نستخدم After + had + V3 للحدث الذي وقع أولاً في الماضي.'
          )
        );
      }
      return shuffle(tasks).slice(0, 50);
    },
  },
  {
    match: ['-ed vs -ing', 'feelings adjectives', 'preference'],
    deepExplanationEn:
      'Adjectives ending in "-ed" describe HOW A PERSON FEELS (bored, inspired, anxious). Adjectives ending in "-ing" describe the THING or SITUATION that causes that feeling (boring, inspiring, stressful).',
    deepExplanationAr:
      'تصف الصفات المنتهية بـ -ed شعور الإنسان نفسه، بينما تصف الصفات المنتهية بـ -ing الشيء أو الموقف الذي يسبب ذلك الشعور.',
    traps: [
      'A person is "inspired / shocked / interested", NOT "inspiring / shocking" when describing their internal mood.',
    ],
    build50: (rule) => {
      const tasks: GrammarTask[] = [];
      for (let i = 0; i < 50; i++) {
        const [edAdj, ingAdj, sentence] = ED_ING_FEELINGS[i % ED_ING_FEELINGS.length];
        const askPerson = i % 2 === 0;
        const cleanSent = sentence.replace('______', askPerson ? ingAdj : '______');
        const finalSent = askPerson ? cleanSent : sentence.replace('______', '______').replace('______', edAdj);
        tasks.push(
          makeTask(
            `${rule.title}-ei-${i}`,
            askPerson
              ? 'Choose the adjective describing how the PERSON feels:'
              : 'Choose the adjective describing the SITUATION/CAUSE:',
            askPerson ? cleanSent : finalSent,
            askPerson ? edAdj : ingAdj,
            [askPerson ? ingAdj : edAdj, 'unless', 'because'],
            askPerson
              ? `"${edAdj}" describes the person’s emotional state.`
              : `"${ingAdj}" describes what causes the emotion.`,
            askPerson
              ? `الصفة "${edAdj}" تصف شعور الشخص نفسه.`
              : `الصفة "${ingAdj}" تصف السبب أو الموقف المسبب للشعور.`
          )
        );
      }
      return shuffle(tasks).slice(0, 50);
    },
  },
];

export interface ResolvedGrammarLesson {
  deepExplanationEn: string;
  deepExplanationAr: string;
  traps: string[];
  tasks: GrammarTask[];
}

export function buildGrammarLesson(rule: GrammarRule, unit: BacUnit): ResolvedGrammarLesson {
  const haystack = `${rule.title} ${rule.pattern}`.toLowerCase();
  const matched = TOPIC_BANKS.find((bank) =>
    bank.match.some((kw) => haystack.includes(kw))
  );

  if (matched) {
    return {
      deepExplanationEn: matched.deepExplanationEn,
      deepExplanationAr: matched.deepExplanationAr,
      traps: matched.traps,
      tasks: matched.build50(rule, unit),
    };
  }

  // Fallback high-quality 50-task bank built from mixed BAC structures for any remaining rule
  const combinedTasks = [
    ...TOPIC_BANKS[0].build50(rule, unit).slice(0, 15),
    ...TOPIC_BANKS[1].build50(rule, unit).slice(0, 15),
    ...TOPIC_BANKS[4].build50(rule, unit).slice(0, 10),
    ...TOPIC_BANKS[5].build50(rule, unit).slice(0, 10),
  ];

  return {
    deepExplanationEn: rule.explanationEn + ' Practice recognizing the exact pattern across 50 interactive Baccalaureate exercises below.',
    deepExplanationAr: rule.explanationAr + ' تدرّب على إتقان هذه القاعدة عبر 50 تمريناً تفاعلياً مستوحى من شهادة البكالوريا.',
    traps: [
      `Always verify verb tense and connector alignment for: ${rule.pattern}.`,
      'Read the entire sentence before picking your option—one time marker often reveals the answer.',
    ],
    tasks: shuffle(combinedTasks).slice(0, 50),
  };
}
