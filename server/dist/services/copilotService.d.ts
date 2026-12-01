import { CopilotResponse, LiveSessionState, ClassSession, Misconception, QuestionCluster } from '../types/index.js';
export declare function generateCopilotAnalysis(sessionState: LiveSessionState, session: ClassSession, misconceptions: Misconception[], clusters: QuestionCluster[]): Promise<CopilotResponse>;
