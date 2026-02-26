import path from "node:path";
import fs from "node:fs";
import express from "express";
import cors from "cors";
import multer from "multer";
import { runPipeline } from "../core/pipeline";
import { findRun, loadRuns, upsertRun } from "../utils/runRegistry";
import { commitRunToGit } from "../utils/git";

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const root = path.resolve(__dirname, "..", "..");
const uploadDir = path.join(root, "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}_${file.originalname}`)
});
const upload = multer({ storage });

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/runs", (_req, res) => {
  const runs = loadRuns().sort((a, b) => {
    return new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime();
  });
  res.json({ runs });
});

app.get("/runs/:runId", (req, res) => {
  const run = findRun(req.params.runId);
  if (!run) return res.status(404).json({ error: "Run not found" });
  res.json(run);
});

app.post("/analyze", upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: "Missing file" });

  const startedAt = new Date().toISOString();
  const tempRunId = `temp_${Date.now()}`;

  upsertRun(tempRunId, () => ({
    runId: tempRunId,
    status: "running",
    startedAt,
    finishedAt: null,
    inputFile: file.originalname,
    outputs: {}
  }));

  try {
    const result = await runPipeline(file.path);
    upsertRun(result.runId, () => ({
      runId: result.runId,
      status: "completed",
      startedAt,
      finishedAt: new Date().toISOString(),
      inputFile: file.originalname,
      outputs: result.outputs
    }));

    const allRuns = loadRuns().filter((r) => r.runId !== tempRunId);
    fs.writeFileSync(path.resolve("data", "runs.json"), JSON.stringify(allRuns, null, 2));

    return res.json({
      runId: result.runId,
      status: "completed",
      metrics: result.metrics,
      outputs: result.outputs
    });
  } catch (error: any) {
    upsertRun(tempRunId, (current) => ({
      ...(current as any),
      status: "failed",
      finishedAt: new Date().toISOString(),
      error: error?.message || String(error)
    }));
    return res.status(500).json({ error: error?.message || String(error) });
  }
});

app.post("/runs/:runId/git-commit", (req, res) => {
  const run = findRun(req.params.runId);
  if (!run) return res.status(404).json({ error: "Run not found" });
  if (run.status !== "completed") return res.status(400).json({ error: "Run not completed" });

  const files = Object.values(run.outputs || {}).filter(Boolean) as string[];
  if (files.length === 0) return res.status(400).json({ error: "No output files found" });

  try {
    const result = commitRunToGit({
      runId: run.runId,
      files,
      message: typeof req.body?.message === "string" ? req.body.message : undefined
    });

    return res.json({ ok: result.ok, stdout: result.stdout, stderr: result.stderr });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || String(error) });
  }
});

app.use("/outputs", express.static(path.join(root, "outputs")));
app.use(express.static(path.join(root, "public")));

app.get("/", (_req, res) => {
  res.sendFile(path.join(root, "public", "index.html"));
});

export function startServer(port: number) {
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}
