import { StyleSheet, Text, View } from 'react-native';
import { Fonts, theme } from '@/constants/theme';

export function SalePriceDetail({ originalPrice, percent }: { originalPrice?: string; percent: number }) {
  if (!originalPrice && !percent) return null;
  return (
    <View style={styles.group}>
      {originalPrice ? <Text style={styles.original}>{originalPrice}</Text> : null}
      {percent > 0 && <Text accessibilityLabel={`${percent}% off`} style={styles.badge}>−{percent}%</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', maxWidth: '100%', gap: 4 },
  original: { fontFamily: Fonts.sansMedium, color: theme.colors.textMuted, fontSize: 12, textDecorationLine: 'line-through' },
  badge: { fontFamily: Fonts.sansBold, fontSize: 10, color: '#006B4B', backgroundColor: '#E4F4EC', borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2 },
});
