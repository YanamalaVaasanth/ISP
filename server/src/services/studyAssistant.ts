import { config } from '../config/env.js';
import { db } from '../config/database.js';
import { KnowledgeState, ClassSession } from '../types/index.js';
import { getStudentMastery } from './knowledgeTracing.js';
import { queryRAG } from '../rag/ragPipeline.js';

export interface AssistantResponse {
  message: string;
  answer: string;
  type: 'explanation' | 'example' | 'practice' | 'feedback' | 'summary';
  sources?: string[];
  followUp?: string[];
}

export async function handleStudentQuery(query: string, studentId: string, sessionId: string): Promise<AssistantResponse> {
  const queryLower = query.toLowerCase();
  
  let type: 'explanation' | 'example' | 'practice' | 'feedback' | 'summary' = 'explanation';
  if (queryLower.includes('example')) type = 'example';
  else if (queryLower.includes('practice') || queryLower.includes('question')) type = 'practice';
  else if (queryLower.includes('why wrong') || queryLower.includes('incorrect')) type = 'feedback';
  else if (queryLower.includes('summarize') || queryLower.includes('summary')) type = 'summary';

  const masteryStates = await getStudentMastery(studentId);
  const avgMastery = masteryStates.length > 0 ? masteryStates.reduce((acc, s) => acc + s.mastery, 0) / masteryStates.length : 0.5;
  
  let ragResponse;
  try {
    ragResponse = await queryRAG(query, sessionId);
  } catch (error) {
    console.error('RAG query failed (using fallback):', error);
    ragResponse = { grounded: false, answer: '', sources: [], confidence: 0 };
  }
  
  let message = '';
  
  if (ragResponse.grounded) {
    message = ragResponse.answer;
    
    // Personalize
    if (avgMastery < 0.5) {
      message += '\n\nTo break this down simply: ' + 'This concept builds on what we covered previously. Let me know if you want an example!';
    } else if (avgMastery > 0.8) {
      message += '\n\nSince you are doing well, here is a deeper question to consider: How would this apply in a more complex system?';
    }
  } else {
    // Template fallback if no RAG
    if (type === 'example') {
      message = "Here is an example related to your query, assuming standard concepts. " + (avgMastery < 0.5 ? "A simple analogy is..." : "A complex application is...");
    } else {
      message = "I couldn't find specific course material, but generally speaking... (Granite standard response)";
    }
  }
  
  return {
    message,
    answer: message,
    type,
    sources: ragResponse.sources.map(s => s.documentName || 'Course Document'),
    followUp: ['Would you like another example?', 'Should we do a practice question?']
  };
}
