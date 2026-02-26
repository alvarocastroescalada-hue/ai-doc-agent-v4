import fs from "node:fs";
import path from "node:path";
import { RunRecord } from "../types/models";

const RUNS_FILE = path.resolve("data", "runs.json");

export function loadRuns(): RunRecord[] {
  ensureRunsFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(RUNS_FILE, "utf-8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertRun(runId: string, updater: (current?: RunRecord) => RunRecord): RunRecord {
  const runs = loadRuns();
  const idx = runs.findIndex((r) => r.runId === runId);
  const current = idx >= 0 ? runs[idx] : undefined;
  const next = updater(current);

  if (idx >= 0) runs[idx] = next;
  else runs.push(next);

  fs.writeFileSync(RUNS_FILE, JSON.stringify(runs, null, 2));
  return next;
}

export function findRun(runId: string): RunRecord | undefined {
  return loadRuns().find((r) => r.runId === runId);
}

function ensureRunsFile() {
  const dir = path.dirname(RUNS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(RUNS_FILE)) fs.writeFileSync(RUNS_FILE, "[]");
}
