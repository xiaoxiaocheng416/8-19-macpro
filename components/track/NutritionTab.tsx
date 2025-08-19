import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { theme } from '../../constants/theme';
import { Card, Button, Typography } from '../ui';
import { useStore, NutritionRecord } from '../../stores/useStore';
import { Utensils, Droplets, Target, History, Settings } from 'lucide-react-native';
import { format, isToday } from 'date-fns';
import { router } from 'expo-router';
import { NutritionGoalsModal } from './NutritionGoalsModal';

interface NutritionTabProps {
  selectedDate: Date;
}

// 营养素配置
const NUTRITION_CONFIGS = [
  {
    key: 'protein' as keyof NutritionRecord,
    label: 'Protein',
    unit: 'g',
    color: theme.colors.primary,
    icon: '🥩',
    goalKey: 'dailyProtein' as const,
  },
  {
    key: 'carbs' as keyof NutritionRecord,
    label: 'Carbs',
    unit: 'g',
    color: theme.colors.warning,
    icon: '🍞',
    goalKey: 'dailyCarbs' as const,
  },
  {
    key: 'fat' as keyof NutritionRecord,
    label: 'Fat',
    unit: 'g',
    color: theme.colors.info,
    icon: '🥑',
    goalKey: 'dailyFat' as const,
  },
  {
    key: 'calories' as keyof NutritionRecord,
    label: 'Calories',
    unit: 'cal',
    color: theme.colors.danger,
    icon: '🔥',
    goalKey: 'dailyCalories' as const,
  },
];

