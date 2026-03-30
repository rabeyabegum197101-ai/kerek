import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassPanel } from '../../src/components/GlassPanel';
import { LivingArtifacts, type Artifact } from '../../src/synapse/pillars/living-artifacts/LivingArtifacts';
import { useSynapseStore } from '../../src/synapse/store/synapseStore';
import { Trinity } from '../../src/theme/trinity';

const art = new LivingArtifacts();

export default function ArtifactsScreen() {
  const insets = useSafeAreaInsets();
  const branchId = useSynapseStore((s) => s.branchId);

  const [items, setItems] = useState<Artifact[]>([]);
  const seeded = useRef<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const list = await art.listByBranch(branchId);
    setItems(list);
  }, [branchId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (seeded.current[branchId]) return;
    void (async () => {
      const list = await art.listByBranch(branchId);
      if (list.length > 0) {
        seeded.current[branchId] = true;
        return;
      }
      await art.upsert({
        id: `seed-${branchId}`,
        branchId,
        kind: 'markdown',
        content: '# Executable thought\n\nFork this artifact across timelines.',
        forkedFrom: null,
      });
      seeded.current[branchId] = true;
      void load();
    })();
  }, [branchId, load]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <Text style={[styles.h1, { fontFamily: 'Inter_500Medium' }]}>LIVING ARTIFACTS</Text>
      <Text style={[styles.sub, { fontFamily: 'JetBrainsMono_400Regular' }]}>
        Versioned · forkable · branch-scoped
      </Text>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        {items.map((a) => (
          <GlassPanel key={a.id} style={styles.card}>
            <Text style={[styles.kind, { fontFamily: 'JetBrainsMono_400Regular' }]}>{a.kind.toUpperCase()} · v{a.version}</Text>
            <Text style={[styles.body, { fontFamily: 'Inter_400Regular' }]} numberOfLines={8}>
              {a.content}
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
  card: { marginBottom: 12 },
  kind: { color: Trinity.cyberEmerald, fontSize: 11, marginBottom: 8 },
  body: { color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 20 },
});
