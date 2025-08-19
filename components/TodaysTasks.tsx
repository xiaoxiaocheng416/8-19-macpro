import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useStore } from '../stores/useStore';
import { theme } from '../constants/theme';
import { format } from 'date-fns';
import { CheckCircle, Circle, ArrowRight, Edit3 } from 'lucide-react-native';
import { Card, Typography } from './ui';
import { useRouter } from 'expo-router';

interface TodaysTasksProps {
  selectedDate: Date;
}

// Helper function to check if a date is today
const isDateToday = (date: Date): boolean => {
  const today = new Date();
  return date.getDate() === today.getDate() &&
         date.getMonth() === today.getMonth() &&
         date.getFullYear() === today.getFullYear();
};

export function TodaysTasks({ selectedDate }: TodaysTasksProps) {
  const router = useRouter();
  const {
    injections,
    weightRecords,
    getMoodForDate,
    getSideEffectForDate,
  } = useStore();

  const isToday = isDateToday(selectedDate);
  const dateString = format(selectedDate, 'yyyy-MM-dd');

  // Check completion status for selected date
  const hasInjection = injections.some(inj => 
    format(inj.date, 'yyyy-MM-dd') === dateString
  );
  
  const hasWeight = weightRecords.some(weight => 
    format(weight.date, 'yyyy-MM-dd') === dateString
  );
  
  const hasMood = !!getMoodForDate(selectedDate);
  const hasSideEffect = !!getSideEffectForDate(selectedDate);

  const tasks = [
    {
      id: 'injection',
      icon: '💉',
      label: 'Injection',
      completed: hasInjection,
      priority: 'high' as const,
    },
    {
      id: 'weight',
      icon: '⚖️',
      label: 'Weight Log',
      completed: hasWeight,
      priority: 'medium' as const,
    },
    {
      id: 'mood',
      icon: '😊',
      label: 'Mood Check',
      completed: hasMood,
      priority: 'medium' as const,
    },
    {
      id: 'sideEffects',
      icon: '⚠️',
      label: 'Side Effects',
      completed: hasSideEffect,
      priority: 'low' as const,
    },
  ];

  const completedCount = tasks.filter(task => task.completed).length;
  const totalTasks = tasks.length;

  const handleGoToTrack = () => {
    router.push('/(tabs)/track');
  };

  const handleViewProgress = () => {
    router.push('/(tabs)/progress');
  };

  const getStatusColor = (completed: boolean, priority: string) => {
    if (completed) return theme.colors.success;
    if (priority === 'high') return theme.colors.danger;
    if (priority === 'medium') return theme.colors.warning;
    return theme.colors.textSecondary;
  };

  const title = isToday ? "Today's Tasks" : `${format(selectedDate, 'MMM d')}'s Tasks`;

  return (
    <Card variant="elevated" style={styles.container}>
      <View style={styles.header}>
        <Typography variant="h3" weight="semibold">{title}</Typography>
        <View style={styles.progressBadge}>
          <Typography variant="caption" weight="bold" style={{ color: theme.colors.primary }}>
            {completedCount}/{totalTasks}
          </Typography>
        </View>
      </View>

      <View style={styles.tasksList}>
        {tasks.map((task) => (
          <View key={task.id} style={styles.taskItem}>
            <View style={styles.taskLeft}>
              <Typography style={styles.taskIcon}>{task.icon}</Typography>
              <Typography variant="body" weight="medium" style={styles.taskLabel}>
                {task.label}
              </Typography>
            </View>
            <View style={styles.taskRight}>
              {task.completed ? (
                <CheckCircle 
                  size={20} 
                  color={theme.colors.success} 
                  fill={theme.colors.success}
                />
              ) : (
                <Circle 
                  size={20} 
                  color={getStatusColor(task.completed, task.priority)}
                />
              )}
            </View>
          </View>
        ))}
      </View>

      {isToday && (
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.primaryButton}
            onPress={handleGoToTrack}
            activeOpacity={0.8}
          >
            <Edit3 size={18} color="#ffffff" />
            <Typography variant="body" weight="semibold" style={{ color: '#ffffff', marginLeft: theme.spacing.sm }}>
              Record Data
            </Typography>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.secondaryButton}
            onPress={handleViewProgress}
            activeOpacity={0.8}
          >
            <Typography variant="body" weight="medium" style={{ color: theme.colors.primary }}>
              View Progress
            </Typography>
            <ArrowRight size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>
      )}

      {!isToday && completedCount > 0 && (
        <View style={styles.historicalSummary}>
          <Typography variant="caption" color="secondary" style={{ textAlign: 'center' }}>
            {completedCount} of {totalTasks} tasks completed on this day
          </Typography>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  progressBadge: {
    backgroundColor: theme.colors.primary + '15',
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.primary + '30',
  },
  tasksList: {
    marginBottom: theme.spacing.md,
  },
  taskItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  taskLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  taskIcon: {
    fontSize: 18,
    marginRight: theme.spacing.md,
    width: 20,
    textAlign: 'center',
  },
  taskLabel: {
    flex: 1,
  },
  taskRight: {
    marginLeft: theme.spacing.md,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  primaryButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary + '10',
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.primary + '30',
    gap: theme.spacing.xs,
  },
  historicalSummary: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
});