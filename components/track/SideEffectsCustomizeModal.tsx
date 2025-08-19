import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Switch,
  Pressable,
} from 'react-native';
import { theme } from '../../constants/theme';
import { Card, Button, Typography } from '../ui';
import { useStore } from '../../stores/useStore';
import { X, Plus } from 'lucide-react-native';

interface SideEffectsCustomizeModalProps {
  visible: boolean;
  onClose: () => void;
  selectedSymptoms: string[];
  onSymptomsChange: (symptoms: string[]) => void;
}

// 完整的GLP-1相关副作用列表（基于用户截图）
const DEFAULT_SYMPTOMS = [
  'Nausea',
  'Fatigue', 
  'Hair Loss',
  'Muscle Loss',
  'Injection Anxiety',
  'Loose Skin',
  'Constipation',
  'Bloating',
  'Sulfur Burps',
  'Heartburn',
  'Food Noise',
  'Suppressed Appetite',
  'Migraine',
  'Diarrhea',
  'Injection Site Reaction',
  'Mood Swings',
  'Metallic Taste',
  'Stomach Pain',
  'Headache',
  'Dizziness',
  'Vomiting',
  'Acid Reflux',
  'Sleep Issues',
  'Low Blood Sugar',
  'Dehydration',
];

export function SideEffectsCustomizeModal({
  visible,
  onClose,
  selectedSymptoms,
  onSymptomsChange,
}: SideEffectsCustomizeModalProps) {
  const { addCustomSymptom, removeCustomSymptom, getCustomSymptoms, updateUser, user } = useStore();
  
  const [newSymptom, setNewSymptom] = useState('');
  const [activeSymptoms, setActiveSymptoms] = useState<string[]>([]);
  const [customSymptoms, setCustomSymptoms] = useState<string[]>([]);

  // 🔧 修复：正确的初始化状态逻辑
  useEffect(() => {
    if (visible) {
      // 读取用户已保存的偏好设置
      const savedPreferences = user?.customizedSideEffects;
      
      if (savedPreferences && savedPreferences.length > 0) {
        // 用户有保存的设置，加载它们
        console.log('Loading saved preferences:', savedPreferences);
        setActiveSymptoms([...savedPreferences]);
      } else {
        // 首次使用，用默认症状初始化
        const defaultSymptoms = ['Nausea', 'Headache', 'Fatigue', 'Constipation', 'Dizziness'];
        console.log('First time use, initializing with defaults:', defaultSymptoms);
        setActiveSymptoms([...defaultSymptoms]);
      }
      
      // 加载自定义症状
      setCustomSymptoms(getCustomSymptoms());
    }
  }, [visible]); // 🔧 只依赖visible，避免无限循环

  // 获取所有可用症状（默认 + 自定义）
  const allSymptoms = [...DEFAULT_SYMPTOMS, ...customSymptoms];

  // 🔧 切换症状选择状态 - 添加调试日志
  const toggleSymptom = (symptom: string) => {
    setActiveSymptoms(prev => {
      const newSymptoms = prev.includes(symptom) 
        ? prev.filter(s => s !== symptom)
        : [...prev, symptom];
      
      console.log(`Toggle ${symptom}:`, {
        previous: prev,
        new: newSymptoms,
        action: prev.includes(symptom) ? 'removed' : 'added'
      });
      
      return newSymptoms;
    });
  };

  // 添加自定义症状
  const handleAddCustomSymptom = async () => {
    const trimmed = newSymptom.trim();
    if (!trimmed) {
      Alert.alert('Invalid Input', 'Please enter a symptom name');
      return;
    }

    if (allSymptoms.includes(trimmed)) {
      Alert.alert('Duplicate Symptom', 'This symptom already exists');
      return;
    }

    try {
      await addCustomSymptom(trimmed);
      setCustomSymptoms(prev => [...prev, trimmed]);
      setNewSymptom('');
      Alert.alert('Success', 'Custom symptom added successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to add custom symptom');
    }
  };

  // 删除自定义症状
  const handleRemoveCustomSymptom = async (symptom: string) => {
    Alert.alert(
      'Remove Custom Symptom',
      `Are you sure you want to remove "${symptom}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeCustomSymptom(symptom);
              setCustomSymptoms(prev => prev.filter(s => s !== symptom));
              setActiveSymptoms(prev => prev.filter(s => s !== symptom));
            } catch (error) {
              Alert.alert('Error', 'Failed to remove custom symptom');
            }
          }
        }
      ]
    );
  };

  // 🔧 保存并关闭 - 添加详细日志验证
  const handleSave = async () => {
    try {
      console.log('Saving side effects preferences:', {
        activeSymptoms,
        previousPreferences: user?.customizedSideEffects,
        totalSelected: activeSymptoms.length
      });
      
      // 关键修复：保存到用户偏好设置
      await updateUser({ customizedSideEffects: activeSymptoms });
      onSymptomsChange(activeSymptoms); // 临时回调，保持向后兼容
      onClose();
      
      Alert.alert('Success', 
        `Side effects preferences saved successfully!\nSelected: ${activeSymptoms.length} symptoms`
      );
    } catch (error) {
      console.error('Save failed:', error);
      Alert.alert('Error', 'Failed to save preferences');
    }
  };

  // 取消
  const handleCancel = () => {
    setActiveSymptoms([...selectedSymptoms]); // 恢复原状态
    setNewSymptom('');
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
            <Typography variant="h2">Customize</Typography>
            <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
              <X size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
            {/* 添加自定义副作用 */}
            <Card style={styles.addCustomSection}>
              <View style={styles.addCustomRow}>
                <TextInput
                  style={styles.addCustomInput}
                  value={newSymptom}
                  onChangeText={setNewSymptom}
                  placeholder="Add custom side effect"
                  placeholderTextColor={theme.colors.textSecondary}
                  returnKeyType="done"
                  onSubmitEditing={handleAddCustomSymptom}
                />
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={handleAddCustomSymptom}
                  disabled={!newSymptom.trim()}
                >
                  <Typography 
                    variant="body" 
                    style={[
                      styles.addButtonText,
                      !newSymptom.trim() && { color: theme.colors.textSecondary }
                    ]}
                  >
                    Add
                  </Typography>
                </TouchableOpacity>
              </View>
            </Card>

            {/* 症状列表 */}
            <View style={styles.symptomsList}>
              {/* 默认症状 */}
              {DEFAULT_SYMPTOMS.map((symptom) => (
                <View key={symptom} style={styles.symptomItem}>
                  <Typography variant="body" style={styles.symptomLabel}>
                    {symptom}
                  </Typography>
                  <Switch
                    value={activeSymptoms.includes(symptom)}
                    onValueChange={() => toggleSymptom(symptom)}
                    trackColor={{
                      false: theme.colors.border,
                      true: theme.colors.success + '80'
                    }}
                    thumbColor={
                      activeSymptoms.includes(symptom) 
                        ? theme.colors.success 
                        : theme.colors.card
                    }
                  />
                </View>
              ))}

              {/* 自定义症状 */}
              {customSymptoms.map((symptom) => (
                <View key={symptom} style={styles.symptomItem}>
                  <Pressable
                    style={styles.customSymptomLabel}
                    onLongPress={() => handleRemoveCustomSymptom(symptom)}
                    delayLongPress={500}
                  >
                    <Typography variant="body" style={styles.symptomLabel}>
                      {symptom}
                    </Typography>
                    <Typography variant="caption" color="secondary" style={styles.customIndicator}>
                      Custom - Long press to remove
                    </Typography>
                  </Pressable>
                  <Switch
                    value={activeSymptoms.includes(symptom)}
                    onValueChange={() => toggleSymptom(symptom)}
                    trackColor={{
                      false: theme.colors.border,
                      true: theme.colors.success + '80'
                    }}
                    thumbColor={
                      activeSymptoms.includes(symptom) 
                        ? theme.colors.success 
                        : theme.colors.card
                    }
                  />
                </View>
              ))}
            </View>

            {/* 自定义症状说明 */}
            {customSymptoms.length > 0 && (
              <View style={styles.helpText}>
                <Typography variant="caption" color="secondary">
                  Long press custom symptoms to remove them
                </Typography>
              </View>
            )}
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
              style={styles.footerButton}
            >
              Save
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
    height: '90%', // 🔧 修复：使用height而不是maxHeight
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
  closeButton: {
    padding: theme.spacing.xs,
  },
  scrollContent: {
    flex: 1,
  },
  
  // 添加自定义症状
  addCustomSection: {
    margin: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  addCustomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  addCustomInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
  },
  addButton: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  addButtonText: {
    fontWeight: '600',
    color: theme.colors.primary,
  },
  
  // 症状列表
  symptomsList: {
    paddingHorizontal: theme.spacing.lg,
  },
  symptomItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  symptomLabel: {
    flex: 1,
  },
  customSymptomLabel: {
    flex: 1,
  },
  customIndicator: {
    marginTop: theme.spacing.xs,
    fontStyle: 'italic',
  },
  
  // 帮助文本
  helpText: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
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