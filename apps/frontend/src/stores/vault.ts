import { create } from 'zustand';

interface VaultState {
  isUnlocked: boolean;
  superPassword: string | null;
  unlock: (password: string) => void;
  lock: () => void;
}

export const useVaultStore = create<VaultState>()((set) => ({
  isUnlocked: false,
  superPassword: null,
  unlock: (password) => set({ isUnlocked: true, superPassword: password }),
  lock: () => set({ isUnlocked: false, superPassword: null }),
}));
