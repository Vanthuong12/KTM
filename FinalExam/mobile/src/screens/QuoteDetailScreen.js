import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { quoteService } from '../services/quoteService';
import { StatusBadge, LoadingView, ErrorView } from '../components/CommonUI';
import { COLORS } from '../theme/colors';
import { formatCurrencyVND, formatDateVN, formatDateTimeVN } from '../utils/format';

export default function QuoteDetailScreen({ route, navigation }) {
  const { quoteId } = route.params;
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await quoteService.getById(quoteId);
      setQuote(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [quoteId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleSubmit = () => {
    Alert.alert('Gửi duyệt', 'Gửi báo giá cho Quản lý phê duyệt? Sau khi gửi sẽ không thể sửa.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Gửi ngay',
        onPress: async () => {
          try {
            const updated = await quoteService.submit(quoteId);
            setQuote(updated);
            Alert.alert('Thành công', 'Báo giá đã được gửi chờ duyệt.');
          } catch (err) {
            Alert.alert('Lỗi', err.message);
          }
        },
      },
    ]);
  };

  const handleDelete = () => {
    Alert.alert('Xóa bản nháp', 'Bạn chắc chắn muốn xóa vĩnh viễn báo giá nháp này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await quoteService.remove(quoteId);
            navigation.goBack();
          } catch (err) {
            Alert.alert('Lỗi', err.message);
          }
        },
      },
    ]);
  };

  if (loading) return <LoadingView />;
  if (error || !quote) return <ErrorView message={error} onRetry={load} />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
      {quote.status === 'REJECTED' && quote.reviewNote ? (
        <View style={[styles.banner, { backgroundColor: COLORS.roseSoft }]}>
          <Text style={[styles.bannerTitle, { color: COLORS.rose }]}>Lý do từ chối từ Quản lý:</Text>
          <Text style={{ color: '#991B1B', fontSize: 13.5, marginTop: 4 }}>{quote.reviewNote}</Text>
        </View>
      ) : null}

      {quote.status === 'APPROVED' ? (
        <View style={[styles.banner, { backgroundColor: COLORS.emeraldSoft }]}>
          <Text style={[styles.bannerTitle, { color: COLORS.emerald }]}>
            ✓ Báo giá đã được duyệt lúc {formatDateTimeVN(quote.reviewedAt)}
          </Text>
          {quote.reviewNote ? (
            <Text style={{ color: '#065F46', fontSize: 13, marginTop: 4 }}>{quote.reviewNote}</Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.code}>{quote.quoteCode}</Text>
          <StatusBadge status={quote.status} type="quote" />
        </View>
        <Text style={styles.title}>{quote.title}</Text>
        <Text style={styles.sub}>
          Khách hàng: {quote.leadId ? `${quote.leadId.fullName} — ${quote.leadId.company}` : '—'}
        </Text>
        <Text style={styles.sub}>Hiệu lực đến: {formatDateVN(quote.validUntil)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Chi tiết hạng mục</Text>
        {(quote.items || []).map((item, idx) => (
          <View key={idx} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.sub}>
                SL: {item.quantity} × {formatCurrencyVND(item.unitPrice)}
              </Text>
            </View>
            <Text style={styles.itemTotal}>
              {formatCurrencyVND(item.quantity * item.unitPrice)}
            </Text>
          </View>
        ))}

        <View style={styles.totalBlock}>
          <View style={styles.rowBetween}>
            <Text style={styles.sub}>Tạm tính</Text>
            <Text style={styles.val}>{formatCurrencyVND(quote.subtotalAmount)}</Text>
          </View>
          <View style={[styles.rowBetween, { marginTop: 4 }]}>
            <Text style={styles.sub}>Chiết khấu ({quote.discountPercent}%)</Text>
            <Text style={styles.val}>
              - {formatCurrencyVND(quote.subtotalAmount - quote.totalAmount)}
            </Text>
          </View>
          <View style={[styles.rowBetween, { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border }]}>
            <Text style={styles.grandLabel}>Tổng cộng</Text>
            <Text style={styles.grandVal}>{formatCurrencyVND(quote.totalAmount)}</Text>
          </View>
        </View>

        {quote.notes ? (
          <View style={{ marginTop: 14 }}>
            <Text style={styles.sectionTitle}>Ghi chú</Text>
            <Text style={styles.sub}>{quote.notes}</Text>
          </View>
        ) : null}
      </View>

      {quote.status === 'DRAFT' ? (
        <View style={{ gap: 10 }}>
          <TouchableOpacity style={styles.btnPrimary} onPress={handleSubmit}>
            <Text style={styles.btnPrimaryText}>Gửi Quản lý phê duyệt</Text>
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              style={[styles.btnOutline, { flex: 1 }]}
              onPress={() => navigation.navigate('QuoteForm', { quoteId: quote._id })}
            >
              <Text style={styles.btnOutlineText}>Chỉnh sửa nháp</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btnDanger, { flex: 1 }]} onPress={handleDelete}>
              <Text style={styles.btnPrimaryText}>Xóa nháp</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  banner: { borderRadius: 12, padding: 14, marginBottom: 14 },
  bannerTitle: { fontSize: 13.5, fontWeight: '700' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.navy, marginTop: 6, marginBottom: 4 },
  sub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.navy, marginBottom: 10 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  itemName: { fontSize: 14, fontWeight: '600', color: COLORS.navy },
  itemTotal: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  totalBlock: { marginTop: 12 },
  val: { fontSize: 13.5, fontWeight: '600', color: COLORS.navy },
  grandLabel: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  grandVal: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnPrimaryText: { color: '#fff', fontSize: 14.5, fontWeight: '700' },
  btnOutline: {
    borderWidth: 1,
    borderColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnOutlineText: { color: COLORS.navy, fontWeight: '700', fontSize: 14 },
  btnDanger: {
    backgroundColor: COLORS.rose,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
});
