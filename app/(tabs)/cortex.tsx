import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassPanel } from '../../src/components/GlassPanel';
import { useSynapseHaptics } from '../../src/haptics/useSynapseHaptics';
import type { SynapsePersona, SynapseProvider } from '../../src/synapse/engine/types';
import { AdaptiveDNA } from '../../src/synapse/pillars/adaptive-dna/AdaptiveDNA';
import { QuantumSearch } from '../../src/synapse/pillars/quantum-search/QuantumSearch';
import { SecretKeys } from '../../src/synapse/security/keyNames';
import { deleteSecret, getSecret, setSecret } from '../../src/synapse/security/secureKeys';
import { useSynapseStore } from '../../src/synapse/store/synapseStore';
import { Trinity } from '../../src/theme/trinity';

const q = new QuantumSearch();
const dna = new AdaptiveDNA();

const providers: SynapseProvider[] = ['claude', 'groq', 'gemini', 'openrouter', 'grok', 'xai'];
const personas: SynapsePersona[] = ['claude', 'grok-hybrid', 'minimal'];

const KEY_FIELDS = [
  { id: SecretKeys.anthropic, label: 'Anthropic (Claude)' },
  { id: SecretKeys.groq, label: 'Groq' },
  { id: SecretKeys.openrouter, label: 'OpenRouter' },
  { id: SecretKeys.gemini, label: 'Google AI (Gemini)' },
  { id: SecretKeys.xai, label: 'xAI / Grok' },
] as const;

