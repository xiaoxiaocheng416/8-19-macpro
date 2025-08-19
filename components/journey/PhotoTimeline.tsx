/**
 * PhotoTimeline - 固定日期刻度时间轴组件
 * P1重构：从照片索引驱动改为日期驱动的固定刻度系统
 */

import React, { useRef, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Camera, Plus } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Typography } from '../ui';
import { theme } from '../../constants/theme';
import { Photo } from '../../services/PhotoStorageService';
import { format, differenceInDays, addDays } from 'date-fns';
// 🗑️ 移除协调器 - 用户要求简化

const { width: screenWidth } = Dimensions.get('window');
const MARKER_WIDTH = 40; // 更紧密的连环画效果
const CENTER_POSITION = screenWidth / 2;

// 🔧 P1: 新的日期项目接口 - 基于日期而非照片索引
interface DateItem {
  date: Date;
  dayNumber: number;
  displayDay: string;
  displayDate: string;
  hasPhoto: boolean;
  photo?: Photo;
  isToday: boolean;
  isFuture: boolean;
}

interface PhotoTimelineProps {
  photos: Photo[];
  selectedDate: Date; // 🔧 P1: 从selectedDate驱动而非currentPhotoIndex
  userStartDate?: string;
  onDateSelect: (date: Date) => void; // 🔧 P1: 直接选择日期而非索引
  onPhotoCapture?: (date: Date) => void; // 🔧 P1: 新增拍照回调
  // 🗑️ 移除协调器参数
}

