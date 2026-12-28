import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from './tema';
import { css, Ico, Txt, WEB } from './ui';

/** Folha que sobe por cima da tela. Toda tela secundária usa esta. */
export function Folha({ titulo, aberta, fecha, children, rodape, solta, cresce }: { titulo: string; aberta: boolean; fecha: () => void; children: ReactNode; rodape?: ReactNode; solta?: boolean; cresce?: boolean }) {
  const i = useSafeAreaInsets(), z = useRef(new Animated.Value(1)).current;
  // o dia tocado cresce até ocupar a tela
  useEffect(() => { if (WEB || !cresce || !aberta) return; let vivo = true; AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((r) => { if (!vivo || r) return; z.setValue(0.72); Animated.spring(z, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }).start(); }); return () => { vivo = false; }; }, [aberta, cresce, z]);
  return (
    <Modal visible={aberta} animationType={cresce ? 'fade' : 'slide'} onRequestClose={fecha} transparent={false} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: C.noite }}>
        <LinearGradient colors={['#12408A', '#0B2A5C', C.noite]} style={StyleSheet.absoluteFill} />
        <Animated.View style={{ flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', transform: [{ scale: z }] }}>
        <View key={aberta ? 'a' : 'f'} style={[{ flex: 1 }, WEB && cresce && css('cresce', 380)]}>
          <View style={{ paddingTop: i.top + 10, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={fecha} accessibilityRole="button" accessibilityLabel="Voltar" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, height: 46, paddingLeft: 10, paddingRight: 16, borderRadius: 23, backgroundColor: C.ouro, opacity: pressed ? 0.75 : 1 })}><Ico n="volta" t={22} c="#1B2338" /><Txt t={16} f="b" c="#1B2338">Voltar</Txt></Pressable>
            <Txt t={titulo.length > 16 ? 19 : 24} f="b" numberOfLines={2} style={{ flex: 1 }} accessibilityRole="header">{titulo}</Txt>
          </View>
          {solta ? children : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 6, gap: 14, paddingBottom: i.bottom + (rodape ? 110 : 32) }}>{children}</ScrollView>}
          {rodape}
        </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
