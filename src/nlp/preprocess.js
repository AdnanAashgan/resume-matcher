// Step 1–4 of the NLP pipeline: segmentation, tokenization, stopword removal, stemming.

export const STOPWORDS = new Set(`a about above after again all also am an and any are as at be because been before being
below between both but by can could did do does doing down during each etc few for from further had has have having he
her here hers him his how i if in into is it its itself just me more most my no nor not now of off on once only or other
our ours out over own same she should so some such than that the their them then there these they this those through to
too under until up very was we were what when where which while who whom why will with would you your yours yourself
able ability across based candidate candidates including like looking must new per plus related similar use using
well within work working year years experience strong good knowledge skill skills role team join help make highly great
excellent understanding familiarity familiar exposure solid proven preferred required requirement requirements nice have
bonus least day days week job description responsibilities qualifications degree field hands-on deep high level end
ideally behind clear written verbal count counts junior senior intern opportunity company product products various
minimum preferably ideal bachelor bachelors master masters computer science`.split(/\s+/));

/** Split text into lines (resumes and JDs are line-structured, so lines work better than sentences). */
export const segmentLines = text => text.split(/\r?\n/);

/** Tokenize, keeping tech tokens like c++, c#, node.js and scikit-learn intact. */
export const tokenize = text =>
  (text.toLowerCase().match(/[a-z0-9][a-z0-9+#.\-]*[a-z0-9+#]|[a-z0-9]/g) || []);

/** Content words: alphabetic, 3+ letters, not a stopword. */
export const contentWords = tokens =>
  tokens.filter(t => /^[a-z][a-z-]{2,}$/.test(t) && !STOPWORDS.has(t));

// --- Porter-style stemmer (steps 1a, 1b, 1c and common step-2/3 suffixes) ---
const isCons = (w, i) => {
  const c = w[i];
  if ('aeiou'.includes(c)) return false;
  if (c === 'y') return i === 0 ? true : !isCons(w, i - 1);
  return true;
};
const hasVowel = w => [...w].some((_, i) => !isCons(w, i));
const measure = w => { // number of VC sequences
  let m = 0, prevV = false;
  for (let i = 0; i < w.length; i++) { const v = !isCons(w, i); if (!v && prevV) m++; prevV = v; }
  return m;
};
const endsDoubleCons = w => w.length > 1 && w.at(-1) === w.at(-2) && isCons(w, w.length - 1);
const cvc = w => w.length >= 3 && isCons(w, w.length - 3) && !isCons(w, w.length - 2) &&
  isCons(w, w.length - 1) && !'wxy'.includes(w.at(-1));

const STEP2 = [['ational', 'ate'], ['tional', 'tion'], ['enci', 'ence'], ['anci', 'ance'], ['izer', 'ize'],
  ['ization', 'ize'], ['ation', 'ate'], ['ator', 'ate'], ['alism', 'al'], ['iveness', 'ive'], ['fulness', 'ful'],
  ['ousness', 'ous'], ['aliti', 'al'], ['iviti', 'ive'], ['biliti', 'ble'], ['ement', ''], ['ment', ''], ['ness', '']];

export function stem(word) {
  let w = word.toLowerCase();
  if (w.length <= 3 || /[^a-z]/.test(w)) return w;
  // 1a: plurals
  if (w.endsWith('sses')) w = w.slice(0, -2);
  else if (w.endsWith('ies')) w = w.slice(0, -2);
  else if (w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  // 1b: -eed, -ed, -ing
  if (w.endsWith('eed')) { if (measure(w.slice(0, -3)) > 0) w = w.slice(0, -1); }
  else {
    const suf = w.endsWith('ed') ? 2 : w.endsWith('ing') ? 3 : 0;
    if (suf && hasVowel(w.slice(0, -suf))) {
      w = w.slice(0, -suf);
      if (/(at|bl|iz)$/.test(w)) w += 'e';
      else if (endsDoubleCons(w) && !'lsz'.includes(w.at(-1))) w = w.slice(0, -1);
      else if (measure(w) === 1 && cvc(w)) w += 'e';
    }
  }
  // 1c: y -> i
  if (w.endsWith('y') && hasVowel(w.slice(0, -1))) w = w.slice(0, -1) + 'i';
  // 2/3: common derivational suffixes
  for (const [s, r] of STEP2) if (w.endsWith(s) && measure(w.slice(0, -s.length)) > 0) { w = w.slice(0, -s.length) + r; break; }
  return w;
}

/** Run steps 2–4 on a text and report what each step did (for the pipeline view). */
export function preprocess(text) {
  const tokens = tokenize(text);
  const content = contentWords(tokens);
  const stems = content.map(stem);
  return { tokens, content, stems };
}
