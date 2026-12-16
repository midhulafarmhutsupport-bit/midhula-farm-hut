// Forgiving search: ignores case, word order and small typos ("cichild" still finds "cichlid").
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

function dist(a: string, b: string, max: number): number {
  // Edit distance where swapping two neighbouring letters counts as one mistake ("cichild" -> "cichlid").
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** 0 = no match, higher = better. Every word typed must match some word of the name or category. */
export function searchScore(query: string, name: string, label: string): number {
  const q = norm(query);
  if (!q) return 1;
  const n = norm(name), words = (n + " " + norm(label)).split(" ").filter(Boolean);
  if (n.includes(q)) return n.startsWith(q) ? 100 : 80;
  let score = 0;
  for (const t of q.split(" ")) {
    const max = t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0;
    let best = 0;
    for (const w of words) {
      if (w === t) best = Math.max(best, 10);
      else if (w.startsWith(t) || (t.length >= 3 && w.includes(t))) best = Math.max(best, 7);
      else if (max && dist(t, w, max) <= max) best = Math.max(best, 4);
      else if (max && t.length >= 5 && dist(t, w.slice(0, t.length), max) <= max) best = Math.max(best, 3);
    }
    if (!best) return 0;
    score += best;
  }
  return score;
}
