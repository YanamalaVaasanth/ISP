import { config } from '../config/env.js';
import { AnonymousQuestion, QuizQuestion } from '../types/index.js';

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

/**
 * Authenticates using the IBM Cloud API key to obtain a bearer token.
 * Caches the token to avoid unnecessary network requests.
 */
async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt - 60000) {
    return cachedToken;
  }

  if (!config.watsonxApiKey) {
    throw new Error('WATSONX_API_KEY is not defined');
  }

  let response;
  try {
    response = await fetch('https://iam.cloud.ibm.com/identity/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: new URLSearchParams({
        grant_type: 'urn:ibm:params:oauth:grant-type:apikey',
        apikey: config.watsonxApiKey,
      }),
    });
  } catch (error) {
    throw new Error('IBM IAM authentication network error: ' + (error as Error).message);
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to get IBM IAM token: ${response.status} - ${errText}`);
  }

  const data = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + data.expires_in * 1000;
  return cachedToken;
}

/**
 * Sends a prompt to the IBM watsonx.ai text generation service.
 */
export async function generateText(prompt: string, maxTokens = 1500): Promise<string> {
  const token = await getAccessToken();
  if (!config.watsonxProjectId) {
    throw new Error('WATSONX_PROJECT_ID is not defined');
  }

  const url = `${config.watsonxUrl}/ml/v1/text/generation?version=2023-05-29`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        input: prompt,
        parameters: {
          decoding_method: 'greedy',
          max_new_tokens: maxTokens,
          min_new_tokens: 1,
          repetition_penalty: 1,
        },
        model_id: config.watsonxModelId,
        project_id: config.watsonxProjectId,
      }),
    });
  } catch (error) {
    throw new Error('WatsonX API network error: ' + (error as Error).message);
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`watsonx.ai API error: ${response.status} - ${errText}`);
  }

  const data = (await response.json()) as { results: Array<{ generated_text: string }> };
  if (!data.results || data.results.length === 0) {
    throw new Error('watsonx.ai returned empty results');
  }

  return data.results[0].generated_text;
}

/**
 * Cleans the generated text to extract valid JSON content (removes code block backticks if LLM adds them).
 */
function cleanJsonString(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
}

export interface WatsonxReportData {
  summary: string;
  mostDifficultTopic: string;
  mostAskedQuestion: string;
  mostConfusedConcept: string;
  recommendations: string[];
  quiz: QuizQuestion[];
  homeworkSuggestions: string[];
  revisionNotes: string;
}

export async function generateWatsonxFullReport(sessionData: {
  topic: string;
  subject: string;
  duration: number;
  totalStudents: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  avgScore: number;
  understandingTrend: number[];
  questions: AnonymousQuestion[];
  feedbackCounts: { understand: number; needExample: number; dontUnderstand: number };
}): Promise<WatsonxReportData> {
  const prompt = `You are an AI teaching assistant. Analyze the following classroom lecture data and generate a comprehensive feedback report.

Lecture Metadata:
- Topic: ${sessionData.topic}
- Subject: ${sessionData.subject}
- Duration: ${sessionData.duration} minutes
- Total Students: ${sessionData.totalStudents} (Present: ${sessionData.presentCount}, Late: ${sessionData.lateCount}, Absent: ${sessionData.absentCount})
- Average Understanding Score: ${sessionData.avgScore}%
- Understanding trend over time (timeline of scores): ${JSON.stringify(sessionData.understandingTrend)}
- Student Feedback counts: ${JSON.stringify(sessionData.feedbackCounts)}
- Anonymous Questions asked by students:
${sessionData.questions.length > 0
  ? sessionData.questions.map((q, idx) => `${idx + 1}. [Category: ${q.category}] ${q.question}`).join('\n')
  : 'None'}

You must return your response as a valid JSON object matching the schema below. Do not output any markdown code blocks or conversational text outside the JSON structure.

JSON Schema:
{
  "summary": "A detailed multi-paragraph Markdown-formatted string summarizing the lecture, the class engagement, and what went well or poorly.",
  "mostDifficultTopic": "A single sentence explaining what specific part of the topic students found most challenging.",
  "mostAskedQuestion": "The most important or representative question asked by the students.",
  "mostConfusedConcept": "The key concept where students struggled most (or 'None' if understanding was high).",
  "recommendations": ["At least 3 actionable recommendations for the teacher on what to do next class"],
  "quiz": [
    {
      "question": "Multiple choice question about the lecture topic",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0, // index of correct option (0-3)
      "explanation": "Brief explanation of why this option is correct"
    }
  ], // Generate exactly 5 relevant multiple choice questions
  "homeworkSuggestions": ["At least 3 homework tasks or practice suggestions"],
  "revisionNotes": "A Markdown-formatted revision guide/notes summary for students covering the key definitions, pitfalls, and study tips."
}`;

  const rawResult = await generateText(prompt, 2000);
  const cleaned = cleanJsonString(rawResult);
  try {
    return JSON.parse(cleaned) as WatsonxReportData;
  } catch (error) {
    console.error('Failed to parse AI report response. Raw text:', rawResult, error);
    throw new Error('Failed to parse AI report response. The AI returned invalid JSON.');
  }
}

export interface WatsonxStudentReportData {
  lectureSummary: string;
  aiExplanation: string;
  quiz: QuizQuestion[];
  revisionNotes: string;
  practiceQuestions: QuizQuestion[];
  recommendedResources: string[];
}

export async function generateWatsonxStudentReport(
  topic: string,
  subject: string,
  questions: string[]
): Promise<WatsonxStudentReportData> {
  const prompt = `You are an AI learning assistant. Analyze the following lecture topic and the questions asked by students in class, then generate a personalized student study report.

Topic: ${topic}
Subject: ${subject}
Class Questions:
${questions.length > 0 ? questions.map(q => `- ${q}`).join('\n') : 'None'}

You must return your response as a valid JSON object matching the schema below. Do not output any markdown code blocks or conversational text outside the JSON structure.

JSON Schema:
{
  "lectureSummary": "A student-friendly summary of the lecture topic.",
  "aiExplanation": "A clear, intuitive explanation of the topic, resolving common confusion indicated by the class questions.",
  "quiz": [
    {
      "question": "Multiple choice question for self-assessment",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Explanation for the self-assessment"
    }
  ], // Generate 5 questions
  "revisionNotes": "Detailed Markdown notes summarizing key concepts and pitfalls.",
  "practiceQuestions": [
    {
      "question": "Open-ended practice question",
      "options": ["Open-ended — write your answer", "", "", ""],
      "correctAnswer": 0,
      "explanation": "Sample answer or what to focus on"
    }
  ], // Generate 3 questions
  "recommendedResources": ["At least 3 specific resources (videos, books, tutorial search queries)"]
}`;

  const rawResult = await generateText(prompt, 2000);
  const cleaned = cleanJsonString(rawResult);
  try {
    return JSON.parse(cleaned) as WatsonxStudentReportData;
  } catch (error) {
    console.error('Failed to parse AI report response. Raw text:', rawResult, error);
    throw new Error('Failed to parse AI report response. The AI returned invalid JSON.');
  }
}
