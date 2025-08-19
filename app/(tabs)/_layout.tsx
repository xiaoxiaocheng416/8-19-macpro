import { Tabs } from 'expo-router';
import { Home, Syringe, TrendingUp, User, Edit3 } from 'lucide-react-native';
import { View, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../constants/theme';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textLight,
        tabBarStyle: {
          backgroundColor: theme.colors.card,
          borderTopWidth: 1,
          borderTopColor: theme.colors.borderLight,
          paddingTop: theme.spacing.sm,
          paddingBottom: Platform.OS === 'ios' ? Math.max(insets.bottom, theme.spacing.sm) : theme.spacing.sm,
          height: Platform.OS === 'ios' ? 60 + Math.max(insets.bottom, theme.spacing.sm) : 70,
          ...theme.shadows.md,
        },
        tabBarLabelStyle: {
          fontSize: theme.fontSize.xs,
          fontWeight: '500',
          marginBottom: Platform.OS === 'ios' ? 0 : 2,
        },
        tabBarIconStyle: {
          marginTop: Platform.OS === 'ios' ? 2 : 0,
        },
        headerStyle: {
          backgroundColor: theme.colors.card,
        },
        headerTintColor: theme.colors.text,
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="track"
        options={{
          title: 'Track',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Edit3 size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="injection"
        options={{
          title: 'Injection',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Syringe size={size} color={color} />,
          href: null, // Hide from tab bar but keep accessible
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <TrendingUp size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerTitle: 'Settings',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}