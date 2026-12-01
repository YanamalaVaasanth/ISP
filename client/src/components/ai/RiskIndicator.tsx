import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Info } from 'lucide-react';

interface RiskFactor {
  feature: string;
  importance: number;
  direction: string;
  description: string;
}

interface RiskIndicatorProps {
  risk: number; // 0-1
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  explanation?: string;
  topFactors?: RiskFactor[];
  compact?: boolean;
}

const riskColors = {
  LOW: '#24a148',
  MODERATE: '#f1c21b',
  HIGH: '#ff832b',
  CRITICAL: '#da1e28'
};

const RiskIndicator: React.FC<RiskIndicatorProps> = ({
  risk,
  riskLevel,
  explanation,
  topFactors,
  compact = false
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const color = riskColors[riskLevel];
  
  // Circle math
  const radius = compact ? 24 : 45;
  const strokeWidth = compact ? 4 : 8;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (risk * circumference);

  if (compact) {
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ position: 'relative', width: radius * 2, height: radius * 2 }}>
          <svg height={radius * 2} width={radius * 2} style={{ transform: 'rotate(-90deg)' }}>
            <circle
              stroke="var(--bg-primary, #f4f4f4)"
              fill="transparent"
              strokeWidth={strokeWidth}
              r={normalizedRadius}
              cx={radius}
              cy={radius}
            />
            <motion.circle
              stroke={color}
              fill="transparent"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference + ' ' + circumference}
              style={{ strokeDashoffset }}
              strokeLinecap="round"
              r={normalizedRadius}
              cx={radius}
              cy={radius}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 600 }}>
            {Math.round(risk * 100)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div 
        style={{ position: 'relative', width: radius * 2, height: radius * 2 }}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <svg height={radius * 2} width={radius * 2} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            stroke="var(--bg-primary, #f4f4f4)"
            fill="transparent"
            strokeWidth={strokeWidth}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          <motion.circle
            stroke={color}
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 600, lineHeight: 1 }}>
            {Math.round(risk * 100)}<span style={{ fontSize: '14px' }}>%</span>
          </div>
        </div>
        {topFactors && topFactors.length > 0 && (
          <div style={{ position: 'absolute', top: 0, right: 0, backgroundColor: 'var(--bg-primary)', borderRadius: '50%', padding: '2px', color: 'var(--text-secondary)' }}>
            <Info size={14} />
          </div>
        )}
      </div>
      
      <div style={{ marginTop: '8px', fontSize: '14px', fontWeight: 600, color }}>
        {riskLevel} RISK
      </div>
      
      {explanation && (
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '4px', maxWidth: '150px' }}>
          {explanation}
        </div>
      )}

      {showTooltip && topFactors && topFactors.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            position: 'absolute',
            top: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            marginTop: '8px',
            backgroundColor: 'var(--bg-card, #ffffff)',
            border: '1px solid var(--border-color)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            padding: '12px',
            borderRadius: '8px',
            width: '250px',
            zIndex: 10
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>Top Risk Factors</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {topFactors.map((factor, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{factor.feature}</span>
                <span style={{ color: factor.direction === 'positive' ? '#da1e28' : '#24a148', fontWeight: 500 }}>
                  {factor.direction === 'positive' ? '↑' : '↓'} {(factor.importance * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default RiskIndicator;
