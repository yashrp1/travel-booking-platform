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
      if (Array.isArray(list) && list.length > 0) return list;
    }

    // If empty, check customer profile to seed primary traveler
    const profileRaw = localStorage.getItem('wanderstay_customer_profile');
    if (profileRaw) {
      const p = JSON.parse(profileRaw);
      const initial: SavedTraveler = {
        id: 'trav_primary',
        title: 'Mr',
        firstName: p.firstName || (p.name ? p.name.split(' ')[0] : 'Lead'),
        lastName: p.lastName || (p.name ? p.name.split(' ').slice(1).join(' ') : 'Traveler'),
        email: p.email || '',
        phone: p.phone || '',
        age: 28,
        gender: 'M',
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify([initial]));
      return [initial];
    }
    return [];
  } catch {
    return [];
  }
}

export function saveTraveler(traveler: Omit<SavedTraveler, 'id'> & { id?: string }): SavedTraveler[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = getSavedTravelers();
    const existingIdx = traveler.id ? list.findIndex((t) => t.id === traveler.id) : -1;
    const finalItem: SavedTraveler = {
      ...traveler,
      id: traveler.id || `trav_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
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
    return updated;
  } catch {
    return [];
  }
}
