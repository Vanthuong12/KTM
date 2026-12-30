import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { leadService } from '../services/leadService';
import { useAuth } from '../hooks/useAuth';
import { useFavorites } from '../hooks/useFavorites';
import { StatusBadge, LoadingView, ErrorView } from '../components/CommonUI';
import { COLORS, SOURCE_LABELS, STAGE_LABELS } from '../theme/colors';
import { formatCurrencyVND, formatDateTimeVN } from '../utils/format';

const STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST'];

export default function LeadDetailScreen({ route, navigation }) {
  const { leadId } = route.params;
  const { user } = useAuth();
  const { loadFavorites, toggleFavorite, isFavorite } = useFavorites(user?.id);
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data] = await Promise.all([leadService.getById(leadId), loadFavorites()]);
      setLead(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [leadId, loadFavorites]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleChangeStage = async (nextStage) => {
    try {
      const updated = await leadService.updateStage(leadId, nextStage);
      setLead(updated);
      Alert.alert('Thành công', `Đã chuyển sang giai đoạn "${STAGE_LABELS[nextStage]}".`);
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    }
  };

  if (loading) return <LoadingView />;
  if (error || !lead) return <ErrorView message={error} onRetry={loadData} />;

  const fav = isFavorite(lead._id);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{lead.fullName}</Text>
            <Text style={styles.company}>{lead.company}</Text>
          </View>
          <TouchableOpacity onPress={() => toggleFavorite(lead._id)}>
            <Ionicons
              name={fav ? 'bookmark' : 'bookmark-outline'}
              size={26}
              color={fav ? COLORS.amber : COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>

        <View style={[styles.rowBetween, { marginTop: 12 }]}>
          <StatusBadge status={lead.stage} type="lead" />
          <Text style={styles.money}>{formatCurrencyVND(lead.estimatedValue)}</Text>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => Linking.openURL(`tel:${lead.phone}`)}
          >
            <Ionicons name="call" size={18} color={COLORS.primary} />
            <Text style={styles.quickBtnText}>Gọi điện</Text>
          </TouchableOpacity>
          {lead.email ? (
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => Linking.openURL(`mailto:${lead.email}`)}
            >
              <Ionicons name="mail" size={18} color={COLORS.primary} />
              <Text style={styles.quickBtnText}>Email</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => navigation.navigate('LeadForm', { leadId: lead._id })}
          >
            <Ionicons name="create" size={18} color={COLORS.navy} />
            <Text style={styles.quickBtnText}>Sửa</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Thông tin liên hệ</Text>
        <InfoRow label="Điện thoại" value={lead.phone} />
        <InfoRow label="Email" value={lead.email || '—'} />
        <InfoRow label="Nguồn" value={SOURCE_LABELS[lead.source] || lead.source} />
        <InfoRow label="Cập nhật" value={formatDateTimeVN(lead.updatedAt)} />
        {lead.notes ? (
          <View style={styles.noteBox}>
            <Text style={styles.noteLabel}>Ghi chú nhu cầu</Text>
            <Text style={styles.noteText}>{lead.notes}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Cập nhật giai đoạn cơ hội</Text>
        <View style={styles.stageWrap}>
          {STAGES.map((st) => {
            const active = lead.stage === st;
            return (
              <TouchableOpacity
                key={st}
                style={[styles.stageChip, active && styles.stageChipActive]}
                disabled={active}
                onPress={() => handleChangeStage(st)}
              >
                <Text style={[styles.stageChipText, active && { color: '#fff' }]}>
                  {STAGE_LABELS[st]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {!lead.hasApprovedQuote ? (
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.navigate('QuoteForm', { leadId: lead._id })}
        >
          <Ionicons name="document-text-outline" size={20} color="#fff" />
          <Text style={styles.primaryBtnText}>Lập báo giá dự thảo cho khách này</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.approvedBanner}>
          <Ionicons name="checkmark-circle" size={20} color={COLORS.emerald} />
          <Text style={styles.approvedBannerText}>
            Khách hàng đã có báo giá được duyệt ({lead.approvedQuoteCode})
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 19, fontWeight: '800', color: COLORS.navy },
  company: { fontSize: 13.5, color: COLORS.textSecondary, marginTop: 2 },
  money: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 10,
    borderRadius: 10,
  },
  quickBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  sectionTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.navy, marginBottom: 10 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: { color: COLORS.textMuted, fontSize: 13 },
  infoValue: { color: COLORS.navy, fontWeight: '600', fontSize: 13 },
  noteBox: { backgroundColor: '#F8FAFC', borderRadius: 10, padding: 12, marginTop: 12 },
  noteLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted, marginBottom: 4 },
  noteText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  stageWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stageChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stageChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  stageChipText: { fontSize: 12.5, fontWeight: '600', color: COLORS.textSecondary },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#fff', fontSize: 14.5, fontWeight: '700' },
  approvedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.emeraldSoft,
    padding: 14,
    borderRadius: 12,
  },
  approvedBannerText: { color: COLORS.emerald, fontWeight: '700', fontSize: 13 },
});
