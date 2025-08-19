import React, { useState, useMemo, useLayoutEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { ArrowLeft, Edit, Trash2, Calendar } from 'lucide-react-native';
import { router, useNavigation } from 'expo-router';
import { theme } from '../../constants/theme';
import { useStore, DailyMoodAndSideEffects } from '../../stores/useStore';
import { format, subDays, isToday } from 'date-fns';
import { Button, Card, Typography } from '../../components/ui';

// 心情颜色映射
const MOOD_COLORS: Record<DailyMoodAndSideEffects['mood'], string> = {
  'terrible': theme.colors.danger,
  'poor': theme.colors.danger,
  'okay': theme.colors.warning,
  'good': theme.colors.info,
  'excellent': theme.colors.success,
};

export default function MoodEffectsHistoryScreen() {
  const navigation = useNavigation();
  const { dailyMoodAndSideEffects, updateMoodAndSideEffect, deleteMoodAndSideEffect } = useStore();
  const [filterDays, setFilterDays] = useState<'all' | '7' | '30'>('30');

  // 隐藏默认标题
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  // 筛选记录
  const filteredRecords = useMemo(() => {
    if (filterDays === 'all') return dailyMoodAndSideEffects;
    
    const daysBack = filterDays === '7' ? 7 : 30;
    const cutoffDate = subDays(new Date(), daysBack);
    
    return dailyMoodAndSideEffects.filter(record => 
      new Date(record.date) >= cutoffDate
    );
  }, [dailyMoodAndSideEffects, filterDays]);

  // 计算Quick Stats
  const quickStats = useMemo(() => {
    if (filteredRecords.length === 0) {
      return {
        averageMood: 'No data',
        mostCommonSymptom: 'None',
        totalRecords: 0,
        symptomFreeDays: 0,
      };
    }

    // 计算平均心情
    const moodValues = {
      'terrible': 1,
      'poor': 2,
      'okay': 3,
      'good': 4,
      'excellent': 5,
    };
    
    const avgMoodValue = filteredRecords.reduce((sum, record) => 
      sum + moodValues[record.mood], 0
    ) / filteredRecords.length;
    
    const avgMoodLabel = Object.entries(moodValues).find(([_, value]) => 
      Math.abs(value - avgMoodValue) < 0.5
    )?.[0] || 'okay';

    // 统计症状频率
    const symptomCounts: Record<string, number> = {};
    let symptomFreeDays = 0;
    
    filteredRecords.forEach(record => {
      if (record.symptoms.length === 0) {
        symptomFreeDays++;
      } else {
        record.symptoms.forEach(symptom => {
          symptomCounts[symptom] = (symptomCounts[symptom] || 0) + 1;
        });
      }
    });

    const mostCommonSymptom = Object.entries(symptomCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'None';

    return {
      averageMood: avgMoodLabel.charAt(0).toUpperCase() + avgMoodLabel.slice(1),
      mostCommonSymptom,
      totalRecords: filteredRecords.length,
      symptomFreeDays,
    };
  }, [filteredRecords]);

  // 删除记录
  const handleDeleteRecord = (record: DailyMoodAndSideEffects) => {
    Alert.alert(
      'Delete Record',
      `Are you sure you want to delete the record from ${format(new Date(record.date), 'MMM d, yyyy')}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMoodAndSideEffect(record.id);
              Alert.alert('Success', 'Record deleted successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete record');
            }
          }
        }
      ]
    );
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
          <Typography variant="h3">Mood & Effects History</Typography>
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
                {quickStats.averageMood}
              </Typography>
              <Typography variant="caption" color="secondary">
                Average Mood
              </Typography>
            </View>
            
            <View style={styles.statItem}>
              <Typography variant="h2" weight="bold" style={styles.statValue}>
                {quickStats.symptomFreeDays}
              </Typography>
              <Typography variant="caption" color="secondary">
                Symptom-Free Days
              </Typography>
            </View>
            
            <View style={styles.statItem}>
              <Typography variant="body" weight="bold" style={styles.statValue}>
                {quickStats.mostCommonSymptom}
              </Typography>
              <Typography variant="caption" color="secondary">
                Most Common Side Effect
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
                No records found for the selected time period.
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
                  {/* Mood */}
                  <View style={styles.moodSection}>
                    <Typography variant="h1" style={styles.moodEmoji}>
                      {record.emoji}
                    </Typography>
                    <View style={styles.moodInfo}>
                      <Typography variant="body" weight="semibold">
                        Mood
                      </Typography>
                      <Typography 
                        variant="caption" 
                        style={[
                          styles.moodLabel,
                          { color: MOOD_COLORS[record.mood] }
                        ]}
                      >
                        {record.mood.charAt(0).toUpperCase() + record.mood.slice(1)}
                      </Typography>
                    </View>
                  </View>
                  
                  {/* Side Effects */}
                  <View style={styles.symptomsSection}>
                    <Typography variant="body" weight="semibold" style={styles.symptomsTitle}>
                      Side Effects
                    </Typography>
                    {record.symptoms.length === 0 ? (
                      <Typography variant="caption" color="secondary">
                        None reported
                      </Typography>
                    ) : (
                      <View style={styles.symptomsList}>
                        {record.symptoms.map((symptom, index) => (
                          <View key={index} style={styles.symptomTag}>
                            <Typography variant="caption" style={styles.symptomText}>
                              {symptom}
                            </Typography>
                          </View>
                        ))}
                        {record.severity && (
                          <View style={[
                            styles.severityTag,
                            record.severity === 'mild' && { backgroundColor: theme.colors.success + '20' },
                            record.severity === 'moderate' && { backgroundColor: theme.colors.warning + '20' },
                            record.severity === 'severe' && { backgroundColor: theme.colors.danger + '20' },
                          ]}>
                            <Typography 
                              variant="caption" 
                              style={[
                                styles.severityText,
                                record.severity === 'mild' && { color: theme.colors.success },
                                record.severity === 'moderate' && { color: theme.colors.warning },
                                record.severity === 'severe' && { color: theme.colors.danger },
                              ]}
                            >
                              {record.severity.charAt(0).toUpperCase() + record.severity.slice(1)}
                            </Typography>
                          </View>
                        )}
                      </View>
                    )}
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
  
  // Mood
  moodSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  moodEmoji: {
    fontSize: theme.fontSize['2xl'],
  },
  moodInfo: {
    flex: 1,
  },
  moodLabel: {
    fontWeight: '600',
    marginTop: theme.spacing.xs,
  },
  
  // Symptoms
  symptomsSection: {},
  symptomsTitle: {
    marginBottom: theme.spacing.sm,
  },
  symptomsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  symptomTag: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
  },
  symptomText: {
    color: theme.colors.text,
  },
  severityTag: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    marginLeft: theme.spacing.xs,
  },
  severityText: {
    fontWeight: '600',
  },
  
  // Notes
  notesSection: {},
  notesTitle: {
    marginBottom: theme.spacing.sm,
  },
});