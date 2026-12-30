import { useState, useCallback } from 'react';
import { getFavoriteIds, toggleFavoriteId, setFavoriteIds } from '../storage/favoritesStorage';

export function useFavorites(userId) {
  const [favoriteIds, setIds] = useState([]);

  const loadFavorites = useCallback(async () => {
    const ids = await getFavoriteIds(userId);
    setIds(ids);
    return ids;
  }, [userId]);

  const toggleFavorite = useCallback(
    async (leadId) => {
      const next = await toggleFavoriteId(userId, leadId);
      setIds(next);
      return next;
    },
    [userId]
  );

  const pruneFavorites = useCallback(
    async (validIds) => {
      await setFavoriteIds(userId, validIds);
      setIds(validIds);
    },
    [userId]
  );

  return {
    favoriteIds,
    loadFavorites,
    toggleFavorite,
    pruneFavorites,
    isFavorite: (id) => favoriteIds.includes(id),
  };
}
