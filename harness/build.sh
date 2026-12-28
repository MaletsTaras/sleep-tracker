#!/bin/bash
# Збирає тестовий стенд: застосунок + імітація react-native на DOM -> dist/app.js
export NODE_PATH=/opt/npm-tools/node_modules
cd "$(dirname "$0")"
/opt/npm-tools/node_modules/.bin/esbuild entry.tsx --bundle --format=iife --platform=browser --target=chrome120 \
  --jsx=automatic --tsconfig-raw='{"compilerOptions":{"jsx":"react-jsx"}}' --outfile=dist/app.js \
  --define:process.env.NODE_ENV='"development"' --define:__DEV__=true \
  --alias:react=/opt/npm-tools/node_modules/react --alias:react-native=./shim/rn.tsx --alias:react-native-svg=./shim/svg.tsx \
  --alias:react-native-safe-area-context=./shim/misc.tsx --alias:expo-linear-gradient=./shim/misc.tsx \
  --alias:expo-font=./shim/misc.tsx --alias:expo-splash-screen=./shim/misc.tsx --alias:expo-status-bar=./shim/misc.tsx \
  --alias:expo-system-ui=./shim/misc.tsx --alias:expo-haptics=./shim/misc.tsx --alias:expo-constants=./shim/misc.tsx \
  --alias:expo-clipboard=./shim/misc.tsx --alias:expo-notifications=./shim/notifications.ts --alias:react-native-android-widget=./shim/widgets.tsx --alias:expo-localization=./shim/localization.ts --loader:.otf=empty --log-level=warning
mkdir -p dist/fonts && cp index.html dist/index.html && cp ../assets/fonts/*.otf dist/fonts/
/opt/npm-tools/node_modules/.bin/esbuild widgets.tsx --bundle --format=iife --platform=browser --target=chrome120 \
  --jsx=automatic --tsconfig-raw='{"compilerOptions":{"jsx":"react-jsx"}}' --outfile=dist/widgets.js \
  --define:process.env.NODE_ENV='"development"' \
  --alias:react=/opt/npm-tools/node_modules/react --alias:react-native-android-widget=./shim/widgets.tsx --log-level=warning
sed 's/app\.js/widgets.js/' index.html > dist/widgets.html