// 🔧 Phase 3: 使用React.memo优化性能，避免不必要的重渲染
const PhotoTimelineComponent: React.FC<PhotoTimelineProps> = ({
  photos,
  selectedDate,
  userStartDate,
  onDateSelect,
  onPhotoCapture,
}) => {
  const timelineScrollRef = useRef<ScrollView>(null);
  const [scrollX, setScrollX] = React.useState(0);

  // 🔧 Phase 1: 修复时间轴日期处理 - 使用统一的本地日期逻辑
  const dateItems = React.useMemo((): DateItem[] => {
    // 统一的本地日期处理函数
    const formatLocalDate = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    const parsePhotoDate = (dateStr: string): Date => {
      const dateOnly = dateStr.split('T')[0];
      const [year, month, day] = dateOnly.split('-').map(Number);
      return new Date(year, month - 1, day);
    };
    
    const startDate = userStartDate 
      ? new Date(userStartDate) 
      : new Date(); // 如果没有开始日期，从今天开始
    
    const today = new Date();
    const totalDays = Math.max(1, differenceInDays(today, startDate) + 1);
    const items: DateItem[] = [];
    
    
    // 创建从开始日期到今天的每一天的刻度
    for (let dayIndex = 0; dayIndex < totalDays; dayIndex++) {
      const currentDate = addDays(startDate, dayIndex);
      const currentDateKey = formatLocalDate(currentDate);
      const dayNumber = dayIndex + 1;
      
      // 查找这一天是否有照片 - 使用本地日期比较
      const photoForDate = photos.find(photo => {
        const photoDate = parsePhotoDate(photo.date);
        const photoDateKey = formatLocalDate(photoDate);
        return photoDateKey === currentDateKey;
      });
      
      const todayKey = formatLocalDate(today);
      const isToday = currentDateKey === todayKey;
      const isFuture = currentDateKey > todayKey;
      
      if (photoForDate) {
        // Found photo for this date
      }
      
      items.push({
        date: currentDate,
        dayNumber,
        displayDay: `Day ${dayNumber}`,
        displayDate: format(currentDate, 'MMM d'),
        hasPhoto: !!photoForDate,
        photo: photoForDate,
        isToday,
        isFuture,
      });
    }
    
    return items;
  }, [photos, userStartDate]);

  // 🔧 Phase 1: 修复选中日期索引查找 - 使用本地日期比较
  const selectedDateIndex = React.useMemo(() => {
    const formatLocalDate = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    const selectedDateKey = formatLocalDate(selectedDate);
    const index = dateItems.findIndex(item => {
      const itemDateKey = formatLocalDate(item.date);
      return itemDateKey === selectedDateKey;
    });
    
    
    return index;
  }, [dateItems, selectedDate]);

  // 🎬 自动滚动到选中的日期 - 防止循环的关键修复
  const lastAutoScrollTarget = useRef<number>(-1);
  
  useEffect(() => {
    // 如果正在手动滑动，不执行自动滚动
    if (isManualScrolling.current) {
      return;
    }
    
    if (timelineScrollRef.current && selectedDateIndex >= 0) {
      const targetX = selectedDateIndex * MARKER_WIDTH;
      
      // 🛡️ 防止重复滚动到同一位置（核心修复）
      if (targetX === lastAutoScrollTarget.current) {
        return;
      }
      
      lastAutoScrollTarget.current = targetX;
      
      setTimeout(() => {
        timelineScrollRef.current?.scrollTo({ x: targetX, animated: true });
      }, 100);
    }
  }, [selectedDateIndex]);

  // 🎬 连环画效果：简单的防死循环标志
  const isManualScrolling = useRef(false);
  const lastIndexRef = useRef(-1);
  const lastSelectedDateRef = useRef<string>('');
  // 🎬 连环画效果：滑动时实时更新照片
  const handleTimelineScroll = useCallback((event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    setScrollX(offsetX);
    
    // 计算当前索引
    const currentIndex = Math.round(offsetX / MARKER_WIDTH);
    
    // 防止越界
    if (currentIndex >= 0 && currentIndex < dateItems.length) {
      // 只在索引变化时更新（自带防抖效果）
      if (currentIndex !== lastIndexRef.current) {
        lastIndexRef.current = currentIndex;
        
        
        const dateString = dateItems[currentIndex].date.toDateString();
        
        // 防止重复选择同一日期
        if (dateString === lastSelectedDateRef.current) {
          return;
        }
        
        
        // 💫 轻微触感反馈：滑动切换时
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        
        lastSelectedDateRef.current = dateString;
        // 直接调用，不再使用协调器
        onDateSelect(dateItems[currentIndex].date);
      }
    }
  }, [dateItems, onDateSelect]);
  
  // 🎬 手动滑动开始
  const handleScrollBeginDrag = useCallback(() => {
    isManualScrolling.current = true;
  }, []);

  // 🎬 手动滑动结束 - 立即重置，确保跨组件联动正常
  const handleScrollEndDrag = useCallback(() => {
    
    // 💫 触感反馈：滑动结束时的轻微震动
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // ✅ 立即重置标志，不延迟！确保来自DatePicker的联动能正常工作
    isManualScrolling.current = false;
  }, []);

  // 🎯 磁吸停止处理 - 当滑动动量结束时触发
  const handleMomentumScrollEnd = useCallback((event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const targetIndex = Math.round(offsetX / MARKER_WIDTH);
    
    
    // 🔊 增强触感反馈：停靠到位时的确认震动
    if (targetIndex >= 0 && targetIndex < dateItems.length) {
      const dateString = dateItems[targetIndex].date.toDateString();
      
      // 防止磁吸停止时的重复选择
      if (dateString === lastSelectedDateRef.current) {
        return;
      }
      
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // 确保选中正确的日期
      if (targetIndex !== lastIndexRef.current) {
        lastIndexRef.current = targetIndex;
        lastSelectedDateRef.current = dateString;
        
        
        // 直接调用，不再使用协调器
        onDateSelect(dateItems[targetIndex].date);
      }
    }
    
    // ✅ 立即重置手动滑动标志，不延迟
    isManualScrolling.current = false;
  }, [dateItems, onDateSelect]);

  // 🔧 Phase 3: 防抖的日期选择处理 - 避免重复触发
  const lastClickRef = useRef<number>(0);
  const CLICK_DEBOUNCE_MS = 300;
  
  const handleDateMarkerPress = useCallback((dateItem: DateItem) => {
    const now = Date.now();
    if (now - lastClickRef.current < CLICK_DEBOUNCE_MS) {
      return; // 防抖：忽略过快的重复点击
    }
    lastClickRef.current = now;
    
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // 直接调用，不再使用协调器
    onDateSelect(dateItem.date);
  }, [onDateSelect]);

  // 🔧 Phase 3: 防抖的拍照处理
  const handlePhotoCapturePress = useCallback((dateItem: DateItem) => {
    if (!dateItem.isFuture && onPhotoCapture) {
      const now = Date.now();
      if (now - lastClickRef.current < CLICK_DEBOUNCE_MS) {
        return;
      }
      lastClickRef.current = now;
      
      
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onPhotoCapture(dateItem.date);
    }
  }, [onPhotoCapture]);

  // 🔧 P1: 即使没有照片也显示时间轴
  if (dateItems.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyTimeline}>
          <Camera size={32} color={theme.colors.textTertiary} />
          <Typography variant="body" color="tertiary" style={{ marginTop: 8 }}>
            Start your journey
          </Typography>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 🔧 Phase 2: 删除蓝色连接线和中心指示器 - 改为纯净的日历刻度 */}
      
      {/* 🔧 Phase 2: 新的日历式时间轴 */}
      <ScrollView
        ref={timelineScrollRef}
        horizontal
        scrollEventThrottle={100}
        onScroll={handleTimelineScroll}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        snapToInterval={MARKER_WIDTH}
        snapToAlignment="center"
        decelerationRate={0.8}
        pagingEnabled={false}
        bounces={true}
        bouncesZoom={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.timelineScroll,
          { width: dateItems.length * MARKER_WIDTH + screenWidth }
        ]}
      >
        {/* Leading padding to center first item */}
        <View style={{ width: CENTER_POSITION }} />
        
        {/* 🎬 两行独立布局容器 */}
        <View style={styles.timelineContent}>
          {/* 照片行 */}
          <View style={styles.photoRow}>
            {dateItems.map((dateItem, index) => {
              const isActive = dateItem.date.toDateString() === selectedDate.toDateString();
              
              return (
                <TouchableOpacity
                  key={`photo-${dateItem.date.toISOString()}-${index}`}
                  style={styles.photoContainer}
                  onPress={() => handleDateMarkerPress(dateItem)}
                  activeOpacity={0.7}
                  disabled={dateItem.isFuture}
                >
                  <View style={[
                    styles.photoBox,
                    isActive && styles.photoBoxActive,
                    dateItem.isFuture && styles.photoBoxFuture
                  ]}>
                    {dateItem.hasPhoto && dateItem.photo ? (
                      // 有照片：显示缩略图
                      <Image 
                        source={{ uri: dateItem.photo.thumbnailUri }}
                        style={styles.photoImage}
                      />
                    ) : dateItem.isFuture ? (
                      // 未来日期：显示禁用状态
                      <View style={styles.futureBox}>
                        <Camera size={14} color={theme.colors.textLight} />
                      </View>
                    ) : (
                      // 无照片：显示虚线框+加号
                      <TouchableOpacity
                        style={styles.emptyPhotoBox}
                        onPress={() => handlePhotoCapturePress(dateItem)}
                        activeOpacity={0.7}
                      >
                        <Plus size={16} color={theme.colors.primary} />
                      </TouchableOpacity>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
          
          {/* 刻度行 */}
          <View style={styles.rulerRow}>
            {dateItems.map((dateItem, index) => {
              const isWeekStart = dateItem.dayNumber % 7 === 1;
              const tickHeight = isWeekStart ? 25 : 15;
              const isActive = dateItem.date.toDateString() === selectedDate.toDateString();
              
              return (
                <View 
                  key={`tick-${dateItem.date.toISOString()}-${index}`}
                  style={styles.tickContainer}
                >
                  {/* 刻度线 */}
                  <View style={[
                    styles.tickLine,
                    { height: tickHeight },
                    isActive && styles.tickLineActive,
                    dateItem.isToday && styles.tickLineToday,
                    isWeekStart && styles.tickLineWeek
                  ]} />
                  
                  {/* 日期标签（每7天显示一次） */}
                  {(dateItem.dayNumber % 7 === 1 || dateItem.dayNumber === 1) && (
                    <Typography 
                      variant="caption"
                      style={[
                        styles.dateLabel,
                        { 
                          color: isActive ? '#007AFF' : 
                                 dateItem.isToday ? theme.colors.primary :
                                 theme.colors.textSecondary
                        }
                      ]}
                    >
                      {`${dateItem.date.getMonth() + 1}/${dateItem.date.getDate()}`}
                    </Typography>
                  )}
                </View>
              );
            })}
          </View>
        </View>
        
        {/* Trailing padding to center last item */}
        <View style={{ width: CENTER_POSITION }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  // 🔧 Phase 2: 重写样式 - 日历式刻度系统
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 140, // 增加高度容纳新布局
    backgroundColor: theme.colors.background,
  },
  
  // 🔧 Phase 2: 删除所有蓝色连接线和指示器样式
  // ❌ centerIndicator, centerLine, centerDot - 已删除
  
  // Timeline scroll container
  timelineScroll: {
    paddingVertical: theme.spacing.sm,
  },
  
  // 🎬 两行布局容器
  timelineContent: {
    flex: 1,
  },
  
  // 照片行
  photoRow: {
    flexDirection: 'row',
    height: 50,
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  
  // 照片容器
  photoContainer: {
    width: MARKER_WIDTH,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // 照片框
  photoBox: {
    width: 36,
    height: 36,
    borderRadius: 6,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
  },
  photoBoxActive: {
    borderWidth: 2,
    borderColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  photoBoxFuture: {
    opacity: 0.4,
  },
  
  // 照片图片
  photoImage: {
    width: '100%',
    height: '100%',
  },
  
  // 空照片框（虚线边框 + 加号）
  emptyPhotoBox: {
    width: '100%',
    height: '100%',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // 未来日期框
  futureBox: {
    width: '100%',
    height: '100%',
    backgroundColor: theme.colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // 刻度行
  rulerRow: {
    flexDirection: 'row',
    height: 40,
    alignItems: 'flex-start',
  },
  
  // 刻度容器
  tickContainer: {
    width: MARKER_WIDTH,
    height: 40,
    alignItems: 'center',
  },
  
  // 刻度线
  tickLine: {
    width: 1,
    backgroundColor: theme.colors.textLight,
    marginBottom: 4,
  },
  tickLineActive: {
    width: 2,
    backgroundColor: '#007AFF',
  },
  tickLineToday: {
    backgroundColor: theme.colors.primary,
    width: 2,
  },
  tickLineWeek: {
    width: 2,
    backgroundColor: theme.colors.textSecondary,
  },
  
  // 日期标签
  dateLabel: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 2,
  },
  
  // Empty timeline
  emptyTimeline: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

// 🔧 Phase 3: 导出优化后的组件，使用React.memo包装
export const PhotoTimeline = React.memo(PhotoTimelineComponent, (prevProps, nextProps) => {
  // 自定义比较函数 - 只有关键props变化时才重渲染
  return (
    prevProps.photos.length === nextProps.photos.length &&
    prevProps.selectedDate.getTime() === nextProps.selectedDate.getTime() &&
    prevProps.userStartDate === nextProps.userStartDate &&
    prevProps.onDateSelect === nextProps.onDateSelect &&
    prevProps.onPhotoCapture === nextProps.onPhotoCapture
  );
});