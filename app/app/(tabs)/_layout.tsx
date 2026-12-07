import { Tabs } from 'expo-router/js-tabs';
import { CalendarBlank, ChartBar, GearSix, Trophy } from 'phosphor-react-native';
import { useTheme } from '../../lib/theme';
import { FONT } from '../../lib/ui';

export default function Layout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        // Ogni schermata disegna il suo sfondo e il suo titolo.
        headerShown: false,
        // Passando da una scheda all'altra il contenuto scivola di lato.
        animation: 'shift',
        sceneStyle: { backgroundColor: theme.base },
        tabBarActiveTintColor: theme.ink,
        tabBarInactiveTintColor: theme.glass(0.55),
        tabBarLabelStyle: { fontFamily: FONT.medium, fontSize: 11 },
        tabBarStyle: { backgroundColor: theme.contrast, borderTopColor: theme.glass(0.15) },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Calendario', tabBarIcon: ({ color, size }) => <CalendarBlank color={color as string} size={size} /> }}
      />
      <Tabs.Screen
        name="statistiche"
        options={{ title: 'Statistiche', tabBarIcon: ({ color, size }) => <ChartBar color={color as string} size={size} /> }}
      />
      <Tabs.Screen
        name="premi"
        options={{ title: 'Premi', tabBarIcon: ({ color, size }) => <Trophy color={color as string} size={size} /> }}
      />
      <Tabs.Screen
        name="impostazioni"
        options={{ title: 'Impostazioni', tabBarIcon: ({ color, size }) => <GearSix color={color as string} size={size} /> }}
      />
    </Tabs>
  );
}
