import React, { useEffect, useState } from 'react';
import { View, Platform } from 'react-native';

// Banner Ad Component (dynamic import to avoid web/native bundling issues)
export const BannerAd: React.FC<{ adUnitId: string }> = ({ adUnitId }) => {
  const [BannerComponent, setBannerComponent] = useState<any>(null);
  const [bannerSize, setBannerSize] = useState<any>(null);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    let mounted = true;

    const load = async () => {
      try {
        const moduleName = 'react-native' + '-google-mobile-ads';
        const mod = await import(moduleName);
        if (!mounted) return;
        setBannerComponent(() => mod.BannerAd);
        setBannerSize(mod.BannerAdSize);
      } catch (error) {
        console.log('[BannerAd] Module not available on this platform', error);
      }
    };

    load();

    return () => {
      mounted = false;
    };
  }, []);

  if (Platform.OS === 'web') return null;
  if (!BannerComponent || !bannerSize) return null;

  const Banner = BannerComponent;

  return (
    <View style={{ alignItems: 'center', marginVertical: 16 }}>
      <Banner
        unitId={adUnitId}
        size={bannerSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => console.log('[BannerAd] Ad loaded')}
        onAdFailedToLoad={(error: any) => console.log('[BannerAd] Error:', error)}
      />
    </View>
  );
};

export default BannerAd;
