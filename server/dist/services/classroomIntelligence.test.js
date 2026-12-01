import { describe, it, expect } from 'vitest';
import { extractFeatures, featuresToVector } from '../ml/featureEngineering.js';
import { InterventionPredictor } from '../ml/interventionModel.js';
import { getMasteryLevel, updateMastery } from './knowledgeTracing.js';
import { QuestionClassifier } from '../nlp/questionClassifier.js';
import { assessRisk } from '../ml/earlyWarningSystem.js';
import { MisconceptionDetector } from '../nlp/misconceptionDetector.js';
describe('Classroom Intelligence ML & NLP Unit Tests', () => {
    describe('Feature Engineering', () => {
        it('should correctly extract classroom features from live session state', () => {
            const mockSessionState = {
                sessionId: 'session-123',
                connectedStudents: 30,
                feedbackCounts: { understand: 15, needExample: 10, dontUnderstand: 5 },
                understandingScore: 67,
                scoreLabel: 'Good',
                questions: [
                    { id: 'q1', sessionId: 'session-123', question: 'What is recursion?', category: 'Concept Understanding', timestamp: new Date().toISOString() },
                    { id: 'q2', sessionId: 'session-123', question: 'Show me an array example', category: 'Examples & Application', timestamp: new Date().toISOString() }
                ],
                recommendations: [],
                timeline: [
                    { timestamp: new Date().toISOString(), understand: 15, needExample: 10, dontUnderstand: 5, score: 67 }
                ]
            };
            const mockSessionData = {
                topic: 'Recursion',
                subject: 'Data Structures',
                duration: 60,
                startedAt: new Date(Date.now() - 30 * 60000).toISOString() // 30 mins ago
            };
            const mockHistoricalData = {
                previousScores: [75, 80],
                topicHistory: [
                    { sessionId: 'h1', topic: 'Recursion', score: 72 }
                ],
                interventionHistory: [
                    { sessionId: 'h1', preScore: 40, postScore: 65 }
                ]
            };
            const features = extractFeatures(mockSessionState, mockSessionData, mockHistoricalData);
            expect(features.currentUnderstandingScore).toBeCloseTo(66.67, 1);
            expect(features.attendanceRate).toBe(100); // 30 connected out of 30
            expect(features.questionFrequency).toBeCloseTo(2 / 30, 2);
            expect(features.feedbackParticipationRate).toBe(100);
            expect(features.historicalTopicDifficulty).toBe(72);
            expect(features.previousInterventionEffectiveness).toBe(25); // 65 - 40
        });
        it('should convert features object to a structured numerical vector', () => {
            const features = {
                currentUnderstandingScore: 75,
                previousUnderstandingScore: 80,
                understandingDeclineRate: -5,
                dontUnderstandPercentage: 10,
                needExamplePercentage: 15,
                questionFrequency: 0.2,
                questionCategoryDistribution: {},
                attendanceRate: 90,
                feedbackParticipationRate: 85,
                lectureElapsedMinutes: 15,
                sessionDurationMinutes: 60,
                historicalTopicDifficulty: 70,
                previousSessionScore: 78,
                numberOfPreviousInterventions: 1,
                previousInterventionEffectiveness: 12
            };
            const vector = featuresToVector(features);
            expect(vector).toBeInstanceOf(Array);
            expect(vector.length).toBe(14); // 14 features in numerical vector
            expect(vector[0]).toBe(75);
            expect(vector[2]).toBe(-5);
            expect(vector[6]).toBe(90);
        });
    });
    describe('Intervention Prediction (Rule-based Fallback)', () => {
        const predictor = new InterventionPredictor();
        it('should predict critical intervention risk for very low scores', () => {
            const features = {
                currentUnderstandingScore: 25,
                understandingDeclineRate: -10,
                dontUnderstandPercentage: 60,
                questionFrequency: 1.5,
                attendanceRate: 90
            };
            const prediction = predictor.predictWithRules(features);
            expect(prediction.needsIntervention).toBe(true);
            expect(prediction.risk).toBe(0.95);
        });
        it('should predict moderate intervention risk for declining medium scores', () => {
            const features = {
                currentUnderstandingScore: 45,
                understandingDeclineRate: -8,
                dontUnderstandPercentage: 30,
                questionFrequency: 0.5,
                attendanceRate: 85
            };
            const prediction = predictor.predictWithRules(features);
            expect(prediction.needsIntervention).toBe(true);
            expect(prediction.risk).toBe(0.70); // score < 50 triggers 0.70
        });
        it('should predict low intervention risk for stable high scores', () => {
            const features = {
                currentUnderstandingScore: 85,
                understandingDeclineRate: 0,
                dontUnderstandPercentage: 5,
                questionFrequency: 0.1,
                attendanceRate: 95
            };
            const prediction = predictor.predictWithRules(features);
            expect(prediction.needsIntervention).toBe(false);
            expect(prediction.risk).toBe(0.15);
        });
    });
    describe('Bayesian Knowledge Tracing', () => {
        it('should return correct mastery levels based on probability', () => {
            expect(getMasteryLevel(0.9)).toBe('strong');
            expect(getMasteryLevel(0.7)).toBe('proficient');
            expect(getMasteryLevel(0.45)).toBe('developing');
            expect(getMasteryLevel(0.2)).toBe('needs-revision');
        });
        it('should increase mastery score on correct answer', () => {
            const initialMastery = 0.3;
            const updatedMastery = updateMastery(initialMastery, true);
            expect(updatedMastery).toBeGreaterThan(initialMastery);
        });
        it('should decrease mastery score on incorrect answer', () => {
            const initialMastery = 0.6;
            const updatedMastery = updateMastery(initialMastery, false);
            expect(updatedMastery).toBeLessThan(initialMastery);
        });
    });
    describe('NLP Keyword-based Question Classification', () => {
        const classifier = new QuestionClassifier();
        it('should classify conceptual questions correctly', async () => {
            const result = await classifier.classify('What does recursion mean?');
            expect(result.category).toBe('Concept Understanding');
        });
        it('should classify clarification questions correctly', async () => {
            const result = await classifier.classify('Can you repeat that again? I am confused');
            expect(result.category).toBe('Clarification');
        });
        it('should classify comparison questions correctly', async () => {
            const result = await classifier.classify('What is the difference between stacks and queues?');
            expect(result.category).toBe('Comparison');
        });
    });
    describe('Early Warning Risk Assessor', () => {
        it('should trigger CRITICAL warning if predicted score drops below 30%', () => {
            const warning = assessRisk(35, 25, 'declining', -5, 0.8);
            expect(warning.riskLevel).toBe('CRITICAL');
            expect(warning.triggers.some(t => t.includes('Predicted score'))).toBe(true);
        });
        it('should trigger HIGH warning if rapid decline is detected', () => {
            const warning = assessRisk(60, 48, 'rapidly_declining', -12, 0.5);
            expect(warning.riskLevel).toBe('HIGH');
            expect(warning.triggers.some(t => t.includes('Decline') || t.includes('decline'))).toBe(true);
        });
    });
    describe('Misconception Detector (Keyword-based)', () => {
        it('should identify misconception patterns from Technical questions', () => {
            const questions = [
                'Why does recursion always cause stack overflow?',
                'Is it impossible to use arrays without loops?',
                'Why does standard recursion never stop?'
            ];
            const detector = new MisconceptionDetector();
            const misconceptions = detector.detectKeywordMisconceptions(questions, 'Recursion');
            expect(misconceptions.length).toBeGreaterThan(0);
            expect(misconceptions[0].severity).toBe('low');
            expect(misconceptions[0].concept).toBe('cause');
        });
    });
});
