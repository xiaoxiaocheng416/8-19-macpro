import React, { useState, useMemo, useLayoutEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { ArrowLeft, Edit, Trash2, Target } from 'lucide-react-native';
import { router, useNavigation } from 'expo-router';
import { theme } from '../../constants/theme';
import { useStore, NutritionRecord } from '../../stores/useStore';
import { format, subDays, isToday } from 'date-fns';
import { Button, Card, Typography } from '../../components/ui';

export default function NutritionHistoryScreen() {
  const navigation = useNavigation();
  const { nutritionRecords, deleteNutritionRecord, user } = useStore();
  const [filterDays, setFilterDays] = useState<'all' | '7' | '30'>('30');

  // 隐藏默认标题
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  // 筛选记录
  const filteredRecords = useMemo(() => {
    if (filterDays === 'all') return nutritionRecords;
    
    const daysBack = filterDays === '7' ? 7 : 30;
    const cutoffDate = subDays(new Date(), daysBack);
    
    return nutritionRecords.filter(record => 
      new Date(record.date) >= cutoffDate
    );
  }, [nutritionRecords, filterDays]);

  // 计算统计数据
  const quickStats = useMemo(() => {
    if (filteredRecords.length === 0) {
      return {
        totalRecords: 0,
        avgCalories: 0,
        avgProtein: 0,
        avgWater: 0,
        completeDays: 0,
      };
    }

    const totals = filteredRecords.reduce((acc, record) => ({
      calories: acc.calories + record.calories,
      protein: acc.protein + record.protein,
      water: acc.water + record.water,
    }), { calories: 0, protein: 0, water: 0 });

    // 计算完整记录天数（所有营养素都有值）
    const completeDays = filteredRecords.filter(record => 
      record.protein > 0 && record.carbs > 0 && record.fat > 0 && record.calories > 0
    ).length;

    return {
      totalRecords: filteredRecords.length,
      avgCalories: Math.round(totals.calories / filteredRecords.length),
      avgProtein: Math.round(totals.protein / filteredRecords.length),
      avgWater: Math.round(totals.water / filteredRecords.length),
      completeDays,
    };
  }, [filteredRecords]);

  // 删除记录
  const handleDeleteRecord = (record: NutritionRecord) => {
    Alert.alert(
      'Delete Record',
      `Are you sure you want to delete the nutrition record from ${format(new Date(record.date), 'MMM d, yyyy')}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteNutritionRecord(record.id);
              Alert.alert('Success', 'Record deleted successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete record');
            }
          }
        }
      ]
    );
  };

  // 获取营养素进度
  const getNutrientProgress = (current: number, goalKey: keyof NonNullable<typeof user.nutritionGoals>) => {
    const goal = user?.nutritionGoals?.[goalKey] || 0;
    if (goal === 0) return 0;
    return Math.round((current / goal) * 100);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Typography variant="h3">Nutrition History</Typography>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Quick Stats */}
        <Card style={styles.statsCard}>
          <Typography variant="h3" style={styles.statsTitle}>
            Quick Stats ({filterDays === 'all' ? 'All Time' : `Last ${filterDays} Days`})
          </Typography>
          
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Typography variant="h2" weight="bold" style={styles.statValue}>
                {quickStats.totalRecords}
              </Typography>
              <Typography variant="caption" color="secondary">
                Total Records
              </Typography>
            </View>
            
            <View style={styles.statItem}>
              <Typography variant="h2" weight="bold" style={styles.statValue}>
                {quickStats.completeDays}
              </Typography>
              <Typography variant="caption" color="secondary">
                Complete Days
              </Typography>
            </View>
            
            <View style={styles.statItem}>
              <Typography variant="h2" weight="bold" style={styles.statValue}>
                {quickStats.avgCalories}
              </Typography>
              <Typography variant="caption" color="secondary">
                Avg Calories
              </Typography>
            </View>
            
            <View style={styles.statItem}>
              <Typography variant="h2" weight="bold" style={styles.statValue}>
                {quickStats.avgProtein}g
              </Typography>
              <Typography variant="caption" color="secondary">
                Avg Protein
              </Typography>
            </View>
          </View>
        </Card>

        {/* Filter Buttons */}
        <Card style={styles.filterCard}>
          <Typography variant="h3" style={styles.filterTitle}>Time Period</Typography>
          <View style={styles.filterButtons}>
            {[
              { key: '7' as const, label: '7 Days' },
              { key: '30' as const, label: '30 Days' },
              { key: 'all' as const, label: 'All Time' },
            ].map((filter) => (
              <TouchableOpacity
                key={filter.key}
                style={[
                  styles.filterButton,
                  filterDays === filter.key && styles.filterButtonActive
                ]}
                onPress={() => setFilterDays(filter.key)}
              >
                <Typography
                  variant="caption"
                  style={[
                    styles.filterButtonText,
                    filterDays === filter.key && styles.filterButtonTextActive
                  ]}
                >
                  {filter.label}
                </Typography>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Records List */}
        <View style={styles.recordsSection}>
          <Typography variant="h3" style={styles.recordsTitle}>
            Records ({filteredRecords.length})
          </Typography>
          
          {filteredRecords.length === 0 ? (
            <Card style={styles.emptyState}>
              <Typography variant="body" color="secondary" style={styles.emptyText}>
                No nutrition records found for the selected time period.
              </Typography>
            </Card>
          ) : (
            filteredRecords.map((record) => (
              <Card key={record.id} style={styles.recordCard}>
                <View style={styles.recordHeader}>
                  <View style={styles.recordDate}>
                    <Typography variant="body" weight="semibold">
                      {format(new Date(record.date), 'MMM d, yyyy')}
                    </Typography>
                    {isToday(new Date(record.date)) && (
                      <Typography variant="caption" style={styles.todayLabel}>
                        Today
                      </Typography>
                    )}
                  </View>
                  
                  <View style={styles.recordActions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => {
                        Alert.alert(
                          'Edit Record',
                          'Edit functionality will be available in a future update.',
                          [{ text: 'OK' }]
                        );
                      }}
                    >
                      <Edit size={16} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => handleDeleteRecord(record)}
                    >
                      <Trash2 size={16} color={theme.colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
                
                <View style={styles.recordContent}>
                  {/* 营养数据网格 */}
                  <View style={styles.nutrientsGrid}>
                    <View style={styles.nutrientItem}>
                      <Typography variant="body" style={styles.nutrientIcon}>🥩</Typography>
                      <View style={styles.nutrientInfo}>
                        <Typography variant="body" weight="semibold">{record.protein}g</Typography>
                        <Typography variant="caption" color="secondary">Protein</Typography>
                        {user?.nutritionGoals && (
                          <Typography variant="caption" style={styles.progressText}>
                            {getNutrientProgress(record.protein, 'dailyProtein')}%
                          </Typography>
                        )}
                      </View>
                    </View>
                    
                    <View style={styles.nutrientItem}>
                      <Typography variant="body" style={styles.nutrientIcon}>🍞</Typography>
                      <View style={styles.nutrientInfo}>
                        <Typography variant="body" weight="semibold">{record.carbs}g</Typography>
                        <Typography variant="caption" color="secondary">Carbs</Typography>
                        {user?.nutritionGoals && (
                          <Typography variant="caption" style={styles.progressText}>
                            {getNutrientProgress(record.carbs, 'dailyCarbs')}%
                          </Typography>
                        )}
                      </View>
                    </View>
                    
                    <View style={styles.nutrientItem}>
                      <Typography variant="body" style={styles.nutrientIcon}>🥑</Typography>
                      <View style={styles.nutrientInfo}>
                        <Typography variant="body" weight="semibold">{record.fat}g</Typography>
                        <Typography variant="caption" color="secondary">Fat</Typography>
                        {user?.nutritionGoals && (
                          <Typography variant="caption" style={styles.progressText}>
                            {getNutrientProgress(record.fat, 'dailyFat')}%
                          </Typography>
                        )}
                      </View>
                    </View>
                    
                    <View style={styles.nutrientItem}>
                      <Typography variant="body" style={styles.nutrientIcon}>🔥</Typography>
                      <View style={styles.nutrientInfo}>
                        <Typography variant="body" weight="semibold">{record.calories}</Typography>
                        <Typography variant="caption" color="secondary">Calories</Typography>
                        {user?.nutritionGoals && (
                          <Typography variant="caption" style={styles.progressText}>
                            {getNutrientProgress(record.calories, 'dailyCalories')}%
                          </Typography>
                        )}
                      </View>
                    </View>
                  </View>
                  
                  {/* 水分摄入 */}
                  <View style={styles.waterSection}>
                    <Typography variant="body" style={styles.nutrientIcon}>💧</Typography>
                    <View style={styles.nutrientInfo}>
                      <Typography variant="body" weight="semibold">{record.water}ml</Typography>
                      <Typography variant="caption" color="secondary">Water</Typography>
                      {user?.nutritionGoals && (
                        <Typography variant="caption" style={styles.progressText}>
                          {getNutrientProgress(record.water, 'dailyWater')}%
                        </Typography>
                      )}
                    </View>
                  </View>
                  
                  {/* Notes */}
                  {record.notes && (
                    <View style={styles.notesSection}>
                      <Typography variant="body" weight="semibold" style={styles.notesTitle}>
                        Notes
                      </Typography>
                      <Typography variant="body" color="secondary">
                        {record.notes}
                      </Typography>
                    </View>
                  )}
                </View>
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: theme.spacing.xs,
    zIndex: 1,
  },
  headerTitleContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  headerRightPlaceholder: {
    width: theme.spacing.xl * 2.5,
  },
  content: {
    flex: 1,
    padding: theme.spacing.md,
  },
  
  // Quick Stats
  statsCard: {
    marginBottom: theme.spacing.lg,
  },
  statsTitle: {
    marginBottom: theme.spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  statValue: {
    marginBottom: theme.spacing.xs,
  },
  
  // Filter
  filterCard: {
    marginBottom: theme.spacing.lg,
  },
  filterTitle: {
    marginBottom: theme.spacing.md,
  },
  filterButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  filterButton: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  filterButtonActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary + '10',
  },
  filterButtonText: {
    color: theme.colors.textSecondary,
  },
  filterButtonTextActive: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  
  // Records
  recordsSection: {
    marginBottom: theme.spacing.xl,
  },
  recordsTitle: {
    marginBottom: theme.spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  emptyText: {
    textAlign: 'center',
  },
  recordCard: {
    marginBottom: theme.spacing.md,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  recordDate: {
    flex: 1,
  },
  todayLabel: {
    color: theme.colors.primary,
    fontWeight: '600',
    marginTop: theme.spacing.xs,
  },
  recordActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionButton: {
    padding: theme.spacing.xs,
  },
  recordContent: {
    gap: theme.spacing.md,
  },
  
  // Nutrients
  nutrientsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  nutrientItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    gap: theme.spacing.sm,
  },
  nutrientIcon: {
    fontSize: theme.fontSize.lg,
  },
  nutrientInfo: {
    flex: 1,
  },
  progressText: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  
  // Water
  waterSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    gap: theme.spacing.sm,
  },
  
  // Notes
  notesSection: {},
  notesTitle: {
    marginBottom: theme.spacing.sm,
  },
});