import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SynapsePersona, SynapseProvider } from '../engine/types';
import { getSynapseMMKV } from '../storage/mmkv';

const mmkv = getSynapseMMKV();

const storage = createJSONStorage(() => ({
  getItem: (name) => mmkv.getString(name) ?? null,
  setItem: (name, value) => {
    mmkv.set(name, value);
  },
  removeItem: (name) => {
    mmkv.delete(name);
  },
}));

interface SynapseState {
  branchId: string;
  provider: SynapseProvider;
  persona: SynapsePersona;
  /** Optional model id override per provider (empty = built-in default). */
  engineModel: string;
  incognito: boolean;
  cosmicHintsEnabled: boolean;
  setBranchId: (id: string) => void;
  setProvider: (p: SynapseProvider) => void;
  setPersona: (p: SynapsePersona) => void;
  setEngineModel: (m: string) => void;
  setIncognito: (v: boolean) => void;
  setCosmicHints: (v: boolean) => void;
}

export const useSynapseStore = create<SynapseState>()(
  persist(
    (set) => ({
      branchId: 'branch-main',
      provider: 'claude',
      persona: 'claude',
      engineModel: '',
      incognito: false,
      cosmicHintsEnabled: true,
      setBranchId: (branchId) => set({ branchId }),
      setProvider: (provider) => set({ provider }),
      setPersona: (persona) => set({ persona }),
      setEngineModel: (engineModel) => set({ engineModel }),
      setIncognito: (incognito) => set({ incognito }),
      setCosmicHints: (cosmicHintsEnabled) => set({ cosmicHintsEnabled }),
    }),
    { name: 'synapse-v31', storage }
  )
);
