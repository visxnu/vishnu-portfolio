/**
 * A small, honest model of DocuMind's pipeline (github.com/visxnu/documind-rag-assistant).
 *
 * Ported line for line from the Python: sentence-aware chunking with overlap (app/ingest.py),
 * a cosine-similarity vector store (app/store.py), BM25, and Reciprocal Rank Fusion with
 * c = 60 and k × 4 candidates per search (app/retriever.py), and the grounded prompt (app/llm.py).
 *
 * Two parts are stand-ins, because they can't run in a web page:
 *  - Gemini embeddings → a hand-written concept vector, so different words with the same meaning still match.
 *  - The Gemini answer → the best-matching sentence from the sources, with a simple support check for refusals.
 */

export const SOURCE = 'staff-handbook.pdf';
export const NOT_FOUND = 'I couldn’t find this in the uploaded documents.';

export interface Page { page: number; title: string; text: string; }

/** A fictional handbook used only by the demo. */
export const handbook: Page[] = [
  { page: 2, title: 'Annual leave', text: 'Full-time employees receive 30 calendar days of paid annual leave per year, accrued monthly. Requests go through the HR portal at least two weeks in advance. Up to 10 unused days can be carried into the next year; anything above that lapses on 31 March. Public holidays are not deducted from annual leave.' },
  { page: 3, title: 'Remote work', text: 'Staff may work from home up to two days a week with their manager’s approval. Core hours are 10:00 to 15:00 Gulf Standard Time, and you should be reachable on chat during them. Working from another country needs written approval from HR because of tax rules. A monthly internet allowance of AED 200 is paid with salary.' },
  { page: 4, title: 'Expenses', text: 'Expense claims must be submitted within 30 days with an itemised receipt. Taxi fares over AED 150 need prior approval from your manager. Meals during business travel are covered up to AED 120 a day. Approved claims are reimbursed with the next salary payment.' },
  { page: 5, title: 'Equipment', text: 'Every employee is issued a laptop on their first day. Report a lost or stolen device to IT within 24 hours using form IT-7. Do not install unlicensed software; IT reviews installed programs every quarter. Return all equipment on your last working day.' },
  { page: 7, title: 'Sick leave', text: 'Tell your manager before 09:00 on the first day you are unwell. A medical certificate is needed for absences longer than two days. Employees receive 15 days of fully paid sick leave a year, then 30 days at half pay.' },
  { page: 9, title: 'Probation', text: 'New employees serve a six-month probation period, with a review in month three. Notice during probation is one week from either side. After probation, the notice period is one month.' },
];

/* ---------------------------------------------------------------- 1 · chunking (app/ingest.py) */

export interface Chunk { id: string; page: number; title: string; text: string; }

