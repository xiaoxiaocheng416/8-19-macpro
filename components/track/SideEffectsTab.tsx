import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  LayoutAnimation,
} from 'react-native';
import { theme } from '../../constants/theme';
import { Card, Button, Typography } from '../ui';
import { useStore, DailyMoodAndSideEffects } from '../../stores/useStore';
import { Heart, Activity, History, ChevronDown, ChevronUp } from 'lucide-react-native';
import { format, isToday } from 'date-fns';
import { router } from 'expo-router';
import { SideEffectsCustomizeModal } from './SideEffectsCustomizeModal';

interface SideEffectsTabProps {
  selectedDate: Date;
}

// 心情选项配置
const MOOD_OPTIONS: Array<{
  mood: DailyMoodAndSideEffects['mood'];
  emoji: DailyMoodAndSideEffects['emoji'];
  label: string;
  color: string;
}> = [
  { mood: 'excellent', emoji: '😄', label: 'Excellent', color: theme.colors.success },
  { mood: 'good', emoji: '🙂', label: 'Good', color: theme.colors.info },
  { mood: 'okay', emoji: '😐', label: 'Okay', color: theme.colors.warning },
  { mood: 'poor', emoji: '😞', label: 'Poor', color: theme.colors.danger },
  { mood: 'terrible', emoji: '😭', label: 'Terrible', color: theme.colors.danger },
];

// 默认症状选项（首次使用时的后备方案）
const DEFAULT_SYMPTOMS = [
  { value: 'Nausea', label: 'Nausea', icon: '🤢' },
  { value: 'Headache', label: 'Headache', icon: '🤕' },
  { value: 'Fatigue', label: 'Fatigue', icon: '😴' },
  { value: 'Constipation', label: 'Constipation', icon: '💊' },
  { value: 'Dizziness', label: 'Dizziness', icon: '💫' },
];

// 症状图标映射
const SYMPTOM_ICONS: Record<string, string> = {
  'Nausea': '🤢',
  'Headache': '🤕', 
  'Fatigue': '😴',
  'Constipation': '💊',
  'Dizziness': '💫',
  'Hair Loss': '💇',
  'Muscle Loss': '💪',
  'Injection Anxiety': '💉',
  'Loose Skin': '🫸',
  'Bloating': '🫄',
  'Sulfur Burps': '💨',
  'Heartburn': '🔥',
  'Food Noise': '🍔',
  'Suppressed Appetite': '🚫',
  'Migraine': '🧠',
  'Diarrhea': '💩',
  'Injection Site Reaction': '🩹',
  'Mood Swings': '🎭',
  'Metallic Taste': '🪙',
  'Stomach Pain': '🫃',
  'Vomiting': '🤮',
  'Acid Reflux': '🔥',
  'Sleep Issues': '😴',
  'Low Blood Sugar': '📉',
  'Dehydration': '💧',
};

// 严重程度选项
const SEVERITY_OPTIONS: Array<{
  value: NonNullable<DailyMoodAndSideEffects['severity']>;
  label: string;
  color: string;
}> = [
  { value: 'mild', label: 'Mild', color: theme.colors.success },
  { value: 'moderate', label: 'Moderate', color: theme.colors.warning },
  { value: 'severe', label: 'Severe', color: theme.colors.danger },
];

