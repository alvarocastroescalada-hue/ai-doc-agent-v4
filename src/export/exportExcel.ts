import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { AnalysisOutput, RunMetrics, StoriesOutput } from "../types/models";

export function exportRunExcel(params: {
  analysis: AnalysisOutput;
  stories: StoriesOutput;
  metrics: RunMetrics;
  outputPath: string;
  runId: string;
  inputFile: string;
}) {
  const { analysis, stories, metrics, outputPath, runId, inputFile } = params;
  const workbook = XLSX.utils.book_new();

  const resumenRows = [{
    run_id: runId,
    fecha: new Date().toISOString(),
    archivo_origen: inputFile,
    objetivo: analysis.objective
  }];

  const actoresRows = analysis.actors.map((a) => ({
    actor_id: a.id,
    nombre: a.name,
    descripcion: a.description
  }));

  const requisitosRows = analysis.requirements.map((r) => ({
    req_id: r.id,
    texto: r.text,
    tipo: r.type,
    prioridad: r.priority,
    fuente: r.source,
    confianza: r.confidence
  }));

  const historiasRows = stories.stories.map((s) => ({
    story_id: s.storyId,
    titulo: s.title,
    actor: s.actor,
    historia_usuario: `Como ${s.asA}, quiero ${s.iWant}, para ${s.soThat}.`,
    criterios_aceptacion: s.acceptanceCriteria.join("\n")
  }));

  const trazabilidadRows = stories.traceability.map((t) => ({
    story_id: t.storyId,
    req_id: t.requirementId
  }));

  const metricasRows = [{
    requirement_count: metrics.requirementCount,
    story_count: metrics.storyCount,
    coverage: metrics.coverage,
    uncovered_requirements: metrics.uncoveredRequirementIds.join(", ")
  }];

  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(resumenRows), "Resumen");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(actoresRows), "Actores");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(requisitosRows), "Requisitos");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(historiasRows), "Historias");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(trazabilidadRows), "Trazabilidad");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(metricasRows), "Metricas");

  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  XLSX.writeFile(workbook, outputPath);
}
