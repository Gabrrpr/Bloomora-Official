import { useEffect, useState } from 'react';
import { AccessibilityInfo, DeviceEventEmitter, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fonts, theme } from '@/constants/theme';

const event = 'bloomora.showToast';

export function showAppToast(message: string) {
  DeviceEventEmitter.emit(event, message);
}

export function AppToast() {
  const [message, setMessage] = useState('');
  const insets = useSafeAreaInsets();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const subscription = DeviceEventEmitter.addListener(event, (next: string) => {
      clearTimeout(timer);
      setMessage(next);
      AccessibilityInfo.announceForAccessibility(next);
      timer = setTimeout(() => setMessage(''), 2800);
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, []);
  if (!message) return null;
  return (
    <View pointerEvents="none" style={[styles.toast, { bottom: insets.bottom + 94 }]}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '88%', zIndex: 100, elevation: 8, backgroundColor: theme.colors.primary, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 20 },
  text: { fontFamily: Fonts.sansSemiBold, color: theme.colors.white, textAlign: 'center' },
});
