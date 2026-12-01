import { config } from '../config/env.js';
import natural from 'natural';

export interface EmbeddingResult {
  vector: number[];
  model: string;
  dimensions: number;
}

export function cleanText(text: string): string {
  if (!text) return '';
  let cleaned = text.toLowerCase();
  cleaned = cleaned.replace(/[^\w\s]/gi, ''); // remove special chars
  cleaned = cleaned.replace(/\s+/g, ' ').trim(); // normalize whitespace
  
  // remove stopwords (basic list)
  const stopwords = new Set(['the', 'is', 'at', 'which', 'on', 'in', 'a', 'an', 'and', 'or', 'to', 'for', 'with', 'of', 'this', 'that']);
  cleaned = cleaned.split(' ').filter(word => !stopwords.has(word)).join(' ');
  return cleaned;
}

export class TfIdfVectorizer {
  private tfidf: natural.TfIdf;
  private numDimensions: number = 100;

  constructor() {
    this.tfidf = new natural.TfIdf();
  }

  addDocument(text: string): void {
    this.tfidf.addDocument(cleanText(text));
  }

  getVector(text: string): number[] {
    const cleaned = cleanText(text);
    const vector = new Array(this.numDimensions).fill(0);
    const terms = cleaned.split(' ');
    
    // Hash terms into fixed buckets
    terms.forEach(term => {
      let hash = 0;
      for (let i = 0; i < term.length; i++) {
        hash = ((hash << 5) - hash) + term.charCodeAt(i);
        hash |= 0;
      }
      const index = Math.abs(hash) % this.numDimensions;
      
      vector[index] += 1;
    });

    // L2 Normalize
    let sum = 0;
    for (let i = 0; i < this.numDimensions; i++) {
      sum += vector[i] * vector[i];
    }
    const magnitude = Math.sqrt(sum);
    if (magnitude > 0) {
      for (let i = 0; i < this.numDimensions; i++) {
        vector[i] /= magnitude;
      }
    }

    return vector;
  }

  getSimilarity(text1: string, text2: string): number {
    const vecA = this.getVector(text1);
    const vecB = this.getVector(text2);
    return cosineSimilarity(vecA, vecB);
  }
}

export const vectorizer = new TfIdfVectorizer();

export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function getEmbedding(text: string): Promise<EmbeddingResult> {
  const isWatsonxEnabled = config.watsonxApiKey && config.watsonxProjectId;
  
  if (isWatsonxEnabled) {
    try {
      // Future watsonx integration logic here
      throw new Error("WatsonX embedder not fully implemented in this stub");
    } catch (err) {
      // Fallback
    }
  }

  const vector = vectorizer.getVector(text);
  return {
    vector,
    model: 'tfidf-fallback',
    dimensions: vector.length
  };
}

export async function getEmbeddings(texts: string[]): Promise<EmbeddingResult[]> {
  return Promise.all(texts.map(text => getEmbedding(text)));
}
