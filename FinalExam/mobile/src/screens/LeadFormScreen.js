import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { leadService } from '../services/leadService';
import { COLORS, SOURCE_LABELS } from '../theme/colors';

const SOURCES = ['WEBSITE', 'REFERRAL', 'SOCIAL', 'EVENT', 'COLD_CALL'];

export default function LeadFormScreen({ route, navigation }) {
  const leadId = route.params?.leadId || null;
  const isEdit = Boolean(leadId);

  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [source, setSource] = useState('EVENT');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [notes, setNotes] = useState('');
  const [cardImage, setCardImage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Sửa khách hàng' : 'Ghi nhận khách hàng mới' });
    if (isEdit) {
      leadService
        .getById(leadId)
        .then((l) => {
          setFullName(l.fullName || '');
          setCompany(l.company || '');
          setPhone(l.phone || '');
          setEmail(l.email || '');
          setSource(l.source || 'WEBSITE');
          setEstimatedValue(String(l.estimatedValue || 0));
          setNotes(l.notes || '');
        })
        .catch((err) => Alert.alert('Lỗi', err.message));
    }
  }, [isEdit, leadId, navigation]);

  // Device feature: Camera / Gallery business card photo picker
  const pickCardImage = async (fromCamera = false) => {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Cần cấp quyền', 'Vui lòng cho phép ứng dụng truy cập Camera / Thư viện ảnh.');
      return;
    }
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.7, allowsEditing: true });

    if (!result.canceled && result.assets?.[0]) {
      setCardImage(result.assets[0]);
    }
  };

  const handleSave = async () => {
    if (fullName.trim().length < 2) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên khách hàng (tối thiểu 2 ký tự).');
      return;
    }
    if (!company.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên công ty / tổ chức.');
      return;
    }
    if (phone.trim().length < 8) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập số điện thoại hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        company: company.trim(),
        phone: phone.trim(),
        email: email.trim(),
        source,
        estimatedValue: Number(estimatedValue || 0),
        notes: notes.trim(),
      };
      const saved = isEdit
        ? await leadService.update(leadId, payload, cardImage)
        : await leadService.create(payload, cardImage);

      Alert.alert('Thành công', isEdit ? 'Đã cập nhật khách hàng.' : 'Đã ghi nhận khách hàng mới!', [
        { text: 'OK', onPress: () => navigation.replace('LeadDetail', { leadId: saved._id }) },
      ]);
    } catch (err) {
      Alert.alert('Không thể lưu', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
      <View style={styles.card}>
        <Text style={styles.label}>Họ tên khách hàng *</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="vd: Trần Văn Minh" />

        <Text style={styles.label}>Công ty / Tổ chức *</Text>
        <TextInput style={styles.input} value={company} onChangeText={setCompany} placeholder="vd: Công ty ABC" />

        <Text style={styles.label}>Số điện thoại *</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="0901 234 567" />

        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="khach@congty.vn" />

        <Text style={styles.label}>Giá trị dự kiến (VNĐ)</Text>
        <TextInput style={styles.input} value={estimatedValue} onChangeText={setEstimatedValue} keyboardType="numeric" placeholder="50000000" />

        <Text style={styles.label}>Nguồn khách hàng</Text>
        <View style={styles.sourceWrap}>
          {SOURCES.map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.chip, source === s && styles.chipActive]}
              onPress={() => setSource(s)}
            >
              <Text style={[styles.chipText, source === s && { color: '#fff' }]}>{SOURCE_LABELS[s]}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Ảnh danh thiếp (Camera / Thư viện)</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          <TouchableOpacity style={styles.pickerBtn} onPress={() => pickCardImage(true)}>
            <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
            <Text style={styles.pickerText}>Chụp ảnh</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pickerBtn} onPress={() => pickCardImage(false)}>
            <Ionicons name="image-outline" size={18} color={COLORS.primary} />
            <Text style={styles.pickerText}>Chọn từ máy</Text>
          </TouchableOpacity>
        </View>
        {cardImage?.uri ? (
          <Image source={{ uri: cardImage.uri }} style={styles.previewImg} />
        ) : null}

        <Text style={styles.label}>Ghi chú nhu cầu</Text>
        <TextInput
          style={[styles.input, { minHeight: 86, textAlignVertical: 'top' }]}
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Ghi nhận nhanh nhu cầu khách hàng..."
        />

        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          disabled={saving}
          onPress={handleSave}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>{isEdit ? 'Lưu thay đổi' : 'Lưu khách hàng'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.navy, marginTop: 12, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  sourceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  pickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 11,
    borderRadius: 10,
  },
  pickerText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  previewImg: { width: '100%', height: 160, borderRadius: 10, marginTop: 10 },
  saveBtn: {
    marginTop: 22,
    backgroundColor: COLORS.primary,
    borderRadius: 11,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
