import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { theme } from '../../constants/theme';
import { Typography } from '../ui';

interface CountdownRingProps {
  daysLeft: number;
  totalDays: number;
  size?: number;
}

export function CountdownRing({ daysLeft, totalDays = 7, size = 60 }: CountdownRingProps) {
  
  // 计算进度百分比
  const progress = Math.max(0, Math.min(1, (totalDays - daysLeft) / totalDays));
  
  // 圆环参数
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference * (1 - progress);
  
  // 格式化显示天数
  const formatDaysLeft = (days: number) => {
    if (days <= 0) return 'Due';
    if (days < 1) return '< 1d';
    return `${Math.ceil(days)}d`;
  };
  
  // 根据剩余天数确定颜色
  const getProgressColor = () => {
    if (daysLeft <= 0) return theme.colors.warning;
    if (daysLeft <= 1) return theme.colors.warning;
    if (daysLeft <= 2) return theme.colors.info;
    return theme.colors.success;
  };
  
  const progressColor = getProgressColor();
  
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        {/* 背景圆环 */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={theme.colors.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        
        {/* 进度圆环 */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={progressColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      
      {/* 中心文字显示 */}
      <View style={styles.centerContent}>
        <Typography 
          variant="h4" 
          weight="bold" 
          style={[styles.daysText, { color: progressColor }]}
        >
          {formatDaysLeft(daysLeft)}
        </Typography>
        {daysLeft > 0 && (
          <Typography variant="caption" color="secondary" style={styles.leftText}>
            left
          </Typography>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  svg: {
    position: 'absolute',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  daysText: {
    fontSize: 14,
    lineHeight: 16,
  },
  leftText: {
    fontSize: 10,
    lineHeight: 12,
    marginTop: -2,
  },
});