import { spawnSync } from "node:child_process";
import path from "node:path";

export function commitRunToGit(params: {
  runId: string;
  files: string[];
  message?: string;
}) {
  const message = params.message || `run(${params.runId}): export excel + json`;

  runGit(["add", ...params.files]);
  const commit = runGit(["commit", "-m", message], true);

  return {
    ok: commit.status === 0,
    stdout: commit.stdout,
    stderr: commit.stderr
  };
}

function runGit(args: string[], allowFail = false) {
  const result = spawnSync("git", args, {
    cwd: path.resolve("."),
    encoding: "utf-8"
  });

  if (!allowFail && result.status !== 0) {
    throw new Error(result.stderr || `Git command failed: git ${args.join(" ")}`);
  }

  return {
    status: result.status ?? 1,
    stdout: String(result.stdout || ""),
    stderr: String(result.stderr || "")
  };
}
