import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { analyze, WEIGHTS } from './nlp/analyze.js';
import { SAMPLE_RESUME, SAMPLE_JD } from './data/samples.js';
import { buildReport } from './utils/report.js';
import { useEmbeddingModel, useSemantic } from './hooks/useSemantic.js';
import Icon from './components/Icon.jsx';
import EngineSwitch from './components/EngineSwitch.jsx';
import ScoreOverview from './components/ScoreOverview.jsx';
import DocPanel from './components/DocPanel.jsx';
import Requirements from './components/Requirements.jsx';
import Gaps from './components/Gaps.jsx';
import EvidenceTable from './components/EvidenceTable.jsx';
import Candidates from './components/Candidates.jsx';
import Pipeline from './components/Pipeline.jsx';
import Extracted from './components/Extracted.jsx';
import Evaluation from './components/Evaluation.jsx';

const load = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } };

const NAV = [
  ['Analysis', [
    ['overview', 'Overview', 'dashboard'],
    ['documents', 'Documents', 'file'],
    ['requirements', 'Requirements', 'check'],
    ['gaps', 'Skill gaps', 'target'],
    ['evidence', 'Evidence', 'list'],
  ]],
  ['Screening', [['candidates', 'Candidates', 'user']]],
  ['Under the hood', [
    ['pipeline', 'NLP pipeline', 'flow'],
    ['extraction', 'Extraction', 'layers'],
    ['evaluation', 'Evaluation', 'wave'],
  ]],
];
const ALL = NAV.flatMap(([, items]) => items);
const firstLine = t => (t.split(/\r?\n/).find(l => l.trim()) || '').trim();

