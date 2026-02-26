export type ParsedDocument = {
  documentId: string;
  filename: string;
  extension: string;
  rawText: string;
};

export type Actor = {
  id: string;
  name: string;
  description: string;
};

export type Requirement = {
  id: string;
  text: string;
  type: string;
  priority: string;
  source: string;
  confidence: number;
};

export type AnalysisOutput = {
  objective: string;
  actors: Actor[];
  requirements: Requirement[];
  businessContext: string[];
};

export type UserStory = {
  storyId: string;
  title: string;
  actor: string;
  asA: string;
  iWant: string;
  soThat: string;
  acceptanceCriteria: string[];
  requirementIds: string[];
};

export type StoriesOutput = {
  stories: UserStory[];
  traceability: Array<{ storyId: string; requirementId: string }>;
};

export type RunMetrics = {
  requirementCount: number;
  storyCount: number;
  coverage: number;
  uncoveredRequirementIds: string[];
};

export type RunArtifacts = {
  requirementsJson: string;
  storiesJson: string;
  runJson: string;
  excel: string;
};

export type RunRecord = {
  runId: string;
  status: "running" | "completed" | "failed";
  startedAt: string;
  finishedAt: string | null;
  inputFile: string;
  outputs: Partial<RunArtifacts>;
  error?: string;
};
