import React from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { GlobalDateHeader } from '../../components/DatePicker';
import { TrackTabs } from '../../components/track/TrackTabs';
import { useStore } from '../../stores/useStore';
import { theme } from '../../constants/theme';

export default function TrackScreen() {
  const {
    selectedDate,
    setSelectedDate,
  } = useStore();

  return (
    <SafeAreaView style={styles.container}>
      <GlobalDateHeader
        variant="title"
        title="Track"
        selectedDate={selectedDate}
        onDateSelect={setSelectedDate}
      />
      
      <View style={styles.contentContainer}>
        <TrackTabs selectedDate={selectedDate} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  contentContainer: {
    flex: 1,
  },
});