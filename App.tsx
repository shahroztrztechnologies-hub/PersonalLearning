/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { StatusBar, StyleSheet, useColorScheme } from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { HomeScreen } from '@features/home';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SafeAreaProvider style={styles.container}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <HomeScreen />
      </SafeAreaProvider>
    </SafeAreaProvider>
  );
}

/*function AppContent() {
  const safeAreaInsets = useSafeAreaInsets();

  return (
    <SafeAreaProvider style={styles.container}>
      <NewAppScreen
        templateFileName="App.tsx"
        safeAreaInsets={safeAreaInsets}
      />
    </SafeAreaProvider>
  );
}
*/
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;
