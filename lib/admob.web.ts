import { Platform } from 'react-native';

export const AD_UNIT_IDS = {
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5354046379',
};

export async function initializeAdMob() {
  console.log('[AdMob][web] Skipping initialization on web');
}

export async function requestUserPermission() {
  console.log('[AdMob][web] Request permission skipped on web');
}

export const interstitialAdManager = {
  showInterstitial: async () => {
    console.log('[AdMob][web] Interstitial ad placeholder');
  },
  canShowInterstitial: () => false,
};

export const rewardedAdManager = {
  showRewardedAd: async (): Promise<boolean> => {
    console.log('[AdMob][web] Rewarded ad placeholder');
    return true;
  },
  canShowRewardedAd: () => false,
};

export const adFrequencyManager = {
  lastInterstitialTime: 0,
  interstitialMinInterval: 60000,
  shouldShowInterstitial(): boolean {
    return false;
  },
  resetInterstitialTimer() {
    this.lastInterstitialTime = 0;
  },
};
