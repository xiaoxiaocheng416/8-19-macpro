import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../../constants/theme';
import { Typography } from '../ui';
import { Syringe, Scale, Heart, Utensils } from 'lucide-react-native';
import { InjectionTab } from './InjectionTab';
import { WeightTab } from './WeightTab';
import { SideEffectsTab } from './SideEffectsTab';
import { NutritionTab } from './NutritionTab';

// Tab definitions with theme colors - Updated architecture
const tabs = [
  { 
    id: 'injection' as const, 
    label: 'Injection', 
    icon: Syringe, 
    color: theme.colors.primary 
  },
  { 
    id: 'weight' as const, 
    label: 'Weight', 
    icon: Scale, 
    color: theme.colors.info 
  },
  { 
    id: 'sideEffects' as const, 
    label: 'Side Effects', 
    icon: Heart, 
    color: theme.colors.success 
  },
  { 
    id: 'nutrition' as const, 
    label: 'Nutrition', 
    icon: Utensils, 
    color: theme.colors.warning 
  },
];

type TabId = typeof tabs[number]['id'];

interface TrackTabsProps {
  selectedDate: Date;
}

export function TrackTabs({ selectedDate }: TrackTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>('injection');

  const renderTabContent = () => {
    // 渲染各个Tab的内容组件
    switch (activeTab) {
      case 'injection':
        return <InjectionTab selectedDate={selectedDate} />;
      case 'weight':
        return <WeightTab selectedDate={selectedDate} />;
      case 'sideEffects':
        return <SideEffectsTab selectedDate={selectedDate} />;
      case 'nutrition':
        return <NutritionTab selectedDate={selectedDate} />;
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          const IconComponent = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tabButton,
                isActive && styles.tabButtonActive
              ]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.7}
            >
              <IconComponent 
                size={20} 
                color={isActive ? tab.color : theme.colors.textSecondary} 
              />
              <Typography 
                variant="caption" 
                weight={isActive ? "semibold" : "regular"}
                style={{ 
                  color: isActive ? tab.color : theme.colors.textSecondary,
                  marginTop: theme.spacing.xs 
                }}
              >
                {tab.label}
              </Typography>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Tab Content - Only render active tab (lazy loading) */}
      <View style={styles.tabContent}>
        {renderTabContent()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.card,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    ...theme.shadows.sm,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginHorizontal: theme.spacing.xs,
  },
  tabButtonActive: {
    backgroundColor: theme.colors.background,
    ...theme.shadows.sm,
  },
  tabContent: {
    flex: 1,
    padding: theme.spacing.md,
  },
  placeholderContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
});