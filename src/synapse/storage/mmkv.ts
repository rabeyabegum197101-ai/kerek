import { MMKV } from 'react-native-mmkv';

let _storage: MMKV | null = null;

export function getSynapseMMKV(): MMKV {
  if (!_storage) {
    _storage = new MMKV({ id: 'synapse-kerek' });
  }
  return _storage;
}

export const mmkvKeys = {
  incognito: 'synapse.incognito',
  userProfileVector: 'synapse.profile.vector',
  activeBranchId: 'synapse.chrono.activeBranch',
  activeProvider: 'synapse.engine.provider',
  persona: 'synapse.engine.persona',
} as const;
