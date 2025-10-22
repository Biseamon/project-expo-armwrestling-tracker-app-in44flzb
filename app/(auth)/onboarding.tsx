import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/lib/theme';
import { Target, TrendingUp, Calendar, Award } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const slides = [
  {
    icon: Target,
    title: 'Track Your Workouts',
    description: 'Log every training session with detailed metrics and track your progress over time.',
  },
  {
    icon: TrendingUp,
    title: 'Monitor Progress',
    description: 'View comprehensive graphs showing your strength, frequency, and performance improvements.',
  },
  {
    icon: Calendar,
    title: 'Schedule Training',
    description: 'Plan your workout cycles and get reminders to stay on track with your goals.',
  },
  {
    icon: Award,
    title: 'Achieve Goals',
    description: 'Set personal records, compete with yourself, and become the champion you want to be.',
  },
];

export default function Onboarding() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { updateProfile } = useAuth();
  const router = useRouter();
  const { colors } = useTheme();

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      handleFinish();
    }
  };

  const handleSkip = () => {
    handleFinish();
  };

  const handleFinish = async () => {
    await updateProfile({ hasCompletedOnboarding: true });
    router.replace('/(tabs)/home');
  };

  const currentSlide = slides[currentIndex];
  const Icon = currentSlide.icon;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={['#FF6B35', '#FF8C61']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Icon size={80} color="#FFFFFF" strokeWidth={1.5} />
          </View>

          <Text style={styles.title}>{currentSlide.title}</Text>
          <Text style={styles.description}>{currentSlide.description}</Text>

          <View style={styles.pagination}>
            {slides.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  { opacity: index === currentIndex ? 1 : 0.3 },
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.buttons}>
          {currentIndex < slides.length - 1 && (
            <Pressable style={styles.skipButton} onPress={handleSkip}>
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          )}

          <Pressable style={[styles.button]} onPress={handleNext}>
            <Text style={styles.buttonText}>
              {currentIndex < slides.length - 1 ? 'Next' : 'Get Started'}
            </Text>
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  iconContainer: {
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 26,
    paddingHorizontal: 20,
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 40,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  buttons: {
    gap: 12,
    marginBottom: 40,
  },
  skipButton: {
    padding: 12,
    alignItems: 'center',
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  button: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FF6B35',
  },
});
