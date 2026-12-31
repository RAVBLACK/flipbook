import { create } from 'zustand';
import { UserProfile } from '../types/flipbook';
import { checkNetlifyApi, getLocalUser, setLocalUser } from '../lib/repository';

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  isCloudMode: boolean;
  init: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, username: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  continueLocally: (username: string) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  isCloudMode: false,

  init: async () => {
    const user = getLocalUser();
    set({ user, loading: false });
    // Detect Netlify Blobs API silently in the background
    const hasNetlify = await checkNetlifyApi();
    set({ isCloudMode: hasNetlify });
  },

  signInWithEmail: async (email) => {
    const user = setLocalUser(email.split('@')[0] || 'Creator');
    set({ user });
  },

  signUpWithEmail: async (_email, _password, username) => {
    const user = setLocalUser(username || 'Creator');
    set({ user });
  },

  signInWithGoogle: async () => {
    // No external auth provider needed — Flipora uses automatic creator tokens on Netlify
  },

  continueLocally: (username) => {
    const user = setLocalUser(username);
    set({ user });
  },

  signOut: async () => {
    set({ user: getLocalUser() });
  },
}));
