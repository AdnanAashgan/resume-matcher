import { useState } from 'react';
import { readFile } from '../utils/readFile.js';
import Icon from './Icon.jsx';

/** Text with entity spans highlighted, in the spirit of spaCy's displaCy. */
function Highlighted({ text, entities }) {
  const byLine = new Map();
  for (const e of entities || []) {
    if (!byLine.has(e.line)) byLine.set(e.line, []);
    byLine.get(e.line).push(e);
  }
  return (
    <div className="hl">
      {text.split(/\r?\n/).map((line, i) => {
        const spans = (byLine.get(i) || []).sort((a, b) => a.start - b.start || b.length - a.length);
        const parts = [];
        let pos = 0;
        for (const e of spans) {
          if (e.start < pos) continue;
          if (e.start > pos) parts.push(line.slice(pos, e.start));
          parts.push(
            <mark key={e.start} className={`ent ${e.label.toLowerCase()} ${e.status || ''}`} title={`${e.label.toLowerCase()}: ${e.name}`}>
              {line.slice(e.start, e.start + e.length)}
            </mark>,
          );
          pos = e.start + e.length;
        }
        parts.push(line.slice(pos));
        return <div key={i} className="ln">{line ? parts : ' '}</div>;
      })}
    </div>
  );
}

const LEGEND = {
  resume: [['hit', 'Asked in job'], ['extra', 'Other skill'], ['date', 'Date'], ['degree', 'Degree']],
  jd: [['hit', 'You have it'], ['part', 'Partly'], ['miss', 'Missing'], ['degree', 'Degree']],
};

export default function DocPanel({ title, icon, kind, value, onChange, entities }) {
  const [view, setView] = useState('view');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  async function take(f) {
    if (!f) return;
    setError(''); setFile({ name: f.name, busy: true });
    try {
      onChange(await readFile(f));
      setFile({ name: f.name, size: f.size });
      setView('view');
    } catch (err) {
      console.error(err);
      setFile(null); setError(`Couldn't read ${f.name}. Paste the text instead.`);
    }
  }
  const skills = entities ? entities.filter(e => e.label === 'SKILL').length : 0;
  const lines = value.split(/\r?\n/).filter(l => l.trim()).length;
  const editing = view === 'edit' || !value.trim();

  return (
    <div className={`card doc${dragging ? ' drag' : ''}`}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { setDragging(false); if (e.dataTransfer.files.length) { e.preventDefault(); take(e.dataTransfer.files[0]); } }}>
      <div className="dochead">
        <span className="ichip"><Icon name={icon} size={16} /></span>
        <div className="doctitle"><h3>{title}</h3><p className="muted">{lines} lines · {skills} skill mentions</p></div>
        <div className="seg" role="tablist" aria-label={`${title} view`}>
          <button role="tab" aria-selected={!editing} onClick={() => setView('view')} disabled={!value.trim()}><Icon name="eye" size={15} />Highlighted</button>
          <button role="tab" aria-selected={editing} onClick={() => setView('edit')}><Icon name="edit" size={15} />Edit</button>
        </div>
      </div>

      <div className="docbody">
        {editing
          ? <textarea aria-label={`${title} text`} spellCheck={false} value={value} placeholder={`Paste the ${title.toLowerCase()} here, or drop a file…`}
              onChange={e => onChange(e.target.value)} />
          : <Highlighted text={value} entities={entities} />}
      </div>

      <div className="docfoot">
        <ul className="legend">{LEGEND[kind].map(([k, l]) => <li key={k}><i className={`key ${k}`} />{l}</li>)}</ul>
        <div className="drop">
          <span className="ichip soft"><Icon name="upload" size={16} /></span>
          <div className="droptxt">
            {file ? <><b>{file.name}</b><span>{file.busy ? 'Reading…' : 'Loaded — check the text in Edit'}</span></>
              : error ? <><b className="errtxt">Upload failed</b><span>{error}</span></>
              : <><b>Drop a file or browse</b><span>PDF, DOCX or TXT</span></>}
          </div>
          <label className="btn sm">
            Browse
            <input type="file" accept=".txt,.md,.pdf,.docx" onChange={e => { take(e.target.files[0]); e.target.value = ''; }} />
          </label>
          <button type="button" className="btn sm icon-only" aria-label={`Clear ${title}`} onClick={() => { onChange(''); setFile(null); setView('edit'); }}>
            <Icon name="trash" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
