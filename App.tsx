
import React from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import AppNavigator from './src/navigation/AppNavigator';
import {Colors} from './src/theme';

const App = () => {
  return (
    <SafeAreaProvider>
      <StatusBar
        backgroundColor={Colors.background}
        barStyle="dark-content"
      />

      <AppNavigator />
    </SafeAreaProvider>
  );
};

export default App;
