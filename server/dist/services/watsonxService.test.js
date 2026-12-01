import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { generateFullReport, generateStudentReport } from './aiService.js';
import { config } from '../config/env.js';
import * as watsonxService from './watsonxService.js';
// We mock watsonxService functions
vi.mock('./watsonxService.js', () => ({
    generateWatsonxFullReport: vi.fn(),
    generateWatsonxStudentReport: vi.fn(),
}));
describe('WatsonX Integration & Fallback Tests', () => {
    const originalApiKey = config.watsonxApiKey;
    const originalProjectId = config.watsonxProjectId;
    const mockSessionData = {
        topic: 'Flexbox Layouts',
        subject: 'Web Development',
        duration: 60,
        totalStudents: 10,
        presentCount: 8,
        lateCount: 2,
        absentCount: 0,
        avgScore: 75,
        understandingTrend: [70, 75, 80],
        questions: [],
        feedbackCounts: { understand: 8, needExample: 2, dontUnderstand: 0 },
    };
    beforeEach(() => {
        vi.clearAllMocks();
    });
    afterEach(() => {
        config.watsonxApiKey = originalApiKey;
        config.watsonxProjectId = originalProjectId;
    });
    describe('generateFullReport Fallback', () => {
        it('should use offline algorithmic fallback when api keys are missing', async () => {
            // Force empty credentials
            config.watsonxApiKey = '';
            config.watsonxProjectId = '';
            const report = await generateFullReport(mockSessionData);
            expect(watsonxService.generateWatsonxFullReport).not.toHaveBeenCalled();
            expect(report.summary).toContain('Lecture Summary');
            expect(report.quiz.length).toBeGreaterThan(0);
        });
        it('should fall back gracefully to local stubs when WatsonX API call fails', async () => {
            // Configure credentials
            config.watsonxApiKey = 'dummy-key';
            config.watsonxProjectId = 'dummy-project-id';
            // Mock WatsonX generation throwing an error
            vi.mocked(watsonxService.generateWatsonxFullReport).mockRejectedValue(new Error('IBM WatsonX connection timeout'));
            const report = await generateFullReport(mockSessionData);
            expect(watsonxService.generateWatsonxFullReport).toHaveBeenCalled();
            expect(report.summary).toContain('Lecture Summary'); // Fallback was successful!
            expect(report.quiz.length).toBeGreaterThan(0);
        });
    });
    describe('generateStudentReport Fallback', () => {
        it('should use offline fallback for student report when api keys are missing', async () => {
            config.watsonxApiKey = '';
            config.watsonxProjectId = '';
            const report = await generateStudentReport('React Basics', 'Web Dev', []);
            expect(watsonxService.generateWatsonxStudentReport).not.toHaveBeenCalled();
            expect(report.lectureSummary).toContain('React Basics');
        });
        it('should fall back to local stubs when student report WatsonX API call throws', async () => {
            config.watsonxApiKey = 'dummy-key';
            config.watsonxProjectId = 'dummy-project';
            vi.mocked(watsonxService.generateWatsonxStudentReport).mockRejectedValue(new Error('Rate limit exceeded'));
            const report = await generateStudentReport('React Basics', 'Web Dev', []);
            expect(watsonxService.generateWatsonxStudentReport).toHaveBeenCalled();
            expect(report.lectureSummary).toContain('React Basics');
        });
    });
});
