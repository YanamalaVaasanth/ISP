import { db } from '../config/database.js';
export function cosineSimilarity(a, b) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
        dotProduct += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }
    if (normA === 0 || normB === 0)
        return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
class VectorStore {
    index;
    constructor() {
        this.index = new Map();
    }
    async loadSessionDocuments(sessionId) {
        const chunks = await db.documentChunks.find({ sessionId });
        // In a real implementation we would generate and load embeddings
        // Here we assume vectors are stored or generated on the fly. 
        // Since we don't have stored vectors in DocumentChunk, we'll mock the vector generation
        for (const chunk of chunks) {
            // Mock embedding vector of size 384
            const mockVector = Array(384).fill(0).map(() => Math.random());
            this.addChunk(chunk, mockVector);
        }
    }
    addChunk(chunk, vector) {
        this.index.set(chunk.id, { chunk, vector });
    }
    search(queryVector, topK = 5, minSimilarity = 0.3) {
        const results = [];
        for (const { chunk, vector } of this.index.values()) {
            const similarity = cosineSimilarity(queryVector, vector);
            if (similarity >= minSimilarity) {
                results.push({ chunk, similarity });
            }
        }
        return results.sort((a, b) => b.similarity - a.similarity).slice(0, topK);
    }
    clear() {
        this.index.clear();
    }
    getSize() {
        return this.index.size;
    }
}
export const vectorStore = new VectorStore();
