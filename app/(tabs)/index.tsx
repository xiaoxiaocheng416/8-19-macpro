import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { ConcentrationRing } from '../../components/ConcentrationRing';
import { GlobalDateHeader } from '../../components/DatePicker';
import { TodaysLogCard } from '../../components/TodaysLogCard';
import { TodaysTasks } from '../../components/TodaysTasks';
import { useStore } from '../../stores/useStore';
import { theme } from '../../constants/theme';
import { format, formatDistanceToNow } from 'date-fns';
import { Calendar, Syringe } from 'lucide-react-native';
import { Card, Typography } from '../../components/ui';


// Helper function to check if a date is today
const isDateToday = (date: Date): boolean => {
  const today = new Date();
  return date.getDate() === today.getDate() &&
         date.getMonth() === today.getMonth() &&
         date.getFullYear() === today.getFullYear();
};

export default function HomeScreen() {
  const [realtimeUpdate, setRealtimeUpdate] = useState(0); // Force re-render for real-time updates
  
  const {
    user,
    selectedDate,
    setSelectedDate,
    getCurrentConcentration,
    getConcentrationForDate,
    getRemainingMgForDate,
    getTotalInjectedMg,
    getCurrentMgAndPercentage,
    getJourneyDays,
    getTotalWeightLost,
    getNextInjectionDate,
    getLastInjection,
  } = useStore();

  // Check if viewing today
  const isViewingToday = isDateToday(selectedDate);
  
  // Get concentration data based on whether viewing today or a specific date
  const concentrationData = isViewingToday 
    ? getCurrentMgAndPercentage() 
    : {
        remainingMg: parseFloat(getRemainingMgForDate(selectedDate).toFixed(2)),
        percentage: Math.round((getRemainingMgForDate(selectedDate) / getTotalInjectedMg(selectedDate)) * 100) || 0
      };

  // Real-time updates for today only
  useEffect(() => {
    if (!isViewingToday) return;
    
    const interval = setInterval(() => {
      setRealtimeUpdate(prev => prev + 1); // Trigger re-render
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, [isViewingToday]);
  const journeyDays = getJourneyDays();
  const weightLost = getTotalWeightLost();
  const nextInjectionDate = getNextInjectionDate();
  const lastInjection = getLastInjection();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
      >
        <GlobalDateHeader
          variant="greeting"
          userName={user?.name || 'User'}
          greeting={getGreeting()}
          selectedDate={selectedDate}
          onDateSelect={setSelectedDate}
        />
        
        <View style={styles.contentContainer}>

        <Card variant="elevated" style={{ alignItems: 'center', marginBottom: theme.spacing.lg }}>
          <View style={styles.concentrationHeader}>
            <Syringe size={24} color={theme.colors.primary} />
            <Typography variant="h3" style={{ marginLeft: theme.spacing.sm }}>
              Medication Level
            </Typography>
          </View>
          
          <ConcentrationRing 
            remainingMg={concentrationData.remainingMg} 
            percentage={concentrationData.percentage} 
          />
          <View style={styles.stats}>
            <View style={styles.statItem}>
              <Typography variant="h2" weight="bold">{journeyDays}</Typography>
              <Typography variant="caption" color="secondary">Journey Days</Typography>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Typography variant="h2" weight="bold">{weightLost}</Typography>
              <Typography variant="caption" color="secondary">lbs Lost</Typography>
            </View>
          </View>
        </Card>

        {nextInjectionDate && (
          <Card variant="elevated" style={{ marginBottom: theme.spacing.lg }}>
            <TouchableOpacity activeOpacity={0.8}>
              <View style={styles.injectionHeader}>
                <Calendar size={24} color={theme.colors.primary} />
                <Typography variant="h3" style={{ marginLeft: theme.spacing.sm }}>Next Injection</Typography>
              </View>
              <Typography variant="h2" weight="bold" style={{ color: theme.colors.primary, marginBottom: theme.spacing.xs }}>
                {format(nextInjectionDate, 'EEEE, MMMM d')}
              </Typography>
              <Typography variant="body" color="secondary">
                {formatDistanceToNow(nextInjectionDate, { addSuffix: true })}
              </Typography>
              {lastInjection && (
                <View style={styles.doseInfo}>
                  <Typography variant="body" color="secondary">Current dose: </Typography>
                  <Typography variant="body" weight="semibold">{lastInjection.dose}mg</Typography>
                </View>
              )}
            </TouchableOpacity>
          </Card>
        )}

        <TodaysTasks selectedDate={selectedDate} />

        <TodaysLogCard
          selectedDate={selectedDate}
        />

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
    padding: theme.spacing.md,
  },
  concentrationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    alignSelf: 'stretch',
  },
  stats: {
    flexDirection: 'row',
    marginTop: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    width: '100%',
    paddingHorizontal: theme.spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: theme.colors.border,
  },
  injectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  doseInfo: {
    flexDirection: 'row',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
});