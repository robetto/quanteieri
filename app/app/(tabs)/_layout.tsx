import { Tabs } from 'expo-router/js-tabs';
import { CalendarBlank, ChartBar, GearSix } from 'phosphor-react-native';

export default function Layout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#5b5bd6' }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Calendario', tabBarIcon: ({ color, size }) => <CalendarBlank color={color as string} size={size} /> }}
      />
      <Tabs.Screen
        name="statistiche"
        options={{ title: 'Statistiche', tabBarIcon: ({ color, size }) => <ChartBar color={color as string} size={size} /> }}
      />
      <Tabs.Screen
        name="impostazioni"
        options={{ title: 'Impostazioni', tabBarIcon: ({ color, size }) => <GearSix color={color as string} size={size} /> }}
      />
    </Tabs>
  );
}
