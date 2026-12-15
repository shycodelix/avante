export declare const GAME_LOOP_STAGES: readonly string[];
export declare const MAX_SCORES: number;
export interface HighScore { name: string; score: number; at: number; }
export interface GameProject { id: string; title: string; idea: string; stage: string; completed: { stage: string; evidence: string; at: number }[]; scores: HighScore[]; previous: string | null; readyForNext: boolean; }
export declare function createGameProject(input: { id?: string; title: string; idea?: string }): GameProject;
export declare function finishStage(project: GameProject, options?: { stage?: string; evidence?: string; now?: number }): GameProject;
export declare function addHighScore(project: GameProject, input: { name?: string; score: number; at?: number }): GameProject;
export declare function highScoreTable(project: GameProject): HighScore[];
export declare function nextGame(project: GameProject, input: { id: string; title: string; idea?: string }): GameProject;
export declare function gameStudioView(project: GameProject): { id: string; title: string; stage: string; done: string[]; left: string[]; readyForNext: boolean; scores: HighScore[] };
