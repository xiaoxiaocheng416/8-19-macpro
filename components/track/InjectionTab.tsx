import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert, LayoutAnimation, AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { theme } from '../../constants/theme';
import { Card, Button, Typography } from '../ui';
import { useStore, Injection } from '../../stores/useStore';
import { InjectionModal } from '../InjectionModal';
import { ConcentrationChart } from './ConcentrationChart';
import { BodySiteIndicator } from './BodySiteIndicator';
import { CountdownRing } from './CountdownRing';
import { Syringe, Clock, History } from 'lucide-react-native';
import { format, isToday, differenceInDays, formatDistanceToNow } from 'date-fns';

interface InjectionTabProps {
  selectedDate: Date;
}

export function InjectionTab({ selectedDate }: InjectionTabProps) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  
  // 实时浓度状态
  const [realTimeConcentration, setRealTimeConcentration] = useState(0);
  const [lastUpdateTime, setLastUpdateTime] = useState(new Date());
  const { 
    injections, 
    getLastInjection, 
    getNextInjectionDate,
    getConcentrationForDate,
    getRemainingMgForDate,
    deleteInjection,
    user 
  } = useStore();

  // 判断是否为今天
  const isToday = useCallback((date: Date) => {
    const today = new Date();
    return format(date, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
  }, []);

  // 实时更新浓度
  const updateRealTimeConcentration = useCallback(() => {
    const now = new Date();
    const currentMg = getRemainingMgForDate(now);
    setRealTimeConcentration(currentMg);
    setLastUpdateTime(now);
  }, [getRemainingMgForDate]);

  // 30分钟定时器 - 只在查看今天时启用
  useEffect(() => {
    if (!isToday(selectedDate)) {
      return;
    }

    
    // 立即执行一次
    updateRealTimeConcentration();
    
    // 每30分钟更新
    const interval = setInterval(updateRealTimeConcentration, 30 * 60 * 1000);
    
    return () => {
      clearInterval(interval);
    };
  }, [selectedDate, isToday, updateRealTimeConcentration]);

  // App前后台切换处理
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active' && isToday(selectedDate)) {
        updateRealTimeConcentration();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [selectedDate, isToday, updateRealTimeConcentration]);

  // 过滤当前选择日期的注射记录
  const dayInjections = injections.filter(injection => {
    const injDate = injection.date instanceof Date ? injection.date : new Date(injection.date);
    return isToday(injDate) && isToday(selectedDate) ||
           format(injDate, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
  });

  // 获取截至选中日期的最后一次注射
  const getLastInjectionUpToDate = (targetDate: Date) => {
    const validInjections = injections.filter(injection => {
      const injDate = injection.date instanceof Date ? injection.date : new Date(injection.date);
      return injDate <= targetDate;
    });
    return validInjections.length > 0 ? validInjections[0] : null;
  };
  
  const lastInjection = getLastInjectionUpToDate(selectedDate);
  const nextInjectionDate = getNextInjectionDate();

  // 计算注射统计（基于选中日期的过去7天）
  const weeklyCount = injections.filter(injection => {
    const injDate = injection.date instanceof Date ? injection.date : new Date(injection.date);
    const daysDiff = differenceInDays(selectedDate, injDate);
    return daysDiff >= 0 && daysDiff <= 7;
  }).length;

  // 智能浓度显示逻辑
  const displayConcentration = isToday(selectedDate) 
    ? realTimeConcentration    // 今天：显示实时浓度
    : getRemainingMgForDate(selectedDate);  // 历史：显示历史浓度

  // 获取图表用的百分比数据
  const currentConcentrationPercent = getConcentrationForDate(selectedDate);
  
  // 计算下次注射倒计时天数（基于选中日期）
  const daysUntilNext = nextInjectionDate ? 
    differenceInDays(nextInjectionDate, selectedDate) : 0;

  // Helper函数 - 从backup移植
  const formatSiteName = (site: string) => {
    return site
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  };

  // 获取最近的注射记录总数（用于显示）
  const totalInjections = injections.length;
  
  // 导航到历史页面
  const navigateToHistory = () => {
    router.push('/(stack)/injection-history');
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 浓度图区域 (40%) */}
      <View style={styles.concentrationSection}>
        <Card style={styles.concentrationCard}>
          <View style={styles.concentrationHeader}>
            <Typography variant="caption" color="secondary">
              Est. Medication Level
            </Typography>
            <Typography variant="caption" color="secondary" style={styles.shotsCount}>
              Shots taken {weeklyCount < 10 ? `0${weeklyCount}` : weeklyCount}
            </Typography>
          </View>
          
          {/* 当前浓度显示 */}
          <View style={styles.currentLevel}>
            <Typography variant="h1" weight="bold" style={{ color: theme.colors.primary }}>
              {displayConcentration.toFixed(3)}mg
            </Typography>
            <Typography variant="caption" color="secondary">
              {isToday(selectedDate) ? 'Real-time Level' : 'Historical Level'}
            </Typography>
            {isToday(selectedDate) && (
              <Typography variant="caption" color="tertiary" style={{ fontSize: 11, marginTop: theme.spacing.xs }}>
                Updated: {lastUpdateTime.toLocaleTimeString()}
              </Typography>
            )}
          </View>
          
          {/* 浓度曲线图 */}
          <View style={styles.chartContainer}>
            <ConcentrationChart 
              selectedDate={selectedDate} 
              height={120}
              realTimeMode={isToday(selectedDate)}
              realTimeConcentration={realTimeConcentration}
            />
          </View>
        </Card>
      </View>

      {/* 剂量信息区域 (30%) */}
      <View style={styles.infoSection}>
        <Card style={styles.infoCard}>
          <View style={styles.infoGrid}>
            {/* 左栏：Last dose */}
            <View style={styles.infoLeft}>
              <View style={styles.doseInfo}>
                <Syringe size={16} color={theme.colors.primary} />
                <Typography variant="caption" color="secondary" style={{ marginLeft: theme.spacing.xs }}>
                  Last dose
                </Typography>
              </View>
              <Typography variant="h3" weight="bold">
                {lastInjection ? `${lastInjection.dose}mg` : '0mg'}
              </Typography>
              <Typography variant="caption" color="secondary">
                {lastInjection ? format(lastInjection.date instanceof Date ? lastInjection.date : new Date(lastInjection.date), 'MMM d, h:mm a') : 'No injections'}
              </Typography>
              
              {/* 人体部位图标 - 居中显示 */}
              <View style={styles.bodySiteContainer}>
                <BodySiteIndicator 
                  lastSite={lastInjection?.site} 
                  width={70} 
                  height={85} 
                />
                {/* 部位文字说明 */}
                {lastInjection?.site && (
                  <Typography variant="caption" color="secondary" style={styles.siteText}>
                    {lastInjection.site.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </Typography>
                )}
              </View>
            </View>
            
            {/* 右栏：Next dose */}
            <View style={styles.infoRight}>
              <View style={styles.doseInfo}>
                <Clock size={16} color={theme.colors.info} />
                <Typography variant="caption" color="secondary" style={{ marginLeft: theme.spacing.xs }}>
                  Next dose
                </Typography>
              </View>
              <Typography variant="caption" color="secondary">
                {nextInjectionDate ? format(nextInjectionDate, 'MMM d yyyy \'at\' h a') : 'Not scheduled'}
              </Typography>
              
              {/* 倒计时圆环 */}
              <View style={styles.countdownContainer}>
                <CountdownRing 
                  daysLeft={daysUntilNext} 
                  totalDays={user?.injectionInterval || 7} 
                  size={70} 
                />
              </View>
            </View>
          </View>
        </Card>
      </View>

      {/* 操作按钮区 (30%) */}
      <View style={styles.actionSection}>
        <TouchableOpacity
          style={styles.logButton}
          onPress={() => setShowModal(true)}
          activeOpacity={0.8}
        >
          <Syringe size={24} color="#fff" />
          <Typography variant="h3" style={{ color: '#ffffff', marginLeft: theme.spacing.sm }}>
            Log Shot
          </Typography>
        </TouchableOpacity>
      </View>

      {/* 历史记录快速访问区域 */}
      <View style={styles.historySection}>
        <TouchableOpacity 
          style={styles.historyButton}
          onPress={navigateToHistory}
          activeOpacity={0.8}
        >
          <View style={styles.historyButtonContent}>
            <View style={styles.historyButtonLeft}>
              <History size={20} color={theme.colors.primary} />
              <Typography variant="body" weight="semibold" color="primary" style={{ marginLeft: theme.spacing.sm }}>
                View All Injections
              </Typography>
            </View>
            <View style={styles.historyButtonRight}>
              <Typography variant="caption" color="secondary">
                {totalInjections} total
              </Typography>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* InjectionModal - 新增记录 */}
      <InjectionModal
        visible={showModal}
        onClose={() => setShowModal(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  
  // 浓度图区域样式 (恢复正常比例)
  concentrationSection: {
    marginBottom: theme.spacing.md,
  },
  
  concentrationCard: {
    paddingVertical: theme.spacing.lg,
    overflow: 'hidden',
  },
  
  concentrationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  
  shotsCount: {
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  
  currentLevel: {
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  
  chartContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: theme.spacing.sm,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    overflow: 'hidden',
  },
  
  // 剂量信息区域样式 (恢复正常)
  infoSection: {
    marginBottom: theme.spacing.md,
  },
  
  infoCard: {
    paddingVertical: theme.spacing.lg,
    overflow: 'hidden',
  },
  
  infoGrid: {
    flex: 1,
    flexDirection: 'row',
  },
  
  infoLeft: {
    flex: 1,
    paddingRight: theme.spacing.sm,
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
  },
  
  infoRight: {
    flex: 1,
    paddingLeft: theme.spacing.sm,
    alignItems: 'center',
  },
  
  doseInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  
  bodySiteContainer: {
    marginTop: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  siteText: {
    marginTop: theme.spacing.xs,
    textAlign: 'center',
    fontSize: 11,
  },
  
  countdownContainer: {
    marginTop: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // 操作按钮区样式 (恢复正常)
  actionSection: {
    justifyContent: 'center',
    paddingBottom: theme.spacing.xl,
  },
  
  logButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 64,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.md,
  },
  
  // 历史记录快速访问样式
  historySection: {
    marginTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  
  historyButton: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    ...theme.shadows.sm,
  },
  
  historyButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  
  historyButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  
  historyButtonRight: {
    alignItems: 'flex-end',
  },
});