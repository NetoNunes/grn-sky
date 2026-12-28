import { Outfit_300Light } from '@expo-google-fonts/outfit/300Light';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Principal from './src/Principal';
import { PREVIA } from './src/dados';
import { contaVisitas } from './src/visitas';

SplashScreen.preventAutoHideAsync().catch(() => {});
if (!PREVIA) contaVisitas();
export default function App() {
  const [ok, erro] = useFonts({ Outfit_300Light, Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold });
  useEffect(() => { if (ok || erro) SplashScreen.hideAsync().catch(() => {}); }, [ok, erro]);
  if (!ok && !erro) return null;
  return <SafeAreaProvider><StatusBar style="light" /><Principal /></SafeAreaProvider>;
}
