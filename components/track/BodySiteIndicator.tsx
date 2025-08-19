import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';
import { BodyIcon } from '../BodyIcon';

interface BodySiteIndicatorProps {
  lastSite?: string;
  width?: number;
  height?: number;
}

export function BodySiteIndicator({ lastSite, width = 80, height = 100 }: BodySiteIndicatorProps) {
  
  // 注射部位坐标映射（基于Ionicons person-outline的相对位置）
  const siteCoordinates = {
    leftArm: { x: width * 0.25, y: height * 0.35 },      // 左肩膀/上臂
    rightArm: { x: width * 0.75, y: height * 0.35 },     // 右肩膀/上臂
    leftAbdomen: { x: width * 0.4, y: height * 0.55 },   // 腹部左侧
    rightAbdomen: { x: width * 0.6, y: height * 0.55 },  // 腹部右侧
    leftThigh: { x: width * 0.4, y: height * 0.8 },      // 左大腿
    rightThigh: { x: width * 0.6, y: height * 0.8 },     // 右大腿
  };
  
  // 获取上次注射部位的坐标
  const lastSiteCoords = lastSite ? siteCoordinates[lastSite as keyof typeof siteCoordinates] : null;
  
  return (
    <View style={[styles.container, { width, height }]}>
      {/* 使用BodyIcon替代Ionicons person-outline */}
      <View style={styles.iconContainer}>
        <BodyIcon 
          size={Math.min(width, height) * 0.9}
          iconSize={Math.min(width, height) * 0.7}
          color={theme.colors.textSecondary}
          backgroundColor="transparent"
        />
      </View>
      
      {/* 注射部位标记点（覆盖在图标上） */}
      {lastSiteCoords && (
        <View style={styles.markerContainer}>
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            {/* 注射点 - 实心圆 */}
            <Circle
              cx={lastSiteCoords.x}
              cy={lastSiteCoords.y}
              r="3"
              fill={theme.colors.primary}
            />
            
            {/* 高亮外圈 */}
            <Circle
              cx={lastSiteCoords.x}
              cy={lastSiteCoords.y}
              r="5"
              fill="none"
              stroke={theme.colors.primary}
              strokeWidth="1"
              strokeDasharray="2,1"
              opacity="0.7"
            />
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  personIcon: {
    // 确保图标正确渲染
  },
  markerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});