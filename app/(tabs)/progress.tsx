import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from 'react-native';
import { GlobalDateHeader } from '../../components/DatePicker';
import { useStore } from '../../stores/useStore';
import { theme } from '../../constants/theme';
import { format, addWeeks } from 'date-fns';
import { Calendar, TrendingDown, Scale, ChevronRight, Camera } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { Card, Typography } from '../../components/ui';
import { PhotoStorageService, Photo } from '../../services/PhotoStorageService';

// 🔧 安全文本渲染助手函数
const safeText = (value: any): string => {
  if (value === null || value === undefined) return '--';
  if (typeof value === 'number') {
    if (isNaN(value) || !isFinite(value)) return '--';
    return String(value);
  }
  return String(value);
};

const safeNumber = (value: any, decimals: number = 1): string => {
  if (value === null || value === undefined) return '--';
  const num = Number(value);
  if (isNaN(num) || !isFinite(num)) return '--';
  return String(num.toFixed(decimals));
};

export default function ProgressScreen() {
  const router = useRouter();
  const {
    user,
    weightRecords,
    selectedDate,
    setSelectedDate,
    getJourneyDays,
    getTotalWeightLost,
    getStartWeight,
    getWeightForDate,
  } = useStore();

  // 🔧 修复：使用PhotoStorageService管理照片数据
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(true);

  // 🔧 加载PhotoService照片数据
  useEffect(() => {
    const loadPhotos = async () => {
      try {
        setIsLoadingPhotos(true);
        const loadedPhotos = await PhotoStorageService.loadPhotos();
        setPhotos(loadedPhotos);
      } catch (error) {
        console.error('Failed to load photos:', error);
      } finally {
        setIsLoadingPhotos(false);
      }
    };
    loadPhotos();
  }, []);

  // Filter records up to selected date first
  const recordsUpToSelectedDate = weightRecords.filter(record => 
    new Date(record.date) <= selectedDate
  );
  
  // Calculate stats based on selected date
  const journeyDays = getJourneyDays(selectedDate);
  const weightLost = getTotalWeightLost(selectedDate);
  
  
  // Get weight for the selected date or closest previous record
  const currentWeight = recordsUpToSelectedDate.length > 0 
    ? recordsUpToSelectedDate[0].weight 
    : 0;
  
  // 🔧 修复：从PhotoService获取最新照片，适配日期筛选
  const latestPhoto = (() => {
    if (photos.length === 0) return null;
    
    // 筛选selectedDate之前的照片
    const photosUpToDate = photos.filter(photo => {
      const photoDate = new Date(photo.date); // photo.date是ISO string
      return photoDate <= selectedDate;
    });
    
    if (photosUpToDate.length === 0) return null;
    
    // 返回最新的照片
    return photosUpToDate.sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    )[0];
  })();
  
  // Get recent 7 weights up to selected date for mini chart
  const recentWeights = recordsUpToSelectedDate.slice(0, 7).reverse();
  const hasWeightData = recentWeights.length > 0;
  
  // Calculate chart bounds
  const weightValues = recentWeights.map(w => w.weight);
  const maxWeight = hasWeightData ? Math.max(...weightValues) : 180;
  const minWeight = hasWeightData ? Math.min(...weightValues) : 160;
  const range = maxWeight - minWeight || 20;

  // Use unified getStartWeight function from store
  const startWeight = getStartWeight();
  const goalWeight = user?.goalWeight || (startWeight ? startWeight - 20 : null);
  
  // Get weight up to selected date for progress calculation
  const progressCurrentWeight = recordsUpToSelectedDate.length > 0 
    ? recordsUpToSelectedDate[0].weight  // Already sorted desc
    : null;
  
  const totalToLose = (startWeight && goalWeight) ? startWeight - goalWeight : 0;
  const alreadyLost = (startWeight && progressCurrentWeight) ? startWeight - progressCurrentWeight : 0;
  const progressPercent = totalToLose > 0 
    ? Math.min(100, Math.max(0, Math.round((alreadyLost / totalToLose) * 100)))
    : 0;
  
  // Dynamic dates based on user data
  const startDate = user?.startDate 
    ? format(new Date(user.startDate), 'MMM d, yyyy')
    : format(new Date(), 'MMM d, yyyy');
  
  // Calculate estimated completion date
  const estimatedDate = (() => {
    if (!goalWeight || !progressCurrentWeight || progressCurrentWeight <= goalWeight) {
      return "Goal Reached!";
    }
    
    // Simple estimation: assume 1lb loss per week
    const weeklyLoss = 1.0;
    const remainingWeight = progressCurrentWeight - goalWeight;
    const weeksNeeded = Math.ceil(remainingWeight / weeklyLoss);
    const estimated = addWeeks(new Date(), weeksNeeded);
    
    return format(estimated, 'MMM d, yyyy');
  })();

  // Navigation handlers
  const handleMyJourneyPress = () => {
    router.push('/(stack)/my-journey');
  };

  const handleWeightProgressPress = () => {
    router.push('/(stack)/weight-management');
  };


  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header with date picker */}
        <GlobalDateHeader
          variant="title"
          title="Progress Tracker"
          selectedDate={selectedDate}
          onDateSelect={setSelectedDate}
        />
        
        <View style={styles.contentContainer}>
          {/* 🌟 My Journey Card - MAIN HERO SECTION */}
          <TouchableOpacity
            style={styles.heroJourneyCard}
            activeOpacity={0.7}
            onPress={handleMyJourneyPress}
          >
            {/* Hero Header with Motivational Text */}
            <View style={styles.heroHeader}>
              <Typography variant="h2" weight="bold" style={styles.heroTitle}>
                📸 My Journey
              </Typography>
              {weightLost > 0 ? (
                <Typography variant="h3" weight="bold" style={styles.achievementText}>
                  🎉 {safeNumber(weightLost || 0)} lbs lost in {safeText(journeyDays || 0)} days!
                </Typography>
              ) : null}
            </View>
            
            <View style={styles.heroContent}>
              {/* Enhanced Photo Section */}
              <View style={styles.heroPhotoSection}>
                {latestPhoto ? (
                  <View style={styles.photoContainer}>
                    <Image 
                      source={{ uri: latestPhoto.previewUri }}
                      style={styles.heroPhoto}
                      resizeMode="cover"
                    />
                    <View style={styles.photoOverlay}>
                      <Typography variant="caption" weight="bold" style={styles.photoDate}>
                        {format(new Date(latestPhoto.date), 'MMM d')}
                      </Typography>
                      {(latestPhoto.weight && latestPhoto.weight > 0) ? (
                        <Typography variant="caption" weight="bold" style={styles.photoWeight}>
                          {safeNumber(latestPhoto.weight)} lbs
                        </Typography>
                      ) : null}
                    </View>
                  </View>
                ) : (
                  <View style={styles.heroNoPhoto}>
                    {isLoadingPhotos ? (
                      <>
                        <Camera size={40} color={theme.colors.textSecondary} />
                        <Typography variant="body" color="secondary" style={{ marginTop: theme.spacing.md, textAlign: 'center' }}>
                          Loading photos...
                        </Typography>
                      </>
                    ) : (
                      <>
                        <Camera size={40} color={theme.colors.textSecondary} />
                        <Typography variant="body" color="secondary" style={{ marginTop: theme.spacing.md, textAlign: 'center' }}>
                          Take your first progress photo!
                        </Typography>
                        <Typography variant="caption" color="secondary" style={{ marginTop: theme.spacing.sm, textAlign: 'center' }}>
                          Tap to get started
                        </Typography>
                      </>
                    )}
                  </View>
                )}
              </View>
              
              {/* Progress Summary */}
              <View style={styles.progressSummary}>
                <View style={styles.quickStats}>
                  <View style={styles.quickStat}>
                    <Typography variant="h3" weight="bold" style={styles.statValue}>
                      {safeText(journeyDays || 0)}
                    </Typography>
                    <Typography variant="caption" color="secondary">Days</Typography>
                  </View>
                  <View style={styles.quickStat}>
                    <Typography variant="h3" weight="bold" style={[styles.statValue, { color: theme.colors.success }]}>
                      {currentWeight > 0 ? safeNumber(currentWeight) : '--'}
                    </Typography>
                    <Typography variant="caption" color="secondary">Current lbs</Typography>
                  </View>
                </View>
                
                <View style={styles.viewMoreButton}>
                  <Typography variant="body" weight="semibold" style={styles.viewMoreText}>
                    View Full Journey
                  </Typography>
                  <ChevronRight size={20} color={theme.colors.primary} />
                </View>
              </View>
            </View>
          </TouchableOpacity>

          {/* 📊 Why This Happened - Summary Card */}
          <Card style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <Typography variant="h3" weight="semibold">💡 Why This Happened</Typography>
            </View>
            
            <View style={styles.summaryContent}>
              <View style={styles.summaryGrid}>
                <View style={styles.summaryItem}>
                  <View style={styles.summaryIcon}>
                    <Calendar size={16} color={theme.colors.primary} />
                  </View>
                  <Typography variant="body" style={styles.summaryText}>
                    Consistency: {safeText(journeyDays || 0)} days tracked
                  </Typography>
                </View>
                
                <View style={styles.summaryItem}>
                  <View style={styles.summaryIcon}>
                    <TrendingDown size={16} color={theme.colors.success} />
                  </View>
                  <Typography variant="body" style={styles.summaryText}>
                    Weight trend: {weightLost > 0 ? 'Losing steadily ↗️' : 'Starting journey'}
                  </Typography>
                </View>
                
                <View style={styles.summaryItem}>
                  <View style={styles.summaryIcon}>
                    <Scale size={16} color={theme.colors.info} />
                  </View>
                  <Typography variant="body" style={styles.summaryText}>
                    Progress: {safeText(progressPercent || 0)}% to goal
                  </Typography>
                </View>
              </View>
              
              <TouchableOpacity style={styles.seeDetailsButton} onPress={handleWeightProgressPress}>
                <Typography variant="caption" weight="semibold" style={styles.seeDetailsText}>
                  See Detailed Analytics
                </Typography>
                <ChevronRight size={16} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
          </Card>

          {/* 🎯 Simplified Timeline Progress */}
          <TouchableOpacity onPress={handleWeightProgressPress} activeOpacity={0.7}>
            <Card style={styles.timelineCard}>
            <View style={styles.timelineHeader}>
              <Typography variant="h3" weight="semibold">🎯 Goal Timeline</Typography>
              <Typography variant="caption" color="secondary">
                Est. completion: {estimatedDate}
              </Typography>
            </View>

            {/* Simplified Progress Bar */}
            <View style={styles.simpleProgressSection}>
              <View style={styles.progressLabels}>
                <Typography variant="caption" color="secondary">
                  Start: {startWeight ? `${safeNumber(startWeight)}lbs` : '--'}
                </Typography>
                <Typography variant="caption" weight="bold" style={{ color: theme.colors.primary }}>
                  {safeText(progressPercent || 0)}% Complete
                </Typography>
                <Typography variant="caption" color="secondary">
                  Goal: {goalWeight ? `${safeNumber(goalWeight)}lbs` : '--'}
                </Typography>
              </View>
              
              <View style={styles.progressBarContainer}>
                <View style={styles.progressBarBackground} />
                <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
                <View style={[styles.progressDot, styles.startDot]} />
                <View style={[styles.progressDot, styles.currentDot, { left: `${progressPercent}%` }]} />
                <View style={[styles.progressDot, styles.endDot]} />
              </View>
              
              <Typography variant="caption" color="secondary" style={styles.timelineSubtext}>
                Tap to view detailed weight progress
              </Typography>
            </View>
          </Card>
          </TouchableOpacity>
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
  contentContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  
  // 🌟 Hero My Journey Card Styles (Main Section)
  heroJourneyCard: {
    backgroundColor: theme.colors.card,
    padding: theme.spacing.xl,
    borderRadius: theme.borderRadius.xl,
    marginBottom: theme.spacing.xl,
    minHeight: 320, // Much larger than before
    ...theme.shadows.lg,
    borderWidth: 1,
    borderColor: theme.colors.primary + '20',
  },
  heroHeader: {
    marginBottom: theme.spacing.xl,
    alignItems: 'center',
  },
  heroTitle: {
    color: theme.colors.primary,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  achievementText: {
    color: theme.colors.success,
    textAlign: 'center',
    backgroundColor: theme.colors.success + '10',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
  },
  heroContent: {
    flex: 1,
  },
  heroPhotoSection: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  photoContainer: {
    position: 'relative',
    width: 200,
    height: 250,
    borderRadius: theme.borderRadius.xl,
    overflow: 'hidden',
    ...theme.shadows.md,
  },
  heroPhoto: {
    width: '100%',
    height: '100%',
    backgroundColor: theme.colors.border,
  },
  photoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: theme.spacing.sm,
    alignItems: 'center',
  },
  photoDate: {
    color: '#fff',
    fontSize: theme.fontSize.sm,
  },
  photoWeight: {
    color: '#fff',
    fontSize: theme.fontSize.sm,
    marginTop: 2,
  },
  heroNoPhoto: {
    width: 200,
    height: 250,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    padding: theme.spacing.lg,
  },
  progressSummary: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.lg,
  },
  quickStat: {
    alignItems: 'center',
  },
  statValue: {
    marginBottom: theme.spacing.xs,
  },
  viewMoreButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  viewMoreText: {
    color: theme.colors.primary,
  },
  
  // 📊 Summary Card Styles (Why This Happened)
  summaryCard: {
    marginBottom: theme.spacing.lg,
  },
  summaryHeader: {
    marginBottom: theme.spacing.lg,
    alignItems: 'center',
  },
  summaryContent: {},
  summaryGrid: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  summaryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryText: {
    flex: 1,
  },
  seeDetailsButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
  },
  seeDetailsText: {
    color: theme.colors.primary,
  },
  
  // 🎯 Simplified Timeline Card Styles
  timelineCard: {
    marginBottom: theme.spacing.lg,
  },
  timelineHeader: {
    marginBottom: theme.spacing.lg,
    alignItems: 'center',
  },
  simpleProgressSection: {
    gap: theme.spacing.md,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  timelineSubtext: {
    textAlign: 'center',
    marginTop: theme.spacing.sm,
    fontStyle: 'italic',
  },
  
  // Progress Bar Styles (used in timeline)
  progressBarContainer: {
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: 4,
    position: 'relative',
    marginVertical: theme.spacing.sm,
  },
  progressBarBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: 4,
  },
  progressBarFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 8,
    backgroundColor: theme.colors.primary,
    borderRadius: 4,
  },
  progressDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: theme.colors.card,
    borderWidth: 2,
    position: 'absolute',
    top: -3,
  },
  startDot: {
    left: -2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  currentDot: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
    transform: [{ translateX: -7 }],
  },
  endDot: {
    right: -2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
});