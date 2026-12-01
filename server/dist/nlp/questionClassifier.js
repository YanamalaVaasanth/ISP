import { getEmbedding, cosineSimilarity } from './embeddingService.js';
export class QuestionClassifier {
    prototypes = {
        'Concept Understanding': ['what is the meaning', 'how does this concept work', 'explain the definition of'],
        'Examples & Application': ['give me a practical example', 'how is this used in real life', 'show an application of'],
        'Comparison': ['what is the difference between', 'compare these two', 'how does this compare versus'],
        'Process & Steps': ['what are the steps to', 'how to calculate this', 'what is the process procedure'],
        'Clarification': ['can you repeat that', 'I am confused about', 'please clear my doubt again'],
        'Advanced Topics': ['what are the complex optimizations', 'deep dive into performance further', 'advanced edge cases'],
        'Misconception': ['is it always wrong that', 'this never works impossible', 'must it be incorrect'],
        'General': ['hello', 'how are you', 'tell me something', 'okay']
    };
    keywordPatterns = {
        'Concept Understanding': ['what', 'how', 'explain', 'define', 'meaning', 'concept'],
        'Examples & Application': ['example', 'apply', 'use case', 'practical', 'real', 'show'],
        'Comparison': ['difference', 'compare', 'versus', 'vs', 'between', 'similar'],
        'Process & Steps': ['step', 'process', 'procedure', 'how to', 'method', 'algorithm'],
        'Clarification': ['again', 'repeat', 'understand', 'confused', 'clear', 'doubt'],
        'Advanced Topics': ['complex', 'advanced', 'deep', 'further', 'optimization', 'performance'],
        'Misconception': ['wrong', 'incorrect', 'always', 'never', 'impossible', 'must', "can't", "doesn't work", "not possible"],
        'General': []
    };
    async classify(question) {
        const qEmbed = await getEmbedding(question);
        const allScores = {};
        let maxCategory = 'General';
        let maxScore = -1;
        for (const [category, texts] of Object.entries(this.prototypes)) {
            const cat = category;
            let maxSim = 0;
            for (const text of texts) {
                const pEmbed = await getEmbedding(text);
                const sim = cosineSimilarity(qEmbed.vector, pEmbed.vector);
                if (sim > maxSim)
                    maxSim = sim;
            }
            allScores[cat] = maxSim;
            if (maxSim > maxScore) {
                maxScore = maxSim;
                maxCategory = cat;
            }
        }
        if (maxScore > 0.6) {
            return {
                category: maxCategory,
                confidence: maxScore,
                method: 'semantic',
                allScores
            };
        }
        return this.classifyByKeyword(question);
    }
    classifyByKeyword(question) {
        const lowerQ = question.toLowerCase();
        for (const [category, patterns] of Object.entries(this.keywordPatterns)) {
            const cat = category;
            for (const pattern of patterns) {
                if (lowerQ.includes(pattern)) {
                    const allScores = {};
                    Object.keys(this.keywordPatterns).forEach(k => allScores[k] = 0);
                    allScores[cat] = 0.8;
                    return {
                        category: cat,
                        confidence: 0.8,
                        method: 'keyword',
                        allScores
                    };
                }
            }
        }
        const allScores = {};
        Object.keys(this.keywordPatterns).forEach(k => allScores[k] = 0);
        allScores['General'] = 1.0;
        return {
            category: 'General',
            confidence: 1.0,
            method: 'keyword',
            allScores
        };
    }
}
