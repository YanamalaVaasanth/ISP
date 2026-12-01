import { db } from '../config/database.js';
export async function saveModel(model) {
    const result = await db.modelVersions.insert(model);
    return result;
}
export async function getActiveModel(name) {
    const model = await db.modelVersions.findOne({ name, status: 'active' });
    return model;
}
export async function listModels(name) {
    const query = name ? { name } : {};
    const models = await db.modelVersions.find(query).sort({ createdAt: -1 });
    return models;
}
export async function activateModel(id) {
    const modelToActivate = await db.modelVersions.findOne({ id });
    if (!modelToActivate)
        throw new Error(`Model with id ${id} not found`);
    // Retire current active model
    await db.modelVersions.update({ name: modelToActivate.name, status: 'active' }, { $set: { status: 'retired' } }, { multi: true });
    // Activate new model
    await db.modelVersions.update({ id }, { $set: { status: 'active' } });
}
export async function compareModels(modelA, modelB) {
    let winner = modelA.id;
    if (modelA.type === 'classification' && modelB.type === 'classification') {
        const metricsA = modelA.metrics;
        const metricsB = modelB.metrics;
        if (metricsB.f1 > metricsA.f1 && metricsB.rocAuc > metricsA.rocAuc) {
            winner = modelB.id;
        }
    }
    else if (modelA.type === 'regression' && modelB.type === 'regression') {
        const metricsA = modelA.metrics;
        const metricsB = modelB.metrics;
        if (metricsB.rmse < metricsA.rmse) {
            winner = modelB.id;
        }
    }
    return {
        winner,
        comparison: {
            modelA: modelA.metrics,
            modelB: modelB.metrics
        }
    };
}
