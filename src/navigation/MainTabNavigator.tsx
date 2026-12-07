
import React from 'react';

import {Text} from 'react-native';

import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {MainTabParamList} from './types';

import {Colors} from '../theme';

import HomeScreen from '../features/home/screens/HomeScreen';
import QuranScreen from '../features/quran/screens/QuranScreen';
import AdhkarScreen from '../features/adhkar/screens/AdhkarScreen';
import QiblaScreen from '../features/qibla/screens/QiblaScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import TasbihScreen from '../features/tasbih/screens/TasbihScreen';
import PrayerScreen from '../features/prayer/screen/PrayerScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

const icons: Record<keyof MainTabParamList, string> = {
  Accueil: '⌂',
  Coran: '📖',
  Adhkar: '🤲',
  Qibla: '🧭',
  Profil: '👤',
  Tasbih: '📿',
  Prière: '🕌',
};

const MainTabNavigator = () => {
  const insets = useSafeAreaInsets();

  const bottomSpace = insets.bottom;

  return (
    <Tab.Navigator
      initialRouteName="Accueil"
      screenOptions={({route}) => ({
        headerShown: false,

        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,

        tabBarStyle: {
          height: 62 + bottomSpace,
          paddingTop: 6,
          paddingBottom: bottomSpace + 4,
          backgroundColor: Colors.white,
          borderTopColor: Colors.border,
          elevation: 0,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },

        tabBarIcon: ({focused}) => (
          <Text
            style={{
              fontSize: 21,
              opacity: focused ? 1 : 0.6,
            }}>
            {icons[route.name]}
          </Text>
        ),
      })}>

      <Tab.Screen
        name="Accueil"
        component={HomeScreen}
      />

      <Tab.Screen
        name="Coran"
        component={QuranScreen}
      />

      <Tab.Screen
        name="Adhkar"
        component={AdhkarScreen}
      />

      <Tab.Screen
        name="Qibla"
        component={QiblaScreen}
      />

      <Tab.Screen
        name="Profil"
        component={ProfileScreen}
      />

      <Tab.Screen
        name="Tasbih"
        component={TasbihScreen}
      />

      <Tab.Screen
        name="Prière"
        component={PrayerScreen}
      />

    </Tab.Navigator>
  );
};

export default MainTabNavigator;
