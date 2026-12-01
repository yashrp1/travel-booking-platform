import { apiClient } from '@/lib/api-client';

export interface SavedTraveler {
  id: string;
  title?: string;
  firstName: string;
  lastName: string;
  age?: number | string;
  gender?: 'M' | 'F';
  email?: string;
  phone?: string;
}

const STORAGE_KEY = 'wanderstay_saved_travelers';

export function getSavedTravelers(): SavedTraveler[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return list;
    }
    return [];
  } catch {
    return [];
  }
}

export async function syncSavedTravelers(): Promise<SavedTraveler[]> {
  if (typeof window === 'undefined') return [];
  try {
    const serverList = await apiClient.getSavedTravelers();
    if (Array.isArray(serverList) && serverList.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serverList));
      window.dispatchEvent(new Event('wanderstay_travelers_changed'));
      return serverList;
    }
  } catch {
    // ignore offline errors
  }
  return getSavedTravelers();
}

export function saveTraveler(traveler: Omit<SavedTraveler, 'id'> & { id?: string }): SavedTraveler[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = getSavedTravelers();
    const existingIdx = traveler.id
      ? list.findIndex((t) => t.id === traveler.id)
      : list.findIndex(
          (t) =>
            t.firstName.toLowerCase() === traveler.firstName.toLowerCase() &&
            t.lastName.toLowerCase() === traveler.lastName.toLowerCase(),
        );

    const finalItem: SavedTraveler = {
      ...traveler,
      id: traveler.id || (existingIdx >= 0 ? list[existingIdx].id : `trav_${Date.now()}_${Math.floor(Math.random() * 1000)}`),
    };

    let updated: SavedTraveler[];
    if (existingIdx >= 0) {
      updated = [...list];
      updated[existingIdx] = finalItem;
    } else {
      updated = [finalItem, ...list];
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('wanderstay_travelers_changed'));

    // Persist asynchronously to PostgreSQL if signed in
    apiClient.saveTraveler(traveler).then((savedFromDb) => {
      if (savedFromDb?.id) {
        const synced = updated.map((t) => (t.id === finalItem.id ? { ...savedFromDb } : t));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(synced));
        window.dispatchEvent(new Event('wanderstay_travelers_changed'));
      }
    }).catch(() => {});

    return updated;
  } catch {
    return [];
  }
}

export function deleteTraveler(id: string): SavedTraveler[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = getSavedTravelers();
    const updated = list.filter((t) => t.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('wanderstay_travelers_changed'));

    apiClient.deleteTraveler(id).catch(() => {});
    return updated;
  } catch {
    return [];
  }
}
