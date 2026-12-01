import React from 'react';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface MasteryRadarProps {
  data: { topic: string; mastery: number }[];
  title?: string;
}

const MasteryRadar: React.FC<MasteryRadarProps> = ({ data, title }) => {
  const chartData = {
    labels: data.map(d => d.topic),
    datasets: [
      {
        label: 'Mastery Level (%)',
        data: data.map(d => d.mastery),
        backgroundColor: 'rgba(15, 98, 254, 0.2)', // var(--blue-60) with opacity
        borderColor: 'rgba(15, 98, 254, 1)',
        borderWidth: 2,
        pointBackgroundColor: 'rgba(15, 98, 254, 1)',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgba(15, 98, 254, 1)',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: {
        angleLines: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
        pointLabels: {
          font: {
            family: '"IBM Plex Sans", sans-serif',
            size: 12,
          },
          color: '#525252', // var(--text-secondary)
        },
        ticks: {
          min: 0,
          max: 100,
          stepSize: 20,
          backdropColor: 'transparent',
          color: '#8d8d8d',
          font: {
            family: '"IBM Plex Sans", sans-serif',
            size: 10,
          }
        },
      },
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(22, 22, 22, 0.9)',
        titleFont: {
          family: '"IBM Plex Sans", sans-serif',
          size: 13,
        },
        bodyFont: {
          family: '"IBM Plex Sans", sans-serif',
          size: 14,
          weight: 'bold' as const,
        },
        padding: 12,
        cornerRadius: 4,
        displayColors: false,
        callbacks: {
          label: function(context: any) {
            return `${context.raw}%`;
          }
        }
      },
    },
  };

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '300px', display: 'flex', flexDirection: 'column' }}>
      {title && (
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px', textAlign: 'center' }}>
          {title}
        </h3>
      )}
      <div style={{ flex: 1, position: 'relative' }}>
        <Radar data={chartData} options={options} />
      </div>
    </div>
  );
};

export default MasteryRadar;
