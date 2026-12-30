import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { quoteService } from '../services/quoteService';
import { StatusBadge, LoadingView, EmptyState, ErrorView } from '../components/CommonUI';
import { COLORS, QUOTE_STATUS_LABELS } from '../theme/colors';
import { formatCurrencyVND, formatDateVN } from '../utils/format';

const STATUS_FILTERS = ['', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'];

export default function QuotesScreen({ navigation }) {
  const [quotes, setQuotes] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchQuotes = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const data = await quoteService.list(status ? { status } : {});
        setQuotes(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [status]
  );

  useFocusEffect(
    useCallback(() => {
      fetchQuotes(false);
    }, [fetchQuotes])
  );

  const handleDelete = (id, code) => {
    Alert.alert('Xác nhận xóa', `Bạn có chắc muốn xóa bản nháp ${code}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await quoteService.remove(id);
            fetchQuotes(true);
          } catch (err) {
            Alert.alert('Lỗi', err.message);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}
      >
        {STATUS_FILTERS.map((st) => {
          const active = status === st;
          return (
            <TouchableOpacity
              key={st || 'ALL'}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setStatus(st)}
            >
              <Text style={[styles.chipText, active && { color: '#fff' }]}>
                {st ? QUOTE_STATUS_LABELS[st] : 'Tất cả'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <LoadingView message="Đang tải báo giá..." />
      ) : error ? (
        <ErrorView message={error} onRetry={() => fetchQuotes(false)} />
      ) : (
        <FlatList
          data={quotes}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 88, flexGrow: 1 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchQuotes(true)} />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('QuoteDetail', { quoteId: item._id })}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.code}>{item.quoteCode}</Text>
                <StatusBadge status={item.status} type="quote" />
              </View>
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.sub}>
                {item.leadId ? `${item.leadId.fullName} · ${item.leadId.company}` : '—'}
              </Text>
              <View style={[styles.rowBetween, { marginTop: 10 }]}>
                <Text style={styles.money}>{formatCurrencyVND(item.totalAmount)}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={styles.date}>Hạn: {formatDateVN(item.validUntil)}</Text>
                  {item.status === 'DRAFT' ? (
                    <TouchableOpacity onPress={() => handleDelete(item._id, item.quoteCode)}>
                      <Ionicons name="trash-outline" size={19} color={COLORS.rose} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="document-text-outline"
              title="Chưa có báo giá nào"
              description="Tạo báo giá nháp và gửi Quản lý phê duyệt trực tiếp từ app."
              actionLabel="+ Lập báo giá mới"
              onAction={() => navigation.navigate('QuoteForm')}
            />
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('QuoteForm')}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  chipScroll: { flexGrow: 0 },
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 12.5, fontWeight: '800', color: COLORS.primary },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.navy, marginTop: 6 },
  sub: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 3 },
  money: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  date: { fontSize: 12, color: COLORS.textMuted },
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
  },
});
