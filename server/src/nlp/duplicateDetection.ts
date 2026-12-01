import natural from 'natural';
import { getEmbedding, cosineSimilarity, cleanText } from './embeddingService.js';

const stemmer = natural.PorterStemmer;

export function normalizeText(text: string): string {
  if (!text) return '';
  let cleaned = cleanText(text);
  cleaned = cleaned.split(' ').map(word => stemmer.stem(word)).join(' ');
  return cleaned;
}

export function areTextuallyDuplicate(text1: string, text2: string): boolean {
  return normalizeText(text1) === normalizeText(text2);
}

export async function areSemanticallySimilar(text1: string, text2: string, threshold: number = 0.85): Promise<{ isDuplicate: boolean, similarity: number }> {
  const embed1 = await getEmbedding(text1);
  const embed2 = await getEmbedding(text2);
  const sim = cosineSimilarity(embed1.vector, embed2.vector);
  return {
    isDuplicate: sim >= threshold,
    similarity: sim
  };
}

export interface DuplicateResult {
  isDuplicate: boolean;
  method: 'textual' | 'semantic';
  similarity: number;
  originalQuestionId?: string;
}

export async function detectDuplicate(newQuestion: string, existingQuestions: { id: string, question: string }[]): Promise<DuplicateResult> {
  // Stage 1 - Textual
  for (const eq of existingQuestions) {
    if (areTextuallyDuplicate(newQuestion, eq.question)) {
      return {
        isDuplicate: true,
        method: 'textual',
        similarity: 1.0,
        originalQuestionId: eq.id
      };
    }
  }

  // Stage 2 - Semantic
  const newEmbed = await getEmbedding(newQuestion);
  let maxSim = -1;
  let maxId = '';

  for (const eq of existingQuestions) {
    const eqEmbed = await getEmbedding(eq.question);
    const sim = cosineSimilarity(newEmbed.vector, eqEmbed.vector);
    if (sim > maxSim) {
      maxSim = sim;
      maxId = eq.id;
    }
  }

  if (maxSim >= 0.85) {
    return {
      isDuplicate: true,
      method: 'semantic',
      similarity: maxSim,
      originalQuestionId: maxId
    };
  }

  return {
    isDuplicate: false,
    method: 'semantic',
    similarity: maxSim
  };
}

export async function deduplicateQuestions(questions: { id: string, question: string }[]): Promise<{ unique: typeof questions, duplicateGroups: { original: string, duplicates: string[] }[] }> {
  const unique: typeof questions = [];
  const duplicateGroupsMap: Record<string, string[]> = {};

  for (const q of questions) {
    const dupCheck = await detectDuplicate(q.question, unique);
    if (dupCheck.isDuplicate && dupCheck.originalQuestionId) {
      if (!duplicateGroupsMap[dupCheck.originalQuestionId]) {
        duplicateGroupsMap[dupCheck.originalQuestionId] = [];
      }
      duplicateGroupsMap[dupCheck.originalQuestionId].push(q.id);
    } else {
      unique.push(q);
    }
  }

  const duplicateGroups = Object.entries(duplicateGroupsMap).map(([original, duplicates]) => ({ original, duplicates }));

  return { unique, duplicateGroups };
}
