import fs from "node:fs";
import path from "node:path";

export function retrieveBusinessContext(documentText: string): string[] {
  const contextDir = path.resolve("context");
  if (!fs.existsSync(contextDir)) return [];

  const files = fs.readdirSync(contextDir)
    .filter((f) => /\.(txt|md|docx|pdf|xlsx|xls)$/i.test(f))
    .slice(0, 20);

  const tokens = new Set(tokenize(documentText).slice(0, 150));
  const scored: Array<{ file: string; score: number; snippet: string }> = [];

  for (const file of files) {
    const full = path.join(contextDir, file);
    try {
      const raw = fs.readFileSync(full, "utf-8");
      const words = tokenize(raw);
      let overlap = 0;
      for (const w of words) {
        if (tokens.has(w)) overlap += 1;
      }
      const score = words.length > 0 ? overlap / words.length : 0;
      if (score > 0) {
        scored.push({
          file,
          score,
          snippet: raw.slice(0, 260).replace(/\s+/g, " ").trim()
        });
      }
    } catch {
      continue;
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => `${x.file}: ${x.snippet}`);
}

function tokenize(text: string): string[] {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 4);
}
