export interface ClassificationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  rocAuc: number;
  confusionMatrix: { tp: number; fp: number; tn: number; fn: number };
}

export interface RegressionMetrics {
  mae: number;
  rmse: number;
  rSquared: number;
}

export function accuracy(yTrue: number[], yPred: number[]): number {
  if (yTrue.length === 0) return 0;
  const correct = yTrue.filter((val, i) => val === yPred[i]).length;
  return correct / yTrue.length;
}

export function confusionMatrix(yTrue: number[], yPred: number[], positiveClass = 1): { tp: number; fp: number; tn: number; fn: number } {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (let i = 0; i < yTrue.length; i++) {
    const isActualPos = yTrue[i] === positiveClass;
    const isPredPos = yPred[i] === positiveClass;
    if (isActualPos && isPredPos) tp++;
    else if (!isActualPos && isPredPos) fp++;
    else if (!isActualPos && !isPredPos) tn++;
    else fn++;
  }
  return { tp, fp, tn, fn };
}

export function precision(yTrue: number[], yPred: number[], positiveClass = 1): number {
  const { tp, fp } = confusionMatrix(yTrue, yPred, positiveClass);
  return tp + fp === 0 ? 0 : tp / (tp + fp);
}

export function recall(yTrue: number[], yPred: number[], positiveClass = 1): number {
  const { tp, fn } = confusionMatrix(yTrue, yPred, positiveClass);
  return tp + fn === 0 ? 0 : tp / (tp + fn);
}

export function f1Score(yTrue: number[], yPred: number[], positiveClass = 1): number {
  const prec = precision(yTrue, yPred, positiveClass);
  const rec = recall(yTrue, yPred, positiveClass);
  return prec + rec === 0 ? 0 : 2 * (prec * rec) / (prec + rec);
}

export function rocAuc(yTrue: number[], yScores: number[]): number {
  const data = yTrue.map((y, i) => ({ y, score: yScores[i] }));
  data.sort((a, b) => b.score - a.score);

  let tp = 0;
  let fp = 0;
  let prevFp = 0;
  let prevTp = 0;
  let auc = 0;

  const posCount = yTrue.filter(y => y === 1).length;
  const negCount = yTrue.length - posCount;

  if (posCount === 0 || negCount === 0) return 0;

  for (let i = 0; i < data.length; i++) {
    if (data[i].y === 1) {
      tp++;
    } else {
      fp++;
    }
    
    // Trapezoidal area when probabilities change or at the end
    if (i === data.length - 1 || data[i].score !== data[i+1].score) {
      auc += ((fp - prevFp) * (tp + prevTp)) / 2;
      prevFp = fp;
      prevTp = tp;
    }
  }

  return auc / (posCount * negCount);
}

export function evaluateClassifier(yTrue: number[], yPred: number[], yScores?: number[]): ClassificationMetrics {
  return {
    accuracy: accuracy(yTrue, yPred),
    precision: precision(yTrue, yPred),
    recall: recall(yTrue, yPred),
    f1: f1Score(yTrue, yPred),
    rocAuc: yScores ? rocAuc(yTrue, yScores) : 0,
    confusionMatrix: confusionMatrix(yTrue, yPred)
  };
}

export function mae(yTrue: number[], yPred: number[]): number {
  if (yTrue.length === 0) return 0;
  const sum = yTrue.reduce((acc, val, i) => acc + Math.abs(val - yPred[i]), 0);
  return sum / yTrue.length;
}

export function rmse(yTrue: number[], yPred: number[]): number {
  if (yTrue.length === 0) return 0;
  const mse = yTrue.reduce((acc, val, i) => acc + Math.pow(val - yPred[i], 2), 0) / yTrue.length;
  return Math.sqrt(mse);
}

export function rSquared(yTrue: number[], yPred: number[]): number {
  if (yTrue.length === 0) return 0;
  const mean = yTrue.reduce((a, b) => a + b, 0) / yTrue.length;
  const totalSumOfSquares = yTrue.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0);
  const residualSumOfSquares = yTrue.reduce((acc, val, i) => acc + Math.pow(val - yPred[i], 2), 0);
  return totalSumOfSquares === 0 ? 0 : 1 - (residualSumOfSquares / totalSumOfSquares);
}

export function evaluateRegressor(yTrue: number[], yPred: number[]): RegressionMetrics {
  return {
    mae: mae(yTrue, yPred),
    rmse: rmse(yTrue, yPred),
    rSquared: rSquared(yTrue, yPred)
  };
}
