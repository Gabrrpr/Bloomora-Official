import { Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentType } from 'react';
import { ActivityIndicator, AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Flower2 } from 'lucide-react-native';

import { PrimaryButton } from '@/components/bloom-ui';
import { Fonts, theme } from '@/constants/theme';
import { isCustomizationEnabled } from '@/services/customization-api';

type Availability = 'loading' | 'enabled' | 'disabled' | 'error';

export function withCustomizationAvailability(Screen: ComponentType) {
  return function CustomizationScreen() {
    const [status, setStatus] = useState<Availability>('loading');
    const latestRequest = useRef(0);

    const refresh = useCallback(async () => {
      const request = ++latestRequest.current;
      try {
        const { enabled } = await isCustomizationEnabled();
        if (request === latestRequest.current) setStatus(enabled === true ? 'enabled' : 'disabled');
      } catch {
        if (request === latestRequest.current) setStatus('error');
      }
    }, []);

    useFocusEffect(useCallback(() => {
      void refresh();
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'active') void refresh();
      });
      const timer = setInterval(() => {
        if (AppState.currentState === 'active') void refresh();
      }, 30000);
      return () => {
        latestRequest.current++;
        clearInterval(timer);
        subscription.remove();
      };
    }, [refresh]));

    if (status === 'enabled') return <Screen />;
    if (status === 'loading') {
      return (
        <View style={styles.loading}>
          <ActivityIndicator accessibilityLabel="Checking availability" color={theme.colors.primary} />
        </View>
      );
    }
    return <Redirect href={{ pathname: '/(tabs)/generate', params: { notice: status } }} />;
  };
}

export type CreateNotice = 'disabled' | 'error';

export function CreateNoticeCard({ notice, onClose }: { notice: CreateNotice; onClose: () => void }) {
  const paused = notice === 'disabled';
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.icon}><Flower2 size={28} color={theme.colors.primaryDark} /></View>
          <Text accessibilityRole="header" style={styles.title}>
            {paused ? 'Custom creations will be back soon' : 'Check your connection'}
          </Text>
          <Text style={styles.body}>
            {paused
              ? 'We’re taking a short break from custom arrangements. You can still explore both ways to design your own.'
              : 'We couldn’t check if custom arrangements are open. Tap a creation method to try again.'}
          </Text>
          <PrimaryButton label="Keep exploring" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center' },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(21, 40, 29, 0.42)' },
  card: { width: '100%', maxWidth: 380, borderRadius: 24, padding: 24, gap: 14, backgroundColor: theme.colors.surface },
  icon: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', width: 54, height: 54, borderRadius: 27, backgroundColor: theme.colors.greenSoft },
  title: { fontFamily: Fonts.sansBold, fontSize: 23, color: theme.colors.text, textAlign: 'center' },
  body: { fontFamily: Fonts.sans, fontSize: 15, lineHeight: 22, color: theme.colors.textMuted, textAlign: 'center', marginBottom: 4 },
});
