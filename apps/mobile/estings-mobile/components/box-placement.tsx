import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fonts, theme } from '@/constants/theme';
import type { CustomizationProduct } from '@/services/customization-api';

type Flower = { product: CustomizationProduct; quantity: number };
export type BoxSlots = (string | null)[];

// Keep surviving stems in place, then put any newly selected stems into free holes.
export function reconcileBoxSlots(previous: BoxSlots, flowers: Flower[]): BoxSlots {
  const remaining = new Map(flowers.map(({ product, quantity }) => [product.id, quantity]));
  const slots = previous.map(id => {
    const count = id ? remaining.get(id) : 0;
    if (!id || !count) return null;
    remaining.set(id, count - 1);
    return id;
  });
  for (const [id, count] of remaining) {
    for (let stem = 0; stem < count; stem++) {
      const empty = slots.indexOf(null);
      if (empty < 0) return slots;
      slots[empty] = id;
    }
  }
  return slots;
}

export function BoxPlacement({ slots, flowers, onSwap }: {
  slots: BoxSlots;
  flowers: Flower[];
  onSwap: (source: number, target: number) => void;
}) {
  const [source, setSource] = useState<number | null>(null);

  function chooseHole(hole: number) {
    if (source === null) {
      if (slots[hole]) setSource(hole);
      return;
    }
    if (source !== hole) onSwap(source, hole);
    setSource(null);
  }

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.heading}>Position your flowers</Text>
      <Text accessibilityLiveRegion="polite" style={styles.help}>
        {source === null
          ? 'Top view, with the back row first. Tap a flower, then a hole to move it or swap flowers.'
          : `Moving the flower in hole ${source + 1}. Choose a destination, or tap the same hole to cancel.`}
      </Text>
      {[0, 3, 6].map(start => (
        <View key={start} style={styles.row}>
          {slots.slice(start, start + 3).map((id, offset) => {
            const hole = start + offset;
            const product = flowers.find(flower => flower.product.id === id)?.product;
            const selected = hole === source;
            const disabled = !id && source === null;
            return (
              <Pressable
                key={hole}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={`Hole ${hole + 1}, ${product?.name ?? 'empty'}`}
                accessibilityState={{ selected, disabled }}
                onPress={() => chooseHole(hole)}
                style={[styles.slot, selected && styles.selected]}>
                <Text style={styles.label}>Hole {hole + 1}</Text>
                {product?.image_url && <Image source={{ uri: product.image_url }} contentFit="contain" style={styles.image} />}
                <Text style={styles.name}>{product?.name ?? 'Empty'}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 8, marginTop: 16 },
  heading: { color: theme.colors.text, fontFamily: Fonts.sansBold, fontSize: 18 },
  help: { color: theme.colors.textMuted, fontSize: 14, marginBottom: 4 },
  row: { flexDirection: 'row', gap: 6 },
  slot: { flex: 1, minWidth: 0, minHeight: 64, alignItems: 'center', justifyContent: 'center', padding: 6, gap: 3, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border },
  selected: { backgroundColor: theme.colors.greenSoft, borderColor: theme.colors.primary },
  label: { color: theme.colors.textMuted, fontSize: 12 },
  name: { color: theme.colors.text, fontFamily: Fonts.sansMedium, fontSize: 13, textAlign: 'center' },
  image: { width: 42, height: 42 },
});
