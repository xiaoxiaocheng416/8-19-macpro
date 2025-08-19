import React, { useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Alert,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { theme } from '../../constants/theme';
import { useStore } from '../../stores/useStore';
import { differenceInDays } from 'date-fns';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import { Button, Card, Typography } from '../ui';

const { width: screenWidth } = Dimensions.get('window');

interface WeightTabProps {
  selectedDate: Date;
}

export function WeightTab({ selectedDate }: WeightTabProps) {
  const [inputWeight, setInputWeight] = useState('');
  
  // Get data from store
  const { 
    weightRecords, 
    user, 
    addWeightRecord,
    getStartWeight,
    getWeightForDate,
  } = useStore();

  // Check if weight is already logged for selected date
  const existingWeight = getWeightForDate(selectedDate);
  
  // Calculate statistics
  const journeyDays = useMemo(() => {
    if (!user?.startDate) return 0;
    return differenceInDays(new Date(), new Date(user.startDate));
  }, [user?.startDate]);
  
  const startWeight = getStartWeight();
  
  const weightLost = useMemo(() => {
    if (!startWeight || weightRecords.length === 0) {
      return 0;
    }
    const sortedRecords = [...weightRecords].sort((a, b) => 
      b.timestamp - a.timestamp
    );
    const latestWeight = sortedRecords[0]?.weight || startWeight;
    return (startWeight - latestWeight).toFixed(1);
  }, [startWeight, weightRecords]);

  const currentWeight = useMemo(() => {
    if (weightRecords.length === 0) return startWeight || 0;
    const sortedRecords = [...weightRecords].sort((a, b) => 
      b.timestamp - a.timestamp
    );
    return sortedRecords[0]?.weight || startWeight || 0;
  }, [weightRecords, startWeight]);

  const goalWeight = user?.goalWeight || 0;
  const weightToGoal = goalWeight > 0 ? (currentWeight - goalWeight).toFixed(1) : '0';

  // Get this week's weight change
  const thisWeekChange = useMemo(() => {
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const recentRecords = weightRecords.filter(record => 
      new Date(record.date) >= weekAgo
    ).sort((a, b) => a.timestamp - b.timestamp);
    
    if (recentRecords.length < 2) return '0';
    
    const firstWeight = recentRecords[0].weight;
    const lastWeight = recentRecords[recentRecords.length - 1].weight;
    return (lastWeight - firstWeight).toFixed(1);
  }, [weightRecords]);

  // Get recent weights for chart (last 7 entries)
  const chartData = useMemo(() => {
    if (weightRecords.length === 0) return [];
    const sorted = [...weightRecords].sort((a, b) => 
      a.timestamp - b.timestamp
    );
    return sorted.slice(-7);
  }, [weightRecords]);
  
  // Generate SVG path for weight chart
  const generateWeightPath = () => {
    if (chartData.length === 0) return '';
    
    const chartWidth = screenWidth - 80;
    const chartHeight = 120;
    const padding = 10;
    
    // Find min and max for scaling
    const weights = chartData.map(w => w.weight);
    const maxWeight = Math.max(...weights) + 1;
    const minWeight = Math.min(...weights) - 1;
    const range = maxWeight - minWeight || 1;
    
    // Generate points
    const points = chartData.map((record, index) => {
      const x = padding + (index / Math.max(chartData.length - 1, 1)) * (chartWidth - 2 * padding);
      const y = padding + (1 - (record.weight - minWeight) / range) * (chartHeight - 2 * padding);
      return { x, y, weight: record.weight };
    });
    
    // Create path
    if (points.length === 1) {
      return `M ${points[0].x} ${points[0].y}`;
    }
    
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }
    
    return path;
  };

  // Handle clear input
  const handleClear = () => {
    setInputWeight('');
  };

  // Handle save weight
  const handleSave = async () => {
    const weight = parseFloat(inputWeight);
    if (isNaN(weight) || weight < 44 || weight > 660) {
      Alert.alert('Invalid Weight', 'Please enter a weight between 44 and 660 lbs');
      return;
    }
    
    try {
      await addWeightRecord(weight, selectedDate);
      setInputWeight('');
      Alert.alert('Success', 'Weight recorded successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save weight record');
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Status indicator */}
      {existingWeight && (
        <View style={styles.statusContainer}>
          <Typography variant="body" style={{ color: theme.colors.success }}>
            ✅ Today's weight logged: {existingWeight.weight.toFixed(1)} lbs
          </Typography>
        </View>
      )}

      {/* 7-Day Weight Trend Chart */}
      <Card style={styles.chartCard}>
        <Typography variant="h3" style={styles.sectionTitle}>📈 7-Day Weight Trend</Typography>
        {chartData.length > 0 ? (
          <View style={styles.chart}>
            <Svg width={screenWidth - 80} height={120}>
              {/* Grid lines */}
              <Line x1="10" y1="110" x2={screenWidth - 90} y2="110" stroke={theme.colors.border} strokeWidth="1" />
              <Line x1="10" y1="60" x2={screenWidth - 90} y2="60" stroke={theme.colors.border} strokeWidth="1" strokeDasharray="5,5" />
              <Line x1="10" y1="10" x2={screenWidth - 90} y2="10" stroke={theme.colors.border} strokeWidth="1" />
              
              {/* Weight line */}
              <Path
                d={generateWeightPath()}
                stroke={theme.colors.info}
                strokeWidth="2"
                fill="none"
              />
              
              {/* Data points */}
              {chartData.map((record, index) => {
                const weights = chartData.map(w => w.weight);
                const maxWeight = Math.max(...weights) + 1;
                const minWeight = Math.min(...weights) - 1;
                const range = maxWeight - minWeight || 1;
                const x = 10 + (index / Math.max(chartData.length - 1, 1)) * (screenWidth - 100);
                const y = 10 + (1 - (record.weight - minWeight) / range) * 100;
                
                return (
                  <Circle
                    key={index}
                    cx={x}
                    cy={y}
                    r="4"
                    fill={theme.colors.info}
                  />
                );
              })}
            </Svg>
            
            {/* Weight labels */}
            <View style={styles.chartLabels}>
              <Typography variant="caption" color="secondary">
                {chartData[0]?.weight.toFixed(1)} lbs
              </Typography>
              <Typography variant="caption" color="secondary">
                {chartData[chartData.length - 1]?.weight.toFixed(1)} lbs
              </Typography>
            </View>
          </View>
        ) : (
          <View style={styles.chartPlaceholder}>
            <Typography variant="body" color="tertiary">
              Start logging weights to see your trend
            </Typography>
          </View>
        )}
      </Card>

      {/* Quick Stats */}
      <Card style={styles.statsCard}>
        <Typography variant="h3" style={styles.sectionTitle}>📊 Quick Stats</Typography>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Typography variant="body" color="secondary">Current</Typography>
            <Typography variant="h2" style={{ color: theme.colors.info }}>
              {currentWeight.toFixed(1)} lbs
            </Typography>
          </View>
          <View style={styles.statItem}>
            <Typography variant="body" color="secondary">Goal</Typography>
            <Typography variant="h2" style={{ color: theme.colors.success }}>
              {goalWeight > 0 ? `${goalWeight.toFixed(1)} lbs` : 'Not set'}
            </Typography>
          </View>
          <View style={styles.statItem}>
            <Typography variant="body" color="secondary">This Week</Typography>
            <Typography variant="h2" style={{ 
              color: parseFloat(thisWeekChange) <= 0 ? theme.colors.success : theme.colors.warning 
            }}>
              {parseFloat(thisWeekChange) <= 0 ? '' : '+'}{thisWeekChange} lbs
            </Typography>
          </View>
          <View style={styles.statItem}>
            <Typography variant="body" color="secondary">To Goal</Typography>
            <Typography variant="h2" style={{ color: theme.colors.primary }}>
              {goalWeight > 0 ? `${weightToGoal} lbs` : '--'}
            </Typography>
          </View>
        </View>
      </Card>

      {/* Quick Weight Entry */}
      <Card style={styles.inputCard}>
        <Typography variant="h3" style={styles.sectionTitle}>📝 Quick Weight Entry</Typography>
        
        <View style={styles.inputSection}>
          <Typography variant="body" style={styles.inputLabel}>Today's Weight:</Typography>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.weightInput}
              value={inputWeight}
              onChangeText={setInputWeight}
              placeholder="185.2"
              keyboardType="numeric"
              maxLength={6}
            />
            <Typography variant="h3" style={styles.unitLabel}>lbs</Typography>
          </View>
          
          <View style={styles.inputButtons}>
            <Button
              variant="secondary"
              size="md"
              onPress={handleClear}
              style={styles.clearButton}
            >
              Clear
            </Button>
            <Button
              variant="primary"
              size="md"
              onPress={handleSave}
              disabled={!inputWeight}
              style={styles.saveButton}
            >
              💾 Save
            </Button>
          </View>
        </View>
      </Card>

      {/* Weight Management Navigation */}
      <Card style={styles.navigationCard}>
        <Typography variant="h3" style={styles.sectionTitle}>🔗 Weight Management</Typography>
        
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          onPress={() => router.push('/(stack)/weight-logs')}
          style={styles.navButton}
        >
          📋 View All Weight Records
        </Button>
        
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          onPress={() => router.push('/(stack)/weight-settings')}
          style={styles.navButton}
        >
          ⚙️ Weight Settings
        </Button>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  statusContainer: {
    backgroundColor: `${theme.colors.success}1A`,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
  },
  chartCard: {
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    marginBottom: theme.spacing.md,
    color: theme.colors.text,
  },
  chart: {
    height: 120,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.sm,
  },
  chartPlaceholder: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.borderRadius.md,
  },
  statsCard: {
    marginBottom: theme.spacing.md,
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
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.borderRadius.md,
  },
  inputCard: {
    marginBottom: theme.spacing.md,
  },
  inputSection: {
    alignItems: 'stretch',
  },
  inputLabel: {
    marginBottom: theme.spacing.sm,
    color: theme.colors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  weightInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.lg,
    color: theme.colors.text,
    textAlign: 'center',
    backgroundColor: theme.colors.card,
  },
  unitLabel: {
    marginLeft: theme.spacing.sm,
    color: theme.colors.textSecondary,
  },
  inputButtons: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  clearButton: {
    flex: 1,
  },
  saveButton: {
    flex: 2,
  },
  navigationCard: {
    marginBottom: theme.spacing.lg,
  },
  navButton: {
    marginBottom: theme.spacing.sm,
  },
});