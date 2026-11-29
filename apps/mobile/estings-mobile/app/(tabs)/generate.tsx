import { useIsFocused } from '@react-navigation/native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ArrowRight, Shuffle, Sparkles } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Image, Platform, Pressable, StyleSheet, Text, ToastAndroid, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation, interpolate, useAnimatedRef, useAnimatedStyle, useReducedMotion, useScrollViewOffset,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CreateNoticeCard, type CreateNotice } from '@/components/customization-availability';
import { AppBrandHeader } from '@/components/app-brand-header';
import { getFloatingTabBarBounds } from '@/components/floating-tab-bar';
import { FloatingProductSearch } from '@/components/floating-product-search';
import { Fonts, theme } from '@/constants/theme';
import { isCustomizationEnabled } from '@/services/customization-api';
import { getAuthSession } from '@/services/auth-session';

const METHOD_CARDS = [
  {
    accent: '#D94E78',
    iconBackground: 'rgba(217, 78, 120, 0.1)',
    description: 'Write your idea and let the content-based algorithm preview a bouquet concept.',
    route: '/create/describe',
    icon: Sparkles,
    title: 'Describe Your Arrangement',
  },
  {
    accent: theme.colors.primaryDark,
    iconBackground: 'rgba(46, 139, 52, 0.1)',
    description: 'Hand-pick each part of the bouquet step by step.',
    route: '/create/mix-and-match',
    icon: Shuffle,
    title: 'Mix and Match',
  },
] as const;

const ARRANGEMENTS = [
  { name: 'Bouquet', image: require('@/assets/images/make-it-personal/arrangement_bouquet.webp') },
  { name: 'Vase', image: require('@/assets/images/make-it-personal/arrangement_vase.webp') },
  { name: 'Flower box', image: require('@/assets/images/make-it-personal/arrangement_box.webp') },
];

export default function GenerateScreen() {
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const [wrappedTitles, setWrappedTitles] = useState<Record<string, boolean>>({});
  function reportTitleWrap(route: string, wrapped: boolean) {
    setWrappedTitles(previous => Boolean(previous[route]) === wrapped ? previous : { ...previous, [route]: wrapped });
  }
  const compactCards = width / fontScale <= 480;
  const tablet = width >= 768 && Math.min(width, height) >= 600;
  const pairedCards = tablet && width / fontScale >= 860;
  const wideIntro = pairedCards && width > height && width / fontScale >= 1024;
  const tabBar = getFloatingTabBarBounds(height, insets.bottom);
  const params = useLocalSearchParams<{ notice?: string; frame?: string }>();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useScrollViewOffset(scrollRef);
  const reducedMotion = useReducedMotion();
  const [choicesY, setChoicesY] = useState(0);
  const galleryMotion = useAnimatedStyle(() => ({
    transform: [{ translateY: reducedMotion ? 0 : interpolate(scrollY.value, [0, 220], [0, 9], Extrapolation.CLAMP) }],
  }));
  const choicesMotion = useAnimatedStyle(() => ({
    transform: [{ scale: reducedMotion ? 1 : interpolate(scrollY.value, [0, 145], [0.985, 1], Extrapolation.CLAMP) }],
  }));
  useEffect(() => {
    if (params.frame === 'selection' && choicesY > 0 && isFocused) {
      scrollRef.current?.scrollTo({ y: choicesY, animated: false });
      router.setParams({ frame: '' });
    }
  }, [choicesY, isFocused, params.frame, scrollRef]);
  const [notice, setNotice] = useState<CreateNotice | null>(null);
  const requestId = useRef(0);
  useFocusEffect(useCallback(() => {
    return () => { requestId.current++; };
  }, []));
  const activeNotice = notice ?? (params.notice === 'disabled' || params.notice === 'error' ? params.notice : null);
  const closeNotice = () => {
    setNotice(null);
    if (params.notice) router.setParams({ notice: '' });
  };
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const handleOpenCreationMethod = useCallback(async (route: '/create/describe' | '/create/mix-and-match') => {
    const request = ++requestId.current;
    try {
      const { enabled } = await isCustomizationEnabled();
      if (request !== requestId.current) return;
      if (enabled !== true) {
        setNotice('disabled');
        return;
      }
    } catch {
      if (request === requestId.current) setNotice('error');
      return;
    }

    const session = await getAuthSession();
    if (request !== requestId.current) return;
    if (!session) {
      showSignInToast();
      return;
    }

    router.push(route);
  }, []);

  return (
    <View style={styles.screen}>
      <Animated.ScrollView ref={scrollRef} scrollEventThrottle={16} contentContainerStyle={{ flexGrow: 1, paddingBottom: tabBar.bottom + tabBar.height }} contentInsetAdjustmentBehavior="never">
        <AppBrandHeader onSearchPress={() => setIsSearchOpen(true)} />
        <View style={[styles.content, tablet && styles.tabletContent, wideIntro && styles.wideIntro]}>
          <View style={[styles.selectionIntro, wideIntro && styles.introColumn]}>
            <Text style={styles.storyEyebrow}>Choose how you style it</Text>
            <Text accessibilityRole="header" style={styles.selectionTitle}>
              So, how do you want to <Text style={styles.selectionTitleAccent}>create?</Text>
            </Text>
            <Text style={styles.selectionBody}>Start with a written idea powered by content-based AI, or build every detail by hand.</Text>
          </View>
          <View style={[styles.gallery, wideIntro && styles.galleryColumn]}>
            {ARRANGEMENTS.map(({ name, image }) => (
              <View key={name} style={styles.sample}>
                <View style={styles.photoFrame}>
                  <Animated.View style={[styles.photoInset, galleryMotion]}>
                    <Image source={image} accessible={false} resizeMode="contain" style={styles.photo} />
                  </Animated.View>
                </View>
                <Text style={styles.caption}>{name}</Text>
              </View>
            ))}
          </View>
        </View>
        <View onLayout={({ nativeEvent }) => setChoicesY(nativeEvent.layout.y)} style={[styles.choices, tablet && styles.tabletChoices]}>
          <Animated.View style={[styles.methodList, pairedCards && styles.pairedCards, choicesMotion]}>
            {METHOD_CARDS.map(({ route, title, description, accent, iconBackground, icon: Icon }) => (
              <Pressable
                key={route}
                accessibilityRole="button"
                accessibilityLabel={title}
                accessibilityHint={description}
                onPress={() => void handleOpenCreationMethod(route)}
                style={({ pressed }) => [styles.methodCard, compactCards && wrappedTitles[route] && styles.wrappedCard, pairedCards && styles.pairedCard, pressed && styles.methodCardPressed]}>
                <View style={[styles.methodIcon, compactCards && styles.compactIcon, { backgroundColor: iconBackground }]}>
                  <Icon color={accent} size={compactCards ? 21 : 25} strokeWidth={2.3} />
                </View>
                <View style={styles.methodCopy}>
                  <Text
                    style={styles.methodTitle}
                    onTextLayout={Platform.OS === 'web' ? undefined : event => reportTitleWrap(route, event.nativeEvent.lines.length > 1)}
                    onLayout={Platform.OS === 'web' ? event => reportTitleWrap(route, event.nativeEvent.layout.height > styles.methodTitle.lineHeight * 1.5) : undefined}>
                    {title}
                  </Text>
                  <Text style={styles.methodDescription}>{description}</Text>
                </View>
                <ArrowRight color={accent} size={22} strokeWidth={2.4} />
              </Pressable>
            ))}
          </Animated.View>
        </View>
      </Animated.ScrollView>
      {isFocused && activeNotice && <CreateNoticeCard notice={activeNotice} onClose={closeNotice} />}
      <FloatingProductSearch onClose={() => setIsSearchOpen(false)} visible={isSearchOpen} />
    </View>
  );
}

