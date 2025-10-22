const { getDefaultConfig } = require('@expo/metro-config');
const path = require('path');

const exclusionList = require('metro-config/src/defaults/exclusionList');

const config = getDefaultConfig(__dirname);

config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  'react-native-google-mobile-ads': path.resolve(__dirname, 'react-native-google-mobile-ads.js'),
};

// Exclude the native-only package from the web bundling process
config.resolver.blacklistRE = exclusionList([
  /node_modules\/react-native-google-mobile-ads\/.*$/,
]);

config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname)];

module.exports = config;
