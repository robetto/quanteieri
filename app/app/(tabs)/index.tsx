import { StyleSheet, View } from 'react-native';
import { ICONS } from '../../lib/icons';
import { useTheme } from '../../lib/theme';
import { Panel, Screen, Txt } from '../../lib/ui';

export default function Calendar() {
  const theme = useTheme();
  return (
    <Screen title="Calendario" scroll>
      <Panel>
        <Txt variant="soft">Il calendario arriva al prossimo passo. Queste sono le icone disponibili:</Txt>
        <View style={styles.grid}>
          {ICONS.map(({ key, label, Icon }) => (
            <View key={key} style={[styles.cell, { backgroundColor: theme.glass(0.1), borderColor: theme.glass(0.15) }]}>
              <Icon size={32} weight="duotone" color={theme.ink} />
              <Txt variant="small" center>{label}</Txt>
            </View>
          ))}
        </View>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '30%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 4, borderRadius: 16, borderWidth: 1 },
});