export function NutritionTab({ selectedDate }: NutritionTabProps) {
  // Store数据
  const { 
    addNutritionRecord,
    getNutritionForDate,
    nutritionRecords,
    user,
    updateUser,
  } = useStore();

  // 获取当前日期的记录
  const existingRecord = getNutritionForDate(selectedDate);
  
  // 表单状态
  const [formData, setFormData] = useState({
    protein: '',
    carbs: '',
    fat: '',
    calories: '',
    water: '',
    notes: '',
  });

  // Modal状态
  const [showGoalsModal, setShowGoalsModal] = useState(false);

  // 初始化表单数据
  useEffect(() => {
    if (existingRecord) {
      setFormData({
        protein: existingRecord.protein.toString(),
        carbs: existingRecord.carbs.toString(),
        fat: existingRecord.fat.toString(),
        calories: existingRecord.calories.toString(),
        water: existingRecord.water.toString(),
        notes: existingRecord.notes || '',
      });
    } else {
      // 重置表单
      setFormData({
        protein: '',
        carbs: '',
        fat: '',
        calories: '',
        water: '',
        notes: '',
      });
    }
  }, [existingRecord, selectedDate]);

  // 更新表单字段
  const updateFormField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // 验证表单
  const isValidForm = () => {
    return formData.protein || formData.carbs || formData.fat || formData.calories || formData.water;
  };

  // 保存记录
  const handleSave = async () => {
    if (!isValidForm()) {
      Alert.alert('No Data', 'Please enter at least one nutrition value');
      return;
    }

    try {
      await addNutritionRecord(
        parseFloat(formData.protein) || 0,
        parseFloat(formData.carbs) || 0,
        parseFloat(formData.fat) || 0,
        parseFloat(formData.calories) || 0,
        parseFloat(formData.water) || 0,
        formData.notes || undefined,
        selectedDate
      );
      
      Alert.alert('Success', 'Nutrition data saved successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to save nutrition data');
    }
  };

  // 获取目标值
  const getGoalValue = (goalKey: keyof NonNullable<typeof user.nutritionGoals>) => {
    return user?.nutritionGoals?.[goalKey] || 0;
  };

  // 计算进度百分比
  const getProgress = (current: number, goal: number) => {
    if (goal === 0) return 0;
    return Math.min((current / goal) * 100, 100);
  };

  // 渲染营养素进度条
  const renderNutritionProgress = (config: typeof NUTRITION_CONFIGS[0]) => {
    const currentValue = parseFloat(formData[config.key] as string) || 0;
    const goalValue = getGoalValue(config.goalKey);
    const progress = getProgress(currentValue, goalValue);
    
    return (
      <View key={config.key} style={styles.nutritionItem}>
        <View style={styles.nutritionHeader}>
          <View style={styles.nutritionInfo}>
            <Typography variant="body" style={styles.nutritionIcon}>
              {config.icon}
            </Typography>
            <Typography variant="body" weight="semibold">
              {config.label}
            </Typography>
          </View>
          <Typography variant="caption" color="secondary">
            {currentValue}{config.unit} / {goalValue}{config.unit}
          </Typography>
        </View>
        
        <View style={styles.progressContainer}>
          <View style={[styles.progressBackground, { backgroundColor: config.color + '20' }]}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${progress}%`,
                  backgroundColor: config.color 
                }
              ]} 
            />
          </View>
          <Typography variant="caption" style={styles.progressText}>
            {Math.round(progress)}%
          </Typography>
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 当前状态卡片 */}
      <Card style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <View style={styles.statusInfo}>
            <Typography variant="h3">
              {format(selectedDate, 'MMMM d')}
            </Typography>
            <Typography variant="caption" color="secondary">
              {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEEE')}
            </Typography>
          </View>
          {existingRecord && (
            <View style={styles.recordExists}>
              <Typography variant="body" style={styles.recordIcon}>
                ✅
              </Typography>
              <Typography variant="caption" color="secondary">
                Logged
              </Typography>
            </View>
          )}
        </View>
      </Card>

      {/* 营养素进度总览 */}
      {user?.nutritionGoals && (
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <Target size={20} color={theme.colors.primary} />
            <Typography variant="h3">Today's Progress</Typography>
          </View>
          
          <View style={styles.nutritionGrid}>
            {NUTRITION_CONFIGS.map(renderNutritionProgress)}
          </View>
        </Card>
      )}

      {/* 数据输入 */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <Utensils size={20} color={theme.colors.primary} />
          <Typography variant="h3">Log Nutrition</Typography>
        </View>
        
        <View style={styles.inputGrid}>
          {NUTRITION_CONFIGS.map((config) => (
            <View key={config.key} style={styles.inputItem}>
              <Typography variant="body" style={styles.inputLabel}>
                {config.icon} {config.label} ({config.unit})
              </Typography>
              <TextInput
                style={styles.numberInput}
                value={formData[config.key] as string}
                onChangeText={(value) => updateFormField(config.key, value)}
                placeholder="0"
                placeholderTextColor={theme.colors.textSecondary}
                keyboardType="numeric"
                returnKeyType="done"
              />
            </View>
          ))}
          
          {/* 水分摄入 */}
          <View style={styles.inputItem}>
            <Typography variant="body" style={styles.inputLabel}>
              💧 Water (ml)
            </Typography>
            <TextInput
              style={styles.numberInput}
              value={formData.water}
              onChangeText={(value) => updateFormField('water', value)}
              placeholder="0"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="numeric"
              returnKeyType="done"
            />
          </View>
        </View>

        {/* 备注 */}
        <View style={styles.notesSection}>
          <Typography variant="body" style={styles.inputLabel}>
            Notes (optional)
          </Typography>
          <TextInput
            style={styles.notesInput}
            value={formData.notes}
            onChangeText={(value) => updateFormField('notes', value)}
            placeholder="Add notes about your nutrition..."
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>
      </Card>

      {/* 保存按钮 */}
      <View style={styles.saveSection}>
        <Button
          variant="primary"
          size="lg"
          onPress={handleSave}
          disabled={!isValidForm()}
          fullWidth
        >
          Save Nutrition Data
        </Button>
      </View>

      {/* 目标设置 */}
      {!user?.nutritionGoals && (
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <Settings size={20} color={theme.colors.info} />
            <Typography variant="h3">Set Your Goals</Typography>
          </View>
          <Typography variant="body" color="secondary" style={styles.setupText}>
            To track your progress, you need to set your daily nutrition goals first.
          </Typography>
          <Button
            variant="secondary"
            size="md"
            onPress={() => setShowGoalsModal(true)}
            style={styles.setupButton}
          >
            Set Nutrition Goals
          </Button>
        </Card>
      )}

      {/* 查看历史记录 */}
      <Card style={styles.section}>
        <TouchableOpacity 
          style={styles.viewHistoryButton}
          onPress={() => router.push('/nutrition-history')}
        >
          <View style={styles.sectionHeader}>
            <History size={20} color={theme.colors.primary} />
            <Typography variant="h3">View Nutrition History</Typography>
          </View>
          <Typography variant="caption" color="secondary">
            {nutritionRecords.length} record{nutritionRecords.length !== 1 ? 's' : ''}
          </Typography>
        </TouchableOpacity>
      </Card>

      {/* Nutrition Goals Modal */}
      <NutritionGoalsModal
        visible={showGoalsModal}
        onClose={() => setShowGoalsModal(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  
  // 状态卡片
  statusCard: {
    marginBottom: theme.spacing.lg,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusInfo: {
    flex: 1,
  },
  recordExists: {
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  recordIcon: {
    fontSize: theme.fontSize.lg,
  },
  
  // 通用section样式
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  
  // 营养素进度网格
  nutritionGrid: {
    gap: theme.spacing.md,
  },
  nutritionItem: {
    marginBottom: theme.spacing.sm,
  },
  nutritionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  nutritionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  nutritionIcon: {
    fontSize: theme.fontSize.lg,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  progressBackground: {
    flex: 1,
    height: 8,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: theme.borderRadius.sm,
  },
  progressText: {
    minWidth: 35,
    textAlign: 'right',
  },
  
  // 输入网格
  inputGrid: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  inputItem: {
    marginBottom: theme.spacing.sm,
  },
  inputLabel: {
    marginBottom: theme.spacing.sm,
    fontWeight: '500',
  },
  numberInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    backgroundColor: theme.colors.card,
  },
  
  // 备注区域
  notesSection: {
    marginTop: theme.spacing.md,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    backgroundColor: theme.colors.card,
    minHeight: 80,
  },
  
  // 目标设置
  setupText: {
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  setupButton: {
    alignSelf: 'center',
  },
  
  // 查看历史记录
  viewHistoryButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  
  // 保存按钮
  saveSection: {
    paddingVertical: theme.spacing.xl,
  },
});