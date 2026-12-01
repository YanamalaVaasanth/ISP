import { getEmbedding, cosineSimilarity } from './embeddingService.js';
import { config } from '../config/env.js';
import { generateText } from '../services/watsonxService.js';
export function extractKeywords(texts, topK) {
    const words = {};
    texts.forEach(text => {
        const tokens = text.toLowerCase().replace(/[^\w\s]/gi, '').split(/\s+/);
        tokens.forEach(t => {
            if (t.length > 3) {
                words[t] = (words[t] || 0) + 1;
            }
        });
    });
    return Object.entries(words)
        .sort((a, b) => b[1] - a[1])
        .slice(0, topK)
        .map(e => e[0]);
}
export function agglomerativeClustering(similarityMatrix, threshold) {
    const n = similarityMatrix.length;
    const labels = Array.from({ length: n }, (_, i) => i);
    let merged = true;
    while (merged) {
        merged = false;
        let maxSim = -1;
        let mergeI = -1;
        let mergeJ = -1;
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                if (labels[i] !== labels[j]) {
                    const sim = similarityMatrix[i][j];
                    if (sim > threshold && sim > maxSim) {
                        maxSim = sim;
                        mergeI = i;
                        mergeJ = j;
                    }
                }
            }
        }
        if (maxSim > threshold) {
            merged = true;
            const targetLabel = Math.min(labels[mergeI], labels[mergeJ]);
            const replaceLabel = Math.max(labels[mergeI], labels[mergeJ]);
            for (let i = 0; i < n; i++) {
                if (labels[i] === replaceLabel) {
                    labels[i] = targetLabel;
                }
            }
        }
    }
    const uniqueLabels = [...new Set(labels)];
    return labels.map(l => uniqueLabels.indexOf(l));
}
export class SemanticClusterer {
    async generateClusterTitle(questions) {
        const isWatsonxEnabled = config.watsonxApiKey && config.watsonxProjectId;
        if (isWatsonxEnabled) {
            try {
                const prompt = `Generate a short 3-5 word title that summarizes these questions:\n${questions.join('\n')}\nTitle:`;
                const resultText = await generateText(prompt, 20);
                return resultText.trim();
            }
            catch (err) {
                // Fallback below
            }
        }
        const keywords = extractKeywords(questions, 3);
        return keywords.length > 0 ? keywords.join(' ') + ' questions' : 'General Questions';
    }
    async clusterQuestions(questions) {
        if (questions.length === 0)
            return [];
        const embeddings = await Promise.all(questions.map(q => getEmbedding(q.question)));
        const n = questions.length;
        const similarityMatrix = Array(n).fill(0).map(() => Array(n).fill(0));
        for (let i = 0; i < n; i++) {
            for (let j = i; j < n; j++) {
                if (i === j) {
                    similarityMatrix[i][j] = 1;
                }
                else {
                    const sim = cosineSimilarity(embeddings[i].vector, embeddings[j].vector);
                    similarityMatrix[i][j] = sim;
                    similarityMatrix[j][i] = sim;
                }
            }
        }
        const labels = agglomerativeClustering(similarityMatrix, 0.6);
        const clustersMap = {};
        labels.forEach((label, idx) => {
            if (!clustersMap[label])
                clustersMap[label] = [];
            let simScoreSum = 0;
            for (let j = 0; j < n; j++) {
                if (labels[j] === label) {
                    simScoreSum += similarityMatrix[idx][j];
                }
            }
            clustersMap[label].push({
                id: questions[idx].id,
                question: questions[idx].question,
                simScoreSum
            });
        });
        const resultClusters = [];
        for (const [label, group] of Object.entries(clustersMap)) {
            group.sort((a, b) => b.simScoreSum - a.simScoreSum);
            const qTexts = group.map(g => g.question);
            const title = await this.generateClusterTitle(qTexts);
            resultClusters.push({
                id: `cluster_${label}`,
                title,
                questions: group.map(g => ({
                    id: g.id,
                    question: g.question,
                    similarity: 1.0
                })),
                size: group.length
            });
        }
        return resultClusters;
    }
}
