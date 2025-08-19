import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { theme } from '../../constants/theme';
import { Card, Button, Typography } from '../ui';
import { useStore } from '../../stores/useStore';
import { X, Target } from 'lucide-react-native';

interface NutritionGoalsModalProps {
  visible: boolean;
  onClose: () => void;
}

// 目标配置
const GOAL_CONFIGS = [
  {
    key: 'dailyProtein' as const,
    label: 'Daily Protein Goal',
    unit: 'g',
    icon: '🥩',
    placeholder: '120',
    description: 'Recommended: 0.8-1.2g per kg body weight',
  },
  {
    key: 'dailyCarbs' as const,
    label: 'Daily Carbs Goal',
    unit: 'g',
    icon: '🍞',
    placeholder: '150',
    description: 'Recommended: 45-65% of total calories',
  },
  {
    key: 'dailyFat' as const,
    label: 'Daily Fat Goal',
    unit: 'g',
    icon: '🥑',
    placeholder: '70',
    description: 'Recommended: 20-35% of total calories',
  },
  {
    key: 'dailyCalories' as const,
    label: 'Daily Calories Goal',
    unit: 'cal',
    icon: '🔥',
    placeholder: '2000',
    description: 'Based on your activity level and goals',
  },
  {
    key: 'dailyWater' as const,
    label: 'Daily Water Goal',
    unit: 'ml',
    icon: '💧',
    placeholder: '2500',
    description: 'Recommended: 8-10 glasses (2-2.5L)',
  },
];

export function NutritionGoalsModal({ visible, onClose }: NutritionGoalsModalProps) {
  const { user, updateUser } = useStore();
  
  // 表单状态
  const [goals, setGoals] = useState({
    dailyProtein: '',
    dailyCarbs: '',
    dailyFat: '',
    dailyCalories: '',
    dailyWater: '',
  });

  // 初始化表单数据
  useEffect(() => {
    if (visible) {
      const existingGoals = user?.nutritionGoals;
      if (existingGoals) {
        setGoals({
          dailyProtein: existingGoals.dailyProtein.toString(),
          dailyCarbs: existingGoals.dailyCarbs.toString(),
          dailyFat: existingGoals.dailyFat.toString(),
          dailyCalories: existingGoals.dailyCalories.toString(),
          dailyWater: existingGoals.dailyWater.toString(),
        });
      } else {
        // 使用默认值
        setGoals({
          dailyProtein: '120',
          dailyCarbs: '150',
          dailyFat: '70',
          dailyCalories: '2000',
          dailyWater: '2500',
        });
      }
    }
  }, [visible, user?.nutritionGoals]);

  // 更新目标字段
  const updateGoalField = (field: keyof typeof goals, value: string) => {
    setGoals(prev => ({ ...prev, [field]: value }));
  };

  // 验证表单
  const isValidForm = () => {
    return Object.values(goals).every(value => {
      const num = parseFloat(value);
      return !isNaN(num) && num > 0;
    });
  };

  // 保存目标
  const handleSave = async () => {
    if (!isValidForm()) {
      Alert.alert('Invalid Input', 'Please enter valid numbers for all goals');
      return;
    }

    try {
      const nutritionGoals = {
        dailyProtein: parseFloat(goals.dailyProtein),
        dailyCarbs: parseFloat(goals.dailyCarbs),
        dailyFat: parseFloat(goals.dailyFat),
        dailyCalories: parseFloat(goals.dailyCalories),
        dailyWater: parseFloat(goals.dailyWater),
      };

      await updateUser({ nutritionGoals });
      onClose();
      Alert.alert('Success', 'Nutrition goals saved successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save nutrition goals');
    }
  };

  // 取消
  const handleCancel = () => {
    onClose();
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={handleCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleContainer}>
              <Target size={24} color={theme.colors.primary} />
              <Typography variant="h2">Set Nutrition Goals</Typography>
            </View>
            <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
              <X size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
            {/* 说明文字 */}
            <View style={styles.descriptionSection}>
              <Typography variant="body" color="secondary" style={styles.descriptionText}>
                Set your daily nutrition goals to track your progress. These goals will be used to calculate your daily intake percentages.
              </Typography>
            </View>

            {/* 目标输入列表 */}
            <View style={styles.goalsList}>
              {GOAL_CONFIGS.map((config) => (
                <Card key={config.key} style={styles.goalItem}>
                  <View style={styles.goalHeader}>
                    <View style={styles.goalInfo}>
                      <Typography variant="body" style={styles.goalIcon}>
                        {config.icon}
                      </Typography>
                      <View style={styles.goalTexts}>
                        <Typography variant="body" weight="semibold">
                          {config.label}
                        </Typography>
                        <Typography variant="caption" color="secondary">
                          {config.description}
                        </Typography>
                      </View>
                    </View>
                  </View>
                  
                  <View style={styles.goalInputContainer}>
                    <TextInput
                      style={styles.goalInput}
                      value={goals[config.key]}
                      onChangeText={(value) => updateGoalField(config.key, value)}
                      placeholder={config.placeholder}
                      placeholderTextColor={theme.colors.textSecondary}
                      keyboardType="numeric"
                      returnKeyType="next"
                    />
                    <Typography variant="body" style={styles.goalUnit}>
                      {config.unit}
                    </Typography>
                  </View>
                </Card>
              ))}
            </View>

            {/* 提示信息 */}
            <View style={styles.tipSection}>
              <Typography variant="caption" color="secondary" style={styles.tipText}>
                💡 Tip: You can adjust these goals anytime from the Profile settings.
              </Typography>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <Button
              variant="secondary"
              size="lg"
              onPress={handleCancel}
              style={styles.footerButton}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="lg"
              onPress={handleSave}
              disabled={!isValidForm()}
              style={styles.footerButton}
            >
              Save Goals
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    height: '90%',
    paddingBottom: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  closeButton: {
    padding: theme.spacing.xs,
  },
  scrollContent: {
    flex: 1,
  },
  
  // 说明区域
  descriptionSection: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  descriptionText: {
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // 目标列表
  goalsList: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  goalItem: {
    padding: theme.spacing.md,
  },
  goalHeader: {
    marginBottom: theme.spacing.md,
  },
  goalInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  goalIcon: {
    fontSize: theme.fontSize.xl,
    marginTop: 2,
  },
  goalTexts: {
    flex: 1,
  },
  goalInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  goalInput: {
    flex: 1,
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.text,
    textAlign: 'right',
  },
  goalUnit: {
    marginLeft: theme.spacing.sm,
    color: theme.colors.textSecondary,
    fontWeight: '500',
    minWidth: 30,
  },
  
  // 提示区域
  tipSection: {
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  },
  tipText: {
    textAlign: 'center',
    fontStyle: 'italic',
  },
  
  // Footer
  footer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  footerButton: {
    flex: 1,
  },
});