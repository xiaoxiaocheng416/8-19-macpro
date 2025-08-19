import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert, LayoutAnimation } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { theme } from '../../constants/theme';
import { Card, Button, Typography } from '../../components/ui';
import { useStore, Injection } from '../../stores/useStore';
import { InjectionModal } from '../../components/InjectionModal';
import { ArrowLeft, Edit2, Trash2, Calendar, TrendingUp, Clock } from 'lucide-react-native';
import { format, differenceInDays, formatDistanceToNow, isToday, subDays } from 'date-fns';

export default function InjectionHistoryScreen() {
  const router = useRouter();
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingInjection, setEditingInjection] = useState<Injection | null>(null);
  
  const { 
    injections, 
    deleteInjection,
    user,
    getTotalInjectedMg,
    getJourneyDays
  } = useStore();

  // 获取所有历史记录，按时间倒序排列
  const allInjections = injections
    .sort((a, b) => {
      const dateA = a.date instanceof Date ? a.date : new Date(a.date);
      const dateB = b.date instanceof Date ? b.date : new Date(b.date);
      return dateB.getTime() - dateA.getTime(); // 最新在上
    });

  // 计算Quick Stats数据
  const totalInjections = allInjections.length;
  const totalMg = getTotalInjectedMg();
  const journeyDays = getJourneyDays();
  const averageFrequency = totalInjections > 0 && journeyDays > 0 
    ? (totalInjections / journeyDays * 7).toFixed(1) // 每周平均次数
    : '0';

  // 最近7天的注射次数
  const sevenDaysAgo = subDays(new Date(), 7);
  const recentCount = allInjections.filter(injection => {
    const injDate = injection.date instanceof Date ? injection.date : new Date(injection.date);
    return injDate >= sevenDaysAgo;
  }).length;

  // Helper函数
  const formatSiteName = (site: string) => {
    return site
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  };

  // 删除注射记录处理
  const handleDeleteInjection = (id: string, date: Date) => {
    Alert.alert(
      'Delete Injection',
      `Are you sure you want to delete this injection from ${format(date, 'MMM d, yyyy')}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            await deleteInjection(id);
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          }
        }
      ]
    );
  };

  // 编辑注射记录处理
  const handleEditInjection = (injection: Injection) => {
    setEditingInjection(injection);
    setEditModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Typography variant="h2" weight="bold" style={styles.headerTitle}>
          Injection History
        </Typography>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Quick Stats */}
        <Card style={styles.statsCard}>
          <Typography variant="h3" weight="semibold" style={styles.statsTitle}>
            📊 Quick Stats
          </Typography>
          
          <View style={styles.statsGrid}>
            {/* 总注射次数 */}
            <View style={styles.statItem}>
              <View style={styles.statIcon}>
                <Calendar size={20} color={theme.colors.primary} />
              </View>
              <Typography variant="h2" weight="bold" color="primary">
                {totalInjections}
              </Typography>
              <Typography variant="caption" color="secondary">
                Total Injections
              </Typography>
            </View>

            {/* 总药物量 */}
            <View style={styles.statItem}>
              <View style={styles.statIcon}>
                <TrendingUp size={20} color={theme.colors.success} />
              </View>
              <Typography variant="h2" weight="bold" style={{ color: theme.colors.success }}>
                {totalMg.toFixed(1)}mg
              </Typography>
              <Typography variant="caption" color="secondary">
                Total Medication
              </Typography>
            </View>

            {/* 平均频率 */}
            <View style={styles.statItem}>
              <View style={styles.statIcon}>
                <Clock size={20} color={theme.colors.info} />
              </View>
              <Typography variant="h2" weight="bold" style={{ color: theme.colors.info }}>
                {averageFrequency}
              </Typography>
              <Typography variant="caption" color="secondary">
                Weekly Average
              </Typography>
            </View>
          </View>

          {/* 最近活动 */}
          <View style={styles.recentActivity}>
            <Typography variant="body" color="secondary">
              📅 Recent Activity: <Typography variant="body" weight="semibold">{recentCount} injections</Typography> in the last 7 days
            </Typography>
          </View>
        </Card>

        {/* 历史记录列表 */}
        <Card style={styles.historyCard}>
          <View style={styles.historyHeader}>
            <Typography variant="h3" weight="semibold">
              📋 All Injections ({allInjections.length})
            </Typography>
          </View>

          {allInjections.length > 0 ? (
            <View style={styles.historyList}>
              {allInjections.map((injection, index) => {
                const injectionDate = injection.date instanceof Date ? injection.date : new Date(injection.date);
                const isFuture = injectionDate > new Date();
                const isRecentDate = isToday(injectionDate);
                
                return (
                  <View key={injection.id} style={[
                    styles.historyItem,
                    isFuture && styles.historyItemFuture,
                    index === allInjections.length - 1 && styles.historyItemLast
                  ]}>
                    {/* 日期显示 */}
                    <View style={[
                      styles.historyDate,
                      isFuture && styles.historyDateFuture
                    ]}>
                      <Typography 
                        variant="h3" 
                        weight="bold"
                        style={{ 
                          color: isFuture ? theme.colors.info : 
                                isRecentDate ? theme.colors.primary :
                                theme.colors.text
                        }}
                      >
                        {format(injectionDate, 'd')}
                      </Typography>
                      <Typography 
                        variant="caption"
                        style={{ 
                          color: isFuture ? theme.colors.info + '99' : 
                                isRecentDate ? theme.colors.primary :
                                theme.colors.textSecondary, 
                          textTransform: 'uppercase' 
                        }}
                      >
                        {format(injectionDate, 'MMM')}
                      </Typography>
                      {isFuture && (
                        <Typography 
                          variant="caption" 
                          weight="bold"
                          style={{ 
                            fontSize: 9, 
                            color: theme.colors.info,
                            backgroundColor: theme.colors.info + '33',
                            paddingHorizontal: 4,
                            paddingVertical: 1,
                            borderRadius: 4,
                            marginTop: 2
                          }}
                        >
                          PLANNED
                        </Typography>
                      )}
                      {isRecentDate && !isFuture && (
                        <Typography 
                          variant="caption" 
                          weight="bold"
                          style={{ 
                            fontSize: 9, 
                            color: theme.colors.primary,
                            backgroundColor: theme.colors.primary + '33',
                            paddingHorizontal: 4,
                            paddingVertical: 1,
                            borderRadius: 4,
                            marginTop: 2
                          }}
                        >
                          TODAY
                        </Typography>
                      )}
                    </View>

                    {/* 注射信息 */}
                    <View style={styles.historyInfo}>
                      <Typography 
                        variant="body" 
                        weight="semibold"
                        style={{ opacity: isFuture ? 0.7 : 1 }}
                      >
                        {injection.medication} - {injection.dose}mg
                      </Typography>
                      <Typography 
                        variant="caption" 
                        color="secondary"
                        style={{ marginTop: theme.spacing.xs, opacity: isFuture ? 0.7 : 1 }}
                      >
                        {formatSiteName(injection.site)}
                      </Typography>
                      <Typography 
                        variant="caption" 
                        color="tertiary"
                        style={{ marginTop: theme.spacing.xs, opacity: isFuture ? 0.7 : 1 }}
                      >
                        {format(injectionDate, 'h:mm a')} • {formatDistanceToNow(injectionDate, { addSuffix: true })}
                      </Typography>
                    </View>

                    {/* 操作按钮 */}
                    <View style={styles.historyActions}>
                      <TouchableOpacity 
                        style={styles.editButton}
                        onPress={() => handleEditInjection(injection)}
                      >
                        <Edit2 size={18} color={isFuture ? theme.colors.info : theme.colors.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.deleteButton}
                        onPress={() => handleDeleteInjection(injection.id, injectionDate)}
                      >
                        <Trash2 size={18} color={theme.colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Typography variant="body" color="secondary">
                No injections recorded yet
              </Typography>
              <Typography variant="caption" color="tertiary" style={{ textAlign: 'center', marginTop: theme.spacing.xs }}>
                Start tracking your injections to build your history
              </Typography>
            </View>
          )}
        </Card>
      </ScrollView>

      {/* 编辑模态框 */}
      {editingInjection && (
        <InjectionModal
          visible={editModalVisible}
          onClose={() => {
            setEditModalVisible(false);
            setEditingInjection(null);
          }}
          editMode={true}
          injectionToEdit={editingInjection}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  
  // Header样式
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  
  backButton: {
    padding: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  
  headerPlaceholder: {
    width: 40, // 与backButton相同宽度，保持标题居中
  },
  
  // Content样式
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  
  // Quick Stats样式
  statsCard: {
    marginBottom: theme.spacing.md,
    paddingVertical: theme.spacing.lg,
  },
  
  statsTitle: {
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },
  
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.md,
  },
  
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.backgroundAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xs,
  },
  
  recentActivity: {
    backgroundColor: theme.colors.backgroundAlt,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  
  // 历史记录样式
  historyCard: {
    marginBottom: theme.spacing.xl,
    paddingVertical: theme.spacing.md,
  },
  
  historyHeader: {
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  
  historyList: {
    paddingHorizontal: theme.spacing.lg,
  },
  
  historyItem: {
    flexDirection: 'row',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  
  historyItemFuture: {
    borderWidth: 1,
    borderColor: theme.colors.info + '33',
    backgroundColor: theme.colors.info + '05',
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  
  historyItemLast: {
    borderBottomWidth: 0,
  },
  
  historyDate: {
    width: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: theme.colors.borderLight,
    marginRight: theme.spacing.md,
  },
  
  historyDateFuture: {
    borderRightColor: theme.colors.info + '33',
  },
  
  historyInfo: {
    flex: 1,
  },
  
  historyActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  editButton: {
    padding: theme.spacing.sm,
    marginRight: theme.spacing.xs,
    justifyContent: 'center',
  },
  
  deleteButton: {
    padding: theme.spacing.sm,
    justifyContent: 'center',
  },
  
  emptyState: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
  },
});