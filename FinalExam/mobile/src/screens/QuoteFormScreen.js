import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { leadService } from '../services/leadService';
import { quoteService } from '../services/quoteService';
import { COLORS } from '../theme/colors';
import { formatCurrencyVND } from '../utils/format';

export default function QuoteFormScreen({ route, navigation }) {
  const quoteId = route.params?.quoteId || null;
  const presetLeadId = route.params?.leadId || '';
  const isEdit = Boolean(quoteId);

  const [leads, setLeads] = useState([]);
  const [leadId, setLeadId] = useState(presetLeadId);
  const [title, setTitle] = useState('');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [notes, setNotes] = useState('');
  const [validDays, setValidDays] = useState('14');
  const [items, setItems] = useState([{ name: '', quantity: '1', unitPrice: '' }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Sửa báo giá nháp' : 'Lập báo giá dự thảo' });
    leadService
      .list()
      .then((data) => setLeads(data.filter((l) => !l.hasApprovedQuote)))
      .catch(() => {});

    if (isEdit) {
      quoteService
        .getById(quoteId)
        .then((q) => {
          setLeadId(q.leadId?._id || q.leadId);
          setTitle(q.title || '');
          setDiscountPercent(String(q.discountPercent || 0));
          setNotes(q.notes || '');
          setItems(
            (q.items || []).map((it) => ({
              name: it.name,
              quantity: String(it.quantity),
              unitPrice: String(it.unitPrice),
            }))
          );
        })
        .catch((err) => Alert.alert('Lỗi', err.message));
    }
  }, [isEdit, quoteId, navigation]);

  const updateItem = (idx, field, val) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const addItem = () => {
    setItems((prev) => [...prev, { name: '', quantity: '1', unitPrice: '' }]);
  };

  const removeItem = (idx) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = items.reduce(
    (s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );
  const disc = Math.min(50, Math.max(0, Number(discountPercent) || 0));
  const grandTotal = Math.round(subtotal * (1 - disc / 100));

  const saveQuote = async (shouldSubmit = false) => {
    if (!leadId) {
      Alert.alert('Thiếu thông tin', 'Vui lòng chọn khách hàng tiềm năng.');
      return;
    }
    if (title.trim().length < 3) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tiêu đề báo giá (tối thiểu 3 ký tự).');
      return;
    }
    const cleanItems = items.map((it) => ({
      name: it.name.trim(),
      quantity: Number(it.quantity),
      unitPrice: Number(it.unitPrice),
    }));
    if (cleanItems.some((it) => !it.name || it.quantity < 1 || Number.isNaN(it.unitPrice) || it.unitPrice < 0)) {
      Alert.alert('Hạng mục chưa hợp lệ', 'Vui lòng điền đủ tên, số lượng >= 1 và đơn giá >= 0.');
      return;
    }

    const validUntil = new Date(Date.now() + Math.max(1, Number(validDays) || 14) * 24 * 3600 * 1000).toISOString();

    setSaving(true);
    try {
      const payload = {
        leadId,
        title: title.trim(),
        discountPercent: disc,
        validUntil,
        notes: notes.trim(),
        items: cleanItems,
      };
      const saved = isEdit
        ? await quoteService.update(quoteId, payload)
        : await quoteService.create(payload);

      if (shouldSubmit) {
        await quoteService.submit(saved._id);
      }

      Alert.alert(
        'Thành công',
        shouldSubmit ? 'Đã gửi báo giá chờ Quản lý phê duyệt!' : 'Đã lưu báo giá nháp (DRAFT).',
        [{ text: 'OK', onPress: () => navigation.replace('QuoteDetail', { quoteId: saved._id }) }]
      );
    } catch (err) {
      Alert.alert('Không thể lưu', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={styles.card}>
        {!isEdit ? (
          <>
            <Text style={styles.label}>Chọn khách hàng *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
              {leads.map((l) => (
                <TouchableOpacity
                  key={l._id}
                  style={[styles.leadChip, leadId === l._id && styles.leadChipActive]}
                  onPress={() => setLeadId(l._id)}
                >
                  <Text style={[styles.leadChipText, leadId === l._id && { color: '#fff' }]}>
                    {l.fullName}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : null}

        <Text style={styles.label}>Tiêu đề báo giá *</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="vd: Báo giá ApexCRM Pro (15 tài khoản)"
        />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Chiết khấu (%)</Text>
            <TextInput
              style={styles.input}
              value={discountPercent}
              onChangeText={setDiscountPercent}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Hiệu lực (ngày)</Text>
            <TextInput
              style={styles.input}
              value={validDays}
              onChangeText={setValidDays}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={[styles.rowBetween, { marginTop: 16 }]}>
          <Text style={styles.label}>Hạng mục sản phẩm / dịch vụ *</Text>
          <TouchableOpacity onPress={addItem}>
            <Text style={{ color: COLORS.primary, fontWeight: '700', fontSize: 13 }}>+ Thêm dòng</Text>
          </TouchableOpacity>
        </View>

        {items.map((it, idx) => (
          <View key={idx} style={styles.itemBox}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemHead}>Hạng mục #{idx + 1}</Text>
              {items.length > 1 ? (
                <TouchableOpacity onPress={() => removeItem(idx)}>
                  <Ionicons name="close-circle" size={19} color={COLORS.rose} />
                </TouchableOpacity>
              ) : null}
            </View>
            <TextInput
              style={styles.input}
              value={it.name}
              onChangeText={(v) => updateItem(idx, 'name', v)}
              placeholder="Tên gói / dịch vụ"
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <TextInput
                style={[styles.input, { flex: 0.7 }]}
                value={it.quantity}
                onChangeText={(v) => updateItem(idx, 'quantity', v)}
                keyboardType="numeric"
                placeholder="SL"
              />
              <TextInput
                style={[styles.input, { flex: 1.5 }]}
                value={it.unitPrice}
                onChangeText={(v) => updateItem(idx, 'unitPrice', v)}
                keyboardType="numeric"
                placeholder="Đơn giá VNĐ"
              />
            </View>
          </View>
        ))}

        <View style={styles.totalBox}>
          <View style={styles.rowBetween}>
            <Text style={styles.totalLabel}>Tạm tính</Text>
            <Text style={styles.totalVal}>{formatCurrencyVND(subtotal)}</Text>
          </View>
          <View style={[styles.rowBetween, { marginTop: 6 }]}>
            <Text style={styles.grandLabel}>Tổng sau chiết khấu</Text>
            <Text style={styles.grandVal}>{formatCurrencyVND(grandTotal)}</Text>
          </View>
        </View>

        <Text style={styles.label}>Ghi chú điều khoản</Text>
        <TextInput
          style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Điều khoản thanh toán, thời gian triển khai..."
        />

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
          <TouchableOpacity
            style={[styles.btnOutline, { flex: 1 }, saving && { opacity: 0.6 }]}
            disabled={saving}
            onPress={() => saveQuote(false)}
          >
            {saving ? <ActivityIndicator color={COLORS.navy} /> : <Text style={styles.btnOutlineText}>Lưu nháp</Text>}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnPrimary, { flex: 1 }, saving && { opacity: 0.6 }]}
            disabled={saving}
            onPress={() => saveQuote(true)}
          >
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnPrimaryText}>Lưu &amp; Gửi duyệt</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.navy, marginTop: 12, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#fff',
  },
  leadChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    marginRight: 8,
  },
  leadChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  leadChipText: { fontSize: 12.5, fontWeight: '600', color: COLORS.textSecondary },
  itemBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 8,
  },
  itemHead: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, marginBottom: 6 },
  totalBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
  },
  totalLabel: { fontSize: 13, color: COLORS.textSecondary },
  totalVal: { fontSize: 13.5, fontWeight: '600', color: COLORS.navy },
  grandLabel: { fontSize: 14.5, fontWeight: '800', color: COLORS.navy },
  grandVal: { fontSize: 17, fontWeight: '800', color: COLORS.primary },
  btnOutline: {
    borderWidth: 1,
    borderColor: COLORS.navy,
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnOutlineText: { color: COLORS.navy, fontWeight: '700', fontSize: 14 },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
