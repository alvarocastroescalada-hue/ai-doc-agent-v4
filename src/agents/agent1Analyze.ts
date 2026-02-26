import { AnalysisOutput, ParsedDocument, Requirement } from "../types/models";

export function analyzeRequirements(
  parsed: ParsedDocument,
  businessContext: string[]
): AnalysisOutput {
  const lines = parsed.rawText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const objective = detectObjective(lines);
  const actors = detectActors(lines);
  const requirements = detectRequirements(lines);

  return {
    objective,
    actors,
    requirements,
    businessContext
  };
}

function detectObjective(lines: string[]): string {
  const objectiveLine = lines.find((l) => /objetivo|goal|purpose|alcance/i.test(l));
  if (objectiveLine) return cleanPrefix(objectiveLine);

  const firstLong = lines.find((l) => l.length > 40);
  return firstLong || "Objetivo no detectado de forma explicita.";
}

function detectActors(lines: string[]) {
  const actorMap = new Map<string, string>();

  for (const line of lines) {
    const m = line.match(/^(actor|rol|perfil)\s*[:\-]\s*(.+)$/i);
    if (!m) continue;
    const name = m[2].split(/[;,]/)[0].trim();
    if (!name) continue;
    const key = normalize(name);
    if (!actorMap.has(key)) actorMap.set(key, name);
  }

  if (actorMap.size === 0) {
    ["Usuario de negocio", "Administrador"].forEach((name) => actorMap.set(normalize(name), name));
  }

  let idx = 1;
  return Array.from(actorMap.values()).map((name) => ({
    id: `ACT-${String(idx++).padStart(3, "0")}`,
    name,
    description: "Actor detectado en documento."
  }));
}

function detectRequirements(lines: string[]): Requirement[] {
  const raw = lines.filter((line) => {
    return /^(req|requisito|rf|rnf|\d+\.|-\s|\*\s)/i.test(line) || /debe|shall|must|debera/i.test(line);
  });

  const unique = new Set<string>();
  const requirements: Requirement[] = [];

  for (const line of raw) {
    const text = cleanPrefix(line);
    const key = normalize(text);
    if (!text || unique.has(key)) continue;
    unique.add(key);

    const id = `REQ-${String(requirements.length + 1).padStart(3, "0")}`;
    requirements.push({
      id,
      text,
      type: inferType(text),
      priority: inferPriority(text),
      source: "input_document",
      confidence: 0.78
    });
  }

  if (requirements.length === 0) {
    requirements.push({
      id: "REQ-001",
      text: "No se detectaron requisitos explicitos; revisar documento de entrada.",
      type: "functional",
      priority: "medium",
      source: "fallback",
      confidence: 0.3
    });
  }

  return requirements;
}

function inferType(text: string): string {
  if (/seguridad|auth|permiso|acceso|cifrado/i.test(text)) return "security";
  if (/rendimiento|performance|latencia|escala/i.test(text)) return "nfr";
  if (/integracion|api|servicio externo|sap|crm|erp/i.test(text)) return "integration";
  return "functional";
}

function inferPriority(text: string): string {
  if (/critico|obligatorio|must|debe/i.test(text)) return "high";
  if (/opcional|deseable|nice to have/i.test(text)) return "low";
  return "medium";
}

function cleanPrefix(input: string): string {
  return input
    .replace(/^(actor|rol|perfil|objetivo|goal|purpose|req|requisito|rf|rnf)\s*[:\-]\s*/i, "")
    .replace(/^[-*]\s*/, "")
    .replace(/^\d+\.?\s*/, "")
    .trim();
}

function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
