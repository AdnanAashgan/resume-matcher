// Puts the pipeline together and computes the explainable match score.
import { SKILL_BY_NAME, IMPLIES, RELATED } from './skills.js';
import { segmentLines, preprocess, stem } from './preprocess.js';
import { resumeSections, jdContext, extractSkills, extractExperience, requiredYears, extractDegree, degreeSpans } from './extract.js';
import { tfidf, topJobTerms } from './similarity.js';
import { requirementLines, resumeUnits, tfidfSimilarity, bestMatches, ENGINES, SKILL_RESCUE } from './semantic.js';

/** Credit for a skill depending on where the resume shows it. */
const EVIDENCE = {
  exp: [1, 'used in experience'],
  proj: [1, 'used in a project'],
  other: [0.9, 'mentioned'],
  top: [0.9, 'mentioned'],
  skills: [0.85, 'only in skills list'],
};
export const WEIGHTS = { req: 45, exp: 20, sem: 15, pref: 10, kw: 5, edu: 5 };
const IMPLIED_CREDIT = 0.8;
const SOFT_SKILL_WEIGHT = 0.5;

/** The texts the semantic engine compares: JD requirements × resume lines. */
export function semanticInputs(resumeText, jdText) {
  const rLines = segmentLines(resumeText), jLines = segmentLines(jdText);
  return {
    reqs: requirementLines(jLines, jdContext(jLines)).map(r => r.text),
    units: resumeUnits(rLines, resumeSections(rLines)).map(u => u.text),
  };
}

/**
 * @param opts.semantic optional precomputed embedding results:
 *   { engine: 'minilm', sim: number[reqs][units], skillHits: { [skill]: { unit, sim } } }
 *   Without it the TF-IDF engine is used.
 */
