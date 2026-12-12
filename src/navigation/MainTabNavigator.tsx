
import React from 'react';
import {Text} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import {MainTabParamList} from './types';
import {Colors} from '../theme';

import HomeScreen from '../features/home/screens/HomeScreen';
import QuranScreen from '../features/quran/screens/QuranScreen';
import AdhkarScreen from '../features/adhkar/screens/AdhkarScreen';
import QiblaScreen from '../features/qibla/screens/QiblaScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import TasbihScreen from '../features/tasbih/screens/TasbihScreen';
import PrayerScreen from '../features/prayer/screen/PrayerScreen';


import QuranNavigator from '../features/quran/navigation/QuranNavigator';
import HijriCalendarScreen from '../features/calendar/screens/HijriCalendarScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

const icons: Record<keyof MainTabParamList, string> = {
  Accueil: '⌂',
  Quran: '📖',
  Adhkar: '🤲',
  Qibla: '🧭',
  Profil: '👤',
  Tasbih: '📿',
  Prière: '🕌',
  HijriCalendar: '📅',
};

const MainTabNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName="Accueil"
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,

        // Laisse React Navigation gérer automatiquement
        // la zone de navigation système Android.
        tabBarStyle: {
          paddingTop: 6,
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
      <Tab.Screen name="Accueil" component={HomeScreen} />
      <Tab.Screen name="Quran" component={QuranNavigator} />
      <Tab.Screen name="Adhkar" component={AdhkarScreen} />
      <Tab.Screen name="Qibla" component={QiblaScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
      <Tab.Screen name="Tasbih" component={TasbihScreen} />
           <Tab.Screen
        name="HijriCalendar"
        component={HijriCalendarScreen}
      />
      <Tab.Screen name="Prière" component={PrayerScreen} />
    </Tab.Navigator>
  );
};

export default MainTabNavigator;
