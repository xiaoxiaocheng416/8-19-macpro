import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { 
  Path, 
  Defs, 
  LinearGradient, 
  Stop, 
  Line, 
  Circle, 
  Text as SvgText, 
  Rect,
  G 
} from 'react-native-svg';
import { line, curveMonotoneX } from 'd3-shape';
import { theme } from '../../constants/theme';
import { useStore, DailyMoodAndSideEffects } from '../../stores/useStore';
import { subDays, format } from 'date-fns';
import { Typography } from '../ui';

interface MoodSideEffectsChartProps {
  selectedDate: Date;
  height?: number;
  showSymptoms?: boolean;
}

// 心情值映射
const MOOD_VALUES: Record<DailyMoodAndSideEffects['mood'], number> = {
  'terrible': 1,
  'poor': 2, 
  'okay': 3,
  'good': 4,
  'excellent': 5,
};

// 心情颜色映射
const MOOD_COLORS: Record<DailyMoodAndSideEffects['mood'], string> = {
  'terrible': theme.colors.danger,
  'poor': theme.colors.danger,
  'okay': theme.colors.warning,
  'good': theme.colors.info,
  'excellent': theme.colors.success,
};

export function MoodSideEffectsChart({ 
  selectedDate, 
  height = 120,
  showSymptoms = true 
}: MoodSideEffectsChartProps) {
  const { dailyMoodAndSideEffects } = useStore();
  
  // 获取屏幕宽度用于计算图表宽度
  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - (theme.spacing.md * 4); // 减去padding
  const chartHeight = height;
  
  // 生成7天的数据点
  const generateDataPoints = () => {
    const points = [];
    const dates = [];
    const symptoms = [];
    const startDate = subDays(selectedDate, 3); // 当前日期前3天
    
    // 生成7天的数据（前3天 + 当天 + 后3天）
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const currentDay = new Date(startDate);
      currentDay.setDate(currentDay.getDate() + dayOffset);
      
      // 存储日期用于X轴标签
      dates.push({
        date: currentDay,
        label: format(currentDay, 'M/d'),
        isToday: format(currentDay, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')
      });
      
      // 查找当天的记录
      const recordForDay = dailyMoodAndSideEffects.find(record => {
        const recordDate = new Date(record.date);
        return format(recordDate, 'yyyy-MM-dd') === format(currentDay, 'yyyy-MM-dd');
      });
      
      const moodValue = recordForDay ? MOOD_VALUES[recordForDay.mood] : null;
      const hasSymptoms = recordForDay ? recordForDay.symptoms.length > 0 : false;
      const symptomCount = recordForDay ? recordForDay.symptoms.length : 0;
      
      const x = (dayOffset / 6) * chartWidth;
      const y = moodValue ? chartHeight - ((moodValue - 1) / 4) * (chartHeight - 40) - 20 : null;
      
      points.push({
        x,
        y,
        moodValue,
        hasData: moodValue !== null,
        mood: recordForDay?.mood,
        emoji: recordForDay?.emoji,
        isToday: format(currentDay, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')
      });
      
      symptoms.push({
        x,
        hasSymptoms,
        symptomCount,
        severity: recordForDay?.severity,
        isToday: format(currentDay, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')
      });
    }
    
    return { points, dates, symptoms };
  };
  
  const { points, dates, symptoms } = generateDataPoints();
  
  // 为心情线生成SVG路径
  const generateMoodLine = () => {
    const validPoints = points.filter(p => p.hasData && p.y !== null);
    if (validPoints.length < 2) return '';
    
    const lineGenerator = line<any>()
      .x(d => d.x)
      .y(d => d.y)
      .curve(curveMonotoneX);
    
    return lineGenerator(validPoints) || '';
  };
  
  const moodLinePath = generateMoodLine();
  
  // 生成渐变色
  const getGradientColor = (points: any[]) => {
    const validPoints = points.filter(p => p.hasData);
    if (validPoints.length === 0) return theme.colors.primary;
    
    // 取平均心情值对应的颜色
    const avgMood = validPoints.reduce((sum, p) => sum + p.moodValue, 0) / validPoints.length;
    if (avgMood >= 4.5) return MOOD_COLORS.excellent;
    if (avgMood >= 3.5) return MOOD_COLORS.good;
    if (avgMood >= 2.5) return MOOD_COLORS.okay;
    if (avgMood >= 1.5) return MOOD_COLORS.poor;
    return MOOD_COLORS.terrible;
  };
  
  const gradientColor = getGradientColor(points);
  
  return (
    <View style={styles.container}>
      {/* 图表标题 */}
      <View style={styles.header}>
        <Typography variant="h3" color="primary">7-Day Mood Trend</Typography>
        {showSymptoms && (
          <Typography variant="caption" color="secondary">
            Dots indicate side effects
          </Typography>
        )}
      </View>
      
      {/* SVG图表 */}
      <View style={[styles.chartContainer, { height: chartHeight + 60 }]}>
        <Svg width={chartWidth} height={chartHeight + 60} viewBox={`0 0 ${chartWidth} ${chartHeight + 60}`}>
          <Defs>
            {/* 心情线渐变 */}
            <LinearGradient id="moodGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={gradientColor} stopOpacity="0.3" />
              <Stop offset="100%" stopColor={gradientColor} stopOpacity="0.1" />
            </LinearGradient>
            
            {/* 阴影渐变 */}
            <LinearGradient id="shadowGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={gradientColor} stopOpacity="0.1" />
              <Stop offset="100%" stopColor={gradientColor} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          
          {/* 背景网格线 */}
          <G opacity="0.3">
            {/* 水平线 (心情等级) */}
            {[1, 2, 3, 4, 5].map((level) => {
              const y = chartHeight - ((level - 1) / 4) * (chartHeight - 40) - 20;
              return (
                <Line
                  key={level}
                  x1="0"
                  y1={y}
                  x2={chartWidth}
                  y2={y}
                  stroke={theme.colors.border}
                  strokeWidth="1"
                  strokeDasharray="2,2"
                />
              );
            })}
            
            {/* 垂直线 (日期) */}
            {dates.map((_, index) => {
              const x = (index / 6) * chartWidth;
              return (
                <Line
                  key={index}
                  x1={x}
                  y1="20"
                  x2={x}
                  y2={chartHeight - 20}
                  stroke={theme.colors.border}
                  strokeWidth="1"
                  strokeDasharray="2,2"
                />
              );
            })}
          </G>
          
          {/* 心情趋势线和填充区域 */}
          {moodLinePath && (
            <G>
              {/* 填充区域 */}
              <Path
                d={`${moodLinePath} L ${chartWidth} ${chartHeight - 20} L 0 ${chartHeight - 20} Z`}
                fill="url(#moodGradient)"
              />
              
              {/* 趋势线 */}
              <Path
                d={moodLinePath}
                stroke={gradientColor}
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </G>
          )}
          
          {/* 数据点 */}
          {points.map((point, index) => {
            if (!point.hasData || point.y === null) return null;
            
            const pointColor = point.mood ? MOOD_COLORS[point.mood] : gradientColor;
            
            return (
              <G key={index}>
                {/* 数据点 */}
                <Circle
                  cx={point.x}
                  cy={point.y}
                  r={point.isToday ? "6" : "4"}
                  fill={pointColor}
                  stroke={theme.colors.card}
                  strokeWidth="2"
                />
                
                {/* 今天的特殊标记 */}
                {point.isToday && (
                  <Circle
                    cx={point.x}
                    cy={point.y}
                    r="8"
                    fill="none"
                    stroke={pointColor}
                    strokeWidth="2"
                    opacity="0.5"
                  />
                )}
              </G>
            );
          })}
          
          {/* 副作用指示器 */}
          {showSymptoms && symptoms.map((symptom, index) => {
            if (!symptom.hasSymptoms) return null;
            
            const severityColors = {
              mild: theme.colors.success,
              moderate: theme.colors.warning,
              severe: theme.colors.danger,
            };
            
            const color = symptom.severity ? severityColors[symptom.severity] : theme.colors.warning;
            const size = symptom.symptomCount > 2 ? 8 : 6;
            
            return (
              <Circle
                key={`symptom-${index}`}
                cx={symptom.x}
                cy={chartHeight - 10}
                r={size}
                fill={color}
                opacity="0.8"
              />
            );
          })}
          
          {/* X轴标签 (日期) */}
          {dates.map((date, index) => {
            const x = (index / 6) * chartWidth;
            return (
              <SvgText
                key={index}
                x={x}
                y={chartHeight + 20}
                textAnchor="middle"
                fontSize="12"
                fill={date.isToday ? theme.colors.primary : theme.colors.textSecondary}
                fontWeight={date.isToday ? "bold" : "normal"}
              >
                {date.label}
              </SvgText>
            );
          })}
          
          {/* Y轴标签 (心情等级) */}
          {[
            { level: 5, label: '😄' },
            { level: 4, label: '🙂' },
            { level: 3, label: '😐' },
            { level: 2, label: '😞' },
            { level: 1, label: '😭' },
          ].map(({ level, label }) => {
            const y = chartHeight - ((level - 1) / 4) * (chartHeight - 40) - 20;
            return (
              <SvgText
                key={level}
                x="-15"
                y={y + 4}
                textAnchor="middle"
                fontSize="14"
                fill={theme.colors.textSecondary}
              >
                {label}
              </SvgText>
            );
          })}
        </Svg>
      </View>
      
      {/* 图例 */}
      {showSymptoms && (
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.success }]} />
            <Typography variant="caption" color="secondary">Mild</Typography>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.warning }]} />
            <Typography variant="caption" color="secondary">Moderate</Typography>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.colors.danger }]} />
            <Typography variant="caption" color="secondary">Severe</Typography>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.lg,
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});