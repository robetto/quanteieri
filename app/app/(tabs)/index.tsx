import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ICONS } from '../../lib/icons';

export default function Calendar() {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.muted}>In arrivo nella fase 5. Icone disponibili:</Text>
      <View style={styles.grid}>
        {ICONS.map(({ key, label, Icon }) => (
          <View key={key} style={styles.cell}>
            <Icon size={32} weight="duotone" color="#5b5bd6" />
            <Text style={styles.label}>{label}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16 },
  muted: { color: '#6e6e73' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { width: '30%', alignItems: 'center', gap: 6, padding: 12, borderRadius: 16, backgroundColor: '#fff' },
  label: { fontSize: 13 },
});
