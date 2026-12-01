import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle, RefreshCcw, Database, ShieldAlert } from 'lucide-react';
import { mlApi } from '../../services/api';
import toast from 'react-hot-toast';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface ModelMetrics {
  intervention: { accuracy: number; precision: number; recall: number; f1: number; roc_auc: number };
  difficulty: { mae: number; rmse: number; r2: number };
  classifier: { accuracy: number; f1: number };
  stats: { totalPredictions: number; avgLatencyMs: number; successRate: number };
  failures: Array<{ id: string; timestamp: string; error: string }>;
  provider: 'ibm-watsonx' | 'local-fallback';
  driftDetected: boolean;
}

const AIMonitoring: React.FC = () => {
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const data = await mlApi.getModelPerformance();
      setMetrics(data);
    } catch (error) {
      console.error('Failed to fetch model metrics', error);
      toast.error('Failed to load AI monitoring data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRetrain = async () => {
    try {
      setRetraining(true);
      toast.success('Model retraining started...');
      // Simulated API call for retraining
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast.success('Retraining task queued successfully');
    } catch (error) {
      toast.error('Failed to start retraining');
    } finally {
      setRetraining(false);
    }
  };

  if (loading && !metrics) {
    return <div className="p-6">Loading AI telemetry...</div>;
  }

  if (!metrics) return null;

  const barChartData = {
    labels: ['Accuracy', 'Precision', 'Recall', 'F1 Score', 'ROC-AUC'],
    datasets: [
      {
        label: 'Intervention Model Metrics',
        data: [
          metrics.intervention.accuracy,
          metrics.intervention.precision,
          metrics.intervention.recall,
          metrics.intervention.f1,
          metrics.intervention.roc_auc,
        ],
        backgroundColor: 'rgba(120, 169, 255, 0.6)',
        borderColor: '#78a9ff',
        borderWidth: 1,
      },
    ],
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6" style={{ color: 'var(--text-primary)' }}>
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="text-blue-500" />
            AI Model Monitoring
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>Real-time telemetry and performance metrics for ClassPulse AI models.</p>
        </div>
        <button 
          onClick={handleRetrain} 
          disabled={retraining}
          className="btn btn-secondary flex items-center gap-2"
        >
          <RefreshCcw size={16} className={retraining ? 'animate-spin' : ''} />
          {retraining ? 'Retraining...' : 'Retrain Models'}
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4 rounded-lg border flex items-center gap-4" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
          <div className="p-3 rounded-full bg-blue-100 text-blue-600">
            <Database size={24} />
          </div>
          <div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>AI Provider Status</p>
            <p className="font-bold text-lg flex items-center gap-2">
              {metrics.provider === 'ibm-watsonx' ? 'IBM watsonx.ai' : 'Local Fallback'}
              <span className={`w-2 h-2 rounded-full ${metrics.provider === 'ibm-watsonx' ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
            </p>
          </div>
        </div>
        
        <div className="card p-4 rounded-lg border flex items-center gap-4" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
          <div className="p-3 rounded-full bg-green-100 text-green-600">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Prediction Success Rate</p>
            <p className="font-bold text-lg">{(metrics.stats.successRate * 100).toFixed(2)}%</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{metrics.stats.totalPredictions.toLocaleString()} total</p>
          </div>
        </div>

        <div className="card p-4 rounded-lg border flex items-center gap-4" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
          <div className={`p-3 rounded-full ${metrics.driftDetected ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
            {metrics.driftDetected ? <ShieldAlert size={24} /> : <Activity size={24} />}
          </div>
          <div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Model Drift</p>
            <p className={`font-bold text-lg ${metrics.driftDetected ? 'text-red-500' : ''}`}>
              {metrics.driftDetected ? 'Detected!' : 'Nominal'}
            </p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Avg Latency: {metrics.stats.avgLatencyMs}ms</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-4 rounded-lg border space-y-4" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
          <h2 className="text-lg font-semibold">Intervention Model Metrics</h2>
          <div className="h-64">
            <Bar data={barChartData} options={{ maintainAspectRatio: false, indexAxis: 'y' }} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-4 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
            <h2 className="text-lg font-semibold mb-4">Topic Difficulty & Classifier</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-gray-50 rounded border" style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                <p className="text-sm text-gray-500">Difficulty MAE</p>
                <p className="text-xl font-medium">{metrics.difficulty.mae.toFixed(3)}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded border" style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                <p className="text-sm text-gray-500">Difficulty RMSE</p>
                <p className="text-xl font-medium">{metrics.difficulty.rmse.toFixed(3)}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded border" style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                <p className="text-sm text-gray-500">Classifier Accuracy</p>
                <p className="text-xl font-medium">{(metrics.classifier.accuracy * 100).toFixed(1)}%</p>
              </div>
              <div className="p-3 bg-gray-50 rounded border" style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                <p className="text-sm text-gray-500">Classifier F1</p>
                <p className="text-xl font-medium">{metrics.classifier.f1.toFixed(3)}</p>
              </div>
            </div>
          </div>

          <div className="card p-4 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="text-yellow-500" size={18} />
              Recent Prediction Failures
            </h2>
            {metrics.failures.length > 0 ? (
              <ul className="space-y-3">
                {metrics.failures.map(failure => (
                  <li key={failure.id} className="text-sm p-3 border rounded border-red-200 bg-red-50 text-red-900">
                    <div className="flex justify-between font-medium mb-1">
                      <span>Error</span>
                      <span>{new Date(failure.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p>{failure.error}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">No recent failures logged.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIMonitoring;
