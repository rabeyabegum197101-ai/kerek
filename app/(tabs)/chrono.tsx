import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BranchGlitchOverlay } from '../../src/components/BranchGlitchOverlay';
import { GlassPanel } from '../../src/components/GlassPanel';
import { useSynapseHaptics } from '../../src/haptics/useSynapseHaptics';
import { ChronoStreams, type Branch } from '../../src/synapse/pillars/chrono-streams/ChronoStreams';
import { useSynapseStore } from '../../src/synapse/store/synapseStore';
import { Trinity } from '../../src/theme/trinity';

const svc = new ChronoStreams();

export default function ChronoScreen() {
  const insets = useSafeAreaInsets();
  const haptics = useSynapseHaptics();
  const branchId = useSynapseStore((s) => s.branchId);
  const setBranchId = useSynapseStore((s) => s.setBranchId);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [glitch, setGlitch] = useState(0);

  const load = useCallback(async () => {
    await svc.ensureMainBranch();
    const b = await svc.listBranches();
    setBranches(b);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const switchBranch = async (id: string) => {
    if (id === branchId) return;
    await haptics.branchSwitch();
    setGlitch((g) => g + 1);
    setBranchId(id);
  };

  const fork = async () => {
    haptics.tap();
    const parent = branches.find((b) => b.id === branchId) ?? branches[0];
    if (!parent) return;
    const nb = await svc.forkBranch(parent.id, `FORK-${new Date().toISOString().slice(11, 19)}`);
    await load();
    setBranchId(nb.id);
    setGlitch((g) => g + 1);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <BranchGlitchOverlay trigger={glitch} />
      <Text style={[styles.h1, { fontFamily: 'Inter_500Medium' }]}>CHRONO-STREAMS</Text>
      <Text style={[styles.sub, { fontFamily: 'JetBrainsMono_400Regular' }]}>
        Non-linear time · branch · merge
      </Text>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Pressable onPress={() => void fork()} style={({ pressed }) => [styles.forkBtn, pressed && { opacity: 0.9 }]}>
          <Text style={[styles.forkText, { fontFamily: 'Inter_500Medium' }]}>FORK FROM ACTIVE</Text>
        </Pressable>

        {branches.map((b) => {
          const active = b.id === branchId;
          return (
            <Pressable key={b.id} onPress={() => void switchBranch(b.id)}>
              <GlassPanel active={active} style={styles.card}>
                <View style={styles.timelineRail}>
                  <View style={[styles.dot, active && styles.dotActive]} />
                  <View style={styles.vline} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.branchTitle, { fontFamily: 'Inter_500Medium' }]}>{b.title}</Text>
                  <Text style={[styles.meta, { fontFamily: 'JetBrainsMono_400Regular' }]}>
                    {new Date(b.forkedAt).toLocaleString()} {b.parentId ? `· parent ${b.parentId.slice(0, 8)}` : ''}
                  </Text>
                </View>
              </GlassPanel>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Trinity.deepObsidian },
  h1: { color: 'rgba(255,255,255,0.92)', fontSize: 18, paddingHorizontal: 16 },
  sub: { color: Trinity.electricBlue, fontSize: 11, paddingHorizontal: 16, marginTop: 4, marginBottom: 12 },
  card: { flexDirection: 'row', marginBottom: 10, gap: 10 },
  timelineRail: { alignItems: 'center', width: 20 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 65, 0.25)',
  },
  dotActive: {
    backgroundColor: Trinity.cyberEmerald,
    shadowColor: Trinity.cyberEmerald,
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  vline: { width: 2, flex: 1, backgroundColor: 'rgba(0, 204, 255, 0.15)', marginTop: 2 },
  branchTitle: { color: 'rgba(255,255,255,0.9)', fontSize: 15 },
  meta: { color: 'rgba(255,255,255,0.45)', fontSize: 11, marginTop: 4 },
  forkBtn: {
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 65, 0.35)',
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(11,11,11,0.85)',
  },
  forkText: { color: Trinity.cyberEmerald, letterSpacing: 1 },
});
