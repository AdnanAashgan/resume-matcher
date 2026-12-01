// Requirement-level semantic matching.
// Each job requirement is compared with every resume line, and the closest line becomes its evidence.
// Two interchangeable engines:
//   • 'tfidf'  — bag-of-stems TF-IDF vectors + cosine. Instant and offline, but only sees shared words.
//   • 'minilm' — sentence embeddings from all-MiniLM-L6-v2 (Sentence-BERT family) via transformers.js.
//                Sees meaning: "trained a neural net on photos" ≈ "deep learning for images".
import { tokenize, stem } from './preprocess.js';
import { loadTransformers } from '../utils/loadTransformers.js';

export const ENGINES = {
  // lo/hi map raw cosine to credit: ≤ lo → 0, ≥ hi → 1 (calibrated by eye on the sample set).
  tfidf: { label: 'TF-IDF', lo: 0.05, hi: 0.4 },
  minilm: { label: 'MiniLM embeddings', lo: 0.25, hi: 0.62 },
};
export const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';

// Only function words are removed here: domain words like "degree" or "science" carry meaning for matching.
const FUNCTION_WORDS = new Set(`a an the and or but if of in on at to for from by with as is are was were be been being it its
this that these those i we you he she they our your their my me us them such into about over than then so very can could will
would should may might must also etc any all some each other using use used e.g i.e`.split(/\s+/));
const words = t => tokenize(t).filter(w => /^[a-z][a-z+#.\-]*$/.test(w) && !FUNCTION_WORDS.has(w));

const BULLET = /^\s*(?:[•\-*·▪◦]|\d+[.)])\s*/;
const clean = t => t.replace(BULLET, '').trim();

/** Requirement units from the JD: bullets in Required / Nice-to-have sections (sentences if no bullets). */
export function requirementLines(jdLines, context) {
  const title = jdLines.findIndex(l => l.trim());
  const cands = jdLines
    .map((text, i) => ({ i, raw: text, text: clean(text), need: context[i] }))
    .filter(r => r.i !== title && r.need !== 'head' && words(r.text).length >= 1);
  const bullets = cands.filter(r => BULLET.test(r.raw) && r.raw.trim().length > 1);
  return (bullets.length >= 3 ? bullets : cands.filter(r => words(r.text).length >= 3))
    .map(({ i, text, need }) => ({ line: i, text, need: need === 'pref' ? 'pref' : 'req' }));
}

/** Evidence units from the resume: every content line except headings and the name/contact block. */
export function resumeUnits(resumeLines, sections) {
  return resumeLines
    .map((text, i) => ({ line: i, text: clean(text), section: sections[i] }))
    .filter(u => u.section !== 'head' && u.section !== 'top' && words(u.text).length >= 2);
}

// ---------- TF-IDF engine ----------
export function tfidfSimilarity(reqTexts, unitTexts) {
  const bag = t => words(t).map(stem);
  const R = reqTexts.map(bag), U = unitTexts.map(bag), all = [...R, ...U], N = all.length;
  const df = new Map();
  for (const d of all) for (const s of new Set(d)) df.set(s, (df.get(s) || 0) + 1);
  const vec = d => {
    const tf = new Map();
    for (const s of d) tf.set(s, (tf.get(s) || 0) + 1);
    const v = new Map();
    let n = 0;
    for (const [s, c] of tf) { const x = (c / d.length) * (Math.log((N + 1) / (df.get(s) + 1)) + 1); v.set(s, x); n += x * x; }
    return { v, n: Math.sqrt(n) };
  };
  const RV = R.map(vec), UV = U.map(vec);
  return RV.map(a => UV.map(b => {
    if (!a.n || !b.n) return 0;
    let dot = 0;
    for (const [s, x] of a.v) if (b.v.has(s)) dot += x * b.v.get(s);
    return dot / (a.n * b.n);
  }));
}

// ---------- MiniLM engine ----------
let extractorPromise = null;
const cache = new Map();

/** Load the sentence-embedding model once (≈23 MB, cached by the browser afterwards). */
export function loadEmbedder(onProgress) {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { pipeline } = await loadTransformers();
      return pipeline('feature-extraction', MODEL_ID, { progress_callback: onProgress });
    })();
    extractorPromise.catch(() => { extractorPromise = null; });
  }
  return extractorPromise;
}

/** Embed texts → unit vectors (mean pooling + L2 normalisation), with a cache. */
export async function embed(texts, extractor) {
  const todo = [...new Set(texts.filter(t => !cache.has(t)))];
  if (todo.length) {
    const out = await extractor(todo, { pooling: 'mean', normalize: true });
    out.tolist().forEach((v, k) => cache.set(todo[k], v));
  }
  return texts.map(t => cache.get(t));
}

const dot = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return s; };

export async function embeddingSimilarity(reqTexts, unitTexts, extractor) {
  const vecs = await embed([...reqTexts, ...unitTexts], extractor);
  const R = vecs.slice(0, reqTexts.length), U = vecs.slice(reqTexts.length);
  return R.map(a => U.map(b => dot(a, b)));
}

// ---------- Shared ----------
/** For each requirement: best resume unit, similarity and calibrated credit. */
export function bestMatches(sim, engine) {
  const { lo, hi } = ENGINES[engine];
  return sim.map(row => {
    let best = -1, s = 0;
    row.forEach((x, k) => { if (x > s) { s = x; best = k; } });
    const credit = Math.max(0, Math.min(1, (s - lo) / (hi - lo)));
    return { best, sim: s, credit, status: credit >= 0.75 ? 'strong' : credit >= 0.35 ? 'partial' : 'weak' };
  });
}

/** Short descriptions used as queries when looking for skills phrased in other words. */
export const SKILL_DESCRIPTIONS = {
  'Machine Learning': 'training machine learning models to make predictions from data',
  'Deep Learning': 'training neural networks with many layers',
  'Computer Vision': 'analysing images and video, image classification and object detection',
  NLP: 'processing and understanding text and language',
  LLMs: 'working with large language models such as GPT for chatbots and text generation',
  'Generative AI': 'building applications that generate text or images with AI models',
  MLOps: 'deploying, tracking and monitoring machine learning models in production',
  Docker: 'packaging applications into containers',
  Kubernetes: 'orchestrating and scaling containers in a cluster',
  'CI/CD': 'automated build, test and deployment pipelines',
  AWS: 'deploying and running services on Amazon cloud',
  'Data Visualization': 'making charts, graphs and dashboards from data',
  'Data Analysis': 'analysing data to find trends and insights',
  Statistics: 'statistical analysis, hypothesis testing and probability',
  Excel: 'working with spreadsheets, formulas and pivot tables',
  'REST APIs': 'building or calling web APIs between a frontend and a backend',
  'Unit Testing': 'writing automated tests for code',
  ETL: 'building data pipelines that extract, transform and load data',
  Communication: 'explaining ideas and presenting results to other people',
  Teamwork: 'collaborating with teammates on shared work',
  Leadership: 'leading or mentoring a team',
  'Problem Solving': 'solving difficult problems and debugging issues',
  Agile: 'working in sprints with scrum or agile practices',
  HTML: 'building web pages and websites',
  'System Design': 'designing the architecture of large software systems',
};
export const skillQuery = name => SKILL_DESCRIPTIONS[name] ? `${name}: ${SKILL_DESCRIPTIONS[name]}` : name;
export const SKILL_RESCUE = { threshold: 0.5, credit: 0.6 };
