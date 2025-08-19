import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Line, Circle, Text as SvgText, ClipPath, Rect } from 'react-native-svg';
import { line, curveMonotoneX, curveCardinal, curveCatmullRom } from 'd3-shape';
import { theme } from '../../constants/theme';
import { useStore } from '../../stores/useStore';
import { subDays, format, addHours } from 'date-fns';

interface ConcentrationChartProps {
  selectedDate: Date;
  height?: number;
  realTimeMode?: boolean;
  realTimeConcentration?: number;
}

export function ConcentrationChart({ 
  selectedDate, 
  height = 120, 
  realTimeMode = false, 
  realTimeConcentration = 0 
}: ConcentrationChartProps) {
  const { getConcentrationForDate, getRemainingMgForDate, injections } = useStore();
  
  // 获取屏幕宽度用于计算图表宽度
  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - (theme.spacing.md * 4); // 减去padding
  const chartHeight = height;
  
  // 🎯 设计mg值到百分比的标准化算法
  const normalizeMgToPercentage = (mgValue: number): number => {
    if (mgValue <= 0) return 0;
    
    // 获取最大剂量作为100%基准
    const maxDose = Math.max(...injections.map(inj => parseFloat(inj.dose.toString())), 1);
    
    // 理论最大mg值：刚注射时的峰值（约为剂量的1.2倍考虑累积效应）
    const theoreticalMax = maxDose * 1.2;
    
    // 将mg值映射到0-100%，使用对数缩放让变化更明显
    const linearPercentage = Math.min(100, (mgValue / theoreticalMax) * 100);
    
    // 应用轻微的对数缩放，让低值更明显，高值不被压缩
    const logScaled = 100 * Math.pow(linearPercentage / 100, 0.7);
    
    return Math.round(Math.max(0, Math.min(100, logScaled)));
  };
  
  // 🚀 方案A：移除所有复杂平滑算法，让SVG原生处理
  
  // 生成7天的浓度数据点和日期标签
  const generateDataPoints = () => {
    const points = [];
    const dates = [];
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
      
      // 🎯 智能数据点：今天使用实时数据，其他日期使用中午数据
      const isCurrentDay = format(currentDay, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
      const pointDate = (isCurrentDay && realTimeMode) 
        ? new Date()  // 今天且实时模式：使用当前时间
        : addHours(currentDay, 12); // 其他：使用中午12点
      
      // 获取浓度数据：实时模式优先使用传入的实时数据
      const mgValue = (isCurrentDay && realTimeMode && realTimeConcentration > 0)
        ? realTimeConcentration
        : getRemainingMgForDate(pointDate);
      
      const simplePercentage = normalizeMgToPercentage(mgValue);
      const isPast = pointDate <= selectedDate;
      
      points.push({
        x: dayOffset, // 总共7个点 (7天 × 1点)
        y: simplePercentage,
        date: pointDate,
        isPast: isPast,
        dayIndex: dayOffset,
        mgValue: mgValue
      });
    }
    
    // 🚀 方案A：完全依赖SVG原生平滑
    return { points, dates };
  };
  
  const { points: dataPoints, dates } = generateDataPoints();
  
  // ✅ 验证数据点密度增加效果
  const allConcentrations = dataPoints.map(p => p.y);
  const allMgValues = dataPoints.map(p => p.mgValue);
  const maxConcentration = Math.max(...allConcentrations, 0.1);
  const minConcentration = 0;
  
  
  // 为X轴标签预留空间
  const chartAreaHeight = chartHeight - 30;
  const chartMarginTop = 10;

  // 将数据点转换为SVG坐标
  const svgPoints = dataPoints.map((point, index) => {
    const x = (index / (dataPoints.length - 1)) * chartWidth;
    const y = chartMarginTop + (chartAreaHeight - ((point.y - minConcentration) / (maxConcentration - minConcentration)) * chartAreaHeight);
    
    return { 
      x, 
      y, 
      concentration: point.y,
      isPast: point.isPast,
      dayIndex: point.dayIndex
    };
  });
  
  // 找到当前选中日期的X坐标（用于垂直线）
  const selectedDateIndex = dates.findIndex(d => d.isToday);
  const selectedDateX = selectedDateIndex >= 0 ? (selectedDateIndex * chartWidth) / (dataPoints.length - 1) : chartWidth / 2;
  
  // 🎯 方案D：使用B样条算法
  const generatePath = () => {
    return createBSplinePath(svgPoints);
  };
  
  // 🔧 修复Bug2：填充区域也使用B样条路径
  const generateAreaPath = () => {
    if (svgPoints.length === 0) return '';
    
    // 获取B样条曲线路径
    const curvePath = createBSplinePath(svgPoints);
    if (!curvePath) return '';
    
    // 提取曲线的起点和终点坐标
    const firstPoint = svgPoints[0];
    const lastPoint = svgPoints[svgPoints.length - 1];
    
    // 🔧 填充区域 = B样条曲线 + 底边闭合
    const fillPath = `${curvePath} L ${lastPoint.x} ${chartMarginTop + chartAreaHeight} L ${firstPoint.x} ${chartMarginTop + chartAreaHeight} Z`;
    
    return fillPath;
  };
  
  // 🔧 修复Bug3：统一路径生成，然后通过裁剪分割
  const generateSegmentedPaths = () => {
    if (selectedDateIndex < 0) {
      return {
        pastPath: createBSplinePath(svgPoints),
        futurePath: ''
      };
    }
    
    // 🚀 关键修复：生成完整的B样条曲线，然后分割
    const fullPath = createBSplinePath(svgPoints);
    if (!fullPath) {
      return { pastPath: '', futurePath: '' };
    }
    
    // 找到选中日期的X坐标
    const selectedX = svgPoints[selectedDateIndex]?.x || 0;
    
    // 🔧 通过SVG裁剪实现分割，而不是重新生成B样条
    // 过去：从起点到选中点
    const pastPath = fullPath;
    
    // 未来：从选中点到终点
    const futurePath = fullPath;
    
    return {
      pastPath,
      futurePath,
      selectedX // 返回分割点X坐标用于SVG裁剪
    };
  };
  
  // 🚀 方案1：B样条算法 + 插值点采样
  const createBSplineData = (points) => {
    if (points.length === 0) return { path: '', interpolatedPoints: [] };
    if (points.length === 1) return { 
      path: `M ${points[0].x} ${points[0].y}`, 
      interpolatedPoints: [points[0]] 
    };
    if (points.length < 4) {
      // 少于4个点，退化为简单直线连接
      let path = `M ${points[0].x} ${points[0].y}`;
      for (let i = 1; i < points.length; i++) {
        path += ` L ${points[i].x} ${points[i].y}`;
      }
      return { path, interpolatedPoints: points };
    }
    
    // 边界处理：前后各复制一个点
    const extendedPoints = [
      points[0],      // 复制第一个点
      ...points,
      points[points.length - 1]  // 复制最后一个点
    ];
    
    // 🔧 生成B样条插值点数组（关键：返回完整的插值点）
    const interpolatedPoints = [];
    
    // B样条核心：用4个控制点生成曲线段
    for (let i = 1; i < extendedPoints.length - 2; i++) {
      const p0 = extendedPoints[i - 1];
      const p1 = extendedPoints[i];
      const p2 = extendedPoints[i + 1];
      const p3 = extendedPoints[i + 2];
      
      // 在每段之间插值10个点（除了最后一段，避免重复点）
      const maxT = (i === extendedPoints.length - 3) ? 1 : 0.9;
      for (let t = 0; t <= maxT; t += 0.1) {
        const t2 = t * t;
        const t3 = t2 * t;
        
        // B样条基函数
        const x = (
          (-t3 + 3*t2 - 3*t + 1) * p0.x +
          (3*t3 - 6*t2 + 4) * p1.x +
          (-3*t3 + 3*t2 + 3*t + 1) * p2.x +
          t3 * p3.x
        ) / 6;
        
        const y = (
          (-t3 + 3*t2 - 3*t + 1) * p0.y +
          (3*t3 - 6*t2 + 4) * p1.y +
          (-3*t3 + 3*t2 + 3*t + 1) * p2.y +
          t3 * p3.y
        ) / 6;
        
        interpolatedPoints.push({ x, y });
      }
    }
    
    // 生成SVG路径字符串
    if (interpolatedPoints.length === 0) return { path: '', interpolatedPoints: [] };
    
    const path = interpolatedPoints.map((point, index) => 
      index === 0 ? `M ${point.x} ${point.y}` : `L ${point.x} ${point.y}`
    ).join(' ');
    
    return { path, interpolatedPoints };
  };

  // 🔧 保持兼容性：原始路径生成函数
  const createBSplinePath = (points) => {
    return createBSplineData(points).path;
  };
  
  // 🚀 获取B样条插值数据（包含路径和插值点）
  const bsplineData = createBSplineData(svgPoints);
  const linePath = bsplineData.path;
  const areaPath = generateAreaPath();
  const { pastPath, futurePath, selectedX } = generateSegmentedPaths();

  // 🎯 方案1核心：从B样条曲线上采样圆点坐标
  const getCirclePositionOnCurve = () => {
    if (selectedDateIndex < 0 || !bsplineData.interpolatedPoints.length) {
      return { x: selectedDateX, y: chartMarginTop + chartAreaHeight / 2 };
    }

    // 目标X坐标（选中日期的X位置）
    const targetX = selectedDateX;
    
    // 🔍 在B样条插值点中找到最接近targetX的点
    let closestPoint = bsplineData.interpolatedPoints[0];
    let minDistance = Math.abs(bsplineData.interpolatedPoints[0].x - targetX);
    
    for (const point of bsplineData.interpolatedPoints) {
      const distance = Math.abs(point.x - targetX);
      if (distance < minDistance) {
        minDistance = distance;
        closestPoint = point;
      }
    }
    
    
    return {
      x: targetX, // 保持在垂直线上
      y: closestPoint.y // 使用B样条曲线的Y坐标
    };
  };

  const circlePosition = getCirclePositionOnCurve();
  
  return (
    <View style={[styles.container, { height: chartHeight }]}>
      <Svg width={chartWidth} height={chartHeight} style={styles.svg}>
        <Defs>
          {/* 渐变定义 - 类似参考图的紫色渐变 */}
          <LinearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={theme.colors.primary} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={theme.colors.primary} stopOpacity="0.05" />
          </LinearGradient>
          
          {/* 🔧 SVG裁剪蒙版：过去部分（左侧） */}
          <ClipPath id="pastClip">
            <Rect x="0" y="0" width={selectedX || 0} height={chartHeight} />
          </ClipPath>
          
          {/* 🔧 SVG裁剪蒙版：未来部分（右侧） */}
          <ClipPath id="futureClip">
            <Rect x={selectedX || 0} y="0" width={chartWidth - (selectedX || 0)} height={chartHeight} />
          </ClipPath>
        </Defs>
        
        {/* 填充区域 */}
        <Path
          d={areaPath}
          fill="url(#areaGradient)"
        />
        
        {/* 🔧 过去的曲线 - 统一B样条曲线 + SVG裁剪 */}
        <Path
          d={pastPath}
          stroke={theme.colors.primary}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          clipPath="url(#pastClip)"
        />
        
        {/* 🔧 未来的曲线 - 统一B样条曲线 + SVG裁剪 */}
        <Path
          d={futurePath}
          stroke={theme.colors.primary}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="8,4"
          opacity="0.7"
          clipPath="url(#futureClip)"
        />
        
        {/* 垂直时间线 - 当前选中日期 */}
        <Line
          x1={selectedDateX}
          y1={chartMarginTop}
          x2={selectedDateX}
          y2={chartMarginTop + chartAreaHeight}
          stroke={theme.colors.primary}
          strokeWidth="1"
          strokeDasharray="3,2"
          opacity="0.8"
        />
        
        {/* 🚀 当前时间点的圆点 - 使用B样条曲线上的准确坐标 */}
        {selectedDateIndex >= 0 && (
          <Circle
            cx={circlePosition.x}
            cy={circlePosition.y}
            r="4"
            fill={theme.colors.primary}
            stroke="none"
            strokeWidth="0"
          />
        )}
        
        {/* X轴日期标签 */}
        {dates.map((dateItem, index) => {
          const x = (index * chartWidth) / (dataPoints.length - 1);
          return (
            <SvgText
              key={index}
              x={x}
              y={chartHeight - 5}
              fontSize="10"
              fill={dateItem.isToday ? theme.colors.primary : theme.colors.textSecondary}
              textAnchor="middle"
              fontWeight={dateItem.isToday ? "bold" : "normal"}
            >
              {dateItem.label}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  svg: {
    backgroundColor: 'transparent',
  },
});