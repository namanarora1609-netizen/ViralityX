// Re-exports + shared response shapes for the AI engine routes.
export { runAiEngine, stripJson, EngineError, parseConfig } from "@/lib/engines";
export type { EngineId, EnginesConfig } from "@/lib/engines";

export interface AiAnalysisLike {
  verdict: string;
  drivers: { name: string; why: string }[];
  risks: { name: string; why: string }[];
}

export interface HookRewriteLike {
  after: string;
  why: string;
}
