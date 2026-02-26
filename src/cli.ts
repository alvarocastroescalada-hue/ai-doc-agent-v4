import "dotenv/config";
import path from "node:path";
import { runPipeline } from "./core/pipeline";

async function main() {
  const fileArg = process.argv[2];
  if (!fileArg) {
    console.error("Uso: npm run analyze -- <ruta_archivo>");
    process.exit(1);
  }

  const full = path.resolve(fileArg);
  const result = await runPipeline(full);
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exit(1);
});
