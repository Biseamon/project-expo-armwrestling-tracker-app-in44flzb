import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Switch, Image, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/lib/theme';
import { User, Settings, Moon, Sun, LogOut, Crown, Share2, MessageSquare, Camera, X, Zap } from 'lucide-react-native';
import { profileDB } from '@/lib/profile';
import { feedbackDB, syncFeedbackToCloud } from '@/lib/feedback';
import { shareExportedData } from '@/lib/export';
import { subscriptionManager, PREMIUM_PLANS, stripePaymentManager } from '@/lib/stripe-integration';
import { initializeAdMob, initializeStripe } from '@/lib/admob';
import { useState, useEffect, useContext } from 'react';

export default function Profile() {
  const { user, profile, signOut, updateProfile } = useAuth();
  const { colors, theme, setTheme, effectiveTheme } = useTheme();
  const router = useRouter();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    const initServices = async () => {
      await initializeAdMob();
      await initializeStripe();
    };
    initServices();
  }, []);

  useEffect(() => {
    const checkPremium = async () => {
      if (!user?.id) return;
      const sub = await subscriptionManager.getUserSubscription(user.id);
      setIsPremium(!!sub && sub.status === 'active');
    };
    checkPremium();
  }, [user?.id]);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/welcome');
        },
      },
    ]);
  };

  const handleWeightUnitToggle = async () => {
    const newUnit = profile?.weightUnit === 'kg' ? 'lbs' : 'kg';
    await updateProfile({ weightUnit: newUnit });
  };

  const handleUploadPhoto = async () => {
    if (!user) return;
    
    setUploadingPhoto(true);
    try {
      const photoUrl = await profileDB.uploadProfilePhoto(user.id);
      if (photoUrl) {
        await updateProfile({ profilePhoto: photoUrl });
        Alert.alert('Success', 'Profile photo updated!');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSendFeedback = async () => {
    if (!user?.id || !feedbackMessage.trim()) {
      Alert.alert('Error', 'Please enter your feedback');
      return;
    }

    setFeedbackLoading(true);
    try {
      await feedbackDB.create({
        userId: user.id,
        message: feedbackMessage,
      });
      await syncFeedbackToCloud(user.id, feedbackMessage);
      Alert.alert('Thank You!', 'Your feedback has been sent');
      setFeedbackMessage('');
      setShowFeedbackModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to send feedback');
    } finally {
      setFeedbackLoading(false);
    }
  };

  const handleExportData = async () => {
    if (!user?.id) return;
    try {
      const success = await shareExportedData(user.id, 'csv');
      if (success) {
        Alert.alert('Success', 'Data exported successfully');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to export data');
    }
  };

  const handleUpgrade = async (planId: string) => {
    if (!user?.id) return;
    setSelectedPlan(planId);
    setProcessingPayment(true);

    try {
      const paymentIntent = await stripePaymentManager.createPaymentIntent(planId, user.id);
      const success = await stripePaymentManager.presentPaymentFlow(paymentIntent.clientSecret);

      if (success) {
        await stripePaymentManager.completePayment(paymentIntent.intentId);
        const subscription = await subscriptionManager.createSubscription(user.id, planId);
        setIsPremium(true);
        Alert.alert('Success', 'Welcome to Premium! 🎉');
        setShowPremiumModal(false);
      }
    } catch (error) {
      Alert.alert('Error', 'Payment failed. Please try again.');
    } finally {
      setProcessingPayment(false);
      setSelectedPlan(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable onPress={handleUploadPhoto} disabled={uploadingPhoto} style={styles.avatarContainer}>
            {profile?.profilePhoto ? (
              <Image source={{ uri: profile.profilePhoto }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                <User size={40} color="#FFFFFF" />
              </View>
            )}
            <View style={[styles.cameraButton, { backgroundColor: colors.primary }]}>
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Camera size={16} color="#FFFFFF" />
              )}
            </View>
          </Pressable>
          <Text style={[styles.email, { color: colors.text }]}>{user?.email}</Text>
          {profile?.isPremium && (
            <View style={[styles.premiumBadge, { backgroundColor: colors.primary }]}>
              <Crown size={16} color="#FFFFFF" />
              <Text style={styles.premiumText}>Premium</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Settings</Text>

          <Pressable
            style={[styles.settingItem, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={styles.settingLeft}>
              {effectiveTheme === 'dark' ? (
                <Moon size={20} color={colors.text} />
              ) : (
                <Sun size={20} color={colors.text} />
              )}
              <Text style={[styles.settingText, { color: colors.text }]}>Dark Mode</Text>
            </View>
            <Switch
              value={effectiveTheme === 'dark'}
              onValueChange={value => setTheme(value ? 'dark' : 'light')}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </Pressable>

          <Pressable
            style={[styles.settingItem, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={styles.settingLeft}>
              <Settings size={20} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>
                Weight Unit: {profile?.weightUnit?.toUpperCase() || 'KG'}
              </Text>
            </View>
            <Switch
              value={profile?.weightUnit === 'lbs'}
              onValueChange={handleWeightUnitToggle}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </Pressable>
        </View>

        {!isPremium && (
          <View style={styles.section}>
            <Pressable
              style={[styles.premiumPromoCard, { backgroundColor: colors.primary }]}
              onPress={() => setShowPremiumModal(true)}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Zap size={24} color="#FFFFFF" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.premiumPromoTitle, { color: '#FFFFFF' }]}>
                    Unlock Premium
                  </Text>
                  <Text style={[styles.premiumPromoDescription, { color: '#FFFFFF' }]}>
                    Advanced graphs, analytics & more
                  </Text>
                </View>
              </View>
            </Pressable>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>More</Text>

          <Pressable
            style={[styles.settingItem, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={handleExportData}
          >
            <View style={styles.settingLeft}>
              <Share2 size={20} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>Export Data</Text>
            </View>
          </Pressable>

          <Pressable
            style={[styles.settingItem, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => setShowFeedbackModal(true)}
          >
            <View style={styles.settingLeft}>
              <MessageSquare size={20} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>Send Feedback</Text>
            </View>
          </Pressable>

          <Pressable
            style={[styles.settingItem, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/(auth)/how-to-use')}
          >
            <View style={styles.settingLeft}>
              <MessageSquare size={20} color={colors.text} />
              <Text style={[styles.settingText, { color: colors.text }]}>How to Use</Text>
            </View>
          </Pressable>

          <Pressable
            style={[styles.settingItem, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={handleSignOut}
          >
            <View style={styles.settingLeft}>
              <LogOut size={20} color={colors.error} />
              <Text style={[styles.settingText, { color: colors.error }]}>Sign Out</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>

      {/* Feedback Modal */}
      <Modal visible={showFeedbackModal} animationType="slide" transparent={true}>
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Send Feedback</Text>
            <Pressable onPress={() => setShowFeedbackModal(false)}>
              <X size={24} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.modalContent}>
            <TextInput
              style={[
                styles.feedbackInput,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Tell us what you think..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={8}
              value={feedbackMessage}
              onChangeText={setFeedbackMessage}
              editable={!feedbackLoading}
            />

            <Pressable
              style={[
                styles.feedbackButton,
                {
                  backgroundColor: colors.primary,
                  opacity: feedbackLoading ? 0.7 : 1,
                },
              ]}
              onPress={handleSendFeedback}
              disabled={feedbackLoading}
            >
              <Text style={[styles.feedbackButtonText, { color: colors.primaryText }]}>
                {feedbackLoading ? 'Sending...' : 'Send Feedback'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      {/* Premium Modal */}
      <Modal visible={showPremiumModal} animationType="slide" transparent={true}>
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Premium Plans</Text>
            <Pressable onPress={() => setShowPremiumModal(false)}>
              <X size={24} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.modalContent}>
            {PREMIUM_PLANS.map((plan) => (
              <Pressable
                key={plan.id}
                style={[
                  styles.planCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: selectedPlan === plan.id ? colors.primary : colors.border,
                    borderWidth: 2,
                  },
                ]}
                onPress={() => handleUpgrade(plan.id)}
                disabled={processingPayment}
              >
                <View style={{ marginBottom: 16 }}>
                  <Text style={[styles.planName, { color: colors.text }]}>{plan.name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 8 }}>
                    <Text style={[styles.planPrice, { color: colors.primary }]}>
                      ${(plan.price / 100).toFixed(2)}
                    </Text>
                    <Text style={[styles.planPeriod, { color: colors.textSecondary }]}>
                      /{plan.billingPeriod === 'monthly' ? 'month' : 'year'}
                    </Text>
                  </View>
                </View>

                {plan.features.map((feature, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', marginBottom: 8, alignItems: 'center' }}>
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: colors.primary,
                        marginRight: 10,
                      }}
                    />
                    <Text style={[styles.planFeature, { color: colors.text }]}>{feature}</Text>
                  </View>
                ))}

                <Pressable
                  style={[
                    styles.planButton,
                    {
                      backgroundColor: selectedPlan === plan.id ? colors.primary : colors.card,
                      borderColor: colors.primary,
                      borderWidth: 1,
                      marginTop: 16,
                      opacity: processingPayment && selectedPlan === plan.id ? 0.7 : 1,
                    },
                  ]}
                  disabled={processingPayment}
                >
                  <Text
                    style={[
                      styles.planButtonText,
                      {
                        color:
                          selectedPlan === plan.id
                            ? colors.primaryText
                            : colors.primary,
                      },
                    ]}
                  >
                    {processingPayment && selectedPlan === plan.id
                      ? 'Processing...'
                      : 'Upgrade'}
                  </Text>
                </Pressable>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  profileCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 24,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  email: {
    fontSize: 18,
    fontWeight: '600',
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 12,
  },
  premiumText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingText: {
    fontSize: 16,
    fontWeight: '600',
  },
  premiumPromoCard: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  premiumPromoTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  premiumPromoDescription: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
    opacity: 0.9,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  feedbackInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  feedbackButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  feedbackButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  planCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  planName: {
    fontSize: 16,
    fontWeight: '700',
  },
  planPrice: {
    fontSize: 28,
    fontWeight: '700',
  },
  planPeriod: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  planFeature: {
    fontSize: 13,
    fontWeight: '500',
  },
  planButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  planButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
