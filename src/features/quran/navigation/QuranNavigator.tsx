
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import QuranScreen from '../screens/QuranScreen';
import SurahReaderScreen from '../screens/SurahReaderScreen';
import QuranBookmarksScreen from '../screens/QuranBookmarksScreen';
import MushafReaderScreen from '../screens/MushafReaderScreen';

export type QuranStackParamList = {
  QuranHome: undefined;
  QuranReader: {
    surahNumber: number;
    initialAyah?: number;
  };
  QuranBookmarks: undefined;

  // Nouveau lecteur indépendant Warsh
  WarshMushaf: undefined;
};

const Stack = createNativeStackNavigator<QuranStackParamList>();

export default function QuranNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="QuranHome"
      screenOptions={{
        headerShown: false,
        contentStyle: {backgroundColor: '#F7F8F4'},
        animation: 'slide_from_right',
      }}>

      <Stack.Screen
        name="QuranHome"
        component={QuranScreen}
      />

      <Stack.Screen
        name="QuranReader"
        component={SurahReaderScreen}
      />

      <Stack.Screen
        name="QuranBookmarks"
        component={QuranBookmarksScreen}
      />

      <Stack.Screen
        name="WarshMushaf"
        component={MushafReaderScreen}
      />

    </Stack.Navigator>
  );
}
