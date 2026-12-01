const f1 = n => (Math.round(n * 10) / 10).toFixed(1);

/** Plain-text summary for the "Copy report" button. */
export function buildReport(result) {
  const names = kind => result.items.filter(kind).map(x => x.name);
  return [
    `Match score: ${result.score}/100`,
    ...result.components.filter(c => c.on).map(c => `- ${c.label}: ${f1(c.points)}/${f1(c.max)} (${c.detail})`),
    '',
    'Missing: ' + (result.items.filter(x => x.kind === 'missing')
      .map(x => x.name + (x.need === 'pref' ? ' (nice to have)' : '')).join(', ') || 'none'),
    'Partial: ' + (result.items.filter(x => x.kind === 'related' || x.kind === 'semantic').map(x => `${x.name} (${x.via ? `have ${x.via}` : 'by meaning'})`).join(', ') || 'none'),
    `Engine: ${result.engine === 'minilm' ? 'MiniLM sentence embeddings' : 'TF-IDF'}`,
    'Matched: ' + names(x => x.kind === 'direct' || x.kind === 'implied').join(', '),
  ].join('\n');
}
