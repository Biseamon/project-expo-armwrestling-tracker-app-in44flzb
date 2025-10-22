import { Platform } from 'react-native';

// AdMob Ad Unit IDs (replace with your actual IDs)
export const AD_UNIT_IDS = {
  // Test ads (replace with real IDs in production)
  banner: Platform.OS === 'ios'
    ? 'ca-app-pub-3940256099942544/2934735716' // iOS test banner
    : 'ca-app-pub-3940256099942544/6300978111', // Android test banner
  interstitial: Platform.OS === 'ios'
    ? 'ca-app-pub-3940256099942544/4411468910' // iOS test interstitial
    : 'ca-app-pub-3940256099942544/1033173712', // Android test interstitial
  rewarded: Platform.OS === 'ios'
    ? 'ca-app-pub-3940256099942544/5224354917' // iOS test rewarded
    : 'ca-app-pub-3940256099942544/5354046379', // Android test rewarded
};

export async function initializeAdMob() {
  if (Platform.OS === 'web') {
    console.log('[AdMob] Skipping initialization on web');
    return;
  }

  try {
    // Dynamically import the native module only on native platforms
    const GoogleMobileAds = (await import('react-native-google-mobile-ads')).default;
    await GoogleMobileAds().initialize();
    console.log('[AdMob] Initialized successfully');
  } catch (error) {
    console.error('[AdMob] Initialization failed or module not available:', error);
  }
}

export async function requestUserPermission() {
  if (Platform.OS === 'web') return;
  try {
    const GoogleMobileAds = (await import('react-native-google-mobile-ads')).default;
    await GoogleMobileAds().setRequestConfiguration({
      keywords: ['fitness', 'gym', 'workout'],
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
      maxAdContentRating: 'G' as any,
    });
    console.log('[AdMob] Request configuration set');
  } catch (error) {
    console.error('[AdMob] Failed to set request configuration:', error);
  }
}

// Mock implementations remain for web and testing. Native functionality will be used on devices.
export const interstitialAdManager = {
  showInterstitial: async () => {
    if (Platform.OS === 'web') {
      console.log('[AdMob] (web) Interstitial ad would show here');
      return;
    }

    try {
      const { Ads, InterstitialAd } = await import('react-native-google-mobile-ads');
      // Implement native interstitial flow here when integrating fully
      console.log('[AdMob] Native interstitial show (placeholder)');
    } catch (err) {
      console.log('[AdMob] Interstitial not available, using mock');
    }
  },

  canShowInterstitial: () => {
    return Math.random() > 0.5; // 50% chance to show ads
  },
};

export const rewardedAdManager = {
  showRewardedAd: async (): Promise<boolean> => {
    if (Platform.OS === 'web') {
      console.log('[AdMob] (web) Rewarded ad would show here');
      return true;
    }

    try {
      // Native rewarded ad logic would go here
      console.log('[AdMob] Native rewarded ad (placeholder)');
      return true;
    } catch (err) {
      console.log('[AdMob] Rewarded not available, using mock');
      return true;
    }
  },

  canShowRewardedAd: () => {
    return true; // Always allow rewarded ad attempts
  },
};

export const adFrequencyManager = {
  lastInterstitialTime: 0,
  interstitialMinInterval: 60000, // 1 minute between interstitials

  shouldShowInterstitial(): boolean {
    const now = Date.now();
    if (now - this.lastInterstitialTime < this.interstitialMinInterval) {
      return false;
    }
    this.lastInterstitialTime = now;
    return true;
  },

  resetInterstitialTimer() {
    this.lastInterstitialTime = 0;
  },
};