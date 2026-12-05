import { PredictionHistoryItem, UserProfile } from '../types';

const PROFILE_KEY = 'cropwise_user_profile_v2';
const HISTORY_KEY = 'cropwise_prediction_history_v1';

export const DEFAULT_USER: UserProfile = {
  id: 'saskia-shafira',
  name: 'Saskia Shafira',
  email: 'saskia.shafira@cropwise.id',
  role: 'Peneliti & Agronomis Smart Farming',
  farmName: 'CropWise Smart Farm',
  location: 'Indonesia',
  avatarInitials: 'SS',
  joinedAt: '2026-01-15',
};

const SEED_HISTORY: PredictionHistoryItem[] = [
  {
    id: 'seed-1',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    plotName: 'Blok A1 — Sawah Irigasi (Preset Notebook)',
    model: 'Random Forest',
    input: {
      N: 79.9,
      P: 47.6,
      K: 39.9,
      temperature: 23.7,
      humidity: 82.3,
      ph: 6.4,
      rainfall: 236.2,
    },
    topCrop: 'rice',
    confidence: 97.0,
    top5: [
      { crop: 'rice', probability: 0.97, percentage: 97.0 },
      { crop: 'jute', probability: 0.03, percentage: 3.0 },
    ],
  },
  {
    id: 'seed-2',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    plotName: 'Blok B3 — Lereng Vulkanik Utara',
    model: 'Random Forest',
    input: {
      N: 102,
      P: 28,
      K: 30,
      temperature: 25.5,
      humidity: 58.8,
      ph: 6.8,
      rainfall: 158.0,
    },
    topCrop: 'coffee',
    confidence: 99.5,
    top5: [
      { crop: 'coffee', probability: 0.995, percentage: 99.5 },
      { crop: 'maize', probability: 0.005, percentage: 0.5 },
    ],
  },
];

export function loadUserProfile(): UserProfile {
  try {
    // Clean up any legacy auth key from previous version
    localStorage.removeItem('cropwise_auth_user_v1');
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(DEFAULT_USER));
      return DEFAULT_USER;
    }
    const parsed = JSON.parse(raw) as UserProfile;
    if (parsed.name.toLowerCase().includes('farand')) {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(DEFAULT_USER));
      return DEFAULT_USER;
    }
    return parsed;
  } catch {
    return DEFAULT_USER;
  }
}

export function saveUserProfile(user: UserProfile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors
  }
}

export function loadHistory(): PredictionHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(SEED_HISTORY));
      return SEED_HISTORY;
    }
    return JSON.parse(raw) as PredictionHistoryItem[];
  } catch {
    return SEED_HISTORY;
  }
}

export function saveHistory(items: PredictionHistoryItem[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}
