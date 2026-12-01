// Information extraction: section segmentation, skill entities, dates and degrees.
import { SKILLS } from './skills.js';

// ---------- Section segmentation ----------
const RESUME_HEADINGS = [
  [/^(work |professional |relevant )?(experience|employment( history)?|internships?|work history)\b/i, 'exp'],
  [/^((academic|personal|key|selected) )?projects?\b/i, 'proj'],
  [/^(technical |key |core )?(skills|competencies|technologies|tech stack|toolkit)\b/i, 'skills'],
  [/^(education|academics?|academic background)\b/i, 'edu'],
  [/^(certifications?|courses|achievements|awards|summary|profile|objective|about( me)?|interests|hobbies|publications)\b/i, 'other'],
];

/** Label every resume line with the section it belongs to ('head' for heading lines). */
export function resumeSections(lines) {
  let cur = 'top';
  return lines.map(line => {
    const c = line.indexOf(':');
    const rest = c > 0 ? line.slice(c + 1).trim() : '';
    const head = (c > 0 ? line.slice(0, c) : line).trim().replace(/[-–—]+$/, '').trim();
    if (head && head.length <= 40 && head.split(/\s+/).length <= 4)
      for (const [re, key] of RESUME_HEADINGS)
        if (re.test(head)) { cur = key; return rest ? key : 'head'; } // "Skills: Python, SQL" keeps its content
    return cur;
  });
}

const PREF = /(preferred|nice[ -]to[ -]have|bonus|good[ -]to[ -]have|desirable|advantage(ous)?|a plus|plus points?|not required)/i;
const REQ_HEAD = /^(requirements?|required|must[ -]haves?|qualifications?|what you('ll)? (need|bring)|you (have|bring)|who you are|responsibilities|what you('ll)? do|about the role|the role|skills)\b/i;

/** Label every JD line as required ('req'), preferred ('pref') or a heading. */
export function jdContext(lines) {
  let cur = 'req';
  return lines.map(line => {
    const t = line.trim();
    const hasInline = /:\s*\S/.test(t);
    const short = t.length <= 60 && t.split(/\s+/).length <= 7 && !/^[•\-*·]/.test(t) && !/\.$/.test(t);
    if (hasInline && /^[^:]{1,40}:/.test(t) && PREF.test(t.split(':')[0])) { cur = 'pref'; return 'pref'; }
    if (short && !hasInline && PREF.test(t)) { cur = 'pref'; return 'head'; }
    if (short && !hasInline && (/:$/.test(t) || REQ_HEAD.test(t))) { cur = 'req'; return 'head'; }
    if (PREF.test(t)) return 'pref';
    return cur;
  });
}

// ---------- Skill entity extraction (gazetteer + regex) ----------
/** Returns Map(skillName -> [{ line, section, start, length }]) */
export function extractSkills(lines, labels) {
  const found = new Map();
  for (const skill of SKILLS)
    for (const re of skill.patterns)
      lines.forEach((text, i) => {
        if (labels[i] === 'head') return;
        re.lastIndex = 0;
        const m = re.exec(text);
        if (!m) return;
        const lead = m[0].length - m[0].trimStart().length;
        if (!found.has(skill.name)) found.set(skill.name, []);
        found.get(skill.name).push({ line: i, section: labels[i], start: m.index + lead, length: m[0].trim().length });
      });
  return found;
}

// ---------- Date-range extraction → years of experience ----------
const MON = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
const TOK = `(?:${MON}\\s*,?\\s*|(\\d{1,2})[/.])?((?:19|20)\\d{2})`;
const RANGE = new RegExp(`${TOK}\\s*(?:-|–|—|to|until)\\s*(?:${TOK}|(present|current|now|ongoing|till date|date))`, 'gi');
const monthIndex = s => 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(s.slice(0, 3).toLowerCase()) / 3;

export function extractExperience(lines, sections, now = new Date()) {
  const nowI = now.getFullYear() * 12 + now.getMonth();
  const hasExp = sections.includes('exp');
  const ranges = [];
  lines.forEach((text, i) => {
    const s = sections[i];
    if (hasExp ? s !== 'exp' : (s === 'edu' || s === 'proj')) return; // never count study dates
    RANGE.lastIndex = 0;
    let m;
    while ((m = RANGE.exec(text))) {
      const sy = +m[3], sm = m[1] ? monthIndex(m[1]) : m[2] ? +m[2] - 1 : 0, start = sy * 12 + sm;
      let end;
      if (m[7]) end = nowI;
      else { const ey = +m[6]; end = ey * 12 + (m[4] ? monthIndex(m[4]) : m[5] ? +m[5] - 1 : (ey === sy ? 11 : 0)); }
      end = Math.min(end, nowI);
      if (end >= start && end - start < 600)
        ranges.push({ start, end, months: end - start + 1, text: text.trim(), line: i, at: m.index, length: m[0].length });
    }
  });
  // merge overlapping roles so parallel jobs aren't double-counted
  ranges.sort((a, b) => a.start - b.start);
  let months = 0, coveredTo = -1;
  for (const r of ranges) {
    const s = Math.max(r.start, coveredTo + 1);
    if (r.end >= s) months += r.end - s + 1;
    coveredTo = Math.max(coveredTo, r.end);
  }
  const claim = lines.join('\n').match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b[^.\n]{0,40}?\bexperience/i);
  return { years: Math.round(months / 12 * 10) / 10, ranges, claimed: claim ? +claim[1] : null, claimText: claim ? claim[0] : '' };
}

export function requiredYears(lines, context) {
  const re = /(\d+(?:\.\d+)?)\s*\+?\s*(?:(?:-|–|to)\s*(\d+)\s*\+?\s*)?(?:years?|yrs?)/i;
  let hit = null;
  lines.forEach((text, i) => {
    if (!/experience/i.test(text)) return;
    const m = text.match(re);
    if (m && (!hit || (hit.context !== 'req' && context[i] === 'req'))) hit = { years: +m[1], text: text.trim(), context: context[i] };
  });
  if (!hit && lines.some(l => /\b(fresher|entry[- ]level|new grad|graduate role)\b/i.test(l))) hit = { years: 0, text: 'Entry-level role' };
  return hit;
}

// ---------- Degree extraction ----------
const DEGREES = [
  [4, 'PhD', 'ph\\.?\\s?d|doctorate|doctoral'],
  [3, "Master's", "master'?s?|m\\.?\\s?tech|m\\.s\\.|ms in|m\\.?sc|mba|m\\.e\\.|mca"],
  [2, "Bachelor's", "bachelor'?s?|b\\.?\\s?tech|b\\.e\\.|b\\.s\\.|bs in|b\\.?sc|bca|b\\.?\\s?eng|undergraduate degree"],
  [1, 'Diploma', "diploma|associate'?s? degree"],
].map(([level, name, p]) => ({ level, name, re: new RegExp(`\\b(?:${p})(?![a-z])`, 'i') }));

/** pick='max' for a resume (highest degree held), 'min' for a JD (lowest acceptable). */
export function extractDegree(text, pick) {
  let best = null;
  for (const d of DEGREES) if (d.re.test(text))
    if (!best || (pick === 'min' ? d.level < best.level : d.level > best.level)) best = d;
  return best && { level: best.level, name: best.name };
}

/** Positions of degree mentions, for the entity view. */
export function degreeSpans(lines) {
  const spans = [];
  lines.forEach((text, i) => {
    for (const d of DEGREES) {
      const m = text.match(d.re);
      if (m) { spans.push({ line: i, start: m.index, length: m[0].length, label: 'DEGREE', name: d.name }); break; }
    }
  });
  return spans;
}
