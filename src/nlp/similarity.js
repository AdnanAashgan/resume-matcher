// TF-IDF vectors and cosine similarity between the resume and the job description.
import { tokenize, contentWords, stem } from './preprocess.js';
import { ALIAS_WORDS } from './skills.js';

/**
 * Each non-empty line of both texts is a "document" for IDF, so a word that appears
 * on every line (e.g. "data" in a data-science resume) gets a low weight.
 *   tf(t, d)  = count of t in d / number of terms in d
 *   idf(t)    = ln((N + 1) / (df(t) + 1)) + 1        (smoothed, as in scikit-learn)
 */
export function tfidf(resumeLines, jdLines) {
  const toStems = line => contentWords(tokenize(line)).map(w => ({ w, s: stem(w) }));
  const rDocs = resumeLines.filter(l => l.trim()).map(toStems);
  const jDocs = jdLines.filter(l => l.trim()).map(toStems);
  const all = [...rDocs, ...jDocs], N = all.length;

  const df = new Map();
  for (const d of all) for (const s of new Set(d.map(x => x.s))) df.set(s, (df.get(s) || 0) + 1);
  const idf = s => Math.log((N + 1) / ((df.get(s) || 0) + 1)) + 1;

  const vector = docs => {
    const flat = docs.flat(), tf = new Map(), surface = new Map();
    for (const { w, s } of flat) {
      tf.set(s, (tf.get(s) || 0) + 1);
      if (!surface.has(s)) surface.set(s, w);
    }
    const v = new Map();
    for (const [s, c] of tf) v.set(s, (c / flat.length) * idf(s));
    return { v, surface };
  };
  const R = vector(rDocs), J = vector(jDocs);

  let dot = 0, nr = 0, nj = 0;
  for (const [s, x] of R.v) { nr += x * x; if (J.v.has(s)) dot += x * J.v.get(s); }
  for (const x of J.v.values()) nj += x * x;
  const cosine = nr && nj ? dot / Math.sqrt(nr * nj) : 0;

  return { cosine, resume: R, jd: J, idf, vocabulary: df.size, documents: N };
}

/** Top JD terms by TF-IDF weight (skills excluded — they are scored separately). */
export function topJobTerms(sim, resumeStems, k = 15) {
  return [...sim.jd.v]
    .filter(([s]) => !ALIAS_WORDS.has(sim.jd.surface.get(s)) && !ALIAS_WORDS.has(s) && s.length >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, k)
    .map(([s, weight]) => ({ stem: s, word: sim.jd.surface.get(s), weight, found: resumeStems.has(s) }));
}
