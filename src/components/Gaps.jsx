import Icon from './Icon.jsx';

const f1 = n => (Math.round(n * 10) / 10).toFixed(1);

export default function Gaps({ result }) {
  const gaps = result.items.filter(x => x.kind === 'missing' || x.kind === 'related' || x.kind === 'semantic')
    .sort((a, b) => (a.need === 'pref') - (b.need === 'pref') || b.gain - a.gain);
  const total = gaps.reduce((s, x) => s + x.gain, 0);
  const maxGain = Math.max(...gaps.map(x => x.gain), 1);
  const termsMissing = result.terms.filter(t => !t.found);

  const tips = [];
  const listOnly = result.items.filter(x => x.kind === 'direct' && x.credit < 0.9);
  if (listOnly.length) tips.push(['edit', 'Show skills in action',
    <>Move {listOnly.slice(0, 4).map(x => x.name).join(', ')} from the skills list into a project or experience bullet
      (+{f1(listOnly.reduce((s, x) => s + x.gain, 0))} pts).</>]);
  const exp = result.components.find(c => c.key === 'exp');
  if (exp.on && exp.score < 1) tips.push(['clock', 'Date every role',
    <>You're short of the {result.needYears.years}+ years asked. Add dates like “Jun 2024 – Aug 2024” to every internship.</>]);
  const edu = result.components.find(c => c.key === 'edu');
  if (edu.on && edu.score < 1) tips.push(['grad', 'Education',
    result.haveDegree ? <>Your {result.haveDegree.name} is below the {result.needDegree.name} asked.</>
      : <>No degree found. Add an Education section that names it, e.g. “B.Tech”.</>]);
  if (termsMissing.length >= 2) tips.push(['wave', 'Mirror the wording',
    <>Where it's true, use the job post's own terms: {termsMissing.slice(0, 5).map(t => t.word).join(', ')}.</>]);
  tips.push(['bulb', 'Stay honest', <>Only add skills you can discuss in an interview. The score measures the text, not you.</>]);

  return (
    <>
      <div className="sechead">
        <h2>Skill gaps</h2>
        <p>{gaps.length ? 'Ranked by the points each would add if shown in an experience or project line.' : 'Every skill in the job post is covered.'}</p>
        {gaps.length > 0 && <span className="badge brand"><Icon name="arrowUp" size={14} />Up to +{f1(total)} pts</span>}
      </div>
      <div className="gapgrid">
        <div className="card list">
          {gaps.length ? gaps.map(x => (
            <div key={x.name} className="gaprow">
              <span className={`status ${x.kind === 'missing' ? 'bad' : 'warn'}`}><Icon name={x.kind === 'missing' ? 'x' : 'half'} size={15} /></span>
              <div className="gapmain">
                <div className="gapname"><b>{x.name}</b><span className={`badge ${x.need === 'req' ? 'neutral' : 'ghost'}`}>{x.need === 'req' ? 'Required' : 'Nice to have'}</span></div>
                <span className="muted">{x.kind === 'related' ? `You have ${x.via} · ${Math.round(x.credit * 100)}% credit` : x.kind === 'semantic' ? `Described but not named · ${Math.round(x.credit * 100)}% credit` : 'Not found in resume'}</span>
              </div>
              <div className="gapgain">
                <b>+{f1(x.gain)}</b>
                <div className="mini"><i style={{ width: `${(x.gain / maxGain) * 100}%` }} /></div>
              </div>
            </div>
          )) : <p className="emptyrow"><Icon name="check" />No gaps — nice work.</p>}
        </div>
        <div className="card tips">
          <div className="cardhead"><h3>Recommendations</h3></div>
          <ul>
            {tips.map(([icon, title, body]) => (
              <li key={title}><span className="ichip soft"><Icon name={icon} size={16} /></span><div><b>{title}</b><p>{body}</p></div></li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
