import { useState } from 'react';
import Icon from './Icon.jsx';

const ORDER = { direct: 0, implied: 1, related: 2, semantic: 2.5, missing: 3 };
const STATUS = {
  direct: ['Matched', 'ok', 'check'], implied: ['Implied', 'ok', 'check'],
  related: ['Partial', 'warn', 'half'], semantic: ['By meaning', 'warn', 'half'], missing: ['Missing', 'bad', 'x'],
};
const FILTERS = [
  ['all', 'All', () => true],
  ['matched', 'Matched', x => x.kind === 'direct' || x.kind === 'implied'],
  ['partial', 'Partial', x => x.kind === 'related' || x.kind === 'semantic'],
  ['missing', 'Missing', x => x.kind === 'missing'],
];

function Snippet({ evidence }) {
  if (!evidence) return <span className="muted">—</span>;
  const { text, start, length } = evidence;
  const lo = Math.max(0, start - 45), hi = Math.min(text.length, start + length + 45);
  return (
    <span className="snip">
      {lo > 0 && '…'}{text.slice(lo, start).trimStart()}
      <mark>{text.slice(start, start + length)}</mark>
      {text.slice(start + length, hi).trimEnd()}{hi < text.length && '…'}
    </span>
  );
}

export default function EvidenceTable({ items }) {
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const test = FILTERS.find(f => f[0] === filter)[2];
  const rows = [...items]
    .filter(test)
    .filter(x => x.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (a.need === 'pref') - (b.need === 'pref') || ORDER[a.kind] - ORDER[b.kind]);

  return (
    <>
      <div className="sechead"><h2>Evidence</h2><p>Every skill the job post asks for, the credit it earned and the resume line behind it.</p></div>
      <div className="card tablecard">
        <div className="toolbar">
          <div className="seg" role="tablist" aria-label="Filter skills">
            {FILTERS.map(([k, label, fn]) => (
              <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>
                {label}<span className="count">{items.filter(fn).length}</span>
              </button>
            ))}
          </div>
          <label className="search">
            <Icon name="search" size={16} />
            <input type="search" placeholder="Search skills" value={q} onChange={e => setQ(e.target.value)} aria-label="Search skills" />
          </label>
        </div>
        <table className="stack">
          <thead><tr><th>Skill</th><th>Requirement</th><th>Status</th><th className="r">Credit</th><th>Evidence in resume</th></tr></thead>
          <tbody>
            {rows.map(x => {
              const [label, tone, icon] = STATUS[x.kind];
              return (
                <tr key={x.name}>
                  <td data-l="Skill"><b>{x.name}</b>{x.weight < 1 && <span className="muted"> · soft</span>}</td>
                  <td data-l="Requirement"><span className={`badge ${x.need === 'req' ? 'neutral' : 'ghost'}`}>{x.need === 'req' ? 'Required' : 'Nice to have'}</span></td>
                  <td data-l="Status"><span className={`badge ${tone}`}><Icon name={icon} size={13} />{label}</span><div className="why">{x.why}</div></td>
                  <td data-l="Credit" className="r">
                    <div className="credit"><span>{Math.round(x.credit * 100)}%</span><div className={`mini ${tone}`}><i style={{ width: `${x.credit * 100}%` }} /></div></div>
                  </td>
                  <td data-l="Evidence"><Snippet evidence={x.evidence} /></td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={5} className="emptyrow">No skills match this filter.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
