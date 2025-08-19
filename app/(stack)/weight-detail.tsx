import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { theme } from '../../constants/theme';
import { useStore } from '../../stores/useStore';
import { format } from 'date-fns';
import { Button, Card, Typography } from '../../components/ui';

export default function WeightDetailScreen() {
  const { recordId } = useLocalSearchParams<{ recordId: string }>();
  const { weightRecords, updateWeightRecord, deleteWeightRecord } = useStore();
  
  // Find the record
  const record = weightRecords.find(r => r.id === recordId);
  
  // State
  const [weight, setWeight] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // Initialize with record data
  useEffect(() => {
    if (record) {
      setWeight(record.weight.toString());
      setSelectedDate(new Date(record.date));
    } else if (recordId) {
      // Invalid record ID
      Alert.alert('Error', 'Weight record not found', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    }
  }, [record, recordId]);
  
  // Handle number pad input
  const handleNumberPress = (num: string) => {
    if (num === '←') {
      setWeight(weight.slice(0, -1));
    } else if (num === '.') {
      if (!weight.includes('.')) {
        setWeight(weight + '.');
      }
    } else {
      // Limit to reasonable weight range
      const newWeight = weight + num;
      const weightValue = parseFloat(newWeight);
      if (weightValue <= 660 || newWeight.endsWith('.')) {
        setWeight(newWeight);
      }
    }
  };
  
  // Validate weight
  const isValidWeight = () => {
    const weightValue = parseFloat(weight);
    return !isNaN(weightValue) && weightValue >= 44 && weightValue <= 660;
  };
  
  // Handle save
  const handleSave = async () => {
    if (!isValidWeight()) {
      Alert.alert('Invalid Weight', 'Please enter a weight between 44 and 660 lbs');
      return;
    }
    
    if (record) {
      await updateWeightRecord(record.id, parseFloat(weight), selectedDate);
      router.back();
    }
  };
  
  // Handle delete
  const handleDelete = () => {
    Alert.alert(
      'Delete Weight Record',
      `Are you sure you want to delete ${parseFloat(weight).toFixed(1)} lbs?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            if (record) {
              await deleteWeightRecord(record.id);
              router.back();
            }
          }
        }
      ]
    );
  };
  
  
  if (!record) {
    return null;
  }
  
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
          <Typography variant="h3">Weight Detail</Typography>
        </View>
        <View style={styles.headerRightPlaceholder} />
      </View>
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Date Picker Section */}
        <Card style={styles.dateSection}>
          <Typography variant="h4" style={{ marginBottom: theme.spacing.md }}>Date & Time</Typography>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Typography variant="body">
              {format(selectedDate, 'EEEE, MMMM d, yyyy h:mm a')}
            </Typography>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={selectedDate}
              mode="datetime"
              display="spinner"
              maximumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) setSelectedDate(selectedDate);
              }}
            />
          )}
        </Card>
        
        {/* Weight Display */}
        <View style={styles.weightDisplay}>
          <Typography variant="body" style={styles.weightLabel}>current weight</Typography>
          <Typography variant="display" weight="bold" style={styles.weightValue}>
            {weight || '0'} lbs
          </Typography>
        </View>
        
        {/* Number Pad */}
        <View style={styles.numberPad}>
          {[
            ['7', '8', '9'],
            ['4', '5', '6'],
            ['1', '2', '3'],
            ['.', '0', '←']
          ].map((row, rowIndex) => (
            <View key={rowIndex} style={styles.numberRow}>
              {row.map((num) => (
                <TouchableOpacity
                  key={num}
                  style={styles.numberButton}
                  onPress={() => handleNumberPress(num)}
                >
                  <Text style={styles.numberText}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
        
        {/* Actions */}
        <View style={styles.actions}>
          <Button
            variant="primary"
            size="xl"
            onPress={handleSave}
            disabled={!isValidWeight()}
            fullWidth
          >
            Done
          </Button>
          
          <Button
            variant="ghost"
            size="lg"
            onPress={handleDelete}
            fullWidth
            style={{ color: theme.colors.danger }}
          >
            Delete
          </Button>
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
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    position: 'relative',
  },
  backButton: {
    padding: theme.spacing.xs,
    zIndex: 1,
  },
  headerTitleContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  headerRightPlaceholder: {
    width: theme.spacing.xl * 2.5, // 40px using theme
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.md, // 移到contentContainerStyle
    paddingBottom: theme.spacing.xl, // 确保底部有足够间距让Delete按钮可见
  },
  
  // Date Section
  dateSection: {
    marginBottom: theme.spacing.md, // xl→md 减小日期区域间距
  },
  dateButton: {
    alignItems: 'center',
  },
  dateValue: {
    marginVertical: theme.spacing.xs,
  },
  // Date picker styles - copied from InjectionModal
  dateButton: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  
  // Weight Display
  weightDisplay: {
    alignItems: 'center',
    marginBottom: theme.spacing.md, // xl→md 进一步减小间距
    paddingVertical: theme.spacing.sm, // md→sm 减小垂直内边距
  },
  weightLabel: {
    marginBottom: theme.spacing.sm, // 增加标签和数值间距
    color: theme.colors.textSecondary, // 确保标签颜色
  },
  weightValue: {
    marginTop: theme.spacing.xs,
    color: theme.colors.primary, // 主色突出数值
    textAlign: 'center',
  },
  
  // Number Pad
  numberPad: {
    marginBottom: theme.spacing.sm, // lg→sm 显著减小键盘下方间距
  },
  numberRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.xxs, // xs→xxs 进一步缩小行间距
  },
  numberButton: {
    width: theme.spacing.xl * 3, // 48px (缩小from 80px)
    height: theme.spacing.xl * 3, // 48px (缩小from 80px)
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.spacing.xl * 1.5, // 24px (按钮尺寸的一半)
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  numberText: {
    fontSize: theme.fontSize.xl, // 使用theme字体大小
    fontWeight: '500',
    color: theme.colors.text,
  },
  
  // Actions
  actions: {
    gap: theme.spacing.sm, // lg→sm 减小按钮间距
    paddingTop: 0, // 移除上方内边距
    paddingBottom: theme.spacing.sm, // 添加底部内边距确保Delete可见
  },
});