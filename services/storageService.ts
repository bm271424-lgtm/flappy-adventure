import { UserProgress } from '../types';
import { INITIAL_PROGRESS } from '../constants';

const KEY = 'flappy_adventure_v1';

export const loadProgress = (): UserProgress => {
  try {
    const stored = localStorage.getItem(KEY);
    if (!stored) return INITIAL_PROGRESS;
    const parsed = JSON.parse(stored);
    return { ...INITIAL_PROGRESS, ...parsed }; // Merge to handle new fields in updates
  } catch (e) {
    console.error("Failed to load save", e);
    return INITIAL_PROGRESS;
  }
};

export const saveProgress = (progress: UserProgress) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch (e) {
    console.error("Failed to save progress", e);
  }
};
