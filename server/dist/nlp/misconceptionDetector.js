import { SemanticClusterer } from './questionClustering.js';
import { config } from '../config/env.js';
import { generateText } from '../services/watsonxService.js';
export class MisconceptionDetector {
    clusterer;
    constructor() {
        this.clusterer = new SemanticClusterer();
    }
    async detectMisconceptions(questions, topic) {
        const clusters = await this.clusterer.clusterQuestions(questions);
        const misconceptions = [];
        const indicatorRegex = /\b(always|never|wrong|can't|cannot|doesn't|does not|impossible|must|incorrect|not possible)\b/i;
        for (const cluster of clusters) {
            const qTexts = cluster.questions.map(q => q.question);
            const hasIndicators = qTexts.some(q => indicatorRegex.test(q));
            if (hasIndicators) {
                const m = await this.evaluateWithGranite(qTexts, topic);
                if (m) {
                    misconceptions.push({
                        id: `misc_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                        concept: m.concept,
                        description: m.description,
                        evidence: qTexts.slice(0, 3),
                        studentCount: cluster.size,
                        severity: m.severity,
                        recommendedAction: m.recommendedAction,
                        detectedAt: new Date().toISOString()
                    });
                }
            }
        }
        if (misconceptions.length === 0) {
            return this.detectKeywordMisconceptions(questions.map(q => q.question), topic);
        }
        return misconceptions;
    }
    async evaluateWithGranite(questions, topic) {
        const isWatsonxEnabled = config.watsonxApiKey && config.watsonxProjectId;
        if (isWatsonxEnabled) {
            try {
                const prompt = `Analyze these student questions about ${topic} and identify any misconceptions. Return JSON format with concept, description, severity (low, medium, high), and recommendedAction. Ensure you close the JSON block completely.\nQuestions:\n${questions.join('\n')}\nJSON:\n`;
                const resultText = await generateText(prompt, 200);
                let jsonStr = resultText.trim();
                if (!jsonStr.endsWith('}'))
                    jsonStr += '}';
                const parsed = JSON.parse(jsonStr);
                return {
                    concept: parsed.concept || 'Unknown',
                    description: parsed.description || 'Potential misconception detected.',
                    severity: parsed.severity || 'medium',
                    recommendedAction: parsed.recommendedAction || 'Review topic.'
                };
            }
            catch (err) {
                // Fall through
            }
        }
        // Fallback if not enabled or failed
        return {
            concept: `Concepts around ${topic}`,
            description: 'Students show signs of confusion based on indicator words.',
            severity: 'medium',
            recommendedAction: 'Address common pitfalls for this topic in next lecture.'
        };
    }
    detectKeywordMisconceptions(questions, topic) {
        const misconceptions = [];
        const keywords = [
            { rx: /always\s+(\w+)/i, type: 'Overgeneralization' },
            { rx: /never\s+(\w+)/i, type: 'False Negative Belief' },
            { rx: /doesn't work/i, type: 'Mechanism Misunderstanding' },
            { rx: /not possible/i, type: 'False Constraint' }
        ];
        let count = 0;
        for (const q of questions) {
            for (const k of keywords) {
                const match = q.match(k.rx);
                if (match) {
                    count++;
                    misconceptions.push({
                        id: `misc_k_${Date.now()}_${count}`,
                        concept: match[1] || topic,
                        description: `Potential ${k.type.toLowerCase()} detected.`,
                        evidence: [q],
                        studentCount: 1,
                        severity: 'low',
                        recommendedAction: `Clarify constraints and examples for ${match[1] || topic}.`,
                        detectedAt: new Date().toISOString()
                    });
                }
            }
        }
        return misconceptions;
    }
}
