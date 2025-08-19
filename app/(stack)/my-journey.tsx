import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';

// 🔧 安全文本渲染助手函数
const safeNumber = (value: any, decimals: number = 1): string => {
  if (value === null || value === undefined) return '--';
  const num = Number(value);
  if (isNaN(num) || !isFinite(num)) return '--';
  return String(num.toFixed(decimals));
};
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Dimensions,
  Alert,
} from 'react-native';
import { ArrowLeft, Edit3 } from 'lucide-react-native';
import { router } from 'expo-router';
import { theme } from '../../constants/theme';
import { useStore } from '../../stores/useStore';
import { format, differenceInDays } from 'date-fns';
import Svg, { Path, Circle, Text as SvgText, Line } from 'react-native-svg';

// 🔧 Phase 1: 修复日期Bug - 统一本地日期处理，避免时区问题
const dateUtils = {
  // 格式化为本地YYYY-MM-DD，避免UTC时区问题
  formatLocalDate: (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
  
  // 从YYYY-MM-DD字符串创建本地日期对象
  parseLocalDate: (dateStr: string): Date => {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day); // 本地时区，不涉及UTC
  },
  
  // 比较两个日期是否为同一天（纯本地比较）
  isSameLocalDay: (date1: Date, date2: Date): boolean => {
    return dateUtils.formatLocalDate(date1) === dateUtils.formatLocalDate(date2);
  },
  
  // 解析照片日期字符串为本地Date对象
  parsePhotoDate: (dateStr: string): Date => {
    // 照片日期格式：2025-08-13T12:00:00.000Z
    const dateOnly = dateStr.split('T')[0]; // 取YYYY-MM-DD部分
    return dateUtils.parseLocalDate(dateOnly); // 转为本地日期
  },
  
  // 调试用：显示本地日期信息
  getDebugString: (date: Date): string => {
    return `${date.toDateString()} (Local: ${dateUtils.formatLocalDate(date)})`;
  }
};
import * as Haptics from 'expo-haptics';
import { Button, Card, Typography } from '../../components/ui';
import { withErrorBoundary } from '../../components/ErrorBoundary';
import { PhotoStorageService, Photo } from '../../services/PhotoStorageService';
import { PhotoCapture, PhotoViewer, PhotoEditor, PhotoTimeline } from '../../components/journey';

const { width: screenWidth } = Dimensions.get('window');
const PHOTO_SIZE = screenWidth - 40;
const MARKER_WIDTH = 80; // Width for each day marker
const CENTER_POSITION = screenWidth / 2;

