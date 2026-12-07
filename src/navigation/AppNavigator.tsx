
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {NavigationContainer} from '@react-navigation/native';

import {RootStackParamList} from './types';
import WelcomeScreen from '../features/home/screens/WelcomeScreen';
import MainTabNavigator from './MainTabNavigator';
import NearbyMosquesScreen from '../features/prayer/screen/NearbyMosquesScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Welcome"
        screenOptions={{
          headerShown: false,
        }}>
        <Stack.Screen
          name="Welcome"
          component={WelcomeScreen}
        />
<Stack.Screen
  name="NearbyMosques"
  component={NearbyMosquesScreen
    
  }
  options={{title: 'Mosquées proches'}}
/>
        <Stack.Screen
          name="MainTabs"
          component={MainTabNavigator}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
