import Icon from './Icon.jsx';

/** TF-IDF ↔ MiniLM switch with model download progress. */
export default function EngineSwitch({ model, compact = false }) {
  const { status, progress, error } = model.state;
  const on = status === 'ready';
  return (
    <div className={`engine${compact ? ' compact' : ''}`}>
      <div className="seg" role="tablist" aria-label="Matching engine">
        <button role="tab" aria-selected={!on} onClick={model.disable}>TF-IDF</button>
        <button role="tab" aria-selected={on} onClick={model.enable} disabled={status === 'loading'}>
          <Icon name="sparkle" size={14} />MiniLM
        </button>
      </div>
      {!compact && (
        <p className="enginenote">
          {status === 'loading' ? <>Downloading model… {progress ? `${progress}%` : ''}</>
            : status === 'ready' ? <>Sentence embeddings active (all-MiniLM-L6-v2, runs in your browser)</>
            : status === 'error' ? <span className="errtxt">Couldn't load the model here: {error.slice(0, 90)}. Using TF-IDF.</span>
            : <>Word-overlap matching. Switch to MiniLM to match by meaning (one-time 23 MB download).</>}
        </p>
      )}
      {status === 'loading' && <div className="mini"><i style={{ width: `${progress}%` }} /></div>}
    </div>
  );
}
