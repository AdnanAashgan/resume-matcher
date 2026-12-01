import { CATEGORIES } from '../nlp/skills.js';
import Icon from './Icon.jsx';

const None = ({ children = 'None found' }) => <span className="muted">{children}</span>;
const Chips = ({ list, cls = () => '' }) => list.length
  ? <div className="chips">{list.map(x => <span key={x.key ?? x} className={`chip ${cls(x)}`}>{x.label ?? x}</span>)}</div>
  : <None />;

function Field({ icon, label, children }) {
  return (
    <div className="field">
      <div className="flabel"><Icon name={icon} size={15} />{label}</div>
      <div>{children}</div>
    </div>
  );
}

export default function Extracted({ result }) {
  const { experience: ex, resumeByCategory: byCat } = result;
  const cats = Object.keys(CATEGORIES).filter(c => byCat[c]);
  return (
    <>
      <div className="sechead"><h2>Extraction</h2><p>The structured profile the score is built from.</p></div>
      <div className="exgrid">
        <div className="card">
          <div className="cardhead"><h3>Resume</h3><span className="badge ghost">{Object.values(byCat).flat().length} skills</span></div>
          <Field icon="layers" label="Skills by category">
            {cats.length ? cats.map(c => (
              <div key={c} className="catrow"><span className="muted">{CATEGORIES[c]}</span><Chips list={byCat[c]} /></div>
            )) : <None />}
          </Field>
          <Field icon="clock" label="Experience">
            <b>{ex.years} yrs</b> <span className="muted">from dated roles</span>
            {ex.claimed != null && <div className="muted sm">Resume states “{ex.claimText}”</div>}
            {ex.ranges.map((r, i) => <div key={i} className="range"><span>{r.text.slice(0, 70)}</span><span className="badge ghost">{r.months} mo</span></div>)}
          </Field>
          <Field icon="grad" label="Education">{result.haveDegree ? <b>{result.haveDegree.name}</b> : <None />}</Field>
        </div>
        <div className="card">
          <div className="cardhead"><h3>Job description</h3><span className="badge ghost">{result.items.length} skills</span></div>
          <Field icon="target" label="Required"><Chips list={result.required.map(x => x.name)} /></Field>
          <Field icon="sparkle" label="Nice to have"><Chips list={result.preferred.map(x => x.name)} /></Field>
          <Field icon="clock" label="Experience">
            {result.needYears ? <><b>{result.needYears.years}+ yrs</b><div className="muted sm">{result.needYears.text}</div></> : <None>Not stated</None>}
          </Field>
          <Field icon="grad" label="Education">{result.needDegree ? <b>{result.needDegree.name} or higher</b> : <None>Not stated</None>}</Field>
          <Field icon="wave" label="Top TF-IDF terms">
            <Chips list={result.terms.map(t => ({ key: t.stem, label: `${t.word} · ${t.weight.toFixed(2)}`, found: t.found }))}
              cls={t => (t.found ? 'okc' : 'badc')} />
          </Field>
        </div>
      </div>
    </>
  );
}
