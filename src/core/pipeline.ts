import fs from "node:fs";
import path from "node:path";
import { v4 as uuid } from "uuid";
import { analyzeRequirements } from "../agents/agent1Analyze";
import { generateStories } from "../agents/agent2Stories";
import { retrieveBusinessContext } from "./ragContext";
import { exportRunExcel } from "../export/exportExcel";
import { parseDocument } from "../parser/parseDocument";
import { RunArtifacts, RunMetrics } from "../types/models";

export async function runPipeline(filePath: string): Promise<{
  runId: string;
  metrics: RunMetrics;
  outputs: RunArtifacts;
}> {
  const parsed = await parseDocument(filePath);
  const businessContext = retrieveBusinessContext(parsed.rawText);
  const analysis = analyzeRequirements(parsed, businessContext);
  const storyPack = generateStories(analysis);

  const requirementIds = new Set(analysis.requirements.map((r) => r.id));
  const covered = new Set(storyPack.traceability.map((t) => t.requirementId));
  const uncovered = Array.from(requirementIds).filter((id) => !covered.has(id));

  const metrics: RunMetrics = {
    requirementCount: analysis.requirements.length,
    storyCount: storyPack.stories.length,
    coverage: analysis.requirements.length > 0
      ? (analysis.requirements.length - uncovered.length) / analysis.requirements.length
      : 0,
    uncoveredRequirementIds: uncovered
  };

  const runId = `run_${uuid()}`;
  const base = path.basename(filePath).replace(/\.[^/.]+$/, "");
  const outDirAbs = path.resolve("outputs");
  if (!fs.existsSync(outDirAbs)) fs.mkdirSync(outDirAbs, { recursive: true });

  const requirementsAbs = path.join(outDirAbs, `${base}.requirements.json`);
  const storiesAbs = path.join(outDirAbs, `${base}.stories.json`);
  const runAbs = path.join(outDirAbs, `${base}.run.json`);
  const excelAbs = path.join(outDirAbs, `${base}.output.xlsx`);

  fs.writeFileSync(requirementsAbs, JSON.stringify(analysis, null, 2));
  fs.writeFileSync(storiesAbs, JSON.stringify(storyPack, null, 2));
  fs.writeFileSync(runAbs, JSON.stringify({ runId, input: filePath, metrics }, null, 2));

  await exportRunExcel({
    analysis,
    stories: storyPack,
    metrics,
    outputPath: excelAbs,
    runId,
    inputFile: path.basename(filePath)
  });

  const rel = (absPath: string) => path.relative(process.cwd(), absPath).split(path.sep).join("/");

  const outputs: RunArtifacts = {
    requirementsJson: rel(requirementsAbs),
    storiesJson: rel(storiesAbs),
    runJson: rel(runAbs),
    excel: rel(excelAbs)
  };

  return { runId, metrics, outputs };
}
