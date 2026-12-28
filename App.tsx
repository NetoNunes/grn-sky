import { Outfit_300Light } from '@expo-google-fonts/outfit/300Light';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontDisplay, useFonts, type FontSource } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Principal from './src/Principal';
import { PREVIA } from './src/dados';
import { contaVisitas } from './src/visitas';

SplashScreen.preventAutoHideAsync().catch(() => {});
if (!PREVIA) contaVisitas();
const web = Platform.OS === 'web';
/** No site, a letra que ainda não chegou é trocada pela do aparelho, em vez de segurar o texto. */
const letra = (f: number): FontSource => (web ? { uri: f, display: FontDisplay.SWAP } : f);
const LETRAS = { Outfit_300Light: letra(Outfit_300Light), Outfit_400Regular: letra(Outfit_400Regular), Outfit_500Medium: letra(Outfit_500Medium), Outfit_600SemiBold: letra(Outfit_600SemiBold), Outfit_700Bold: letra(Outfit_700Bold) };
/** Tira a abertura do site (ferramentas/previa.mjs), que fica por cima até o aplicativo aparecer. */
const tiraAbertura = () => { if (web) document.getElementById('abre')?.remove(); };

/** Um erro ao desenhar nunca deixa a tela vazia. Abrir de novo joga fora só as leituras guardadas; as cidades salvas ficam. */
class Protege extends Component<{ children: ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  componentDidCatch() { tiraAbertura(); }
  abre = async () => {
    try { await AsyncStorage.multiRemove((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('v1:'))); } catch { /* sem memória liberada */ }
    if (web) location.reload(); else this.setState({ erro: false });
  };
  render() {
    if (!this.state.erro) return this.props.children;
    return <View style={{ flex: 1, backgroundColor: '#0B2C5E', alignItems: 'center', justifyContent: 'center', padding: 28, gap: 20 }}>
      <Text style={{ color: '#fff', fontSize: 18, textAlign: 'center' }}>O GRN Sky encontrou um erro. Suas cidades continuam salvas.</Text>
      <Pressable accessibilityRole="button" onPress={this.abre} style={{ backgroundColor: '#F2B632', borderRadius: 24, paddingHorizontal: 26, height: 48, justifyContent: 'center' }}><Text style={{ color: '#1B2338', fontSize: 17, fontWeight: '600' }}>Abrir de novo</Text></Pressable>
    </View>;
  }
}

export default function App() {
  const [ok, erro] = useFonts(LETRAS), [cansou, setCansou] = useState(false), pronto = ok || !!erro || cansou;
  // internet fraca: o site não espera a letra mais que 1 segundo para abrir
  useEffect(() => { if (web) { const t = setTimeout(() => setCansou(true), 1000); return () => clearTimeout(t); } }, []);
  useEffect(() => { if (pronto) { SplashScreen.hideAsync().catch(() => {}); tiraAbertura(); } }, [pronto]);
  if (!pronto) return null;
  return <Protege><SafeAreaProvider><StatusBar style="light" /><Principal /></SafeAreaProvider></Protege>;
}
