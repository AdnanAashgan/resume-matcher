import { useEffect, useMemo, useState } from 'react';
import { evaluateExtraction, evaluateRanking, evaluateRetrieval, JOBS, CANDIDATES, NOW } from '../nlp/evaluate.js';
import { embeddingSimilarity } from '../nlp/semantic.js';
import { analyze } from '../nlp/analyze.js';
import { computeSemantic } from '../hooks/useSemantic.js';
import Icon from './Icon.jsx';
import { candidateName } from '../data/dataset.js';

const nameOf = id => candidateName(CANDIDATES.find(c => c.id === id).text);

const pct = x => `${(x * 100).toFixed(1)}%`;
const f2 = x => x.toFixed(2);

function Metric({ icon, label, value, sub, compare }) {
  return (
    <div className="card kpi">
      <div className="kpitop"><span className="ichip"><Icon name={icon} size={16} /></span>{label}</div>
      <div className="kpival">{value}</div>
      {compare}
      <p className="kpisub">{sub}</p>
    </div>
  );
}

export default function Evaluation({ model }) {
  const extraction = useMemo(evaluateExtraction, []);
  const ranking = useMemo(() => evaluateRanking(), []);
  const [tfidf, setTfidf] = useState(null);
  const [mini, setMini] = useState({ status: 'idle', retrieval: null, ranking: null, step: '' });
  const [tab, setTab] = useState('extraction');

  useEffect(() => { evaluateRetrieval().then(setTfidf); }, []);

  async function runMiniLM() {
    if (!model.active) { await model.enable(); }
    const ex = model.extractor.current;
    if (!ex) return;
    try {
      setMini({ status: 'running', step: 'Evidence retrieval…' });
      const retrieval = await evaluateRetrieval('minilm', (r, u) => embeddingSimilarity(r, u, ex));
      const sem = new Map();
      let k = 0;
      for (const job of JOBS) for (const c of CANDIDATES) {
        setMini(m => ({ ...m, step: `Ranking pairs ${++k} of ${JOBS.length * CANDIDATES.length}…` }));
        sem.set(`${c.id}|${job.id}`, await computeSemantic(c.text, job.text, ex, analyze(c.text, job.text, NOW)));
      }
      setMini({ status: 'done', retrieval, ranking: evaluateRanking((c, j) => sem.get(`${c.id}|${j.id}`)), step: '' });
    } catch (err) {
      console.error(err);
      setMini({ status: 'error', step: err?.message || String(err) });
    }
  }

  const retrievalRows = (mini.retrieval || tfidf)?.rows || [];
  return (
    <>
      <div className="sechead">
        <h2>Evaluation</h2>
        <p>Measured against a small hand-labelled set: {CANDIDATES.length} resumes × {JOBS.length} jobs. The set is invented for the demo — extend it with real labelled resumes for a report.</p>
      </div>

      <div className="kpis evalkpis">
        <Metric icon="layers" label="Skill extraction F1" value={f2(extraction.f1)}
          sub={`Precision ${pct(extraction.precision)} · recall ${pct(extraction.recall)} over ${extraction.tp + extraction.fn} gold skills`} />
        <Metric icon="list" label="Ranking vs humans (Spearman ρ)" value={f2(mini.ranking?.rho ?? ranking.rho)}
          compare={mini.ranking && <div className="cmp"><span>TF-IDF {f2(ranking.rho)}</span><span>MiniLM {f2(mini.ranking.rho)}</span></div>}
          sub={`Top pick matches the human's for ${ranking.perJob.filter(p => p.top1).length} of ${ranking.perJob.length} jobs`} />
        <Metric icon="target" label="Evidence accuracy@1" value={tfidf ? pct((mini.retrieval || tfidf).accuracy) : '…'}
          compare={mini.retrieval && <div className="cmp"><span>TF-IDF {pct(tfidf.accuracy)}</span><span>MiniLM {pct(mini.retrieval.accuracy)}</span></div>}
          sub={`${tfidf?.n ?? '…'} requirements with a human-picked evidence line`} />
        <div className="card kpi runcard">
          <div className="kpitop"><span className="ichip soft"><Icon name="sparkle" size={16} /></span>Compare engines</div>
          <p className="kpisub">Re-run ranking and retrieval with MiniLM sentence embeddings.</p>
          <button type="button" className="btn primary sm" onClick={runMiniLM} disabled={mini.status === 'running' || model.state.status === 'loading'}>
            {mini.status === 'running' ? 'Running…' : mini.status === 'done' ? 'Run again' : 'Run with MiniLM'}
          </button>
          <p className={`kpisub${mini.status === 'error' || model.state.status === 'error' ? ' errtxt' : ''}`}>
            {model.state.status === 'loading' ? `Downloading model… ${model.state.progress}%`
              : model.state.status === 'error' ? `Model unavailable: ${model.state.error.slice(0, 70)}`
              : mini.step}
          </p>
        </div>
      </div>

      <div className="card tablecard evaltable">
        <div className="toolbar">
          <div className="seg" role="tablist" aria-label="Evaluation detail">
            {[['extraction', 'Extraction errors'], ['ranking', 'Ranking'], ['retrieval', 'Evidence']].map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
        </div>

        {tab === 'extraction' && (
          <table className="stack">
            <thead><tr><th>Resume</th><th className="r">Gold</th><th className="r">Found</th><th className="r">Correct</th><th>False positives</th><th>Missed (false negatives)</th></tr></thead>
            <tbody>{extraction.docs.map(d => (
              <tr key={d.id}>
                <td data-l="Resume"><b>{d.name}</b></td>
                <td data-l="Gold" className="r">{d.gold}</td><td data-l="Found" className="r">{d.predicted}</td><td data-l="Correct" className="r">{d.tp}</td>
                <td data-l="False pos.">{d.falsePos.length ? <div className="chips">{d.falsePos.map(s => <span key={s} className="chip badc">{s}</span>)}</div> : <span className="muted">—</span>}</td>
                <td data-l="Missed">{d.falseNeg.length ? <div className="chips">{d.falseNeg.map(s => <span key={s} className="chip">{s}</span>)}</div> : <span className="muted">—</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}

        {tab === 'ranking' && (
          <table className="stack">
            <thead><tr><th>Job</th><th className="r">Spearman ρ (TF-IDF)</th>{mini.ranking && <th className="r">ρ (MiniLM)</th>}<th>App's top pick</th><th>Matches human top pick</th></tr></thead>
            <tbody>{ranking.perJob.map((p, i) => (
              <tr key={p.job}>
                <td data-l="Job"><b>{p.title}</b></td>
                <td data-l="ρ TF-IDF" className="r">{f2(p.rho)}</td>
                {mini.ranking && <td data-l="ρ MiniLM" className="r">{f2(mini.ranking.perJob[i].rho)}</td>}
                <td data-l="Top pick">{nameOf(p.appTop)}</td>
                <td data-l="Agrees">{p.top1 ? <span className="badge ok"><Icon name="check" size={13} />Yes</span> : <span className="badge bad"><Icon name="x" size={13} />No</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}

        {tab === 'retrieval' && (
          <table className="stack">
            <thead><tr><th>Requirement</th><th>Human's line</th><th>Engine's line ({mini.retrieval ? 'MiniLM' : 'TF-IDF'})</th><th>Result</th></tr></thead>
            <tbody>{retrievalRows.map((r, i) => (
              <tr key={i}>
                <td data-l="Requirement">{r.requirement}</td>
                <td data-l="Human" className="snip">{r.gold ?? <span className="muted">None — not in resume</span>}</td>
                <td data-l="Engine" className="snip">{r.picked ?? <span className="muted">None</span>} <span className="muted sm">({f2(r.sim)})</span></td>
                <td data-l="Result">{r.correct ? <span className="badge ok"><Icon name="check" size={13} />Correct</span> : <span className="badge bad"><Icon name="x" size={13} />Wrong</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </>
  );
}
