import { config } from '../config/env.js';
import { DocumentChunk } from '../types/index.js';
import { vectorStore } from './vectorStore.js';
import { db } from '../config/database.js';

export interface RAGResponse {
  answer: string;
  sources: { content: string, documentName?: string, pageNumber?: number, similarity: number }[];
  confidence: number;
  grounded: boolean;
}

export async function queryRAG(question: string, sessionId: string): Promise<RAGResponse> {
  // Ensure session documents are loaded
  await vectorStore.loadSessionDocuments(sessionId);
  
  // Mock query embedding
  const queryVector = Array(384).fill(0).map(() => Math.random());
  
  const searchResults = vectorStore.search(queryVector);
  
  // Filter chunks by sessionId just to be safe
  const relevantResults = searchResults.filter(r => r.chunk.sessionId === sessionId);
  
  if (relevantResults.length === 0) {
    return {
      answer: "I couldn't find enough information in the provided course material.",
      sources: [],
      confidence: 0,
      grounded: false
    };
  }

  const sources = await Promise.all(relevantResults.map(async (r) => {
    const doc = await db.courseDocuments.findOne({ id: r.chunk.documentId }) as import('../types/index.js').CourseDocument | null;
    return {
      content: r.chunk.content,
      documentName: doc?.originalName || 'Unknown Document',
      similarity: r.similarity
    };
  }));

  const chunksText = relevantResults.map((r, i) => `--- Chunk ${i + 1} ---\n${r.chunk.content}`).join('\n\n');

  const prompt = `
You are an AI tutor. Answer the student's question ONLY using the provided course material. If the answer is not in the material, say so.

Course Material:
${chunksText}

Student Question: ${question}

Provide a clear, educational answer. Return JSON: { "answer": "...", "confidence": 0.0-1.0 }
  `;

  // Mocking the LLM call or Granite integration
  let answerText = "Based on the course material, I found some relevant information.";
  let confidence = 0.8;
  
  try {
    // In actual implementation, we would call watsonx Granite here.
    // Assuming granite responds with JSON
    answerText = `Here is a summary based on the text: ${relevantResults[0].chunk.content.substring(0, 50)}...`;
    confidence = 0.85;
  } catch (e) {
    // Basic fallback answer
    answerText = `Extractive summary: ${relevantResults[0].chunk.content.substring(0, 100)}`;
    confidence = 0.5;
  }

  return {
    answer: answerText,
    sources,
    confidence,
    grounded: true
  };
}
