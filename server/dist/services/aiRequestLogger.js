import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
export async function logAIRequest(request) {
    const req = {
        ...request,
        id: uuidv4()
    };
    await db.aiRequests.insert(req);
}
export async function getAIStats() {
    const requests = await db.aiRequests.find({});
    const totalRequests = requests.length;
    if (totalRequests === 0) {
        return { totalRequests: 0, successRate: 0, avgLatency: 0, fallbackRate: 0, providerBreakdown: {} };
    }
    let successful = 0;
    let fallbackCount = 0;
    let totalLatency = 0;
    const providerCounts = {};
    requests.forEach(r => {
        if (r.success)
            successful++;
        if (r.provider === 'local')
            fallbackCount++; // Assuming 'local' means fallback
        totalLatency += r.latencyMs || 0;
        providerCounts[r.provider] = (providerCounts[r.provider] || 0) + 1;
    });
    return {
        totalRequests,
        successRate: successful / totalRequests,
        avgLatency: totalLatency / totalRequests,
        fallbackRate: fallbackCount / totalRequests,
        providerBreakdown: providerCounts
    };
}
export async function getRecentFailures(limit = 10) {
    return await db.aiRequests.find({ success: false }).sort({ timestamp: -1 }).limit(limit);
}
export function createRequestTimer() {
    const startTime = Date.now();
    return {
        stop: async (success, provider, details) => {
            const latencyMs = Date.now() - startTime;
            await logAIRequest({
                timestamp: new Date().toISOString(),
                success,
                provider,
                latencyMs,
                ...details
            });
        }
    };
}
