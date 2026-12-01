import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { getStudentWeakTopics } from './knowledgeTracing.js';
import { getPrerequisites } from './knowledgeGraph.js';
export async function generateRecommendations(studentId, sessionId) {
    const weakTopics = await getStudentWeakTopics(studentId);
    // Sort weak topics by lowest mastery
    weakTopics.sort((a, b) => a.mastery - b.mastery);
    const recommendedPath = [];
    const prerequisites = [];
    // 1. First add prerequisites for the weak topics
    let priority = 1;
    const addedTopics = new Set();
    for (const state of weakTopics) {
        const prereqs = getPrerequisites(state.topic);
        for (const prereq of prereqs) {
            if (!addedTopics.has(prereq)) {
                recommendedPath.push({
                    topic: prereq,
                    reason: `Prerequisite for ${state.topic}`,
                    priority: priority++,
                });
                prerequisites.push(prereq);
                addedTopics.add(prereq);
            }
        }
    }
    // 2. Then add the weak topics themselves
    for (const state of weakTopics) {
        if (!addedTopics.has(state.topic)) {
            recommendedPath.push({
                topic: state.topic,
                reason: `Low mastery (${Math.round(state.mastery * 100)}%)`,
                priority: priority++,
            });
            addedTopics.add(state.topic);
        }
    }
    // Fallback if no recommendations generated
    if (recommendedPath.length === 0) {
        recommendedPath.push({
            topic: 'Variables',
            reason: 'General practice',
            priority: 1,
        });
    }
    const recommendation = {
        id: uuidv4(),
        studentId,
        sessionId,
        weakTopics: weakTopics.map((t) => t.topic),
        recommendedPath,
        prerequisites,
        generatedAt: new Date().toISOString(),
    };
    await db.learningRecommendations.insert(recommendation);
    return recommendation;
}
export async function getStudentRecommendations(studentId) {
    const recs = await db.learningRecommendations.find({ studentId });
    return recs;
}
