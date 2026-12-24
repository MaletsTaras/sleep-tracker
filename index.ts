import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';

import App from './App';

// Реєструє кореневий компонент і для Expo Go, і для зібраного APK.
registerRootComponent(App);

// Віджети головного екрана є лише на Android.
if (Platform.OS === 'android') {
  const { registerWidgets } = require('./src/widgets/taskHandler') as typeof import('./src/widgets/taskHandler');
  registerWidgets();
}
