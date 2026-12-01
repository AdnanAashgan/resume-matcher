import { describe, it, expect } from 'vitest';
import { analyze, semanticInputs } from './analyze.js';
import { evaluateExtraction, evaluateRanking, spearman } from './evaluate.js';
import { stem, tokenize } from './preprocess.js';
import { resumeSections, extractExperience, extractDegree } from './extract.js';
import { SAMPLE_RESUME, SAMPLE_JD } from '../data/samples.js';

const NOW = new Date('2026-11-26');

describe('preprocessing', () => {
  it('keeps tech tokens whole', () => {
    expect(tokenize('Built APIs in C++, Node.js and scikit-learn.')).toEqual(
      ['built', 'apis', 'in', 'c++', 'node.js', 'and', 'scikit-learn']);
  });
  it('stems like Porter', () => {
    expect(['building', 'models', 'caresses', 'hopping', 'agreed'].map(stem))
      .toEqual(['build', 'model', 'caress', 'hop', 'agree']);
  });
});

describe('extraction', () => {
  it('keeps inline "Skills:" lines as content', () => {
    expect(resumeSections(['Skills: React, Node.js', 'EXPERIENCE', 'Dev'])).toEqual(['skills', 'head', 'exp']);
  });
  it('merges overlapping date ranges and ignores education dates', () => {
    const lines = ['EXPERIENCE', 'A | Jan 2024 – Jun 2024', 'B | Mar 2024 – Aug 2024', 'EDUCATION', 'B.Tech | 2020 – 2024'];
    const ex = extractExperience(lines, resumeSections(lines), NOW);
    expect(ex.ranges).toHaveLength(2);
    expect(ex.years).toBeCloseTo(8 / 12, 1); // Jan–Aug 2024 = 8 months
  });
  it('reads degree levels', () => {
    expect(extractDegree('B.Tech in CSE', 'max').name).toBe("Bachelor's");
    expect(extractDegree("Bachelor's or Master's degree", 'min').name).toBe("Bachelor's");
  });
});

describe('scoring', () => {
  const A = analyze(SAMPLE_RESUME, SAMPLE_JD, NOW);
  const item = n => A.items.find(x => x.name === n);

  it('gives the sample a strong score', () => expect(A.score).toBeGreaterThanOrEqual(75));
  it('credits direct, implied and related skills differently', () => {
    expect(item('Python').credit).toBe(1);
    expect(item('NumPy').credit).toBe(0.85);       // only in skills list
    expect(item('Deep Learning').kind).toBe('implied'); // via PyTorch
    expect(item('TensorFlow').credit).toBe(0.5);   // PyTorch is an alternative
    expect(item('AWS').kind).toBe('missing');
  });
  it('separates required from nice-to-have', () => {
    expect(item('Docker').need).toBe('req');
    expect(item('Kubernetes').need).toBe('pref');
  });
  it('component points add up to the score', () => {
    expect(Math.round(A.components.reduce((s, c) => s + c.points, 0))).toBe(A.score);
  });
});

describe('semantic matching', () => {
  const A = analyze(SAMPLE_RESUME, SAMPLE_JD, NOW);
  it('finds one requirement per JD bullet', () => {
    expect(A.requirements).toHaveLength(12);
    expect(A.engine).toBe('tfidf');
  });
  it('picks the right evidence line for an exact requirement', () => {
    const r = A.requirements.find(x => x.text.includes('REST APIs'));
    expect(r.evidence.text.includes('Flask REST API')).toBe(true);
  });
  it('uses MiniLM results when they are consistent and falls back otherwise', () => {
    const { reqs, units } = semanticInputs(SAMPLE_RESUME, SAMPLE_JD);
    const sim = reqs.map(() => units.map(() => 0.7));
    expect(analyze(SAMPLE_RESUME, SAMPLE_JD, NOW, { semantic: { engine: 'minilm', sim } }).engine).toBe('minilm');
    expect(analyze(SAMPLE_RESUME, SAMPLE_JD, NOW, { semantic: { engine: 'minilm', sim: [[1]] } }).engine).toBe('tfidf');
  });
  it('gives partial credit to a skill described without being named', () => {
    const { units } = semanticInputs(SAMPLE_RESUME, SAMPLE_JD);
    const sim = semanticInputs(SAMPLE_RESUME, SAMPLE_JD).reqs.map(() => units.map(() => 0.3));
    const B = analyze(SAMPLE_RESUME, SAMPLE_JD, NOW, { semantic: { engine: 'minilm', sim, skillHits: { AWS: { unit: 0, sim: 0.55 } } } });
    const aws = B.items.find(x => x.name === 'AWS');
    expect(aws.kind).toBe('semantic');
    expect(aws.credit).toBe(0.6);
  });
});

describe('evaluation', () => {
  it('computes Spearman correctly', () => {
    expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1, 5);
    expect(spearman([1, 2, 3, 4], [4, 3, 2, 1])).toBeCloseTo(-1, 5);
  });
  it('extraction metrics are in range and consistent', () => {
    const E = evaluateExtraction();
    expect(E.precision).toBeGreaterThanOrEqual(0.9);
    expect(E.f1).toBeGreaterThanOrEqual(0.85);
  });
  it('ranking puts the human top pick first for every job', () => {
    expect(evaluateRanking().perJob.every(p => p.top1)).toBe(true);
  });
});