export function SideEffectsTab({ selectedDate }: SideEffectsTabProps) {
  // 状态管理
  const [selectedMood, setSelectedMood] = useState<DailyMoodAndSideEffects['mood'] | null>(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [selectedSeverity, setSeverity] = useState<DailyMoodAndSideEffects['severity']>(null);
  const [notes, setNotes] = useState('');
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [isSideEffectsExpanded, setIsSideEffectsExpanded] = useState(false); // 副作用卡片折叠状态

  // Store数据
  const { 
    addMoodAndSideEffect,
    getMoodAndSideEffectForDate,
    dailyMoodAndSideEffects,
    user,
  } = useStore();

  // 获取当前日期的记录
  const existingRecord = getMoodAndSideEffectForDate(selectedDate);

  // 🔧 核心修复：动态获取要显示的症状列表 - 添加调试日志
  const getDisplayedSymptoms = () => {
    const userCustomized = user?.customizedSideEffects || [];
    console.log('SideEffectsTab - user customized symptoms:', userCustomized);
    
    // 如果用户有自定义症状，使用自定义的；否则使用默认的
    if (userCustomized.length > 0) {
      const symptoms = userCustomized.map(symptom => ({
        value: symptom,
        label: symptom,
        icon: SYMPTOM_ICONS[symptom] || '🔸' // 后备图标
      }));
      console.log('Using custom symptoms:', symptoms);
      return symptoms;
    }
    // 首次使用，显示默认症状
    console.log('Using default symptoms:', DEFAULT_SYMPTOMS);
    return DEFAULT_SYMPTOMS;
  };

  const displayedSymptoms = getDisplayedSymptoms();

  // 初始化表单数据
  useEffect(() => {
    if (existingRecord) {
      setSelectedMood(existingRecord.mood);
      setSelectedSymptoms(existingRecord.symptoms || []); // 确保不是undefined
      setSeverity(existingRecord.severity);
      setNotes(existingRecord.notes || '');
    } else {
      // 重置表单 - 明确清空所有状态
      setSelectedMood(null);
      setSelectedSymptoms([]); // 明确设置为空数组
      setSeverity(null);
      setNotes('');
    }
  }, [existingRecord, selectedDate]);

  // 处理心情选择
  const handleMoodSelect = (mood: DailyMoodAndSideEffects['mood']) => {
    setSelectedMood(mood);
  };

  // 处理症状选择
  const handleSymptomToggle = (symptom: string) => {
    setSelectedSymptoms(prev => {
      if (prev.includes(symptom)) {
        return prev.filter(s => s !== symptom);
      } else {
        return [...prev, symptom];
      }
    });
  };

  // 验证表单
  const isValidForm = () => {
    return selectedMood !== null;
  };

  // 处理折叠/展开
  const handleToggleExpansion = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsSideEffectsExpanded(!isSideEffectsExpanded);
  };

  // 保存记录
  const handleSave = async () => {
    if (!isValidForm()) {
      Alert.alert('Required Field', 'Please select your mood');
      return;
    }

    try {
      await addMoodAndSideEffect(
        selectedMood!,
        selectedSymptoms,
        selectedSymptoms.length > 0 ? selectedSeverity : null,
        notes || undefined,
        selectedDate
      );
      
      Alert.alert('Success', 'Mood and side effects saved successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to save record');
    }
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
            <View style={styles.currentMood}>
              <Typography variant="h1" style={{ fontSize: theme.fontSize['2xl'] }}>
                {existingRecord.emoji}
              </Typography>
              <Typography variant="caption" color="secondary">
                {MOOD_OPTIONS.find(m => m.mood === existingRecord.mood)?.label}
              </Typography>
            </View>
          )}
        </View>
      </Card>

      {/* 心情选择 */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <Heart size={20} color={theme.colors.primary} />
          <Typography variant="h3">How are you feeling?</Typography>
        </View>
        
        <View style={styles.moodGrid}>
          {MOOD_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.mood}
              style={[
                styles.moodOption,
                selectedMood === option.mood && {
                  backgroundColor: option.color + '20',
                  borderColor: option.color,
                }
              ]}
              onPress={() => handleMoodSelect(option.mood)}
            >
              <Typography variant="h2" style={{ fontSize: theme.fontSize['2xl'] }}>
                {option.emoji}
              </Typography>
              <Typography 
                variant="caption" 
                style={[
                  styles.moodLabel,
                  selectedMood === option.mood && { color: option.color }
                ]}
              >
                {option.label}
              </Typography>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {/* 症状选择 - 可折叠卡片 */}
      <Card style={styles.section}>
        {/* 折叠卡片头部 - 可点击展开/收起 */}
        <TouchableOpacity 
          style={styles.collapsibleHeader}
          onPress={handleToggleExpansion}
          activeOpacity={0.7}
        >
          <View style={styles.sectionHeader}>
            <Activity size={20} color={theme.colors.primary} />
            <Typography variant="h3">Any side effects?</Typography>
          </View>
          <View style={styles.expandButton}>
            {isSideEffectsExpanded ? (
              <ChevronUp size={20} color={theme.colors.textSecondary} />
            ) : (
              <ChevronDown size={20} color={theme.colors.textSecondary} />
            )}
          </View>
        </TouchableOpacity>

        {/* 折叠状态下的提示文字 */}
        {!isSideEffectsExpanded && (
          <View style={styles.collapsedHint}>
            <Typography variant="caption" color="secondary">
              Tap to expand
            </Typography>
          </View>
        )}

        {/* 展开状态下的内容 */}
        {isSideEffectsExpanded && (
          <View style={styles.expandedContent}>
            {/* 🔧 动态症状选择网格 - 根据用户自定义显示 */}
            <View style={styles.symptomsGrid}>
              {displayedSymptoms.map((symptom) => (
                <TouchableOpacity
                  key={symptom.value}
                  style={[
                    styles.symptomOption,
                    selectedSymptoms.includes(symptom.label) && styles.symptomSelected
                  ]}
                  onPress={() => handleSymptomToggle(symptom.label)}
                >
                  <Typography variant="body" style={styles.symptomIcon}>
                    {symptom.icon}
                  </Typography>
                  <Typography 
                    variant="caption" 
                    style={[
                      styles.symptomLabel,
                      selectedSymptoms.includes(symptom.label) && styles.symptomLabelSelected
                    ]}
                  >
                    {symptom.label}
                  </Typography>
                </TouchableOpacity>
              ))}
            </View>

            {/* 🔧 独立的Customize按钮区域 */}
            <View style={styles.customizeSection}>
              <TouchableOpacity
                style={styles.customizeButton}
                onPress={() => setShowCustomizeModal(true)}
              >
                <Typography variant="body" style={styles.customizeIcon}>
                  ⚙️
                </Typography>
                <Typography variant="body" style={styles.customizeLabel}>
                  Customize Side Effects
                </Typography>
              </TouchableOpacity>
            </View>

            {/* 严重程度选择 - 只在有症状时显示 */}
            {selectedSymptoms.length > 0 && (
              <View style={styles.severitySection}>
                <Typography variant="body" style={styles.severityTitle}>
                  Severity Level
                </Typography>
                <View style={styles.severityOptions}>
                  {SEVERITY_OPTIONS.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.severityOption,
                        selectedSeverity === option.value && {
                          backgroundColor: option.color + '20',
                          borderColor: option.color,
                        }
                      ]}
                      onPress={() => setSeverity(option.value)}
                    >
                      <Typography 
                        variant="caption"
                        style={[
                          styles.severityLabel,
                          selectedSeverity === option.value && { color: option.color }
                        ]}
                      >
                        {option.label}
                      </Typography>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}
      </Card>

      {/* 🔧 优化：保存按钮紧跟在副作用选择后 */}
      <View style={styles.saveSection}>
        <Button
          variant="primary"
          size="lg"
          onPress={handleSave}
          disabled={!isValidForm()}
          fullWidth
        >
          Save Record
        </Button>
      </View>

      {/* 🔧 优化：查看历史记录移到最后，作为辅助功能 */}
      <Card style={styles.section}>
        <TouchableOpacity 
          style={styles.viewHistoryButton}
          onPress={() => router.push('/mood-effects-history')}
        >
          <View style={styles.sectionHeader}>
            <History size={20} color={theme.colors.primary} />
            <Typography variant="h3">View All Mood & Effects</Typography>
          </View>
          <Typography variant="caption" color="secondary">
            {dailyMoodAndSideEffects.length} record{dailyMoodAndSideEffects.length !== 1 ? 's' : ''}
          </Typography>
        </TouchableOpacity>
      </Card>

      {/* Customize Modal */}
      <SideEffectsCustomizeModal
        visible={showCustomizeModal}
        onClose={() => setShowCustomizeModal(false)}
        selectedSymptoms={selectedSymptoms}
        onSymptomsChange={(symptoms) => {
          setSelectedSymptoms(symptoms);
          // 如果没有选择症状，清除严重程度
          if (symptoms.length === 0) {
            setSeverity(null);
          }
        }}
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
  currentMood: {
    alignItems: 'center',
    gap: theme.spacing.xs,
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
  optional: {
    marginLeft: 'auto',
  },
  
  // 可折叠卡片样式
  collapsibleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.xs,
  },
  expandButton: {
    padding: theme.spacing.xs,
  },
  collapsedHint: {
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: theme.spacing.sm,
  },
  expandedContent: {
    marginTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.lg,
  },
  
  // 心情选择网格
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    justifyContent: 'space-between',
  },
  moodOption: {
    width: '18%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  moodLabel: {
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  
  // 🔧 重新设计：动态症状网格
  symptomsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  symptomOption: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  symptomSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary + '10',
  },
  symptomIcon: {
    marginRight: theme.spacing.sm,
  },
  symptomLabel: {
    flex: 1,
  },
  symptomLabelSelected: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  
  // 🔧 独立的Customize按钮区域
  customizeSection: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  customizeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.info,
    backgroundColor: theme.colors.info + '10',
  },
  customizeIcon: {
    marginRight: theme.spacing.sm,
    fontSize: theme.fontSize.lg,
  },
  customizeLabel: {
    color: theme.colors.info,
    fontWeight: '600',
  },
  
  
  // 选中症状显示
  selectedSymptomsSection: {
    marginBottom: theme.spacing.lg,
  },
  selectedTitle: {
    marginBottom: theme.spacing.sm,
  },
  selectedSymptomsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  selectedSymptomTag: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.primary + '20',
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.primary + '40',
  },
  selectedSymptomText: {
    color: theme.colors.primary,
    fontWeight: '500',
  },
  
  // 严重程度选择
  severitySection: {
    marginTop: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  severityTitle: {
    marginBottom: theme.spacing.md,
    fontWeight: '500',
  },
  severityOptions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  severityOption: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: 'center',
  },
  severityLabel: {
    fontWeight: '500',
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