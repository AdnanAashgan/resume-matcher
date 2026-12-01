// Evaluation against the hand-labelled dataset (src/data/dataset.js).
//   1. Skill extraction — micro precision / recall / F1 against gold skills.
//   2. Ranking — Spearman correlation between app scores and human fit ratings, plus top-1 agreement per job.
//   3. Evidence retrieval — accuracy@1: does the engine pick the same resume line a human picked for each requirement?
import { segmentLines } from './preprocess.js';
import { resumeSections, jdContext, extractSkills } from './extract.js';
import { analyze, semanticInputs } from './analyze.js';
import { tfidfSimilarity, bestMatches, requirementLines, resumeUnits } from './semantic.js';
import { JOBS, CANDIDATES, GOLD_SKILLS, HUMAN_RATINGS, GOLD_EVIDENCE } from '../data/dataset.js';

const NOW = new Date('2026-11-26'); // fixed date so results are reproducible

// ---------- 1. Skill extraction ----------
export function evaluateExtraction() {
  let tp = 0, fp = 0, fn = 0;
  const docs = CANDIDATES.map(c => {
    const lines = segmentLines(c.text);
    const predicted = new Set(extractSkills(lines, resumeSections(lines)).keys());
    const gold = new Set(GOLD_SKILLS[c.id]);
    const falsePos = [...predicted].filter(s => !gold.has(s));
    const falseNeg = [...gold].filter(s => !predicted.has(s));
    const hits = [...predicted].filter(s => gold.has(s)).length;
    tp += hits; fp += falsePos.length; fn += falseNeg.length;
    return { id: c.id, name: lines.find(l => l.trim()).trim(), gold: gold.size, predicted: predicted.size, tp: hits, falsePos, falseNeg };
  });
  const precision = tp / (tp + fp || 1), recall = tp / (tp + fn || 1);
  return { precision, recall, f1: (2 * precision * recall) / (precision + recall || 1), tp, fp, fn, docs };
}

// ---------- 2. Ranking vs human ratings ----------
const ranks = xs => {
  const order = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(xs.length);
  for (let i = 0; i < order.length;) { // average ranks for ties
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    for (let k = i; k <= j; k++) r[order[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
};
const pearson = (a, b) => {
  const n = a.length, ma = a.reduce((s, x) => s + x, 0) / n, mb = b.reduce((s, x) => s + x, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return da && db ? num / Math.sqrt(da * db) : 0;
};
export const spearman = (a, b) => pearson(ranks(a), ranks(b));

/** semanticFor(candidate, job) → optional opts.semantic (MiniLM); omitted → TF-IDF engine. */
export function evaluateRanking(semanticFor = () => undefined) {
  const pairs = [];
  for (const job of JOBS) for (const c of CANDIDATES)
    pairs.push({ job: job.id, candidate: c.id, human: HUMAN_RATINGS[job.id][c.id],
      score: analyze(c.text, job.text, NOW, { semantic: semanticFor(c, job) }).score });
  const perJob = JOBS.map(job => {
    const ps = pairs.filter(p => p.job === job.id);
    const appTop = ps.reduce((a, b) => (b.score > a.score ? b : a));
    const humanTop = Math.max(...ps.map(p => p.human));
    return { job: job.id, title: job.title, rho: spearman(ps.map(p => p.score), ps.map(p => p.human)),
      appTop: appTop.candidate, top1: appTop.human === humanTop };
  });
  return { rho: spearman(pairs.map(p => p.score), pairs.map(p => p.human)), perJob, pairs };
}

// ---------- 3. Evidence retrieval ----------
/** simFor(reqTexts, unitTexts) → similarity matrix. Returns accuracy@1 over all gold links. */
export async function evaluateRetrieval(engine = 'tfidf', simFor = (r, u) => tfidfSimilarity(r, u)) {
  const rows = [];
  for (const g of GOLD_EVIDENCE) {
    const job = JOBS.find(j => j.id === g.job), cand = CANDIDATES.find(c => c.id === g.candidate);
    const jl = segmentLines(job.text), rl = segmentLines(cand.text);
    const reqs = requirementLines(jl, jdContext(jl)), units = resumeUnits(rl, resumeSections(rl));
    const matches = bestMatches(await simFor(reqs.map(r => r.text), units.map(u => u.text)), engine);
    for (const [reqKey, lineKey] of g.links) {
      const k = reqs.findIndex(r => r.text.includes(reqKey));
      if (k < 0) continue;
      const m = matches[k], picked = m.best >= 0 && m.status !== 'weak' ? units[m.best].text : null;
      const ok = lineKey === null ? [] : [].concat(lineKey);
      const correct = lineKey === null ? picked === null : !!picked && ok.some(k => picked.includes(k));
      rows.push({ job: g.job, requirement: reqs[k].text, gold: lineKey === null ? null : [].concat(lineKey)[0], picked, sim: m.sim, correct });
    }
  }
  return { engine, accuracy: rows.filter(r => r.correct).length / (rows.length || 1), n: rows.length, rows };
}

export { semanticInputs, JOBS, CANDIDATES, NOW };
