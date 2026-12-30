import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { leadService } from '../services/leadService';
import { useAuth } from '../hooks/useAuth';
import { useFavorites } from '../hooks/useFavorites';
import { LeadCard } from '../components/LeadCard';
import { LoadingView, EmptyState, ErrorView } from '../components/CommonUI';
import { COLORS, STAGE_LABELS } from '../theme/colors';

const STAGE_FILTERS = ['', 'NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST'];

export default function LeadsScreen({ navigation }) {
  const { user } = useAuth();
  const { loadFavorites, toggleFavorite, isFavorite } = useFavorites(user?.id);
  const [leads, setLeads] = useState([]);
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchLeads = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const params = {};
        if (query.trim()) params.q = query.trim();
        if (stage) params.stage = stage;
        const [data] = await Promise.all([leadService.list(params), loadFavorites()]);
        setLeads(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [query, stage, loadFavorites]
  );

  useFocusEffect(
    useCallback(() => {
      fetchLeads(false);
    }, [fetchLeads])
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm tên khách hàng, công ty, SĐT..."
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          onSubmitEditing={() => fetchLeads(false)}
        />
        {query ? (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
      >
        {STAGE_FILTERS.map((s) => {
          const active = stage === s;
          return (
            <TouchableOpacity
              key={s || 'ALL'}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setStage(s)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {s ? STAGE_LABELS[s] : 'Tất cả'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <LoadingView message="Đang tải danh sách khách hàng..." />
      ) : error ? (
        <ErrorView message={error} onRetry={() => fetchLeads(false)} />
      ) : (
        <FlatList
          data={leads}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: 16, paddingBottom: 88, flexGrow: 1 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchLeads(true)} />
          }
          renderItem={({ item }) => (
            <LeadCard
              lead={item}
              isFavorite={isFavorite(item._id)}
              onPress={() => navigation.navigate('LeadDetail', { leadId: item._id })}
              onToggleFavorite={() => toggleFavorite(item._id)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="Chưa có khách hàng tiềm năng"
              description="Ghi nhận khách hàng mới ngay khi gặp ngoài thị trường."
              actionLabel="+ Ghi nhận khách mới"
              onAction={() => navigation.navigate('LeadForm')}
            />
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('LeadForm')}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  chipScroll: { flexGrow: 0, marginBottom: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipText: { fontSize: 12.5, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: '#fff' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