function showSignInToast() {
  const message = 'Please log in to create your custom arrangement.';

  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
    return;
  }

  Alert.alert('Log in to create', message);
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.surface },
  content: { alignSelf: 'center', width: '100%', maxWidth: 600, paddingHorizontal: 20, paddingTop: 24, gap: 26 },
  gallery: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  sample: { flex: 1, minWidth: 0, gap: 6 },
  photoFrame: { aspectRatio: 1, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E8E9E3', borderRadius: 18, overflow: 'hidden' },
  photoInset: { flex: 1, padding: 9 },
  photo: { width: '100%', height: '100%' },
  caption: { textAlign: 'center', color: theme.colors.textMuted, fontFamily: Fonts.sansMedium, fontSize: 13 },
  choices: { alignSelf: 'center', width: '100%', maxWidth: 600, flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 24 },
  tabletContent: { maxWidth: 960, paddingHorizontal: 40, paddingTop: 32, marginTop: 'auto' },
  tabletChoices: { maxWidth: 960, paddingHorizontal: 40, paddingVertical: 32, flexGrow: 0, marginBottom: 'auto' },
  wideIntro: { flexDirection: 'row', alignItems: 'center', gap: 32 },
  introColumn: { flex: 1 },
  galleryColumn: { flex: 1.2 },
  pairedCards: { flexDirection: 'row', gap: 18 },
  pairedCard: { flex: 1, minWidth: 0 },
  storyEyebrow: {
    color: theme.colors.primary,
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  selectionIntro: {
    gap: theme.spacing.md,
  },
  selectionTitle: {
    color: '#3F4741',
    fontFamily: Fonts.sansExtraBold,
    fontSize: 38,
    fontWeight: '800',
    lineHeight: 43,
  },
  selectionTitleAccent: {
    color: '#F36F95',
  },
  selectionBody: {
    color: '#6A706B',
    fontFamily: Fonts.sans,
    fontSize: 15,
    lineHeight: 22,
  },
  methodList: {
    gap: theme.spacing.md,
  },
  methodCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(218, 222, 218, 0.72)',
    borderRadius: 26,
    borderWidth: 1,
    boxShadow: '0 18px 38px rgba(31, 42, 36, 0.1)',
    flexDirection: 'row',
    gap: theme.spacing.md,
    minHeight: 118,
    padding: theme.spacing.lg,
  },
  wrappedCard: { alignItems: 'flex-start' },
  compactIcon: { width: 40, height: 40, borderRadius: 14 },
  methodCardPressed: {
    transform: [{ scale: 0.985 }],
  },
  methodIcon: {
    alignItems: 'center',
    borderRadius: 22,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  methodCopy: {
    flex: 1,
    gap: 5,
  },
  methodTitle: {
    color: theme.colors.text,
    fontFamily: Fonts.sansExtraBold,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  methodDescription: {
    color: theme.colors.textMuted,
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 19,
  },
});
