import { db } from '../config/database.js';
import { ClassificationMetrics, RegressionMetrics } from './evaluation.js';

export interface ModelVersion {
  id: string;
  name: string;
  version: string;
  type: 'classification' | 'regression';
  trainingDate: Date;
  datasetSize: number;
  features: string[];
  metrics: ClassificationMetrics | RegressionMetrics;
  status: 'active' | 'candidate' | 'retired';
  weights: any;
  createdAt: Date;
}

export async function saveModel(model: ModelVersion): Promise<ModelVersion> {
  const result = await db.modelVersions.insert(model);
  return result as ModelVersion;
}

export async function getActiveModel(name: string): Promise<ModelVersion | null> {
  const model = await db.modelVersions.findOne({ name, status: 'active' });
  return model as unknown as ModelVersion | null;
}

export async function listModels(name?: string): Promise<ModelVersion[]> {
  const query = name ? { name } : {};
  const models = await db.modelVersions.find(query).sort({ createdAt: -1 });
  return models as unknown as ModelVersion[];
}

export async function activateModel(id: string): Promise<void> {
  const modelToActivate = await db.modelVersions.findOne({ id }) as ModelVersion;
  if (!modelToActivate) throw new Error(`Model with id ${id} not found`);

  // Retire current active model
  await db.modelVersions.update(
    { name: modelToActivate.name, status: 'active' },
    { $set: { status: 'retired' } },
    { multi: true }
  );

  // Activate new model
  await db.modelVersions.update(
    { id },
    { $set: { status: 'active' } }
  );
}

export async function compareModels(modelA: ModelVersion, modelB: ModelVersion): Promise<{ winner: string; comparison: any }> {
  let winner = modelA.id;
  
  if (modelA.type === 'classification' && modelB.type === 'classification') {
    const metricsA = modelA.metrics as ClassificationMetrics;
    const metricsB = modelB.metrics as ClassificationMetrics;
    if (metricsB.f1 > metricsA.f1 && metricsB.rocAuc > metricsA.rocAuc) {
      winner = modelB.id;
    }
  } else if (modelA.type === 'regression' && modelB.type === 'regression') {
    const metricsA = modelA.metrics as RegressionMetrics;
    const metricsB = modelB.metrics as RegressionMetrics;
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
