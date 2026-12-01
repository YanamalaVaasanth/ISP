import dotenv from 'dotenv';
dotenv.config();
const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET;
if (nodeEnv === 'production' && !jwtSecret) {
    console.error('FATAL ERROR: JWT_SECRET environment variable is missing in production. Failing fast.');
    process.exit(1);
}
export const config = {
    port: parseInt(process.env.PORT || '3001', 10),
    jwtSecret: jwtSecret || 'classpulse-ai-secret-key-2026',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    nodeEnv,
    // IBM watsonx configuration
    watsonxApiKey: process.env.WATSONX_API_KEY || '',
    watsonxProjectId: process.env.WATSONX_PROJECT_ID || '',
    watsonxUrl: process.env.WATSONX_URL || 'https://us-south.ml.cloud.ibm.com',
    watsonxModelId: process.env.WATSONX_MODEL_ID || 'ibm/granite-13b-instruct-v2',
    watsonxEmbeddingModelId: process.env.WATSONX_EMBEDDING_MODEL_ID || '',
    // Feature flags
    demoMode: process.env.DEMO_MODE === 'true',
    mlTrainingEnabled: process.env.ML_TRAINING_ENABLED !== 'false',
    // File upload limits
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB default
    uploadDir: process.env.UPLOAD_DIR || 'uploads',
};