export default function CortexScreen() {
  const insets = useSafeAreaInsets();
  const haptics = useSynapseHaptics();
  const provider = useSynapseStore((s) => s.provider);
  const persona = useSynapseStore((s) => s.persona);
  const incognito = useSynapseStore((s) => s.incognito);
  const cosmicHints = useSynapseStore((s) => s.cosmicHintsEnabled);
  const setProvider = useSynapseStore((s) => s.setProvider);
  const setPersona = useSynapseStore((s) => s.setPersona);
  const setIncognito = useSynapseStore((s) => s.setIncognito);
  const setCosmicHints = useSynapseStore((s) => s.setCosmicHints);
  const engineModel = useSynapseStore((s) => s.engineModel);
  const setEngineModel = useSynapseStore((s) => s.setEngineModel);

  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<{ snippet: string; score: number; refId: string }[]>([]);
  const [profile, setProfile] = useState(dna.load());
  const [keyDrafts, setKeyDrafts] = useState<Record<string, string>>({});
  const [keyPresent, setKeyPresent] = useState<Record<string, boolean>>({});

  const refreshKeyFlags = useCallback(async () => {
    const next: Record<string, boolean> = {};
    for (const f of KEY_FIELDS) {
      const v = await getSecret(f.id);
      next[f.id] = Boolean(v && v.length > 0);
    }
    setKeyPresent(next);
  }, []);

  useEffect(() => {
    void refreshKeyFlags();
  }, [refreshKeyFlags]);

  const persistKey = async (id: string, raw: string) => {
    const t = raw.trim();
    if (t) await setSecret(id, t);
    else await deleteSecret(id);
    haptics.confirm();
    await refreshKeyFlags();
    setKeyDrafts((d) => ({ ...d, [id]: '' }));
  };

  const runSearch = useCallback(async () => {
    haptics.tap();
    const r = await q.search(query || 'synapse', 8);
    setHits(r.map((x) => ({ snippet: x.snippet, score: x.score, refId: x.refId })));
  }, [query, haptics]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const r = await q.search(query || 'synapse', 8);
      if (!cancelled) setHits(r.map((x) => ({ snippet: x.snippet, score: x.score, refId: x.refId })));
    })();
    return () => {
      cancelled = true;
    };
  }, [query]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <Text style={[styles.h1, { fontFamily: 'Inter_500Medium' }]}>QUANTUM SEARCH + DNA</Text>
      <Text style={[styles.sub, { fontFamily: 'JetBrainsMono_400Regular' }]}>
        Hybrid vector + BM25 · routing profile
      </Text>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
        <GlassPanel style={styles.block}>
          <Text style={[styles.label, { fontFamily: 'JetBrainsMono_400Regular' }]}>SEMANTIC QUERY</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => void runSearch()}
            placeholder="Natural language…"
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={[styles.input, { fontFamily: 'Inter_400Regular' }]}
          />
          <Pressable onPress={() => void runSearch()} style={styles.btn}>
            <Text style={[styles.btnText, { fontFamily: 'Inter_500Medium' }]}>SEARCH</Text>
          </Pressable>
          {hits.map((h) => (
            <Text key={h.refId} style={[styles.hit, { fontFamily: 'Inter_400Regular' }]}>
              {h.score.toFixed(3)} · {h.snippet}
            </Text>
          ))}
        </GlassPanel>

        <GlassPanel style={styles.block}>
          <Text style={[styles.label, { fontFamily: 'JetBrainsMono_400Regular' }]}>ADAPTIVE DNA</Text>
          <Text style={[styles.meta, { fontFamily: 'Inter_400Regular' }]}>
            tone {profile.tone.toFixed(2)} · depth {profile.depth.toFixed(2)} · verbosity{' '}
            {profile.verbosity.toFixed(2)}
          </Text>
          <Pressable
            onPress={() => {
              haptics.tap();
              setProfile(dna.calibrate({ shorter: true, deeper: true }));
            }}
            style={styles.btn}
          >
            <Text style={[styles.btnText, { fontFamily: 'Inter_500Medium' }]}>CALIBRATE (SHORTER + DEEPER)</Text>
          </Pressable>
        </GlassPanel>

        <GlassPanel style={styles.block}>
          <Text style={[styles.label, { fontFamily: 'JetBrainsMono_400Regular' }]}>ENGINE</Text>
          <Text style={[styles.meta, { fontFamily: 'Inter_400Regular' }]}>Provider</Text>
          <View style={styles.row}>
            {providers.map((p) => (
              <Pressable
                key={p}
                onPress={() => {
                  haptics.tap();
                  setProvider(p);
                }}
                style={[styles.chip, provider === p && styles.chipOn]}
              >
                <Text style={[styles.chipText, { fontFamily: 'JetBrainsMono_400Regular' }]}>{p}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.meta, { fontFamily: 'Inter_400Regular', marginTop: 10 }]}>Persona</Text>
          <View style={styles.row}>
            {personas.map((p) => (
              <Pressable
                key={p}
                onPress={() => {
                  haptics.tap();
                  setPersona(p);
                }}
                style={[styles.chip, persona === p && styles.chipOn]}
              >
                <Text style={[styles.chipText, { fontFamily: 'JetBrainsMono_400Regular' }]}>{p}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.meta, { fontFamily: 'Inter_400Regular', marginTop: 10 }]}>
            Model override (optional)
          </Text>
          <TextInput
            value={engineModel}
            onChangeText={setEngineModel}
            placeholder="e.g. claude-3-5-sonnet-20241022, grok-2-latest"
            placeholderTextColor="rgba(255,255,255,0.35)"
            autoCapitalize="none"
            style={[styles.input, { fontFamily: 'JetBrainsMono_400Regular', marginBottom: 0 }]}
          />
        </GlassPanel>

        <GlassPanel style={styles.block}>
          <Text style={[styles.label, { fontFamily: 'JetBrainsMono_400Regular' }]}>API KEYS</Text>
          <Text style={[styles.hint, { fontFamily: 'Inter_400Regular' }]}>
            Stored in SecureStore. Empty save clears a key. Embeddings: Xenova runs on web only; native uses hash
            fallback.
          </Text>
          {KEY_FIELDS.map((f) => (
            <View key={f.id} style={styles.keyRow}>
              <Text style={[styles.keyLabel, { fontFamily: 'Inter_500Medium' }]}>
                {f.label}
                {keyPresent[f.id] ? (
                  <Text style={{ color: Trinity.cyberEmerald }}> · LOCKED</Text>
                ) : null}
              </Text>
              <TextInput
                value={keyDrafts[f.id] ?? ''}
                onChangeText={(t) => setKeyDrafts((d) => ({ ...d, [f.id]: t }))}
                secureTextEntry
                placeholder="Paste key"
                placeholderTextColor="rgba(255,255,255,0.35)"
                autoCapitalize="none"
                style={[styles.input, { fontFamily: 'JetBrainsMono_400Regular' }]}
              />
              <Pressable
                onPress={() => void persistKey(f.id, keyDrafts[f.id] ?? '')}
                style={styles.btn}
              >
                <Text style={[styles.btnText, { fontFamily: 'Inter_500Medium' }]}>SAVE</Text>
              </Pressable>
            </View>
          ))}
        </GlassPanel>

        <GlassPanel style={styles.block} active={incognito}>
          <Text style={[styles.label, { fontFamily: 'JetBrainsMono_400Regular' }]}>SECURITY</Text>
          <Pressable
            onPress={() => {
              haptics.tap();
              setIncognito(!incognito);
            }}
            style={styles.btn}
          >
            <Text style={[styles.btnText, { fontFamily: 'Inter_500Medium' }]}>
              INCOGNITO: {incognito ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              haptics.tap();
              setCosmicHints(!cosmicHints);
            }}
            style={styles.btn}
          >
            <Text style={[styles.btnText, { fontFamily: 'Inter_500Medium' }]}>
              COSMIC HINTS: {cosmicHints ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        </GlassPanel>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Trinity.deepObsidian },
  h1: { color: 'rgba(255,255,255,0.92)', fontSize: 18, paddingHorizontal: 16 },
  sub: { color: Trinity.electricBlue, fontSize: 11, paddingHorizontal: 16, marginTop: 4, marginBottom: 12 },
  block: { marginBottom: 12 },
  label: { color: Trinity.electricBlue, fontSize: 11, marginBottom: 8 },
  meta: { color: 'rgba(255,255,255,0.65)', fontSize: 13, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 65, 0.2)',
    borderRadius: 8,
    padding: 10,
    color: Trinity.cyberEmerald,
    marginBottom: 10,
  },
  btn: {
    borderWidth: 1,
    borderColor: 'rgba(0, 204, 255, 0.35)',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  btnText: { color: Trinity.electricBlue, letterSpacing: 0.5 },
  hit: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  chipOn: { borderColor: Trinity.cyberEmerald, backgroundColor: 'rgba(0,255,65,0.08)' },
  chipText: { color: 'rgba(255,255,255,0.8)', fontSize: 11 },
  hint: { color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 10, lineHeight: 16 },
  keyRow: { marginBottom: 12 },
  keyLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginBottom: 6 },
});
