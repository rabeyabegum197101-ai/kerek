import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassPanel } from '../../src/components/GlassPanel';
import { useSynapseHaptics } from '../../src/haptics/useSynapseHaptics';
import {
  NeuralBridge,
  type BridgeKind,
  type BridgeNode,
} from '../../src/synapse/pillars/neural-bridge/NeuralBridge';
import { Trinity } from '../../src/theme/trinity';

const bridge = new NeuralBridge();

const kinds: BridgeKind[] = ['github', 'notion', 'linear', 'figma', 'vercel', 'custom'];

export default function BridgeScreen() {
  const insets = useSafeAreaInsets();
  const haptics = useSynapseHaptics();
  const [nodes, setNodes] = useState<BridgeNode[]>([]);

  const load = useCallback(async () => {
    setNodes(await bridge.list());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addStub = async (kind: BridgeKind) => {
    haptics.tap();
    await bridge.register({
      id: `${kind}-${Date.now()}`,
      kind,
      configJson: JSON.stringify({ stub: true }),
    });
    void load();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <Text style={[styles.h1, { fontFamily: 'Inter_500Medium' }]}>NEURAL BRIDGE</Text>
      <Text style={[styles.sub, { fontFamily: 'JetBrainsMono_400Regular' }]}>
        GitHub · Notion · Linear · Figma · Vercel · custom nodes
      </Text>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View style={styles.row}>
          {kinds.map((k) => (
            <Pressable key={k} onPress={() => void addStub(k)} style={styles.addBtn}>
              <Text style={[styles.addText, { fontFamily: 'JetBrainsMono_400Regular' }]}>+ {k}</Text>
            </Pressable>
          ))}
        </View>

        {nodes.map((n) => (
          <GlassPanel key={n.id} style={styles.card}>
            <Text style={[styles.kind, { fontFamily: 'Inter_500Medium' }]}>{n.kind}</Text>
            <Text style={[styles.json, { fontFamily: 'JetBrainsMono_400Regular' }]} numberOfLines={3}>
              {n.configJson}
            </Text>
          </GlassPanel>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Trinity.deepObsidian },
  h1: { color: 'rgba(255,255,255,0.92)', fontSize: 18, paddingHorizontal: 16 },
  sub: { color: Trinity.electricBlue, fontSize: 11, paddingHorizontal: 16, marginTop: 4, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  addBtn: {
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 65, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(11,11,11,0.85)',
  },
  addText: { color: Trinity.cyberEmerald, fontSize: 11 },
  card: { marginBottom: 10 },
  kind: { color: Trinity.electricBlue, marginBottom: 6 },
  json: { color: 'rgba(255,255,255,0.65)', fontSize: 11 },
});
