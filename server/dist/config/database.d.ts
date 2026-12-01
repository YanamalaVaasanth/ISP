import Datastore from 'nedb-promises';
export declare const db: {
    teachers: Datastore<{
        _id: string;
    }>;
    sessions: Datastore<{
        _id: string;
    }>;
    attendance: Datastore<{
        _id: string;
    }>;
    feedback: Datastore<{
        _id: string;
    }>;
    questions: Datastore<{
        _id: string;
    }>;
    reports: Datastore<{
        _id: string;
    }>;
    analytics: Datastore<{
        _id: string;
    }>;
    mlFeatures: Datastore<{
        _id: string;
    }>;
    mlPredictions: Datastore<{
        _id: string;
    }>;
    modelVersions: Datastore<{
        _id: string;
    }>;
    interventions: Datastore<{
        _id: string;
    }>;
    interventionResults: Datastore<{
        _id: string;
    }>;
    quizQuestions: Datastore<{
        _id: string;
    }>;
    quizAttempts: Datastore<{
        _id: string;
    }>;
    knowledgeStates: Datastore<{
        _id: string;
    }>;
    learningRecommendations: Datastore<{
        _id: string;
    }>;
    courseDocuments: Datastore<{
        _id: string;
    }>;
    documentChunks: Datastore<{
        _id: string;
    }>;
    questionEmbeddings: Datastore<{
        _id: string;
    }>;
    questionClusters: Datastore<{
        _id: string;
    }>;
    misconceptions: Datastore<{
        _id: string;
    }>;
    aiRequests: Datastore<{
        _id: string;
    }>;
    anomalyEvents: Datastore<{
        _id: string;
    }>;
    quizzes: Datastore<{
        _id: string;
    }>;
    quizAnswers: Datastore<{
        _id: string;
    }>;
    aiEvaluations: Datastore<{
        _id: string;
    }>;
};
export declare function initializeDatabase(): Promise<void>;
