import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassPanel } from '../../src/components/GlassPanel';
import { SynapseEngine } from '../../src/synapse/engine/SynapseEngine';
import type { Message } from '../../src/synapse/engine/types';
import { ChronoStreams, type StreamMessage } from '../../src/synapse/pillars/chrono-streams/ChronoStreams';
import { ContextOrchestrator } from '../../src/synapse/pillars/context-orchestrator/ContextOrchestrator';
import { ProactiveCortex } from '../../src/synapse/pillars/proactive-cortex/ProactiveCortex';
import { useSynapseStore } from '../../src/synapse/store/synapseStore';
import { Trinity, TrinityGradient } from '../../src/theme/trinity';
import { useSynapseHaptics } from '../../src/haptics/useSynapseHaptics';

const chrono = new ChronoStreams();
const graph = new ContextOrchestrator();
const cortex = new ProactiveCortex();

export default function StreamScreen() {
  const insets = useSafeAreaInsets();
  const haptics = useSynapseHaptics();
  const branchId = useSynapseStore((s) => s.branchId);
  const provider = useSynapseStore((s) => s.provider);
  const persona = useSynapseStore((s) => s.persona);
  const engineModel = useSynapseStore((s) => s.engineModel);
  const incognito = useSynapseStore((s) => s.incognito);
  const cosmicHints = useSynapseStore((s) => s.cosmicHintsEnabled);

  const [messages, setMessages] = useState<StreamMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState('');
  const [cosmicLine, setCosmicLine] = useState<string | undefined>();
  const [, setCortexTick] = useState(0);
  const listRef = useRef<FlatList>(null);

  const engine = useMemo(
    () =>
      new SynapseEngine({
        provider,
        persona,
        model: engineModel.trim() || undefined,
      }),
    [provider, persona, engineModel]
  );

  const load = useCallback(async () => {
    await chrono.ensureMainBranch();
    if (incognito) {
      setMessages([]);
      return;
    }
    const m = await chrono.listMessages(branchId);
    setMessages(m);
  }, [branchId, incognito]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async () => {
    const text = draft.trim();
    if (!text) return;
    haptics.tap();
    setDraft('');
    const userMsg: StreamMessage = {
      id: `local-${Date.now()}`,
      branchId,
      role: 'user',
      content: text,
      createdAt: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!incognito) {
      await chrono.appendMessage(branchId, 'user', text);
      await graph.upsertNode({
        id: `node-${userMsg.id}`,
        title: text.slice(0, 80),
        summary: text,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        decayScore: 1,
      });
    }
    cortex.push('Fork timeline to explore an alternate reply path.', 0.4);
    setCortexTick((n) => n + 1);

    const history: Message[] = [
      ...messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
      })),
      { id: userMsg.id, role: 'user', content: text },
    ];

    setStreaming('');
    setCosmicLine(undefined);
    let acc = '';
    for await (const chunk of engine.stream(history)) {
      if (!chunk.done) {
        acc += chunk.text;
        setStreaming(acc);
      } else {
        const finalText = chunk.text;
        setStreaming('');
        setCosmicLine(cosmicHints ? chunk.meta?.cosmicHint : undefined);
        const asst: StreamMessage = {
          id: `asst-${Date.now()}`,
          branchId,
          role: 'assistant',
          content: finalText,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, asst]);
        if (!incognito) await chrono.appendMessage(branchId, 'assistant', finalText);
        haptics.confirm();
      }
    }
  };

  const renderItem = ({ item }: { item: StreamMessage }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.row, isUser ? styles.rowUser : styles.rowAi]}>
        <Text
          style={[
            styles.msg,
            isUser ? styles.userGlow : styles.aiGlow,
            { fontFamily: 'Inter_400Regular' },
          ]}
        >
          {item.content}
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <LinearGradient
          colors={[...TrinityGradient.stops]}
          start={TrinityGradient.start}
          end={TrinityGradient.end}
          style={styles.brandBar}
        />
        <Text style={[styles.title, { fontFamily: 'Inter_500Medium' }]}>KEREK · SYNAPSE</Text>
        <Text style={[styles.sub, { fontFamily: 'Inter_400Regular' }]}>
          {incognito ? 'INCOGNITO · local only' : `BRANCH ${branchId}`}
        </Text>
      </View>

      {cortex.snapshot().length > 0 ? (
        <GlassPanel style={styles.cortexStrip} active>
          <Text style={[styles.cortexLabel, { fontFamily: 'JetBrainsMono_400Regular' }]}>
            CORTEX · {cortex.snapshot().length}
          </Text>
          {cortex.snapshot().map((s) => (
            <Text key={s.id} style={[styles.cortexText, { fontFamily: 'Inter_400Regular' }]}>
              ▸ {s.text}
            </Text>
          ))}
        </GlassPanel>
      ) : null}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={88}
      >
        <FlatList
          ref={listRef}
          data={[...messages, ...(streaming ? [{ id: 'stream', role: 'assistant' as const, content: streaming, branchId, createdAt: Date.now() }] : [])]}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) =>
            item.id === 'stream' ? (
              <View style={[styles.row, styles.rowAi]}>
                <Text style={[styles.msg, styles.aiGlow, { fontFamily: 'JetBrainsMono_400Regular' }]}>
                  {item.content}
                </Text>
              </View>
            ) : (
              renderItem({ item })
            )
          }
          contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 12 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        />

        {cosmicLine ? (
          <Text style={[styles.cosmic, { fontFamily: 'JetBrainsMono_400Regular' }]}>{cosmicLine}</Text>
        ) : null}

        <GlassPanel style={[styles.composer, { marginBottom: insets.bottom + 64 }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Signal in…"
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={[styles.input, { fontFamily: 'Inter_400Regular' }]}
            multiline
          />
          <Pressable
            onPress={() => void send()}
            style={({ pressed }) => [styles.send, pressed && { opacity: 0.85 }]}
          >
            <LinearGradient
              colors={[...TrinityGradient.stops]}
              start={TrinityGradient.start}
              end={TrinityGradient.end}
              style={styles.sendGrad}
            >
              <Ionicons name="arrow-forward" size={22} color={Trinity.deepObsidian} />
            </LinearGradient>
          </Pressable>
        </GlassPanel>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Trinity.deepObsidian },
  header: { paddingHorizontal: 16, marginBottom: 8 },
  brandBar: { height: 3, borderRadius: 2, marginBottom: 8, opacity: 0.9 },
  title: { color: 'rgba(255,255,255,0.9)', fontSize: 20, letterSpacing: 1.2 },
  sub: { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 },
  row: { marginVertical: 6, maxWidth: '92%' },
  rowUser: { alignSelf: 'flex-end' },
  rowAi: { alignSelf: 'flex-start' },
  msg: { color: 'rgba(255,255,255,0.9)', fontSize: 15, lineHeight: 22 },
  userGlow: {
    color: Trinity.cyberEmerald,
    textShadowColor: 'rgba(0, 255, 65, 0.45)',
    textShadowRadius: 12,
  },
  aiGlow: {
    color: Trinity.electricBlue,
    textShadowColor: 'rgba(0, 204, 255, 0.45)',
    textShadowRadius: 12,
  },
  composer: { flexDirection: 'row', alignItems: 'flex-end', marginHorizontal: 12, gap: 10 },
  input: {
    flex: 1,
    color: Trinity.cyberEmerald,
    minHeight: 44,
    maxHeight: 120,
    paddingVertical: 10,
  },
  send: { borderRadius: 10, overflow: 'hidden' },
  sendGrad: { paddingHorizontal: 14, paddingVertical: 12, justifyContent: 'center', alignItems: 'center' },
  cortexStrip: { marginHorizontal: 12, marginBottom: 8 },
  cortexLabel: { color: Trinity.electricBlue, fontSize: 11, marginBottom: 4 },
  cortexText: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  cosmic: { color: 'rgba(255,255,255,0.45)', fontSize: 11, marginHorizontal: 16, marginBottom: 6 },
});
