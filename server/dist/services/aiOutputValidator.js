import { z } from 'zod';
export const quizQuestionSchema = z.object({
    question: z.string(),
    options: z.array(z.string()).length(4),
    correctAnswer: z.number().min(0).max(3),
    explanation: z.string()
});
export const lectureReportSchema = z.object({
    summary: z.string(),
    mostDifficultTopic: z.string(),
    mostAskedQuestion: z.string(),
    mostConfusedConcept: z.string(),
    recommendations: z.array(z.string()),
    quiz: z.array(quizQuestionSchema),
    homeworkSuggestions: z.array(z.string()),
    revisionNotes: z.string()
});
export const studentReportSchema = z.object({
    lectureSummary: z.string(),
    aiExplanation: z.string(),
    quiz: z.array(quizQuestionSchema),
    revisionNotes: z.string(),
    practiceQuestions: z.array(z.string()),
    recommendedResources: z.array(z.string())
});
export const misconceptionSchema = z.object({
    concept: z.string(),
    description: z.string(),
    recommendedAction: z.string()
});
export const copilotRecommendationSchema = z.object({
    currentStatus: z.string(),
    mainIssue: z.string(),
    recommendedActions: z.array(z.string())
});
export const clusterTitleSchema = z.object({
    title: z.string()
});
export function extractJSON(text) {
    const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)\s*```/i;
    const match = text.match(codeBlockRegex);
    if (match && match[1]) {
        return match[1].trim();
    }
    const startIdx = text.indexOf('{');
    const endIdx = text.lastIndexOf('}');
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
        return text.substring(startIdx, endIdx + 1);
    }
    const arrayStartIdx = text.indexOf('[');
    const arrayEndIdx = text.lastIndexOf(']');
    if (arrayStartIdx !== -1 && arrayEndIdx !== -1 && arrayEndIdx > arrayStartIdx) {
        return text.substring(arrayStartIdx, arrayEndIdx + 1);
    }
    return text;
}
export function validateLLMOutput(rawText, schema) {
    try {
        const jsonStr = extractJSON(rawText);
        const parsed = JSON.parse(jsonStr);
        const result = schema.safeParse(parsed);
        if (result.success) {
            return { success: true, data: result.data };
        }
        else {
            return { success: false, error: result.error.message };
        }
    }
    catch (error) {
        return { success: false, error: error instanceof Error ? error.message : 'Invalid JSON format' };
    }
}
export async function validateWithRetry(generateFn, schema, maxRetries = 1) {
    let attempt = 0;
    let feedback = '';
    while (attempt <= maxRetries) {
        try {
            const rawText = await generateFn(feedback);
            const validation = validateLLMOutput(rawText, schema);
            if (validation.success && validation.data) {
                return validation.data;
            }
            else {
                feedback = `The previous output failed validation. Error: ${validation.error}. Please ensure the response strictly follows the JSON schema.`;
            }
        }
        catch (err) {
            feedback = `An error occurred: ${err instanceof Error ? err.message : String(err)}`;
        }
        attempt++;
    }
    return null;
}
