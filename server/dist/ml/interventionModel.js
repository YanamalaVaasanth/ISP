import { RandomForestClassifier } from 'ml-random-forest';
import LogisticRegression from 'ml-logistic-regression';
import { featuresToVector, getFeatureNames } from './featureEngineering.js';
import { getActiveModel } from './modelRegistry.js';
import { evaluateClassifier } from './evaluation.js';
export class InterventionPredictor {
    activeModel = null;
    modelMetadata = null;
    modelType = null;
    async loadModel() {
        this.modelMetadata = await getActiveModel('intervention-predictor');
        if (this.modelMetadata) {
            if (this.modelMetadata.name.includes('random-forest')) {
                this.activeModel = RandomForestClassifier.load(this.modelMetadata.weights);
                this.modelType = 'rf';
            }
            else {
                this.activeModel = LogisticRegression.load(this.modelMetadata.weights);
                this.modelType = 'lr';
            }
        }
    }
    predict(features) {
        const featuresDict = Object.entries(features).reduce((acc, [k, v]) => {
            if (typeof v === 'number')
                acc[k] = v;
            return acc;
        }, {});
        if (!this.activeModel) {
            return this.predictWithRules(features);
        }
        const vector = featuresToVector(features);
        try {
            let risk = 0;
            if (this.modelType === 'rf') {
                const predictions = this.activeModel.predictProbability([vector], 1);
                risk = predictions[0]; // Probability of class 1 (needs intervention)
            }
            else if (this.modelType === 'lr') {
                const predictions = this.activeModel.predictScores([vector]);
                risk = 1 / (1 + Math.exp(-predictions[0])); // Sigmoid
            }
            return {
                risk,
                needsIntervention: risk >= 0.6,
                confidence: Math.abs(risk - 0.5) * 2,
                modelUsed: this.modelMetadata.name,
                features: featuresDict,
                featureImportance: this.getFeatureImportance()
            };
        }
        catch (e) {
            return this.predictWithRules(features);
        }
    }
    predictWithRules(features) {
        let risk = 0.15;
        const score = features.currentUnderstandingScore;
        const declining = features.understandingDeclineRate > 0.1;
        const manyQuestions = features.questionFrequency > 2;
        if (score < 30)
            risk = 0.95;
        else if (score < 40 && declining)
            risk = 0.85;
        else if (score < 50)
            risk = 0.70;
        else if (score < 60 && manyQuestions)
            risk = 0.55;
        else if (score < 70 && declining)
            risk = 0.40;
        const featuresDict = Object.entries(features).reduce((acc, [k, v]) => {
            if (typeof v === 'number')
                acc[k] = v;
            return acc;
        }, {});
        return {
            risk,
            needsIntervention: risk >= 0.6,
            confidence: 1.0,
            modelUsed: 'rule-based-fallback',
            features: featuresDict
        };
    }
    trainLogisticRegression(X, y) {
        const lr = new LogisticRegression({
            numSteps: 1000,
            learningRate: 5e-3,
        });
        lr.train(X, y);
        const yPred = lr.predict(X);
        const yScores = lr.predictScores(X).map((s) => 1 / (1 + Math.exp(-s)));
        const metrics = evaluateClassifier(y, yPred, yScores);
        return { model: lr, metrics };
    }
    trainRandomForest(X, y) {
        const rf = new RandomForestClassifier({
            seed: 42,
            maxFeatures: 0.8,
            replacement: true,
            nEstimators: 50,
        });
        rf.train(X, y);
        const yPred = rf.predict(X);
        const yScores = rf.predictProbability(X, 1);
        const metrics = evaluateClassifier(y, yPred, yScores);
        return { model: rf, metrics };
    }
    getFeatureImportance() {
        if (this.modelType !== 'rf' || !this.activeModel)
            return {};
        // Fallback/mock since ML random forest feature importance might not be exposed well in JS
        const names = getFeatureNames();
        const importance = {};
        names.forEach((name, i) => {
            importance[name] = 1 / names.length; // placeholder
        });
        return importance;
    }
}
