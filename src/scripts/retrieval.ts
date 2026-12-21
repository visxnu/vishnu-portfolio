/**
 * A tiny, honest model of DocuMind's retrieval: real BM25, real Reciprocal Rank Fusion,
 * and a hand-written concept list standing in for embeddings (which can't run in a page this small).
 */

export interface Chunk { page: number; title: string; text: string; }

/** A fictional handbook used only by the demo. */
export const handbook: Chunk[] = [
  { page: 2, title: 'Annual leave', text: 'Full-time employees receive 30 calendar days of paid annual leave per year, accrued monthly. Up to 10 unused days can be carried into the next year.' },
  { page: 3, title: 'Remote work', text: 'Staff may work from home up to two days a week with their manager’s approval. Core hours are 10:00 to 15:00 Gulf Standard Time.' },
  { page: 4, title: 'Expenses', text: 'Expense claims must be submitted within 30 days with an itemised receipt. Taxi fares over AED 150 need prior approval.' },
  { page: 5, title: 'Equipment', text: 'Every employee is issued a laptop. Report a lost or stolen device to IT within 24 hours using form IT-7.' },
  { page: 7, title: 'Sick leave', text: 'Tell your manager before 09:00 on the first day you are unwell. A medical certificate is needed for absences longer than two days.' },
  { page: 9, title: 'Probation', text: 'New employees serve a six-month probation period, with a review in month three. Notice during probation is one week.' },
];

const STOP = new Set('a an and are as at be by can do does for from get how i if in is it its my of on or our the there to up we what when where which who will with you your me am much many any'.split(' '));

export function tokenize(s: string): string[] {
  return (s.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || []).filter((t) => !STOP.has(t));
}

/** Concept groups: a stand-in for embeddings, so different words with the same meaning still match. */
const CONCEPTS: Record<string, string[]> = {
  leave: ['leave', 'vacation', 'vacations', 'holiday', 'holidays', 'annual', 'pto', 'off', 'break'],
  remote: ['remote', 'remotely', 'home', 'wfh', 'hybrid', 'telework', 'office'],
  money: ['expense', 'expenses', 'claim', 'claims', 'reimburse', 'reimbursed', 'reimbursement', 'receipt', 'taxi', 'fares', 'cost', 'costs', 'paid', 'pay'],
  device: ['laptop', 'computer', 'device', 'devices', 'equipment', 'stolen', 'lost', 'phone', 'issued'],
  sick: ['sick', 'ill', 'unwell', 'medical', 'doctor', 'certificate', 'absence', 'absences'],
  start: ['probation', 'new', 'joining', 'trial', 'notice', 'quit', 'resign'],
  time: ['hours', 'schedule', 'timing', 'core'],
};
const conceptOf = new Map<string, string>();
for (const [c, words] of Object.entries(CONCEPTS)) for (const w of words) conceptOf.set(w, c);
const concepts = (tokens: string[]) => new Set(tokens.map((t) => conceptOf.get(t)).filter((c): c is string => !!c));

const docs = handbook.map((c) => tokenize(`${c.title} ${c.text}`));
const avgLen = docs.reduce((n, d) => n + d.length, 0) / docs.length;
const docConcepts = docs.map(concepts);

export interface Ranked { i: number; score: number; }

export function bm25(query: string, k1 = 1.5, b = 0.75): Ranked[] {
  const q = [...new Set(tokenize(query))];
  return docs
    .map((d, i) => {
      let score = 0;
      for (const t of q) {
        const tf = d.filter((x) => x === t).length;
        if (!tf) continue;
        const df = docs.filter((x) => x.includes(t)).length;
        const idf = Math.log(1 + (docs.length - df + 0.5) / (df + 0.5));
        score += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avgLen));
      }
      return { i, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function semantic(query: string): Ranked[] {
  const q = concepts(tokenize(query));
  if (!q.size) return [];
  return docConcepts
    .map((c, i) => {
      const shared = [...q].filter((x) => c.has(x)).length;
      return { i, score: shared / Math.sqrt(q.size * c.size) };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

/** Reciprocal Rank Fusion: each list adds 1 / (k + rank) for every chunk it ranks. */
export function rrf(lists: Ranked[][], k = 60): Ranked[] {
  const total = new Map<number, number>();
  for (const list of lists) list.forEach((r, rank) => total.set(r.i, (total.get(r.i) || 0) + 1 / (k + rank + 1)));
  return [...total].map(([i, score]) => ({ i, score })).sort((a, b) => b.score - a.score);
}

export interface Answer { keyword: Ranked[]; meaning: Ranked[]; fused: Ranked[]; answer: Chunk | null; }

/** Refuse unless the top passage is supported by meaning, or by a strong keyword match. */
export function ask(query: string): Answer {
  const keyword = bm25(query);
  const meaning = semantic(query);
  const fused = rrf([keyword, meaning]);
  const top = fused[0];
  const strongKeyword = keyword[0] && keyword[0].i === top?.i && keyword[0].score >= 2;
  const meaningful = meaning.some((m) => m.i === top?.i);
  return { keyword, meaning, fused, answer: top && (strongKeyword || meaningful) ? handbook[top.i] : null };
}
