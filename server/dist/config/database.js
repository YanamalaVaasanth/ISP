import Datastore from 'nedb-promises';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', '..', 'data');
export const db = {
    // === Existing collections ===
    teachers: Datastore.create({ filename: path.join(dbPath, 'teachers.db'), autoload: true }),
    sessions: Datastore.create({ filename: path.join(dbPath, 'sessions.db'), autoload: true }),
    attendance: Datastore.create({ filename: path.join(dbPath, 'attendance.db'), autoload: true }),
    feedback: Datastore.create({ filename: path.join(dbPath, 'feedback.db'), autoload: true }),
    questions: Datastore.create({ filename: path.join(dbPath, 'questions.db'), autoload: true }),
    reports: Datastore.create({ filename: path.join(dbPath, 'reports.db'), autoload: true }),
    analytics: Datastore.create({ filename: path.join(dbPath, 'analytics.db'), autoload: true }),
    // === ML Pipeline collections ===
    mlFeatures: Datastore.create({ filename: path.join(dbPath, 'mlFeatures.db'), autoload: true }),
    mlPredictions: Datastore.create({ filename: path.join(dbPath, 'mlPredictions.db'), autoload: true }),
    modelVersions: Datastore.create({ filename: path.join(dbPath, 'modelVersions.db'), autoload: true }),
    // === Intervention & Quiz collections ===
    interventions: Datastore.create({ filename: path.join(dbPath, 'interventions.db'), autoload: true }),
    interventionResults: Datastore.create({ filename: path.join(dbPath, 'interventionResults.db'), autoload: true }),
    quizQuestions: Datastore.create({ filename: path.join(dbPath, 'quizQuestions.db'), autoload: true }),
    quizAttempts: Datastore.create({ filename: path.join(dbPath, 'quizAttempts.db'), autoload: true }),
    // === Student Intelligence collections ===
    knowledgeStates: Datastore.create({ filename: path.join(dbPath, 'knowledgeStates.db'), autoload: true }),
    learningRecommendations: Datastore.create({ filename: path.join(dbPath, 'learningRecommendations.db'), autoload: true }),
    // === RAG & Document collections ===
    courseDocuments: Datastore.create({ filename: path.join(dbPath, 'courseDocuments.db'), autoload: true }),
    documentChunks: Datastore.create({ filename: path.join(dbPath, 'documentChunks.db'), autoload: true }),
    // === NLP collections ===
    questionEmbeddings: Datastore.create({ filename: path.join(dbPath, 'questionEmbeddings.db'), autoload: true }),
    questionClusters: Datastore.create({ filename: path.join(dbPath, 'questionClusters.db'), autoload: true }),
    misconceptions: Datastore.create({ filename: path.join(dbPath, 'misconceptions.db'), autoload: true }),
    // === Monitoring & Logging collections ===
    aiRequests: Datastore.create({ filename: path.join(dbPath, 'aiRequests.db'), autoload: true }),
    anomalyEvents: Datastore.create({ filename: path.join(dbPath, 'anomalyEvents.db'), autoload: true }),
    // === Enhanced Quiz System collections ===
    quizzes: Datastore.create({ filename: path.join(dbPath, 'quizzes.db'), autoload: true }),
    quizAnswers: Datastore.create({ filename: path.join(dbPath, 'quizAnswers.db'), autoload: true }),
    aiEvaluations: Datastore.create({ filename: path.join(dbPath, 'aiEvaluations.db'), autoload: true }),
};
export async function initializeDatabase() {
    // === Existing indexes ===
    await db.sessions.ensureIndex({ fieldName: 'classCode', unique: true });
    await db.sessions.ensureIndex({ fieldName: 'teacherId' });
    await db.attendance.ensureIndex({ fieldName: 'sessionId' });
    await db.feedback.ensureIndex({ fieldName: 'sessionId' });
    await db.questions.ensureIndex({ fieldName: 'sessionId' });
    await db.reports.ensureIndex({ fieldName: 'sessionId' });
    // === New indexes ===
    await db.mlFeatures.ensureIndex({ fieldName: 'sessionId' });
    await db.mlPredictions.ensureIndex({ fieldName: 'sessionId' });
    await db.modelVersions.ensureIndex({ fieldName: 'name' });
    await db.interventions.ensureIndex({ fieldName: 'sessionId' });
    await db.interventionResults.ensureIndex({ fieldName: 'interventionId' });
    await db.quizQuestions.ensureIndex({ fieldName: 'sessionId' });
    await db.quizAttempts.ensureIndex({ fieldName: 'sessionId' });
    await db.knowledgeStates.ensureIndex({ fieldName: 'studentId' });
    await db.learningRecommendations.ensureIndex({ fieldName: 'studentId' });
    await db.courseDocuments.ensureIndex({ fieldName: 'sessionId' });
    await db.documentChunks.ensureIndex({ fieldName: 'documentId' });
    await db.questionEmbeddings.ensureIndex({ fieldName: 'questionId' });
    await db.questionClusters.ensureIndex({ fieldName: 'sessionId' });
    await db.misconceptions.ensureIndex({ fieldName: 'sessionId' });
    await db.aiRequests.ensureIndex({ fieldName: 'timestamp' });
    await db.anomalyEvents.ensureIndex({ fieldName: 'sessionId' });
    // === Enhanced Quiz System indexes ===
    await db.quizzes.ensureIndex({ fieldName: 'sessionId' });
    await db.quizzes.ensureIndex({ fieldName: 'teacherId' });
    await db.quizzes.ensureIndex({ fieldName: 'status' });
    await db.quizAnswers.ensureIndex({ fieldName: 'attemptId' });
    await db.quizAnswers.ensureIndex({ fieldName: 'questionId' });
    await db.aiEvaluations.ensureIndex({ fieldName: 'answerId' });
    await db.aiEvaluations.ensureIndex({ fieldName: 'needsTeacherReview' });
    console.log('Database initialized with indexes');
    // === Seed default teacher ===
    const existingTeacher = await db.teachers.findOne({ email: 'teacher@classpulse.ai' });
    if (!existingTeacher) {
        const hashedPassword = await bcrypt.hash('password123', 12);
        await db.teachers.insert({
            id: 'default-teacher-id',
            name: 'Dr. Sarah Jenkins',
            email: 'teacher@classpulse.ai',
            password: hashedPassword,
            department: 'Computer Science',
            subjects: ['Web Development', 'Software Engineering', 'Data Structures'],
            profilePicture: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        });
        console.log('Seeded default teacher account: teacher@classpulse.ai / password123');
    }
}
