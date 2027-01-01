import { BacUnit, UnitId, VerbEntry } from '../types';
import { ethicsUnit } from './ethicsData';
import { astronomyUnit } from './astronomyData';
import { advertisingUnit } from './advertisingData';
import { feelingsUnit } from './feelingsData';
import { EXTRA_VERBS } from './extraVerbs';

function mergeVerbs(baseVerbs: VerbEntry[], extraVerbs: VerbEntry[]): VerbEntry[] {
  const seen = new Set(baseVerbs.map((v) => v.base.toLowerCase()));
  const merged = [...baseVerbs];
  for (const verb of extraVerbs) {
    const key = verb.base.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(verb);
    }
  }
  return merged;
}

function hydrateUnit(unit: BacUnit, order: number, streams: string): BacUnit {
  return {
    ...unit,
    order,
    streams,
    verbs: mergeVerbs(unit.verbs, EXTRA_VERBS[unit.id] ?? []),
  };
}

export const BAC_UNITS: BacUnit[] = [
  hydrateUnit(ethicsUnit, 1, 'Scientific Streams · Focus Unit'),
  hydrateUnit(advertisingUnit, 2, 'Experimental Sciences, Math & Tech'),
  hydrateUnit(astronomyUnit, 3, 'Experimental Sciences, Math & Tech'),
  hydrateUnit(feelingsUnit, 4, 'Scientific, Math, Tech & Economics'),
];

export function getUnitById(id: UnitId): BacUnit {
  return BAC_UNITS.find((u) => u.id === id) ?? BAC_UNITS[0];
}

export interface UnitLexicalStats {
  headwords: number;
  verbs: number;
  wordForms: number;
  synAntGroups: number;
  phrases: number;
  paragraphs: number;
  totalStudyWords: number;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function getUnitLexicalStats(unit: BacUnit): UnitLexicalStats {
  let words = 0;

  for (const v of unit.vocab) {
    words += countWords(v.word);
    words += countWords(v.definitionEn);
    words += countWords(v.explanationEn);
    words += countWords(v.exampleEn);
    words += v.synonyms.reduce((s, item) => s + countWords(item), 0);
    words += v.opposites.reduce((s, item) => s + countWords(item), 0);
  }
  for (const vb of unit.verbs) {
    words += countWords(vb.base) + countWords(vb.past) + countWords(vb.participle);
    words += countWords(vb.definitionEn) + countWords(vb.exampleEn);
  }
  for (const wf of unit.wordForms) {
    words += countWords(wf.concept) + countWords(wf.verb) + countWords(wf.noun) + countWords(wf.adjective);
    if (wf.adverb) words += countWords(wf.adverb);
  }
  for (const p of unit.phrases) {
    words += countWords(p.en);
  }
  for (const par of unit.paragraphs) {
    words += countWords(par.en);
  }
  words += countWords(unit.summary.overviewEn);
  words += countWords(unit.summary.essayBlueprint.introduction);
  words += countWords(unit.summary.essayBlueprint.bodyOne);
  words += countWords(unit.summary.essayBlueprint.bodyTwo);
  words += countWords(unit.summary.essayBlueprint.conclusion);

  return {
    headwords: unit.vocab.length,
    verbs: unit.verbs.length,
    wordForms: unit.wordForms.length,
    synAntGroups: unit.synAnts.length,
    phrases: unit.phrases.length,
    paragraphs: unit.paragraphs.length,
    totalStudyWords: words,
  };
}
