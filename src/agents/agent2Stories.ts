import { AnalysisOutput, StoriesOutput, UserStory } from "../types/models";

export function generateStories(analysis: AnalysisOutput): StoriesOutput {
  const actorNames = analysis.actors.map((a) => a.name);
  const stories: UserStory[] = [];

  const groups = groupRequirements(analysis.requirements);

  for (let i = 0; i < groups.length; i++) {
    const reqs = groups[i];
    const actor = actorNames[i % Math.max(actorNames.length, 1)] || "Usuario de negocio";
    const storyId = `US-${String(i + 1).padStart(3, "0")}`;

    const intent = summarizeIntent(reqs.map((r) => r.text));
    stories.push({
      storyId,
      title: intent,
      actor,
      asA: actor,
      iWant: intent,
      soThat: "obtener valor de negocio con trazabilidad y calidad",
      acceptanceCriteria: [
        `DADO ${actor} CUANDO ejecuta la funcionalidad ENTONCES el sistema responde segun lo esperado.`,
        "DADO datos invalidos CUANDO se intenta guardar ENTONCES el sistema muestra error claro.",
        "DADO integracion externa no disponible CUANDO se procesa la solicitud ENTONCES se registra el incidente y se reintenta.",
        "DADO un caso borde CUANDO el flujo aplica ENTONCES el resultado mantiene consistencia de datos.",
        "DADO una accion completada CUANDO se audita el proceso ENTONCES existe trazabilidad completa."
      ],
      requirementIds: reqs.map((r) => r.id)
    });
  }

  const traceability = stories.flatMap((story) =>
    story.requirementIds.map((requirementId) => ({ storyId: story.storyId, requirementId }))
  );

  return { stories, traceability };
}

function groupRequirements(requirements: AnalysisOutput["requirements"]) {
  if (requirements.length <= 3) return requirements.map((r) => [r]);

  const groups: typeof requirements[] = [];
  const byType = new Map<string, typeof requirements>();

  for (const req of requirements) {
    const list = byType.get(req.type) || [];
    list.push(req);
    byType.set(req.type, list);
  }

  for (const list of byType.values()) {
    while (list.length > 0) {
      groups.push(list.splice(0, 3));
    }
  }

  return groups;
}

function summarizeIntent(texts: string[]): string {
  const first = texts[0] || "gestionar requisitos";
  const compact = first.length > 80 ? `${first.slice(0, 77)}...` : first;
  return `Gestionar: ${compact}`;
}
