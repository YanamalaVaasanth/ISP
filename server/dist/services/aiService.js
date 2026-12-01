import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/env.js';
import { generateWatsonxFullReport, generateWatsonxStudentReport } from './watsonxService.js';
/**
 * Smart AI Service — works fully standalone with algorithmic generation.
 * When watsonx.ai API key is provided, automatically upgrades to use IBM Granite models.
 */
export function clusterQuestions(questions) {
    const clusters = new Map();
    const keywords = {
        'Concept Understanding': ['what', 'how', 'explain', 'define', 'meaning', 'concept'],
        'Examples & Application': ['example', 'apply', 'use case', 'practical', 'real', 'show'],
        'Comparison': ['difference', 'compare', 'versus', 'vs', 'between', 'similar'],
        'Process & Steps': ['step', 'process', 'procedure', 'how to', 'method', 'algorithm'],
        'Clarification': ['again', 'repeat', 'understand', 'confused', 'clear', 'doubt'],
        'Advanced Topics': ['complex', 'advanced', 'deep', 'further', 'optimization', 'performance'],
    };
    for (const q of questions) {
        const lower = q.question.toLowerCase();
        let matched = false;
        for (const [category, words] of Object.entries(keywords)) {
            if (words.some(w => lower.includes(w))) {
                if (!clusters.has(category))
                    clusters.set(category, []);
                clusters.get(category).push({ ...q, category });
                matched = true;
                break;
            }
        }
        if (!matched) {
            if (!clusters.has('General'))
                clusters.set('General', []);
            clusters.get('General').push({ ...q, category: 'General' });
        }
    }
    return clusters;
}
export function summarizeQuestions(questions) {
    if (questions.length === 0)
        return 'No questions were asked during this lecture.';
    const clusters = clusterQuestions(questions);
    const parts = [];
    parts.push(`Students asked ${questions.length} question${questions.length > 1 ? 's' : ''} during this lecture.`);
    for (const [category, qs] of clusters) {
        parts.push(`\n**${category}** (${qs.length} question${qs.length > 1 ? 's' : ''}):`);
        const unique = [...new Set(qs.map(q => q.question))];
        unique.slice(0, 3).forEach(q => parts.push(`- ${q}`));
        if (unique.length > 3)
            parts.push(`- ...and ${unique.length - 3} more`);
    }
    return parts.join('\n');
}
export function removeDuplicateQuestions(questions) {
    const seen = new Set();
    return questions.filter(q => {
        const normalized = q.question.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
        const words = normalized.split(/\s+/).sort().join(' ');
        if (seen.has(words))
            return false;
        seen.add(words);
        return true;
    });
}
export function detectDifficulty(understandingScores, questionCount, topic) {
    const avgScore = understandingScores.length > 0
        ? understandingScores.reduce((a, b) => a + b, 0) / understandingScores.length
        : 50;
    const trend = understandingScores.length >= 3
        ? understandingScores[understandingScores.length - 1] - understandingScores[0]
        : 0;
    if (avgScore >= 80 && questionCount < 3)
        return { difficulty: 'easy', reason: `Most students understood "${topic}" well with few questions.` };
    if (avgScore >= 60)
        return { difficulty: 'moderate', reason: `"${topic}" had moderate understanding. Some students needed additional examples.` };
    if (avgScore >= 40)
        return { difficulty: 'hard', reason: `"${topic}" was challenging. Many students struggled and asked ${questionCount} questions.` };
    return { difficulty: 'very-hard', reason: `"${topic}" was very difficult. Understanding was low${trend < -10 ? ' and declining' : ''}. Consider re-teaching with different approaches.` };
}
export function generateRecommendations(score, trend, questionCount, topic) {
    const recommendations = [];
    if (score < 30) {
        recommendations.push('⚠️ Critical: Understanding is very low. Consider pausing and revisiting the fundamentals.');
        recommendations.push('💡 Try using a visual diagram or real-world analogy to explain the concept.');
        recommendations.push('🔄 Break down the topic into smaller, sequential steps.');
    }
    else if (score < 50) {
        recommendations.push('📉 Understanding is below average. Slow down the pace.');
        recommendations.push('💡 Provide another worked example with step-by-step explanation.');
        recommendations.push('❓ Address the most common questions before proceeding.');
    }
    else if (score < 70) {
        recommendations.push('📊 Understanding is average. Some students may need reinforcement.');
        recommendations.push('💡 Offer a quick practice problem to solidify understanding.');
    }
    else {
        recommendations.push(`✅ Good understanding of "${topic}". Students are following well.`);
        if (questionCount > 0)
            recommendations.push('💬 Consider addressing the remaining questions before moving on.');
    }
    if (trend.length >= 3) {
        const recent = trend.slice(-3);
        const declining = recent[2] < recent[0] - 10;
        if (declining) {
            recommendations.push('📉 Understanding has been declining. Consider a short review or break.');
        }
    }
    if (questionCount > 5) {
        recommendations.push(`📝 ${questionCount} questions received. Consider a Q&A session.`);
    }
    return recommendations;
}
export function generateLectureSummary(topic, subject, duration, avgScore, totalStudents, questionCount, topQuestions) {
    const scoreLabelMap = {};
    let scoreDesc;
    if (avgScore >= 80)
        scoreDesc = 'excellent';
    else if (avgScore >= 60)
        scoreDesc = 'good';
    else if (avgScore >= 40)
        scoreDesc = 'moderate';
    else if (avgScore >= 20)
        scoreDesc = 'below average';
    else
        scoreDesc = 'poor';
    let summary = `## Lecture Summary: ${topic}\n\n`;
    summary += `**Subject:** ${subject}\n`;
    summary += `**Duration:** ${duration} minutes\n`;
    summary += `**Students:** ${totalStudents}\n`;
    summary += `**Overall Understanding:** ${avgScore}% (${scoreDesc})\n\n`;
    if (topQuestions.length > 0) {
        summary += `### Key Questions Asked\n`;
        topQuestions.slice(0, 5).forEach((q, i) => {
            summary += `${i + 1}. ${q}\n`;
        });
        summary += '\n';
    }
    summary += `### Analysis\n`;
    if (avgScore >= 70) {
        summary += `The lecture on "${topic}" was well received by students. `;
        summary += `Most of the class demonstrated a strong grasp of the material. `;
    }
    else if (avgScore >= 40) {
        summary += `The lecture on "${topic}" had mixed results. `;
        summary += `A significant portion of students required additional examples and clarification. `;
    }
    else {
        summary += `The lecture on "${topic}" was challenging for most students. `;
        summary += `Consider revising the teaching approach for this topic. `;
    }
    if (questionCount > 0) {
        summary += `Students asked ${questionCount} question${questionCount > 1 ? 's' : ''}, indicating active engagement.`;
    }
    return summary;
}
export function generateQuiz(topic, subject) {
    const quizTemplates = {
        default: [
            {
                id: uuidv4(),
                question: `What is the primary purpose of ${topic} in ${subject}?`,
                options: [
                    `To simplify complex operations in ${subject}`,
                    `To increase program execution speed only`,
                    `It has no practical purpose`,
                    `To make code harder to read`,
                ],
                correctAnswer: 0,
                explanation: `${topic} is a fundamental concept in ${subject} that helps simplify complex operations and improve code organization.`,
            },
            {
                id: uuidv4(),
                question: `Which of the following best describes ${topic}?`,
                options: [
                    'A hardware component',
                    `A concept/technique used in ${subject}`,
                    'A type of operating system',
                    'A database management tool',
                ],
                correctAnswer: 1,
                explanation: `${topic} is a key concept in ${subject} that students should understand thoroughly.`,
            },
            {
                id: uuidv4(),
                question: `What is a common mistake when working with ${topic}?`,
                options: [
                    'Not understanding the base/fundamental case',
                    'Using it too efficiently',
                    'Writing too much documentation',
                    'Testing too thoroughly',
                ],
                correctAnswer: 0,
                explanation: `A common mistake is not properly understanding the foundational principles of ${topic}.`,
            },
            {
                id: uuidv4(),
                question: `In what scenario would ${topic} be most useful?`,
                options: [
                    'When the problem can be broken into smaller sub-problems',
                    'When you want to avoid problem-solving',
                    'Only in theoretical discussions',
                    'When hardware resources are unlimited',
                ],
                correctAnswer: 0,
                explanation: `${topic} is most useful when problems can be decomposed into smaller, manageable parts.`,
            },
            {
                id: uuidv4(),
                question: `What should you consider before applying ${topic}?`,
                options: [
                    'Whether a simpler approach exists',
                    'The color of the IDE',
                    'The number of monitors available',
                    'The font size of the code',
                ],
                correctAnswer: 0,
                explanation: `Always evaluate whether simpler alternatives exist before applying ${topic}.`,
            },
        ],
    };
    return quizTemplates.default;
}
export function generatePracticeQuestions(topic, subject) {
    return [
        {
            id: uuidv4(),
            question: `Explain the concept of ${topic} in your own words.`,
            options: ['Open-ended — write your answer', '', '', ''],
            correctAnswer: 0,
            explanation: `This is a practice question to test your understanding of ${topic}.`,
        },
        {
            id: uuidv4(),
            question: `Give a real-world example where ${topic} can be applied.`,
            options: ['Open-ended — write your answer', '', '', ''],
            correctAnswer: 0,
            explanation: `Connecting ${topic} to real-world scenarios strengthens understanding.`,
        },
        {
            id: uuidv4(),
            question: `What are the advantages and disadvantages of using ${topic} in ${subject}?`,
            options: ['Open-ended — write your answer', '', '', ''],
            correctAnswer: 0,
            explanation: `Understanding trade-offs is essential when applying ${topic}.`,
        },
    ];
}
export function generateRevisionNotes(topic, subject, questions) {
    let notes = `# Revision Notes: ${topic}\n\n`;
    notes += `## Subject: ${subject}\n\n`;
    notes += `## Key Concepts\n\n`;
    notes += `- **Definition**: ${topic} is a fundamental concept in ${subject} that involves systematic approaches to problem-solving.\n`;
    notes += `- **Importance**: Understanding ${topic} is crucial for advancing in ${subject}.\n`;
    notes += `- **Application**: ${topic} can be applied in various scenarios involving ${subject}.\n\n`;
    notes += `## Common Pitfalls\n\n`;
    notes += `1. Not understanding the base/foundational case\n`;
    notes += `2. Skipping prerequisite concepts\n`;
    notes += `3. Not practicing enough examples\n`;
    notes += `4. Memorizing instead of understanding\n\n`;
    if (questions.length > 0) {
        notes += `## Questions from Class\n\n`;
        notes += `These questions were asked during the lecture. Review them to ensure you understand each one:\n\n`;
        questions.slice(0, 10).forEach((q, i) => {
            notes += `${i + 1}. ${q}\n`;
        });
        notes += '\n';
    }
    notes += `## Study Tips\n\n`;
    notes += `- Review the lecture material and practice problems\n`;
    notes += `- Try explaining ${topic} to a peer\n`;
    notes += `- Work through additional examples beyond those covered in class\n`;
    notes += `- Connect ${topic} to previously learned concepts in ${subject}\n`;
    return notes;
}
export async function generateFullReport(sessionData) {
    const uniqueQuestions = removeDuplicateQuestions(sessionData.questions);
    const questionTexts = uniqueQuestions.map(q => q.question);
    const difficulty = detectDifficulty(sessionData.understandingTrend, questionTexts.length, sessionData.topic);
    const participationRate = sessionData.totalStudents > 0
        ? Math.round((sessionData.feedbackCounts.understand + sessionData.feedbackCounts.needExample + sessionData.feedbackCounts.dontUnderstand) / sessionData.totalStudents * 100)
        : 0;
    if (config.watsonxApiKey && config.watsonxProjectId) {
        try {
            console.log('🤖 IBM WatsonX Mode: Generating full report using Granite...');
            const watsonxData = await generateWatsonxFullReport(sessionData);
            return {
                id: uuidv4(),
                sessionId: '',
                teacherId: '',
                summary: watsonxData.summary,
                mostDifficultTopic: watsonxData.mostDifficultTopic,
                mostAskedQuestion: watsonxData.mostAskedQuestion,
                mostConfusedConcept: watsonxData.mostConfusedConcept,
                understandingTrend: sessionData.understandingTrend,
                participationRate,
                attendanceSummary: {
                    total: sessionData.totalStudents,
                    present: sessionData.presentCount,
                    late: sessionData.lateCount,
                    absent: sessionData.absentCount,
                },
                recommendations: watsonxData.recommendations,
                practiceQuestions: generatePracticeQuestions(sessionData.topic, sessionData.subject),
                quiz: watsonxData.quiz,
                homeworkSuggestions: watsonxData.homeworkSuggestions,
                revisionNotes: watsonxData.revisionNotes,
                createdAt: new Date().toISOString(),
            };
        }
        catch (error) {
            console.error('❌ WatsonX report generation failed, falling back to local algorithm:', error);
        }
    }
    return {
        id: uuidv4(),
        sessionId: '',
        teacherId: '',
        summary: generateLectureSummary(sessionData.topic, sessionData.subject, sessionData.duration, sessionData.avgScore, sessionData.totalStudents, questionTexts.length, questionTexts),
        mostDifficultTopic: difficulty.reason,
        mostAskedQuestion: questionTexts.length > 0 ? questionTexts[0] : 'No questions were asked',
        mostConfusedConcept: sessionData.avgScore < 50 ? sessionData.topic : 'None — students followed well',
        understandingTrend: sessionData.understandingTrend,
        participationRate,
        attendanceSummary: {
            total: sessionData.totalStudents,
            present: sessionData.presentCount,
            late: sessionData.lateCount,
            absent: sessionData.absentCount,
        },
        recommendations: generateRecommendations(sessionData.avgScore, sessionData.understandingTrend, questionTexts.length, sessionData.topic),
        practiceQuestions: generatePracticeQuestions(sessionData.topic, sessionData.subject),
        quiz: generateQuiz(sessionData.topic, sessionData.subject),
        homeworkSuggestions: [
            `Review the key concepts of ${sessionData.topic}`,
            `Complete the practice questions provided`,
            `Write a short summary of ${sessionData.topic} in your own words`,
            `Find and solve 3 additional problems related to ${sessionData.topic}`,
        ],
        revisionNotes: generateRevisionNotes(sessionData.topic, sessionData.subject, questionTexts),
        createdAt: new Date().toISOString(),
    };
}
export async function generateStudentReport(topic, subject, questions) {
    if (config.watsonxApiKey && config.watsonxProjectId) {
        try {
            console.log('🤖 IBM WatsonX Mode: Generating student report using Granite...');
            const watsonxData = await generateWatsonxStudentReport(topic, subject, questions);
            return {
                sessionId: '',
                lectureSummary: watsonxData.lectureSummary,
                quiz: watsonxData.quiz,
                revisionNotes: watsonxData.revisionNotes,
                practiceQuestions: watsonxData.practiceQuestions,
                aiExplanation: watsonxData.aiExplanation,
                recommendedResources: watsonxData.recommendedResources,
            };
        }
        catch (error) {
            console.error('❌ WatsonX student report generation failed, falling back to local algorithm:', error);
        }
    }
    return {
        sessionId: '',
        lectureSummary: `This lecture covered "${topic}" in ${subject}. Review the key concepts and practice questions below to strengthen your understanding.`,
        quiz: generateQuiz(topic, subject),
        revisionNotes: generateRevisionNotes(topic, subject, questions),
        practiceQuestions: generatePracticeQuestions(topic, subject),
        aiExplanation: `${topic} is an important topic in ${subject}. Focus on understanding the fundamental principles and practice applying them in different contexts. If any concepts remain unclear, review the revision notes and attempt the practice questions.`,
        recommendedResources: [
            `Search for "${topic} ${subject} tutorial" for video explanations`,
            `Practice problems on platforms like LeetCode or HackerRank`,
            `Review your textbook chapter on ${topic}`,
            `Discuss challenging concepts with your peers or teacher`,
        ],
    };
}