export default function App() {
  const [resume, setResume] = useState(() => load('rm-resume', SAMPLE_RESUME));
  const [jd, setJd] = useState(() => load('rm-jd', SAMPLE_JD));
  const [toast, setToast] = useState('');
  const [active, setActive] = useState('overview');
  useEffect(() => save('rm-resume', resume), [resume]);
  useEffect(() => save('rm-jd', jd), [jd]);

  // Typing stays smooth: analysis runs on a deferred copy of the text.
  const r = useDeferredValue(resume), j = useDeferredValue(jd);
  const model = useEmbeddingModel();
  const base = useMemo(() => (r.trim() && j.trim() ? analyze(r, j) : null), [r, j]);
  const { semantic, busy } = useSemantic(r, j, model, base);
  const result = useMemo(() => (base && semantic ? analyze(r, j, undefined, { semantic }) : base), [base, semantic]); // eslint-disable-line react-hooks/exhaustive-deps

  // Highlight the sidebar item for the section in view.
  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      const seen = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (seen[0]) setActive(seen[0].target.id);
    }, { rootMargin: '-80px 0px -60% 0px' });
    ALL.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [base != null]);

  const flash = msg => { setToast(msg); setTimeout(() => setToast(''), 2200); };
  const copy = async () => {
    if (!result) return;
    try { await navigator.clipboard.writeText(buildReport(result)); flash('Report copied to clipboard'); }
    catch { flash('Copy was blocked by the browser'); }
  };
  const sample = () => { setResume(SAMPLE_RESUME); setJd(SAMPLE_JD); flash('Sample loaded'); };
  const open = text => { setResume(text); flash('Resume opened'); document.getElementById('overview')?.scrollIntoView(); };

  const [role, company] = firstLine(jd).split(/\s+[—–-]\s+/);
  const candidate = firstLine(resume);

  return (
    <div className="shell">
      <aside className="side">
        <div className="logo"><span className="mark"><Icon name="sparkle" size={16} /></span>SkillMatch</div>
        {NAV.map(([group, items]) => (
          <div key={group} className="navgroup">
            <p className="sidelabel">{group}</p>
            <nav>
              {items.map(([id, label, icon]) => (
                <a key={id} href={`#${id}`} className={active === id ? 'on' : ''} onClick={() => setActive(id)}>
                  <Icon name={icon} />{label}
                </a>
              ))}
            </nav>
          </div>
        ))}
        <div className="sidecard">
          <p className="sidelabel flush">Matching engine</p>
          <EngineSwitch model={model} compact />
          <p>{model.state.status === 'ready' ? 'MiniLM embeddings · in-browser' : model.state.status === 'loading' ? `Downloading… ${model.state.progress}%` : model.state.status === 'error' ? 'Model unavailable here' : 'TF-IDF word overlap'}</p>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="crumbs">
            <span className="mlogo"><span className="mark"><Icon name="sparkle" size={14} /></span></span>
            <span>Analyses</span><span className="sep">/</span><b>{role || 'New analysis'}</b>
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={sample}><Icon name="sparkle" />Load sample</button>
            <button type="button" className="btn primary" onClick={copy} disabled={!result}><Icon name="copy" />Copy report</button>
          </div>
        </header>
        <nav className="mnav scroll" aria-label="Sections">
          {ALL.map(([id, label]) => <a key={id} href={`#${id}`} className={active === id ? 'on' : ''}>{label}</a>)}
        </nav>

        <main className="content">
          <div className="pagehead">
            <h1>{role || 'Resume ↔ job match'}</h1>
            <p className="meta">
              {company && <span><Icon name="briefcase" size={15} />{company}</span>}
              {candidate && <span><Icon name="user" size={15} />{candidate}</span>}
              <span><Icon name="sparkle" size={15} />{result?.engine === 'minilm' ? 'MiniLM embeddings' : 'TF-IDF engine'}{busy ? ' · updating…' : ''}</span>
            </p>
          </div>

          <section id="overview" className="sec"><ScoreOverview result={result} /></section>

          <section id="documents" className="sec">
            <div className="sechead"><h2>Documents</h2><p>Highlighted view shows what the NLP extracted. Switch to Edit to change the text.</p></div>
            <div className="docs">
              <DocPanel title="Resume" icon="user" kind="resume" value={resume} onChange={setResume} entities={result?.entities.resume} />
              <DocPanel title="Job description" icon="briefcase" kind="jd" value={jd} onChange={setJd} entities={result?.entities.jd} />
            </div>
          </section>

          {result && (
            <>
              <section id="requirements" className="sec"><Requirements result={result} model={model} busy={busy} /></section>
              <section id="gaps" className="sec"><Gaps result={result} /></section>
              <section id="evidence" className="sec"><EvidenceTable items={result.items} /></section>
            </>
          )}
          {jd.trim() && <section id="candidates" className="sec"><Candidates jd={j} resume={r} onOpen={open} onPickJob={setJd} /></section>}
          {result && (
            <>
              <section id="pipeline" className="sec"><Pipeline result={result} /></section>
              <section id="extraction" className="sec"><Extracted result={result} /></section>
            </>
          )}
          <section id="evaluation" className="sec"><Evaluation model={model} /></section>

          <div className="method card">
            <Icon name="info" />
            <div>
              <h3>How the score works</h3>
              <p>
                Required skills {WEIGHTS.req} · experience {WEIGHTS.exp} · requirement match {WEIGHTS.sem} · preferred skills{' '}
                {WEIGHTS.pref} · keyword coverage {WEIGHTS.kw} · education {WEIGHTS.edu}. Parts the job post doesn't mention are
                dropped and the rest rescaled to 100. Skill credit: used in experience or projects 100%, mentioned elsewhere 90%,
                only in a skills list 85%, implied by a more specific skill 80%, described without being named (MiniLM) 60%, a
                close alternative 30–60%. Soft skills count half. Sample resumes and job posts are invented.
              </p>
            </div>
          </div>
        </main>
      </div>
      <div className={`toast${toast ? ' show' : ''}`} role="status"><Icon name="check" size={16} />{toast}</div>
    </div>
  );
}
