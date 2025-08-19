import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
// 🗑️ 移除协调器 - 用户要求简化
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';

export interface InfiniteDatePickerProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  // 🗑️ 移除协调器参数
}

export interface DateItem {
  date: Date;
  offset: number;
  key: string;
}

const ITEM_WIDTH = 44;
const SCREEN_WIDTH = Dimensions.get('window').width;
const VISIBLE_DAYS = 100; // Initial range of days to load
const LOAD_THRESHOLD = 20; // Distance from edge when to load more
const LOAD_BATCH_SIZE = 30; // Number of days to load at once

export const InfiniteDatePicker: React.FC<InfiniteDatePickerProps> = ({ 
  selectedDate, 
  onDateSelect
}) => {
  const scrollViewRef = useRef<ScrollView>(null);
  const currentCenterOffsetRef = useRef(0); // Use useRef to avoid closure issues
  const [isScrolling, setIsScrolling] = useState(false);
  const [dates, setDates] = useState<DateItem[]>([]);
  const [minLoadedOffset, setMinLoadedOffset] = useState(-VISIBLE_DAYS);
  const [maxLoadedOffset, setMaxLoadedOffset] = useState(VISIBLE_DAYS);
  const [currentCenterOffset, setCurrentCenterOffset] = useState(0);
  
  // 🔧 新增：区分用户主动点击和自动滚动
  const isUserInteractingRef = useRef(false);
  
  // 🔧 新增：防抖机制，避免快速连续调用
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSelectTimeRef = useRef<number>(0);
  
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  // Create date item
  const createDateItem = (offset: number): DateItem => {
    // Use timestamp calculation to avoid month switching issues
    const date = new Date(today.getTime() + (offset * 24 * 60 * 60 * 1000));
    date.setHours(0, 0, 0, 0);
    return {
      date,
      offset,
      key: `date-${offset}-${date.getTime()}`, // Make key more unique
    };
  };

  // Generate initial date range
  const generateInitialDates = useCallback(() => {
    const newDates: DateItem[] = [];
    for (let offset = minLoadedOffset; offset <= maxLoadedOffset; offset++) {
      newDates.push(createDateItem(offset));
    }
    return newDates;
  }, [minLoadedOffset, maxLoadedOffset, today]);

  // Initialize date data
  useEffect(() => {
    const initialDates = generateInitialDates();
    setDates(initialDates);
    
    // Calculate initial selected date offset
    const normalizedSelected = new Date(selectedDate);
    normalizedSelected.setHours(0, 0, 0, 0);
    const timeDiff = normalizedSelected.getTime() - today.getTime();
    const selectedOffset = Math.round(timeDiff / (1000 * 60 * 60 * 24));
    currentCenterOffsetRef.current = selectedOffset;
    setCurrentCenterOffset(selectedOffset);
    
    // Delay scroll to initial position
    setTimeout(() => {
      scrollToOffset(selectedOffset, false);
    }, 100);
  }, []);

  // ✅ 恢复简单的状态同步 - 解决选中不标黑问题
  useEffect(() => {
    const normalizedSelected = new Date(selectedDate);
    normalizedSelected.setHours(0, 0, 0, 0);
    const timeDiff = normalizedSelected.getTime() - today.getTime();
    const selectedOffset = Math.round(timeDiff / (1000 * 60 * 60 * 24));
    
    if (selectedOffset !== currentCenterOffsetRef.current) {
      currentCenterOffsetRef.current = selectedOffset;
      setCurrentCenterOffset(selectedOffset);
    }
  }, [selectedDate, today]);
  
  // 🔧 清理函数：防止内存泄漏
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  // Format weekday
  const formatWeekday = (date: Date): string => {
    const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    return weekdays[date.getDay()];
  };

  // Load more dates (before)
  const loadMoreDatesBefore = useCallback(() => {
    const newMinOffset = minLoadedOffset - LOAD_BATCH_SIZE;
    const newDates: DateItem[] = [];
    
    for (let offset = newMinOffset; offset < minLoadedOffset; offset++) {
      newDates.push(createDateItem(offset));
    }
    
    setDates(prevDates => [...newDates, ...prevDates]);
    setMinLoadedOffset(newMinOffset);
    
    // Adjust scroll position to maintain visual stability
    if (scrollViewRef.current) {
      const additionalWidth = LOAD_BATCH_SIZE * ITEM_WIDTH;
      scrollViewRef.current.scrollTo({
        x: additionalWidth,
        animated: false,
      });
    }
  }, [minLoadedOffset, today]);

  // Load more dates (after)
  const loadMoreDatesAfter = useCallback(() => {
    const newMaxOffset = maxLoadedOffset + LOAD_BATCH_SIZE;
    const newDates: DateItem[] = [];
    
    for (let offset = maxLoadedOffset + 1; offset <= newMaxOffset; offset++) {
      newDates.push(createDateItem(offset));
    }
    
    setDates(prevDates => [...prevDates, ...newDates]);
    setMaxLoadedOffset(newMaxOffset);
  }, [maxLoadedOffset, today]);

  // Check if need to load more
  const checkLoadMore = useCallback((offset: number) => {
    if (offset - minLoadedOffset < LOAD_THRESHOLD) {
      loadMoreDatesBefore();
    }
    if (maxLoadedOffset - offset < LOAD_THRESHOLD) {
      loadMoreDatesAfter();
    }
  }, [minLoadedOffset, maxLoadedOffset, loadMoreDatesBefore, loadMoreDatesAfter]);

  // Scroll to specified offset
  const scrollToOffset = (offset: number, animated = true) => {
    if (!scrollViewRef.current) return;
    
    const indexFromStart = offset - minLoadedOffset;
    const scrollX = indexFromStart * ITEM_WIDTH;
    
    scrollViewRef.current.scrollTo({
      x: scrollX,
      animated,
    });
  };

  // Select date by offset
  // ✅ 最简防循环：防止重复选择相同日期和offset
  const lastSelectedDateRef = useRef<string>('');
  const lastOffsetRef = useRef<number | null>(null);
  // 🛡️ 防止物理滚动冲突：稳定offset，忽略微小变化
  const stableOffsetRef = useRef<number | null>(null);
  const DEBOUNCE_MS = 200; // 增强防抖时间
  
  const selectDateByOffset = (offset: number) => {
    const now = Date.now();
    
    // 🔧 防抖：避免快速连续调用（除非是用户主动点击）
    if (!isUserInteractingRef.current && now - lastSelectTimeRef.current < 300) {
      return;
    }
    
    // ✅ 简化：删除过度防重复检查，解决有时选不中的问题
    
    // ✅ 计算目标日期
    const targetDate = new Date(today.getTime() + (offset * 24 * 60 * 60 * 1000));
    targetDate.setHours(0, 0, 0, 0);
    const dateString = targetDate.toDateString();
    
    // 🔧 修复：允许用户重复选择相同日期（但防止自动滚动的重复）
    if (dateString === lastSelectedDateRef.current && !isUserInteractingRef.current) {
      return;
    }
    
    // 🔧 记录时间戳
    lastSelectTimeRef.current = now;
    
    // ✅ 记录选择状态
    lastOffsetRef.current = offset;
    lastSelectedDateRef.current = dateString;
    currentCenterOffsetRef.current = offset;
    setCurrentCenterOffset(offset);
    
    // ✅ 直接调用，不要复杂逻辑
    onDateSelect(targetDate);
    
    // 🔧 对于用户点击，立即滚动；对于程序调用，延迟滚动
    if (isUserInteractingRef.current) {
      scrollToOffset(offset, true);
    } else {
      // 延迟滚动，避免与momentum scroll冲突
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      debounceTimeoutRef.current = setTimeout(() => {
        scrollToOffset(offset, false); // 非动画滚动
      }, 100);
    }
    
    checkLoadMore(offset);
  };

  // Handle scroll end - 🛡️ 修复物理滚动冲突
  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    // 🔧 如果用户正在交互，跳过自动选择
    if (isUserInteractingRef.current) {
      return;
    }
    
    const scrollX = event.nativeEvent.contentOffset.x;
    
    // 🔧 改进offset计算算法，提高精度
    // 使用更精确的计算，避免边界情况的错误
    const exactIndex = scrollX / ITEM_WIDTH;
    const indexFromStart = Math.floor(exactIndex + 0.5); // ✅ 改进四舍五入精度
    
    // 🔧 边界检查：确保index在有效范围内
    const maxIndex = dates.length - 1;
    const clampedIndex = Math.max(0, Math.min(indexFromStart, maxIndex));
    
    const offset = minLoadedOffset + clampedIndex;
    
    // 🔧 更严格的变化检测，避免微小差异导致循环
    if (offset === currentCenterOffsetRef.current) {
      return; // 没有实际变化，跳过
    }
    
    // 🛡️ 关键修复：忽略±1的微小offset变化，防止物理滚动冲突
    if (stableOffsetRef.current !== null && 
        Math.abs(offset - stableOffsetRef.current) <= 1) {
      return;
    }
    
    // 记录稳定的offset
    stableOffsetRef.current = offset;
    
    // 🔧 延迟调用，确保滚动完全停止
    setTimeout(() => {
      if (!isUserInteractingRef.current) {
        selectDateByOffset(offset);
      }
    }, 50);
  };

  // Handle scroll begin and end
  const handleScrollBeginDrag = () => {
    setIsScrolling(true);
  };

  const handleScrollEndDrag = () => {
    setTimeout(() => {
      setIsScrolling(false);
    }, 100);
  };

  // Render date item
  const renderDateItem = (item: DateItem) => {
    const isSelected = item.offset === currentCenterOffset;
    const isToday = item.offset === 0;
    
    return (
      <TouchableOpacity
        key={item.key}
        style={styles.dateItem}
        onPress={() => {
          // 🔧 标记为用户主动点击
          isUserInteractingRef.current = true;
          selectDateByOffset(item.offset);
          // 延迟重置，确保selectDateByOffset完成
          setTimeout(() => {
            isUserInteractingRef.current = false;
          }, 100);
        }}
        activeOpacity={0.7}
      >
        <Text style={[
          styles.weekdayText,
          isSelected && styles.selectedText,
        ]}>
          {formatWeekday(item.date)}
        </Text>
        <Text style={[
          styles.dateText,
          isSelected && styles.selectedText,
          isToday && !isSelected && styles.todayText,
        ]}>
          {item.date.getDate()}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Center indicator */}
      <View style={styles.centerIndicator} />
      
      {/* Date scroll view */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContainer,
          { 
            paddingLeft: SCREEN_WIDTH / 2 - ITEM_WIDTH / 2,
            paddingRight: SCREEN_WIDTH / 2 - ITEM_WIDTH / 2,
          }
        ]}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        snapToInterval={ITEM_WIDTH}
        decelerationRate="fast"
      >
        {dates.map(renderDateItem)}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 80,
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  centerIndicator: {
    position: 'absolute',
    left: SCREEN_WIDTH / 2 - 21,
    top: '50%',
    transform: [{ translateY: -25 }],
    width: 42,
    height: 50,
    backgroundColor: 'rgba(0, 0, 0, 0.08)',
    borderRadius: 21,
    zIndex: 1,
  },
  scrollContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 80,
  },
  dateItem: {
    width: ITEM_WIDTH,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
  },
  weekdayText: {
    fontSize: 11,
    color: '#8E8E93',
    marginBottom: 2,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  dateText: {
    fontSize: 17,
    color: '#8E8E93',
    fontWeight: '600',
  },
  selectedText: {
    color: '#000000',
    fontWeight: '700',
  },
  todayText: {
    color: '#007AFF',
    fontWeight: '700',
  },
});