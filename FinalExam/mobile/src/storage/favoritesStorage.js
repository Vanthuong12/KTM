import AsyncStorage from '@react-native-async-storage/async-storage';

// Device-local favorites stored per account ID so users never share saved leads
function keyForUser(userId) {
  return `apexcrm_favorites_${userId}`;
}

export async function getFavoriteIds(userId) {
  if (!userId) return [];
  try {
    const raw = await AsyncStorage.getItem(keyForUser(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleFavoriteId(userId, leadId) {
  const current = await getFavoriteIds(userId);
  const exists = current.includes(leadId);
  const next = exists ? current.filter((id) => id !== leadId) : [leadId, ...current];
  await AsyncStorage.setItem(keyForUser(userId), JSON.stringify(next));
  return next;
}

export async function setFavoriteIds(userId, ids) {
  if (!userId) return;
  await AsyncStorage.setItem(keyForUser(userId), JSON.stringify(ids));
}
