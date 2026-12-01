import { v4 as uuidv4 } from 'uuid';
import { CopilotResponse, LiveSessionState, ClassSession, Misconception, QuestionCluster } from '../types/index.js';
import { config } from '../config/env.js';
import { validateLLMOutput, copilotRecommendationSchema } from './aiOutputValidator.js';
import { generateText } from './watsonxService.js';

function calculateRiskLevel(score: number): 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' {
  if (score >= 80) return 'LOW';
  if (score >= 60) return 'MODERATE';
  if (score >= 40) return 'HIGH';
  return 'CRITICAL';
}

function determineTrend(timeline: any[]): 'improving' | 'stable' | 'declining' {
  if (!timeline || timeline.length < 2) return 'stable';
  const recent = timeline.slice(-3);
  const start = recent[0].score;
  const end = recent[recent.length - 1].score;
  if (end - start > 5) return 'improving';
  if (start - end > 5) return 'declining';
  return 'stable';
}

export async function generateCopilotAnalysis(
  sessionState: LiveSessionState, 
  session: ClassSession, 
  misconceptions: Misconception[], 
  clusters: QuestionCluster[]
): Promise<CopilotResponse> {
  
  const score = sessionState.understandingScore || 0;
  const riskLevel = calculateRiskLevel(score);
  const trend = determineTrend(sessionState.timeline || []);
  
  let currentStatus = `Class understanding is currently at ${score}%. The trend is ${trend}.`;
  let mainIssue = misconceptions.length > 0 ? misconceptions[0].description : (clusters.length > 0 ? clusters[0].title : 'No major issues detected.');
  
  let recommendedActions = [
    'Review the current topic carefully.',
    'Ask a check-in question to gauge understanding.',
    'Provide another example.'
  ];

  if (config.watsonxApiKey && config.watsonxProjectId) {
    const prompt = `You are an AI teaching assistant copilot. Given the classroom data below, provide actionable teaching recommendations.

Classroom State:
- Topic: ${session.topic}
- Understanding: ${score}%
- Risk Level: ${riskLevel}
- Main Confusion: ${mainIssue}
- Student Questions: ${clusters.map(c => c.title).join(', ')}

Provide 3-5 specific, actionable recommendations for the teacher.
Return JSON: { "currentStatus": "...", "mainIssue": "...", "recommendedActions": ["..."] }`;

    try {
      const responseText = await generateText(prompt);
      const validation = validateLLMOutput(responseText, copilotRecommendationSchema);
      
      if (validation.success && validation.data) {
        currentStatus = validation.data.currentStatus;
        mainIssue = validation.data.mainIssue;
        recommendedActions = validation.data.recommendedActions;
      }
    } catch (error) {
      console.warn('Failed to generate Granite recommendations, falling back to deterministic.');
    }
  }

  return {
    currentStatus,
    mainIssue,
    riskLevel,
    riskScore: score <= 100 ? (100 - score) / 100 : 0,
    recommendedActions,
    misconceptions,
    questionClusters: clusters,
    trendAnalysis: {
      trend,
      predictedScore: score,
      changePoints: [],
    },
    timestamp: new Date().toISOString(),
  };
}
