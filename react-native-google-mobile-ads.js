// Local shim for react-native-google-mobile-ads to allow web bundling and previews.
// This file intentionally provides a minimal JS-only API surface so the web build doesn't try to load native code.

const noop = () => {};

const BannerAd = (props) => {
  // Simple visual placeholder for web preview
  return null;
};

const BannerAdSize = {
  ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER',
};

const InterstitialAd = {
  createForAdRequest: (unitId) => ({
    load: async () => {},
    show: async () => {},
    onAdEvent: (cb) => () => {},
  }),
};

const RewardedAd = {
  createForAdRequest: (unitId) => ({
    load: async () => {},
    show: async () => {},
    onAdEvent: (cb) => () => {},
  }),
};

const AdEventType = {
  LOADED: 'loaded',
  CLOSED: 'closed',
  USER_EARNED_REWARD: 'user_earned_reward',
};

const defaultExport = () => ({
  initialize: async () => {},
  setRequestConfiguration: async () => {},
});

module.exports = Object.assign(defaultExport, {
  default: defaultExport,
  BannerAd,
  BannerAdSize,
  InterstitialAd,
  RewardedAd,
  AdEventType,
});