/** Split on sentence boundaries, packing pieces up to `size` characters, carrying `overlap` characters forward. */
export function splitText(text: string, size: number, overlap: number): string[] {
  if (overlap >= size) throw new Error('overlap must be smaller than chunk size');
  const pieces = text.split(/(?<=[.!?])\s+|\n\n/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  for (let piece of pieces) {
    while (piece.length > size) {
      const head = piece.slice(0, size);
      piece = piece.slice(size - overlap);
      if (current) { chunks.push(current); current = ''; }
      chunks.push(head);
    }
    if (current.length + piece.length + 1 <= size) {
      current = `${current} ${piece}`.trim();
    } else {
      chunks.push(current);
      let tail = overlap ? current.slice(-overlap) : '';
      tail = tail.includes(' ') ? tail.slice(tail.indexOf(' ') + 1) : tail;
      current = `${tail} ${piece}`.trim();
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function chunkPages(pages: Page[], size: number, overlap: number): Chunk[] {
  return pages.flatMap((p) => splitText(p.text, size, overlap).map((text, i) => ({ id: `p${p.page}-${i}`, page: p.page, title: p.title, text })));
}

/* ---------------------------------------------------------------- 2 · embeddings + vector store */

/** Stand-in embedding space: each dimension is a concept, and words map onto it like synonyms would. */
export const CONCEPTS: Record<string, string[]> = {
  leave: ['leave', 'vacation', 'vacations', 'holiday', 'holidays', 'annual', 'pto', 'off', 'break'],
  remote: ['remote', 'remotely', 'home', 'wfh', 'hybrid', 'telework', 'internet'],
  abroad: ['abroad', 'country', 'countries', 'overseas', 'international'],
  money: ['expense', 'expenses', 'claim', 'claims', 'reimburse', 'reimbursed', 'reimbursement', 'receipt', 'taxi', 'cab', 'uber', 'fares', 'meals', 'food', 'paid', 'pay', 'salary', 'allowance'],
  device: ['laptop', 'computer', 'device', 'devices', 'equipment', 'stolen', 'lost', 'phone', 'issued', 'software', 'install'],
  sick: ['sick', 'ill', 'unwell', 'medical', 'doctor', 'certificate', 'absence', 'absences'],
  start: ['probation', 'new', 'joining', 'trial', 'notice', 'quit', 'resign', 'leaving'],
  time: ['hours', 'schedule', 'timing', 'core', 'deadline', 'within', 'before'],
};
export const DIMS = Object.keys(CONCEPTS);
const conceptOf = new Map<string, number>();
DIMS.forEach((c, d) => CONCEPTS[c].forEach((w) => conceptOf.set(w, d)));

const normalize = (v: number[]) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };

/** Like GeminiEmbedder, returns unit-length vectors, so cosine similarity is a dot product. */
export function embed(text: string): number[] {
  const v = new Array(DIMS.length).fill(0);
  for (const t of text.toLowerCase().match(/\w+/g) || []) { const d = conceptOf.get(t); if (d !== undefined) v[d] += 1; }
  return normalize(v);
}

/** One search result: chunk index and score, best first, like the Python (index, score) tuples. */
export interface Hit { i: number; score: number; }

/** VectorStore.search: dot product against every row, best k. The stand-in drops zero scores, which real embeddings never give. */
export function vectorSearch(vectors: number[][], q: number[], k: number): Hit[] {
  return vectors
    .map((v, i) => ({ i, score: v.reduce((s, x, d) => s + x * q[d], 0) }))
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, k);
}

/* ---------------------------------------------------------------- 3 · BM25 (app/retriever.py) */

const STOP = new Set('a an the of to in on for and or is are was were be by with as at from this that it its'.split(' '));
export const tokenize = (text: string) => (text.toLowerCase().match(/\w+/g) || []).filter((t) => !STOP.has(t));
export const isStop = (t: string) => STOP.has(t.toLowerCase());

export class BM25 {
  docs: string[][];
  tf: Map<string, number>[];
  idf = new Map<string, number>();
  avgdl: number;
  constructor(texts: string[], public k1 = 1.5, public b = 0.75) {
    this.docs = texts.map(tokenize);
    this.tf = this.docs.map((d) => d.reduce((m, t) => m.set(t, (m.get(t) || 0) + 1), new Map<string, number>()));
    this.avgdl = this.docs.length ? this.docs.reduce((n, d) => n + d.length, 0) / this.docs.length : 0;
    const df = new Map<string, number>();
    for (const d of this.docs) for (const t of new Set(d)) df.set(t, (df.get(t) || 0) + 1);
    const n = this.docs.length;
    for (const [t, f] of df) this.idf.set(t, Math.log(1 + (n - f + 0.5) / (f + 0.5)));
  }
  search(query: string, k: number): Hit[] {
    const q = tokenize(query);
    const out: Hit[] = [];
    this.tf.forEach((tf, i) => {
      const dl = this.docs[i].length;
      let s = 0;
      for (const t of q) {
        const f = tf.get(t);
        if (f) s += (this.idf.get(t)! * f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * dl) / this.avgdl));
      }
      if (s > 0) out.push({ i, score: s });
    });
    return out.sort((a, b) => b.score - a.score || a.i - b.i).slice(0, k);
  }
}

/* ---------------------------------------------------------------- 4 · Reciprocal Rank Fusion */

export const RRF_C = 60;
export interface Fused { i: number; score: number; ranks: (number | null)[]; }

/** score(chunk) = Σ over lists of 1 / (60 + rank). Only ranks matter, so the two score scales never need calibrating. */
export function rrf(lists: Hit[][], c = RRF_C): Fused[] {
  const fused = new Map<number, Fused>();
  lists.forEach((list, l) => list.forEach((h, rank) => {
    const f = fused.get(h.i) || { i: h.i, score: 0, ranks: lists.map(() => null) };
    f.score += 1 / (c + rank + 1);
    f.ranks[l] = rank + 1;
    fused.set(h.i, f);
  }));
  return [...fused.values()].sort((a, b) => b.score - a.score || a.i - b.i);
}

/* ---------------------------------------------------------------- the pipeline */

export interface Options { k: number; size: number; overlap: number; vector: boolean; keyword: boolean; }
export const DEFAULTS: Options = { k: 3, size: 260, overlap: 50, vector: true, keyword: true };

export interface Index { chunks: Chunk[]; vectors: number[][]; bm25: BM25; }
const indexes = new Map<string, Index>();
export function buildIndex(size: number, overlap: number): Index {
  const key = `${size}/${overlap}`;
  let idx = indexes.get(key);
  if (!idx) {
    const chunks = chunkPages(handbook, size, overlap);
    idx = { chunks, vectors: chunks.map((c) => embed(c.text)), bm25: new BM25(chunks.map((c) => c.text)) };
    indexes.set(key, idx);
  }
  return idx;
}

