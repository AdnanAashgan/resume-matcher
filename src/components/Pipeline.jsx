// The NLP pipeline as a stepper, with the real numbers from the current input.
export default function Pipeline({ result }) {
  const { resume: r, jd: j, sampleTokens, vocabulary, documents } = result.pipeline;
  const steps = [
    ['Segment', r.lines, 'lines', `${j.lines} lines`, 'Label each line with its section: Experience, Projects, Skills, Education; Required or Nice to have.'],
    ['Tokenize', r.tokens, 'tokens', `${j.tokens} tokens`, 'Lower-case and split, keeping c++, node.js and scikit-learn whole.'],
    ['Stopwords', r.content, 'content words', `${j.content} words`, 'Drop function words and job-post filler like “strong” or “required”.'],
    ['Stem', r.uniqueStems, 'unique stems', `${j.uniqueStems} stems`, 'Porter-style suffix stripping: building → build.'],
    ['Entities', r.entities, 'skills found', `${j.entities} skills`, `Gazetteer + regex NER over ~110 skills, plus ${r.dates} date ranges and degrees.`],
    ['TF-IDF', result.cosine.toFixed(2), 'cosine similarity', `${result.terms.length} key terms`, `${documents} lines as documents, ${vocabulary} distinct stems.`],
  ];
  return (
    <>
      <div className="sechead"><h2>NLP pipeline</h2><p>Each step run on your text. Large figures are the resume; the job post is underneath.</p></div>
      <div className="card pipecard">
        <ol className="stepper">
          {steps.map(([name, big, unit, jd, what], i) => (
            <li key={name}>
              <span className="dot">{i + 1}</span>
              <h4>{name}</h4>
              <p className="big">{big}</p>
              <p className="unit">{unit}</p>
              <p className="jdv">Job post · {jd}</p>
              <p className="what">{what}</p>
            </li>
          ))}
        </ol>
        {sampleTokens.length > 0 && (
          <div className="stems">
            <span className="muted">Stemming on your resume</span>
            {sampleTokens.map(t => <code key={t.w}>{t.w}<i>→</i><b>{t.s}</b></code>)}
          </div>
        )}
      </div>
    </>
  );
}