function MyJourneyScreen() {
  // 🔧 P0: 简化状态管理 - 只保留必要的状态
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  
  // 🗑️ 移除不必要的状态，减少重渲染
  // - isLoading: 不影响核心功能
  // - imageQuality: 简化图片加载
  // - isSliding: 导致状态混乱
  
  const weightRecords = useStore((state) => state.weightRecords) || [];
  const user = useStore((state) => state.user);
  const selectedDate = useStore((state) => state.selectedDate);
  const setSelectedDate = useStore((state) => state.setSelectedDate);
  const selectDisplayWeightLbByDate = useStore((state) => state.selectDisplayWeightLbByDate);
  const getStartWeight = useStore((state) => state.getStartWeight);

  // Calculate journey day for selected date
  const journeyDay = user?.startDate 
    ? Math.max(1, differenceInDays(selectedDate, new Date(user.startDate)) + 1)
    : 1;

  // 🔧 Phase 1: 修复照片过滤 - 使用本地日期比较，确保准确性
  const photosForSelectedDate = useMemo(() => {
    const selectedDateKey = dateUtils.formatLocalDate(selectedDate);
    
    
    const filtered = photos.filter(photo => {
      const photoDate = dateUtils.parsePhotoDate(photo.date);
      const photoDateKey = dateUtils.formatLocalDate(photoDate);
      const isSame = dateUtils.isSameLocalDay(photoDate, selectedDate);
      
      
      
      return isSame;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return filtered;
  }, [photos, dateUtils.formatLocalDate(selectedDate)]); // 依赖稳定的字符串而非Date对象

  // 🔧 Phase 1: 修复时间轴照片过滤 - 使用本地日期比较
  const allPhotosUpToDate = useMemo(() => {
    const selectedDateKey = dateUtils.formatLocalDate(selectedDate);
    
    return photos.filter(photo => {
      const photoDate = dateUtils.parsePhotoDate(photo.date);
      const photoDateKey = dateUtils.formatLocalDate(photoDate);
      return photoDateKey <= selectedDateKey; // 字符串比较，更准确
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [photos, dateUtils.formatLocalDate(selectedDate)]);

  // 🔧 P0: 简化useEffect，减少触发频率
  useEffect(() => {
    
    // 重置到第一张照片，避免索引越界
    if (currentPhotoIndex >= photosForSelectedDate.length) {
      setCurrentPhotoIndex(0);
    }
  }, [photosForSelectedDate.length]); // 只依赖数量变化

  // Initialize directories on mount
  useEffect(() => {
    const init = async () => {
      await PhotoStorageService.initializeDirectories();
      const loadedPhotos = await PhotoStorageService.loadPhotos();
      setPhotos(loadedPhotos);
    };
    init();
  }, []);
  

  // 🔧 P0: 移除复杂的预加载逻辑，简化组件
  // Smart preloading logic removed to prevent state management issues


  
  // Open edit modal for current photo
  const openEditModal = () => {
    if (photos.length === 0) return;
    setShowEditModal(true);
  };
  
  // Update photo information
  const handleUpdatePhoto = async (weight: number, date: Date, notes?: string) => {
    try {
      const updatedPhotos = [...photos];
      updatedPhotos[currentPhotoIndex] = {
        ...updatedPhotos[currentPhotoIndex],
        weight: weight,
        date: date.toISOString(),
      };
      
      // Sort by date after update
      updatedPhotos.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      setPhotos(updatedPhotos);
      await PhotoStorageService.savePhotos(updatedPhotos);
      setShowEditModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to update photo information');
      console.error('Update photo error:', error);
    }
  };
  
  // Delete photo handler
  const handleDeletePhoto = async () => {
    try {
      const photoToDelete = photos[currentPhotoIndex];
      
      // Delete image files
      await PhotoStorageService.deletePhotoFiles(photoToDelete);
      
      // Remove from array
      const updatedPhotos = photos.filter((_, index) => index !== currentPhotoIndex);
      
      // Adjust current index if needed
      if (currentPhotoIndex >= updatedPhotos.length && updatedPhotos.length > 0) {
        setCurrentPhotoIndex(updatedPhotos.length - 1);
      } else if (updatedPhotos.length === 0) {
        setCurrentPhotoIndex(0);
      }
      
      setPhotos(updatedPhotos);
      await PhotoStorageService.savePhotos(updatedPhotos);
      setShowEditModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to delete photo');
      console.error('Delete photo error:', error);
    }
  };


  // 🔧 Phase 1: 修复拍照日期关联 - 确保使用本地日期
  const handlePhotoTaken = async (newPhoto: Photo) => {
    const selectedDateKey = dateUtils.formatLocalDate(selectedDate);
    
    
    // 关联到选择的日期，使用本地日期格式
    const photoWithCorrectDate = {
      ...newPhoto,
      date: selectedDateKey + 'T12:00:00.000Z' // 保持ISO格式但使用正确的本地日期
    };
    
    
    const updatedPhotos = [...photos, photoWithCorrectDate];
    setPhotos(updatedPhotos);
    setCurrentPhotoIndex(0); // 重置到第一张
    
    await PhotoStorageService.savePhotos(updatedPhotos);
  };



  // 🔧 P0: 简化日期标记处理
  const handleDayMarkerPress = (index: number) => {
    setCurrentPhotoIndex(index);
  };


  // Generate SVG path for weight curve using real weight records
  const generateWeightCurve = () => {
    if (weightRecords.length === 0) return '';
    
    const chartWidth = screenWidth - 70;
    const chartHeight = 50;
    
    // Get recent weight records (last 7 records)
    const recentRecords = [...weightRecords]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-7);
    
    if (recentRecords.length === 0) return '';
    
    const points = recentRecords.map((record, index) => {
      const x = (index / Math.max(recentRecords.length - 1, 1)) * chartWidth;
      
      // Get weight range
      const weights = recentRecords.map(r => r.weight);
      const minWeight = Math.min(...weights);
      const maxWeight = Math.max(...weights);
      const range = maxWeight - minWeight || 1;
      const y = chartHeight - ((record.weight - minWeight) / range) * chartHeight;
      
      return { x, y };
    });

    // Create smooth curve path
    if (points.length === 1) {
      return `M ${points[0].x} ${points[0].y}`;
    }

    let path = `M ${points[0].x} ${points[0].y}`;
    
    for (let i = 1; i < points.length; i++) {
      const cp1x = points[i - 1].x + (points[i].x - points[i - 1].x) / 3;
      const cp1y = points[i - 1].y;
      const cp2x = points[i].x - (points[i].x - points[i - 1].x) / 3;
      const cp2y = points[i].y;
      
      path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${points[i].x} ${points[i].y}`;
    }
    
    return path;
  };

  // Get current point position on curve
  const getCurrentPoint = () => {
    if (weightRecords.length === 0) return { x: 0, y: 25 };
    
    const chartWidth = screenWidth - 70;
    const chartHeight = 50;
    
    // Get recent weight records (last 7 records)
    const recentRecords = [...weightRecords]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-7);
    
    if (recentRecords.length === 0) return { x: 0, y: 25 };
    
    // Find the closest record to selected date
    const selectedWeight = selectDisplayWeightLbByDate(selectedDate);
    if (!selectedWeight) return { x: 0, y: 25 };
    
    // Get weight range
    const weights = recentRecords.map(r => r.weight);
    const minWeight = Math.min(...weights);
    const maxWeight = Math.max(...weights);
    const range = maxWeight - minWeight || 1;
    
    // Position based on selected date weight
    const x = chartWidth / 2; // Center for now
    const y = chartHeight - ((selectedWeight - minWeight) / range) * chartHeight;
    
    return { x, y };
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.innerContainer}>
        {/* Layer 1: Navigation Bar with Date Picker */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color={theme.colors.text} />
          </TouchableOpacity>
          
          <View style={styles.headerCenter}>
            <Typography variant="h3" weight="bold" style={styles.pageTitle}>
              My Journey
            </Typography>
            <Typography variant="body" color="secondary" style={styles.dayCounter}>
              Day {journeyDay}
            </Typography>
          </View>
          
          <View style={styles.headerRight}>
            {photosForSelectedDate.length > 0 ? (
              <TouchableOpacity
                style={styles.editButton}
                onPress={openEditModal}
              >
                <Edit3 size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>


        {/* Layer 2: Photo Section - Square */}
        <View style={styles.photoSection}>
          <View style={styles.photoContainer}>
            {photosForSelectedDate.length > 0 && currentPhotoIndex < photosForSelectedDate.length ? (
              <PhotoViewer
                photo={photosForSelectedDate[currentPhotoIndex]}
                imageQuality="full"
                isLoading={false}
              />
            ) : (
              <PhotoCapture
                currentWeight={selectDisplayWeightLbByDate(selectedDate) || 0}
                onPhotoTaken={handlePhotoTaken}
                hasPhotos={photosForSelectedDate.length > 0}
              />
            )}
          </View>
        </View>

        {/* Layer 3: Weight Chart - Fixed 100px */}
        <View style={styles.chartSection}>
          <View style={styles.weightLabels}>
            <Typography variant="body" weight="semibold" style={{ color: '#FF9800' }}>
              {(() => {
                const startWeight = getStartWeight();
                return startWeight ? `${safeNumber(startWeight)} lb` : '-- lb';
              })()}
            </Typography>
            <Typography variant="h3" weight="bold" style={{ color: '#007AFF' }}>
              {(() => {
                // 使用选中的日期获取体重
                const weight = selectDisplayWeightLbByDate(selectedDate);
                return weight ? `${safeNumber(weight)} lb` : '-- lb';
              })()}
            </Typography>
            <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
              {(() => {
                const today = new Date();
                const currentWeight = selectDisplayWeightLbByDate(today);
                return currentWeight ? `${safeNumber(currentWeight)} lb` : '-- lb';
              })()}
            </Typography>
          </View>
          
          {/* SVG Weight Curve */}
          {weightRecords.length > 0 ? (
            <Svg 
              width={screenWidth - 70} 
              height={50}
              style={styles.svgChart}
            >
              {/* Grid lines */}
              <Line 
                x1="0" 
                y1="50" 
                x2={screenWidth - 70} 
                y2="50" 
                stroke={theme.colors.border} 
                strokeWidth="1"
              />
              
              {/* Weight curve */}
              <Path
                d={generateWeightCurve()}
                stroke={theme.colors.success}
                strokeWidth="2"
                fill="none"
              />
              
              {/* Start point - Orange */}
              <Circle
                cx={0}
                cy={(() => {
                  if (weightRecords.length === 0) return 25;
                  const startWeight = getStartWeight();
                  if (!startWeight) return 25;
                  const recentRecords = [...weightRecords]
                    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                    .slice(-7);
                  const weights = recentRecords.map(r => r.weight);
                  const minWeight = Math.min(...weights);
                  const maxWeight = Math.max(...weights);
                  const range = maxWeight - minWeight || 1;
                  return 50 - ((startWeight - minWeight) / range) * 50;
                })()}
                r="4"
                fill="#FF9800"
              />
              
              {/* Current point - Blue (animated) */}
              <Circle
                cx={getCurrentPoint().x}
                cy={getCurrentPoint().y}
                r="5"
                fill="#007AFF"
              />
              
              {/* End point - Gray */}
              {weightRecords.length > 1 ? (
                <Circle
                  cx={(screenWidth - 70)}
                  cy={(() => {
                    if (weightRecords.length === 0) return 25;
                    const recentRecords = [...weightRecords]
                      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                      .slice(-7);
                    const weights = recentRecords.map(r => r.weight);
                    const minWeight = Math.min(...weights);
                    const maxWeight = Math.max(...weights);
                    const range = maxWeight - minWeight || 1;
                    const latestWeight = recentRecords[recentRecords.length - 1].weight;
                    return 50 - ((latestWeight - minWeight) / range) * 50;
                  })()}
                  r="4"
                  fill={theme.colors.textSecondary}
                />
              ) : null}
            </Svg>
          ) : (
            <View style={styles.emptyChartPlaceholder}>
              <Typography variant="caption" color="tertiary">Weight trend will appear here</Typography>
            </View>
          )}
        </View>

        {/* 🔄 恢复PhotoTimeline时间轴 */}
        <PhotoTimeline
          photos={photos}
          selectedDate={selectedDate}
          userStartDate={user?.startDate ? user.startDate.toISOString().split('T')[0] : undefined}
          onDateSelect={useCallback((date: Date) => {
            setSelectedDate(date);
          }, [])}
          onPhotoCapture={useCallback((date: Date) => {
            setSelectedDate(date);
          }, [])}
        />
      </View>
      
      {/* Edit Modal */}
      <PhotoEditor
        visible={showEditModal}
        photo={photosForSelectedDate[currentPhotoIndex] || null}
        onClose={() => setShowEditModal(false)}
        onUpdate={handleUpdatePhoto}
        onDelete={handleDeletePhoto}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.card,
  },
  innerContainer: {
    flex: 1,
  },
  
  // Layer 1: Navigation Bar - Fixed height with date picker
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md2,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
    backgroundColor: theme.colors.card,
    minHeight: 80, // Increased for date picker
  },
  backButton: {
    padding: theme.spacing.sm,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: theme.spacing.md,
  },
  pageTitle: {
    color: theme.colors.text,
  },
  dayCounter: {
    marginTop: theme.spacing.xs,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 4,
    minWidth: 40,
    justifyContent: 'flex-end',
  },
  editButton: {
    padding: theme.spacing.sm,
  },
  
  // Layer 2: Photo Section - Square
  photoSection: {
    padding: theme.spacing.md2,
    alignItems: 'center',
  },
  photoContainer: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    backgroundColor: theme.colors.borderLight,
    borderRadius: theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  
  // Layer 3: Weight Chart - Fixed 100px
  chartSection: {
    height: 100,
    marginHorizontal: theme.spacing.md2,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: 15,
  },
  weightLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs + 2,
  },
  svgChart: {
    marginTop: 5,
  },
  emptyChartPlaceholder: {
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // 🔧 新增：简单周视图日期选择器样式
  weekPickerContainer: {
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  weekPicker: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
  },
  dayButton: {
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.borderRadius.lg,
    minWidth: 40,
  },
  selectedDay: {
    backgroundColor: theme.colors.primary,
  },
  today: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  weekDayLabel: {
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  dayNumber: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  selectedText: {
    color: theme.colors.background,
    fontWeight: 'bold',
  },
});

// Export with error boundary for high-risk component
export default withErrorBoundary(MyJourneyScreen);
