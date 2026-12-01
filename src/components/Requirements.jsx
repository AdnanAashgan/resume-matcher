import Icon from './Icon.jsx';
import EngineSwitch from './EngineSwitch.jsx';
import { ENGINES } from '../nlp/semantic.js';

const STATUS = { strong: ['Strong', 'ok', 'check'], partial: ['Partial', 'warn', 'half'], weak: ['Weak', 'bad', 'x'] };

export default function Requirements({ result, model, busy }) {
  const reqs = result.requirements;
  const strong = reqs.filter(r => r.status === 'strong').length;
  return (
    <>
      <div className="sechead">
        <h2>Requirement match</h2>
        <p>Each job requirement compared with every resume line; the closest line is its evidence.</p>
      </div>
      <div className="card tablecard">
        <div className="toolbar">
          <div className="reqsum">
            <span className="ichip soft"><Icon name="target" size={16} /></span>
            <div><b>{strong} of {reqs.length} strongly matched</b>
              <span className="muted">{ENGINES[result.engine].label}{busy ? ' · updating…' : ''}</span></div>
          </div>
          <EngineSwitch model={model} />
        </div>
        <table className="stack">
          <thead><tr><th>Requirement</th><th>Closest resume line</th><th className="r">Similarity</th><th>Status</th></tr></thead>
          <tbody>
            {reqs.map(r => {
              const [label, tone, icon] = STATUS[r.status];
              return (
                <tr key={r.line}>
                  <td data-l="Requirement">
                    <span className={`badge ${r.need === 'req' ? 'neutral' : 'ghost'} tiny`}>{r.need === 'req' ? 'Required' : 'Nice to have'}</span>
                    <div className="reqtext">{r.text}</div>
                  </td>
                  <td data-l="Closest line" className="snip">{r.evidence && r.status !== 'weak' ? r.evidence.text : <span className="muted">No convincing line</span>}</td>
                  <td data-l="Similarity" className="r">
                    <div className="credit"><span>{r.sim.toFixed(2)}</span><div className={`mini ${tone}`}><i style={{ width: `${r.credit * 100}%` }} /></div></div>
                  </td>
                  <td data-l="Status"><span className={`badge ${tone}`}><Icon name={icon} size={13} />{label}</span></td>
                </tr>
              );
            })}
            {!reqs.length && <tr><td colSpan={4} className="emptyrow">No requirement lines found. Use bullet points under a “Requirements” heading.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
