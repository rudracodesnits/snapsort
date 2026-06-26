module.exports = {
  presets: ['module:metro-react-native-babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: ['.ios.ts', '.android.ts', '.ts', '.ios.tsx', '.android.tsx', '.tsx', '.json'],
        alias: {
          '@app': './src/app',
          '@core': './src/core',
          '@shared': './src/shared',
          '@features': './src/features',
          '@services': './src/services',
        },
      },
    ],
    '@babel/plugin-transform-private-methods',
    '@babel/plugin-transform-class-properties',
    'react-native-reanimated/plugin',
  ],
};
