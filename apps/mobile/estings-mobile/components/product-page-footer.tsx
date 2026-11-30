import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/constants/theme';

type Props = { loading: boolean; more: boolean; failed: boolean; onLoad: () => void };

export function ProductPageFooter({ loading, more, failed, onLoad }: Props) {
  return (
    <View style={styles.footer} accessibilityLiveRegion="polite">
      {loading ? <ActivityIndicator size="small" color={theme.colors.primary} /> : null}
      {loading || (!more && !failed) ? (
        <Text style={styles.label}>{loading ? 'Loading more products…' : 'You’ve seen all products'}</Text>
      ) : (
        <Pressable accessibilityRole="button" onPress={onLoad} style={styles.button}>
          <Text style={styles.label}>{failed ? 'Couldn’t load more products. Tap to retry' : 'Load more products'}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 52 },
  button: { padding: 14 },
  label: { color: theme.colors.primary, textAlign: 'center' },
});
