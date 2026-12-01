import { describe, it, expect } from 'vitest';
import { clusterQuestions, detectDifficulty, generateRecommendations } from './aiService.js';
describe('AI Services Helper Tests', () => {
    describe('clusterQuestions', () => {
        it('should correctly cluster questions by keywords', () => {
            const questions = [
                { id: '1', sessionId: 's1', question: 'What is the definition of React?', category: 'General', timestamp: '' },
                { id: '2', sessionId: 's1', question: 'Give me a real-world example of components.', category: 'General', timestamp: '' },
                { id: '3', sessionId: 's1', question: 'Compare state and props.', category: 'General', timestamp: '' },
            ];
            const clusters = clusterQuestions(questions);
            expect(clusters.has('Concept Understanding')).toBe(true);
            expect(clusters.get('Concept Understanding')?.[0].question).toContain('definition');
            expect(clusters.has('Examples & Application')).toBe(true);
            expect(clusters.get('Examples & Application')?.[0].question).toContain('real-world example');
            expect(clusters.has('Comparison')).toBe(true);
            expect(clusters.get('Comparison')?.[0].question).toContain('Compare');
        });
    });
    describe('detectDifficulty', () => {
        it('should detect easy difficulty for high scores and low questions', () => {
            const result = detectDifficulty([90, 85, 95], 1, 'TypeScript Basics');
            expect(result.difficulty).toBe('easy');
            expect(result.reason).toContain('TypeScript Basics');
        });
        it('should detect moderate difficulty for average scores', () => {
            const result = detectDifficulty([70, 65, 72], 3, 'Hooks');
            expect(result.difficulty).toBe('moderate');
        });
        it('should detect hard difficulty for low scores and high questions', () => {
            const result = detectDifficulty([45, 40, 42], 6, 'Redux');
            expect(result.difficulty).toBe('hard');
        });
        it('should detect very-hard difficulty for critical scores', () => {
            const result = detectDifficulty([25, 20, 18], 10, 'Monads');
            expect(result.difficulty).toBe('very-hard');
        });
    });
    describe('generateRecommendations', () => {
        it('should offer suggestions for low scores', () => {
            const recommendations = generateRecommendations(25, [80, 50, 25], 5, 'GraphQL');
            expect(recommendations.length).toBeGreaterThan(0);
            expect(recommendations[0]).toContain('Critical');
        });
        it('should give positive feedback for high scores', () => {
            const recommendations = generateRecommendations(85, [80, 85, 90], 0, 'CSS Grid');
            expect(recommendations.length).toBeGreaterThan(0);
            expect(recommendations[0]).toContain('Good understanding');
        });
    });
});
