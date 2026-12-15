// GammaTV Immersive home: the poster the TV remote is on, so the full-screen
// backdrop can follow it. Only set while the Immersive layout is chosen.
import {create} from 'zustand';
import type {Post} from '../lib/providers/types';
import useGammaHomeStore from './homePreferencesStore';

interface FocusedPost {
  post: Post | null;
  setPost: (post: Post | null) => void;
  /** Artwork of the featured title, shown when no poster is focused. */
  heroImage: string;
  setHeroImage: (uri: string) => void;
}

const useGammaFocusedPostStore = create<FocusedPost>(set => ({
  post: null,
  setPost: post => set({post}),
  heroImage: '',
  setHeroImage: heroImage => set({heroImage}),
}));

/** Called when a row poster gains TV focus. Does nothing outside Immersive. */
export const noteFocusedPost = (post: Post) => {
  if (useGammaHomeStore.getState().homeLayout !== 'immersive') return;
  const state = useGammaFocusedPostStore.getState();
  if (state.post?.link !== post.link) state.setPost(post);
};

export default useGammaFocusedPostStore;
