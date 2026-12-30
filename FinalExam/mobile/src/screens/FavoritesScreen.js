import React, { useState, useCallback } from 'react';
import { View, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../hooks/useAuth';
import { useFavorites } from '../hooks/useFavorites';
import { leadService } from '../services/leadService';
import { LeadCard } from '../components/LeadCard';
import { LoadingView, EmptyState, ErrorView } from '../components/CommonUI';
import { COLORS } from '../theme/colors';

export default function FavoritesScreen({ navigation }) {
  const { user } = useAuth();
  const { loadFavorites, toggleFavorite, pruneFavorites } = useFavorites(user?.id);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const [favIds, allLeads] = await Promise.all([loadFavorites(), leadService.list()]);
        // Refresh fresh lead details from API & prune deleted/unassigned IDs
        const matched = allLeads.filter((l) => favIds.includes(l._id));
        const validIds = matched.map((l) => l._id);
        if (validIds.length !== favIds.length) {
          await pruneFavorites(validIds);
        }
        setLeads(matched);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [loadFavorites, pruneFavorites]
  );

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load])
  );

  if (loading) return <LoadingView message="Đang đồng bộ khách hàng đã lưu..." />;
  if (error) return <ErrorView message={error} onRetry={() => load(false)} />;

  return (
    <View style={styles.container}>
      <FlatList
        data={leads}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 16, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
        renderItem={({ item }) => (
          <LeadCard
            lead={item}
            isFavorite
            onPress={() => navigation.navigate('LeadDetail', { leadId: item._id })}
            onToggleFavorite={async () => {
              await toggleFavorite(item._id);
              setLeads((prev) => prev.filter((l) => l._id !== item._id));
            }}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="bookmark-outline"
            title="Chưa lưu khách hàng ưu tiên"
            description="Danh sách này lưu cục bộ trên thiết bị (AsyncStorage) theo riêng tài khoản của bạn."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
});
