import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, AlertCircle, CheckCircle, TrendingUp, ArrowRight } from 'lucide-react';
import { studentApi } from '../../services/api';
import { Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface TopicMastery {
  topicId: string;
  topicName: string;
  masteryScore: number;
  level: 'needs-revision' | 'developing' | 'proficient' | 'strong';
}

interface Recommendation {
  id: string;
  type: string;
  description: string;
  actionUrl?: string;
}

const StudentDashboard: React.FC = () => {
  const { studentId, sessionId } = useParams<{ studentId: string; sessionId: string }>();
  
  const [masteryData, setMasteryData] = useState<TopicMastery[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (studentId) {
          const [mastery, recs] = await Promise.all([
            studentApi.getMastery(studentId),
            studentApi.getRecommendations(studentId, sessionId || '')
          ]);
          setMasteryData(mastery);
          setRecommendations(recs);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [studentId, sessionId]);

  if (loading) {
    return <div className="p-6">Loading dashboard...</div>;
  }

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'needs-revision': return '#da1e28';
      case 'developing': return '#f1c21b';
      case 'proficient': return '#78a9ff';
      case 'strong': return '#24a148';
      default: return '#8d8d8d';
    }
  };
  
  const getLevelLabel = (level: string) => {
    return level.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const chartData = {
    labels: masteryData.map(d => d.topicName),
    datasets: [
      {
        label: 'Mastery Level',
        data: masteryData.map(d => d.masteryScore),
        backgroundColor: 'rgba(120, 169, 255, 0.2)',
        borderColor: '#78a9ff',
        borderWidth: 1,
      },
    ],
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8" style={{ color: 'var(--text-primary)' }}>
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">My Learning Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Track your progress and get personalized AI recommendations.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-semibold">Topic Mastery</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {masteryData.map((topic, index) => (
              <motion.div
                key={topic.topicId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-medium truncate pr-2">{topic.topicName}</h3>
                  <span className="text-sm font-semibold" style={{ color: getLevelColor(topic.level) }}>
                    {topic.masteryScore}%
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-color)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${topic.masteryScore}%`,
                      backgroundColor: getLevelColor(topic.level),
                    }}
                  />
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>Status:</span>
                  <span className="px-2 py-1 rounded text-white" style={{ backgroundColor: getLevelColor(topic.level) }}>
                    {getLevelLabel(topic.level)}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-4" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
            <h2 className="text-xl font-semibold mb-4">Mastery Overview</h2>
            <div className="aspect-square">
              <Radar data={chartData} options={{ scales: { r: { min: 0, max: 100 } } }} />
            </div>
          </div>

          <div className="card p-4" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <TrendingUp size={20} className="text-blue-500" />
              AI Recommendations
            </h2>
            <div className="space-y-4">
              {recommendations.map(rec => (
                <div key={rec.id} className="p-3 rounded border" style={{ borderColor: 'var(--border-color)' }}>
                  <p className="text-sm">{rec.description}</p>
                  {rec.actionUrl && (
                    <Link to={rec.actionUrl} className="text-blue-500 text-sm flex items-center gap-1 mt-2 hover:underline">
                      Start <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              ))}
              {recommendations.length === 0 && (
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Keep up the good work! More recommendations will appear as you learn.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
