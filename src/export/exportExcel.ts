import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { AnalysisOutput, RunMetrics, StoriesOutput } from "../types/models";

export async function exportRunExcel(params: {
  analysis: AnalysisOutput;
  stories: StoriesOutput;
  metrics: RunMetrics;
  outputPath: string;
  runId: string;
  inputFile: string;
}) {
  const { analysis, stories, metrics, outputPath, runId, inputFile } = params;

  const workbook = new ExcelJS.Workbook();

  const resumen = workbook.addWorksheet("Resumen");
  const actores = workbook.addWorksheet("Actores");
  const requisitos = workbook.addWorksheet("Requisitos");
  const historias = workbook.addWorksheet("Historias");
  const trazabilidad = workbook.addWorksheet("Trazabilidad");
  const metricas = workbook.addWorksheet("Metricas");

  addRows(resumen, [{
    run_id: runId,
    fecha: new Date().toISOString(),
    archivo_origen: inputFile,
    objetivo: analysis.objective
  }]);

  addRows(actores, analysis.actors.map((a) => ({
    actor_id: a.id,
    nombre: a.name,
    descripcion: a.description
  })));

  addRows(requisitos, analysis.requirements.map((r) => ({
    req_id: r.id,
    texto: r.text,
    tipo: r.type,
    prioridad: r.priority,
    fuente: r.source,
    confianza: r.confidence
  })));

  addRows(historias, stories.stories.map((s) => ({
    story_id: s.storyId,
    titulo: s.title,
    actor: s.actor,
    historia_usuario: `Como ${s.asA}, quiero ${s.iWant}, para ${s.soThat}.`,
    criterios_aceptacion: s.acceptanceCriteria.join("\n")
  })));

  addRows(trazabilidad, stories.traceability.map((t) => ({
    story_id: t.storyId,
    req_id: t.requirementId
  })));

  addRows(metricas, [{
    requirement_count: metrics.requirementCount,
    story_count: metrics.storyCount,
    coverage: metrics.coverage,
    uncovered_requirements: metrics.uncoveredRequirementIds.join(", ")
  }]);

  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  await workbook.xlsx.writeFile(outputPath);
}

function addRows(sheet: ExcelJS.Worksheet, rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]);
  sheet.addRow(headers);

  for (const row of rows) {
    sheet.addRow(headers.map((h) => row[h] ?? ""));
  }

  sheet.columns = headers.map((header) => ({
    header,
    key: header,
    width: Math.min(Math.max(header.length + 4, 14), 50)
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
}