export interface Answer { text: string; cite: number; chunk: Chunk; }
export interface Run {
  index: Index; query: string; candidates: number; qvec: number[];
  dense: Hit[]; sparse: Hit[]; fused: Fused[]; top: Chunk[];
  prompt: string; answer: Answer | null;
}

const sentences = (t: string) => t.split(/(?<=[.!?;])\s+/).filter(Boolean);

/**
 * Stand-in for Gemini following "answer ONLY from the sources, cite [n], or refuse".
 * A source counts as support if it shares meaning with the question or strongly matches its keywords;
 * the answer is the source sentence that shares the most words with the question.
 */
function standInAnswer(query: string, run: Omit<Run, 'prompt' | 'answer'>): Answer | null {
  const q = new Set(tokenize(query));
  const qv = run.qvec;
  const vec = new Map(run.dense.map((h) => [h.i, h.score]));
  const kw = new Map(run.sparse.map((h) => [h.i, h.score]));
  let best: Answer | null = null;
  let bestScore = 0;
  run.fused.slice(0, run.top.length).forEach((f, n) => {
    const supported = (vec.get(f.i) || 0) >= 0.3 || (kw.get(f.i) || 0) >= 2;
    if (!supported) return;
    for (const s of sentences(run.index.chunks[f.i].text)) {
      const words = tokenize(s);
      const shared = words.filter((w) => q.has(w)).length;
      const meaning = embed(s).reduce((acc, x, d) => acc + x * qv[d], 0);
      const score = shared + 2 * meaning - n * 0.1;
      if (score > bestScore) { bestScore = score; best = { text: s, cite: n + 1, chunk: run.index.chunks[f.i] }; }
    }
  });
  return best;
}

export function buildPrompt(query: string, chunks: Chunk[]): string {
  const ctx = chunks.map((c, n) => `[${n + 1}] (source: ${SOURCE}, page ${c.page})\n${c.text}`).join('\n\n');
  return `Sources:\n${ctx}\n\nQuestion: ${query}\nAnswer:`;
}

export function run(query: string, o: Options = DEFAULTS): Run {
  const index = buildIndex(o.size, o.overlap);
  const candidates = o.k * 4;
  const qvec = embed(query);
  const dense = o.vector ? vectorSearch(index.vectors, qvec, candidates) : [];
  const sparse = o.keyword ? index.bm25.search(query, candidates) : [];
  const fused = rrf([dense, sparse]);
  const top = fused.slice(0, o.k).map((f) => index.chunks[f.i]);
  const base = { index, query, candidates, qvec, dense, sparse, fused, top };
  return { ...base, prompt: buildPrompt(query, top), answer: top.length ? standInAnswer(query, base) : null };
}

/* ---------------------------------------------------------------- evaluation (eval/run_eval.py) */

export interface EvalItem { question: string; page: number | null; }
export const evalSet: EvalItem[] = [
  { question: 'How many vacation days do I get?', page: 2 },
  { question: 'What is form IT-7 for?', page: 5 },
  { question: 'Can I work from abroad?', page: 3 },
  { question: 'Can I get reimbursed for a cab?', page: 4 },
  { question: 'Do I need a doctor’s note?', page: 7 },
  { question: 'How long is the notice period if I resign?', page: 9 },
  { question: 'What happens to unused days after 31 March?', page: 2 },
  { question: 'Is there free parking?', page: null },
  { question: 'What is the dress code?', page: null },
];

export interface EvalRow { item: EvalItem; rank: number | null; refused: boolean; ok: boolean; }
export interface EvalResult { rows: EvalRow[]; hit: number; mrr: number; refusal: number; answerable: number; unanswerable: number; }

/** hit@k: the right page is in the top k. MRR: 1 / rank of the first chunk from that page. Refusal: unanswerable questions refused. */
export function evaluate(o: Options = DEFAULTS): EvalResult {
  const rows = evalSet.map((item) => {
    const r = run(item.question, o);
    const pos = item.page === null ? -1 : r.top.findIndex((c) => c.page === item.page);
    const rank = pos >= 0 ? pos + 1 : null;
    const refused = !r.answer;
    return { item, rank, refused, ok: item.page === null ? refused : rank !== null };
  });
  const ans = rows.filter((r) => r.item.page !== null);
  const un = rows.filter((r) => r.item.page === null);
  return {
    rows,
    hit: ans.filter((r) => r.rank !== null).length / ans.length,
    mrr: ans.reduce((s, r) => s + (r.rank ? 1 / r.rank : 0), 0) / ans.length,
    refusal: un.filter((r) => r.refused).length / un.length,
    answerable: ans.length,
    unanswerable: un.length,
  };
}
