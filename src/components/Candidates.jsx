import { useMemo, useState } from 'react';
import { analyze } from '../nlp/analyze.js';
import { JOBS, CANDIDATES, candidateName } from '../data/dataset.js';
import { readFile } from '../utils/readFile.js';
import Icon from './Icon.jsx';

const tone = s => (s >= 75 ? 'ok' : s >= 50 ? 'warn' : 'bad');

/** Rank many resumes against the current job description. */
export default function Candidates({ jd, resume, onOpen, onPickJob }) {
  const [uploaded, setUploaded] = useState([]);
  const [busy, setBusy] = useState('');
  const pool = useMemo(() => [
    ...CANDIDATES.map(c => ({ id: c.id, text: c.text, sample: true })),
    ...uploaded,
  ], [uploaded]);

  const ranked = useMemo(() => pool.map(c => {
    const a = analyze(c.text, jd);
    const full = a.required.filter(x => x.kind === 'direct' || x.kind === 'implied').length;
    return { ...c, name: candidateName(c.text), score: a.score, full, total: a.required.length,
      missing: a.required.filter(x => x.kind === 'missing').map(x => x.name), years: a.haveYears };
  }).sort((a, b) => b.score - a.score), [pool, jd]);

  async function add(files) {
    const list = [...files];
    for (const [k, f] of list.entries()) {
      setBusy(`Reading ${k + 1} of ${list.length}…`);
      try {
        const text = await readFile(f);
        setUploaded(u => [...u, { id: `up-${Date.now()}-${k}`, text, file: f.name }]);
      } catch (err) { console.error(err); }
    }
    setBusy('');
  }

  return (
    <>
      <div className="sechead">
        <h2>Candidates</h2>
        <p>Every resume ranked against the current job description, the way a recruiter would screen them.</p>
      </div>
      <div className="card tablecard">
        <div className="toolbar">
          <div className="seg" role="tablist" aria-label="Sample job">
            {JOBS.map(j => (
              <button key={j.id} role="tab" aria-selected={jd === j.text} onClick={() => onPickJob(j.text)}>{j.title}</button>
            ))}
          </div>
          <div className="tools">
            {busy && <span className="muted">{busy}</span>}
            <label className="btn sm">
              <Icon name="upload" size={16} />Add resumes
              <input type="file" multiple accept=".txt,.md,.pdf,.docx" onChange={e => { add(e.target.files); e.target.value = ''; }} />
            </label>
            {uploaded.length > 0 && <button type="button" className="btn sm" onClick={() => setUploaded([])}>Remove added</button>}
          </div>
        </div>
        <table className="stack">
          <thead><tr><th className="r">#</th><th>Candidate</th><th>Score</th><th>Required skills</th><th>Missing required</th><th className="r">Exp.</th><th /></tr></thead>
          <tbody>
            {ranked.map((c, i) => (
              <tr key={c.id} className={c.text === resume ? 'current' : ''}>
                <td data-l="Rank" className="r rank">{i + 1}</td>
                <td data-l="Candidate"><b>{c.name}</b>{c.file ? <div className="muted sm">{c.file}</div> : c.sample ? <div className="muted sm">Sample</div> : null}</td>
                <td data-l="Score">
                  <div className="scorecell"><b>{c.score}</b><div className={`mini ${tone(c.score)}`}><i style={{ width: `${c.score}%` }} /></div></div>
                </td>
                <td data-l="Required">{c.full}<span className="muted"> / {c.total}</span></td>
                <td data-l="Missing">
                  {c.missing.length ? <div className="chips">{c.missing.slice(0, 3).map(m => <span key={m} className="chip badc">{m}</span>)}
                    {c.missing.length > 3 && <span className="muted sm">+{c.missing.length - 3}</span>}</div> : <span className="muted">None</span>}
                </td>
                <td data-l="Experience" className="r">{c.years} yrs</td>
                <td data-l="" className="r">
                  {c.text === resume ? <span className="badge brand">Open</span>
                    : <button type="button" className="btn sm" onClick={() => onOpen(c.text)}>Open</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="tablenote muted">Ranked with the TF-IDF engine for speed. Sample candidates and jobs are invented.</p>
      </div>
    </>
  );
}
