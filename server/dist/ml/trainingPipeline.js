import { saveModel, activateModel } from './modelRegistry.js';
import { InterventionPredictor } from './interventionModel.js';
import { TopicDifficultyPredictor } from './topicDifficultyModel.js';
import { generateDemoSessions, generateTrainingData, generateTopicTrainingData } from './demoDataGenerator.js';
export function splitData(X, y, testRatio, chronological = false) {
    const splitIndex = Math.floor(X.length * (1 - testRatio));
    if (chronological) {
        return {
            XTrain: X.slice(0, splitIndex),
            yTrain: y.slice(0, splitIndex),
            XTest: X.slice(splitIndex),
            yTest: y.slice(splitIndex)
        };
    }
    const indices = Array.from(Array(X.length).keys()).sort(() => Math.random() - 0.5);
    const trainIndices = indices.slice(0, splitIndex);
    const testIndices = indices.slice(splitIndex);
    return {
        XTrain: trainIndices.map(i => X[i]),
        yTrain: trainIndices.map(i => y[i]),
        XTest: testIndices.map(i => X[i]),
        yTest: testIndices.map(i => y[i])
    };
}
export function crossValidate(trainFn, X, y, folds) {
    const results = [];
    const foldSize = Math.floor(X.length / folds);
    for (let i = 0; i < folds; i++) {
        const testStart = i * foldSize;
        const testEnd = i === folds - 1 ? X.length : (i + 1) * foldSize;
        const XTest = X.slice(testStart, testEnd);
        const yTest = y.slice(testStart, testEnd);
        const XTrain = [...X.slice(0, testStart), ...X.slice(testEnd)];
        const yTrain = [...y.slice(0, testStart), ...y.slice(testEnd)];
        if (XTrain.length > 0 && XTest.length > 0) {
            const { metrics } = trainFn(XTrain, yTrain);
            results.push(metrics);
        }
    }
    return results;
}
export async function trainInterventionModels(config = {}) {
    const sessions = generateDemoSessions(100);
    const { X, y } = generateTrainingData(sessions);
    const { XTrain, yTrain, XTest, yTest } = splitData(X, y, config.testSplitRatio || 0.2);
    const predictor = new InterventionPredictor();
    const lrResult = predictor.trainLogisticRegression(XTrain, yTrain);
    const rfResult = predictor.trainRandomForest(XTrain, yTrain);
    const lrModelVersion = {
        id: `lr-${Date.now()}`,
        name: 'intervention-predictor-lr',
        version: '1.0.0',
        type: 'classification',
        trainingDate: new Date(),
        datasetSize: X.length,
        features: [],
        metrics: lrResult.metrics,
        status: 'candidate',
        weights: lrResult.model.toJSON(),
        createdAt: new Date()
    };
    const rfModelVersion = {
        id: `rf-${Date.now()}`,
        name: 'intervention-predictor-rf',
        version: '1.0.0',
        type: 'classification',
        trainingDate: new Date(),
        datasetSize: X.length,
        features: [],
        metrics: rfResult.metrics,
        status: 'candidate',
        weights: rfResult.model.toJSON(),
        createdAt: new Date()
    };
    await saveModel(lrModelVersion);
    await saveModel(rfModelVersion);
    return [
        {
            modelVersion: lrModelVersion,
            metrics: lrResult.metrics,
            deploymentRecommendation: 'Evaluate further'
        },
        {
            modelVersion: rfModelVersion,
            metrics: rfResult.metrics,
            deploymentRecommendation: 'Evaluate further'
        }
    ];
}
export async function trainTopicModels(config = {}) {
    const sessions = generateDemoSessions(100);
    const { X, y } = generateTopicTrainingData(sessions);
    const { XTrain, yTrain } = splitData(X, y, config.testSplitRatio || 0.2);
    const predictor = new TopicDifficultyPredictor();
    const rfResult = predictor.trainRandomForest(XTrain, yTrain);
    const rfModelVersion = {
        id: `topic-rf-${Date.now()}`,
        name: 'topic-difficulty-rf',
        version: '1.0.0',
        type: 'regression',
        trainingDate: new Date(),
        datasetSize: X.length,
        features: [],
        metrics: rfResult.metrics,
        status: 'candidate',
        weights: rfResult.model.toJSON(),
        createdAt: new Date()
    };
    await saveModel(rfModelVersion);
    return [{
            modelVersion: rfModelVersion,
            metrics: rfResult.metrics,
            deploymentRecommendation: 'Deploy'
        }];
}
export async function runFullPipeline() {
    console.log('Running full ML training pipeline...');
    const interventionResults = await trainInterventionModels();
    const topicResults = await trainTopicModels();
    if (interventionResults.length > 0) {
        const bestIntervention = interventionResults.reduce((a, b) => a.metrics.f1 > b.metrics.f1 ? a : b);
        await activateModel(bestIntervention.modelVersion.id);
    }
    if (topicResults.length > 0) {
        await activateModel(topicResults[0].modelVersion.id);
    }
    return {
        interventionResults,
        topicResults,
        recommendation: 'Successfully trained and activated new models.'
    };
}