export function analyze(resumeText, jdText, now = new Date(), opts = {}) {
  // 1. Segmentation
  const rLines = segmentLines(resumeText), jLines = segmentLines(jdText);
  const rSections = resumeSections(rLines), jContext = jdContext(jLines);

  // 2–4. Tokens, stopwords, stems (also used for the pipeline view)
  const rPre = preprocess(resumeText), jPre = preprocess(jdText);

  // 5. Entities: skills, dates, degrees
  const rSkills = extractSkills(rLines, rSections);
  const jSkills = extractSkills(jLines, jContext);

  const bestEvidence = name => {
    let best = null;
    for (const m of rSkills.get(name)) {
      const [credit, why] = EVIDENCE[m.section] || EVIDENCE.other;
      if (!best || credit > best.credit) best = { credit, why, match: m };
    }
    return best;
  };
  const evidenceOf = m => ({ text: rLines[m.line], start: m.start, length: m.length });

  // Requirement-level semantic matching (MiniLM if provided and consistent, else TF-IDF)
  const reqs = requirementLines(jLines, jContext);
  const units = resumeUnits(rLines, rSections);
  const sem = opts.semantic;
  const useMini = !!(sem && sem.engine === 'minilm' && sem.sim && sem.sim.length === reqs.length &&
    sem.sim.every(row => row.length === units.length));
  const engine = useMini ? 'minilm' : 'tfidf';
  const simMatrix = useMini ? sem.sim : tfidfSimilarity(reqs.map(r => r.text), units.map(u => u.text));
  const requirements = bestMatches(simMatrix, engine).map((m, k) => ({
    ...reqs[k], ...m, evidence: m.best >= 0 ? units[m.best] : null,
  }));

  // 6. Match every JD skill against the resume
  const items = [...jSkills].map(([name, mentions]) => {
    const skill = SKILL_BY_NAME.get(name);
    const base = {
      name, category: skill.cat,
      need: mentions.some(m => m.section === 'req') ? 'req' : 'pref',
      weight: skill.cat === 'S' ? SOFT_SKILL_WEIGHT : 1,
      credit: 0, kind: 'missing', why: 'not found in resume',
    };
    if (rSkills.has(name)) {
      const b = bestEvidence(name);
      return { ...base, credit: b.credit, kind: 'direct', why: b.why, evidence: evidenceOf(b.match) };
    }
    for (const have of rSkills.keys()) if (IMPLIES.get(have).has(name)) {
      const b = bestEvidence(have);
      return { ...base, credit: IMPLIED_CREDIT, kind: 'implied', why: `implied by ${have}`, via: have, evidence: evidenceOf(b.match) };
    }
    let r = base;
    for (const [group, credit] of RELATED) if (group.includes(name))
      for (const alt of group) if (alt !== name && rSkills.has(alt) && credit > r.credit) {
        const b = bestEvidence(alt);
        r = { ...base, credit, kind: 'related', why: `close alternative: ${alt}`, via: alt, evidence: evidenceOf(b.match) };
      }
    const hit = useMini && r.kind === 'missing' && sem.skillHits?.[name];
    if (hit && units[hit.unit]) {
      const u = units[hit.unit];
      r = { ...base, credit: SKILL_RESCUE.credit, kind: 'semantic', why: `similar meaning (${hit.sim.toFixed(2)}), no exact mention`,
        evidence: { text: u.text, start: 0, length: 0 } };
    }
    return r;
  });
  const required = items.filter(x => x.need === 'req'), preferred = items.filter(x => x.need === 'pref');
  const coverage = list => {
    const W = list.reduce((s, x) => s + x.weight, 0);
    return W ? list.reduce((s, x) => s + x.weight * x.credit, 0) / W : 0;
  };
  const summary = list => {
    const full = list.filter(x => x.kind === 'direct' || x.kind === 'implied').length;
    const part = list.filter(x => x.kind === 'related' || x.kind === 'semantic').length;
    return `${full} of ${list.length} matched${part ? `, ${part} partly` : ''}`;
  };

  // 7. Experience & education
  const experience = extractExperience(rLines, rSections, now);
  const haveYears = Math.max(experience.years, experience.claimed || 0);
  const needYears = requiredYears(jLines, jContext);
  const eduText = rSections.includes('edu') ? rLines.filter((_, i) => rSections[i] === 'edu').join('\n') : resumeText;
  const haveDegree = extractDegree(eduText, 'max'), needDegree = extractDegree(jdText, 'min');

  // 8. TF-IDF: cosine similarity + coverage of the JD's most important non-skill terms
  const titleIdx = jLines.findIndex(l => l.trim());
  const jdBody = jLines.filter((_, i) => i !== titleIdx && jContext[i] !== 'head');
  const sim = tfidf(rLines, jdBody);
  const terms = topJobTerms(sim, new Set(rPre.stems));

  // 9. Score
  const components = [
    { key: 'req', label: 'Required skills', on: required.length > 0, score: coverage(required),
      detail: required.length ? summary(required) : 'No required skills detected' },
    { key: 'sem', label: 'Requirement match', on: requirements.length > 0, score: weightedCredit(requirements),
      detail: `${requirements.filter(r => r.status === 'strong').length} of ${requirements.length} requirements strongly matched · ${ENGINES[engine].label}` },
    { key: 'pref', label: 'Preferred skills', on: preferred.length > 0, score: coverage(preferred),
      detail: preferred.length ? summary(preferred) : 'No “nice to have” section found' },
    { key: 'exp', label: 'Experience', on: !!needYears,
      score: needYears ? (needYears.years <= 0 ? 1 : Math.min(1, haveYears / needYears.years)) : 0,
      detail: needYears ? `About ${haveYears} yrs found vs ${needYears.years}+ asked` : 'Job post states no years' },
    { key: 'kw', label: 'Keyword coverage', on: terms.length >= 5,
      score: terms.length ? terms.filter(t => t.found).length / terms.length : 0,
      detail: `${terms.filter(t => t.found).length} of ${terms.length} top job-post terms appear · cosine ${sim.cosine.toFixed(2)}` },
    { key: 'edu', label: 'Education', on: !!needDegree,
      score: !needDegree || !haveDegree ? 0 : haveDegree.level >= needDegree.level ? 1 : haveDegree.level === needDegree.level - 1 ? 0.5 : 0,
      detail: needDegree ? `${haveDegree ? haveDegree.name : 'None found'} vs ${needDegree.name} asked` : 'No degree requirement' },
  ];
  const totalWeight = components.filter(c => c.on).reduce((s, c) => s + WEIGHTS[c.key], 0) || 1;
  for (const c of components) {
    c.max = c.on ? (WEIGHTS[c.key] / totalWeight) * 100 : 0;
    c.points = c.max * c.score;
  }
  const score = Math.round(components.reduce((s, c) => s + c.points, 0));

  // Points each skill would add if fully shown
  for (const x of items) {
    const comp = components.find(c => c.key === x.need);
    const list = x.need === 'req' ? required : preferred;
    const W = list.reduce((s, y) => s + y.weight, 0);
    x.gain = (comp.max * x.weight * (1 - x.credit)) / W;
  }

  // Entity spans for the highlighted (displaCy-style) view
  const used = new Set(items.filter(x => x.via).map(x => x.via));
  const status = Object.fromEntries(items.map(x => [x.name, x.kind === 'missing' ? 'miss' : x.kind === 'related' || x.kind === 'semantic' ? 'part' : 'hit']));
  const skillSpans = (found, statusOf) => [...found].flatMap(([name, ms]) =>
    ms.map(m => ({ line: m.line, start: m.start, length: m.length, label: 'SKILL', name, status: statusOf(name) })));
  const entities = {
    resume: [
      ...skillSpans(rSkills, n => (jSkills.has(n) || used.has(n) ? 'hit' : 'extra')),
      ...experience.ranges.map(r => ({ line: r.line, start: r.at, length: r.length, label: 'DATE', name: `${r.months} mo` })),
      ...degreeSpans(rLines.map((l, i) => (rSections[i] === 'edu' || !rSections.includes('edu') ? l : ''))),
    ],
    jd: [...skillSpans(jSkills, n => status[n]), ...degreeSpans(jLines)],
  };

  const resumeByCategory = {};
  for (const n of rSkills.keys()) (resumeByCategory[SKILL_BY_NAME.get(n).cat] ??= []).push(n);

  return {
    score, components, items, required, preferred,
    experience, haveYears, needYears, haveDegree, needDegree,
    terms, cosine: sim.cosine, resumeByCategory, entities, requirements, engine,
    pipeline: {
      resume: { lines: rLines.filter(l => l.trim()).length, ...counts(rPre), entities: rSkills.size, dates: experience.ranges.length },
      jd: { lines: jLines.filter(l => l.trim()).length, ...counts(jPre), entities: jSkills.size },
      sampleTokens: sampleStems(rPre.content),
      vocabulary: sim.vocabulary, documents: sim.documents,
    },
  };
}

// Nice-to-have requirements count half.
const weightedCredit = reqs => {
  const W = reqs.reduce((s, r) => s + (r.need === 'pref' ? 0.5 : 1), 0);
  return W ? reqs.reduce((s, r) => s + (r.need === 'pref' ? 0.5 : 1) * r.credit, 0) / W : 0;
};

// Show stemming at work: prefer words the stemmer actually changes.
const sampleStems = words => {
  const uniq = [...new Set(words)].map(w => ({ w, s: stem(w) }));
  return uniq.filter(x => x.s !== x.w).slice(0, 8);
};
const counts = p => ({ tokens: p.tokens.length, content: p.content.length, uniqueStems: new Set(p.stems).size });

export function verdict(score) {
  return score >= 75 ? 'Strong match' : score >= 60 ? 'Good match with gaps' : score >= 40 ? 'Partial match' : 'Weak match';
}
