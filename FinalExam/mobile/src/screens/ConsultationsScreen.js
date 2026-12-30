import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  RefreshControl,
  StyleSheet,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { consultationService } from '../services/consultationService';
import { StatusBadge, LoadingView, EmptyState, ErrorView } from '../components/CommonUI';
import { COLORS, MEETING_TYPE_LABELS } from '../theme/colors';
import { formatDateTimeVN } from '../utils/format';

export default function ConsultationsScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [outcome, setOutcome] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const data = await consultationService.list();
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load])
  );

  const saveOutcome = async () => {
    if (!outcome.trim()) {
      Alert.alert('Thiếu nội dung', 'Vui lòng nhập kết quả buổi gặp gỡ.');
      return;
    }
    setSaving(true);
    try {
      await consultationService.update(selected._id, {
        status: 'DONE',
        outcome: outcome.trim(),
      });
      setSelected(null);
      setOutcome('');
      load(true);
      Alert.alert('Thành công', 'Đã cập nhật kết quả buổi gặp!');
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingView message="Đang tải lịch tư vấn..." />;
  if (error) return <ErrorView message={error} onRetry={() => load(false)} />;

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 16, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.time}>{formatDateTimeVN(item.scheduledAt)}</Text>
              <StatusBadge status={item.status} type="consultation" />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.sub}>
              {item.leadId ? `${item.leadId.fullName} · ${item.leadId.company}` : '—'}
            </Text>
            <Text style={styles.sub}>
              {MEETING_TYPE_LABELS[item.meetingType]} · {item.location}
            </Text>
            {item.outcome ? (
              <View style={styles.outcomeBox}>
                <Text style={styles.outcomeText}>Kết quả: {item.outcome}</Text>
              </View>
            ) : null}
            {item.status === 'PLANNED' ? (
              <TouchableOpacity
                style={styles.doneBtn}
                onPress={() => {
                  setSelected(item);
                  setOutcome('');
                }}
              >
                <Text style={styles.doneBtnText}>Cập nhật kết quả gặp mặt</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="calendar-outline"
            title="Chưa có lịch tư vấn"
            description="Các lịch hẹn với khách hàng sẽ hiển thị tại đây."
          />
        }
      />

      <Modal visible={Boolean(selected)} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ghi nhận kết quả gặp</Text>
            <Text style={styles.sub}>{selected?.title}</Text>
            <TextInput
              style={styles.textarea}
              value={outcome}
              onChangeText={setOutcome}
              multiline
              placeholder="Khách phản hồi ra sao? Bước tiếp theo là gì?"
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#E2E8F0' }]}
                onPress={() => setSelected(null)}
              >
                <Text style={{ color: COLORS.navy, fontWeight: '700' }}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: COLORS.emerald }]}
                disabled={saving}
                onPress={saveOutcome}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>
                  {saving ? 'Đang lưu...' : 'Hoàn thành'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  time: { fontSize: 12.5, fontWeight: '800', color: COLORS.primary },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.navy, marginTop: 6 },
  sub: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 3 },
  outcomeBox: {
    marginTop: 10,
    backgroundColor: COLORS.emeraldSoft,
    padding: 10,
    borderRadius: 9,
  },
  outcomeText: { fontSize: 12.5, color: '#065F46', fontWeight: '600' },
  doneBtn: {
    marginTop: 12,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  doneBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.navy },
  textarea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    minHeight: 96,
    textAlignVertical: 'top',
    marginTop: 12,
    fontSize: 14,
  },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
});
