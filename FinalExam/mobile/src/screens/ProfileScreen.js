import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { API_BASE_URL } from '../services/apiClient';
import { COLORS } from '../theme/colors';

export default function ProfileScreen() {
  const { user, logout, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Lỗi', 'Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    setSaving(true);
    try {
      await authService.updateProfile({ name: name.trim(), phone: phone.trim() });
      await refreshProfile();
      Alert.alert('Thành công', 'Đã cập nhật thông tin tài khoản.');
    } catch (err) {
      Alert.alert('Lỗi', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <View style={styles.card}>
        <View style={styles.avatarCircle}>
          <Ionicons name="person" size={34} color="#fff" />
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {user?.role === 'SALES' ? 'Nhân viên Kinh doanh (SALES)' : user?.role}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Cập nhật hồ sơ cá nhân</Text>
        <Text style={styles.label}>Họ và tên</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />
        <Text style={styles.label}>Số điện thoại</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Đang lưu...' : 'Lưu thông tin'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Thông tin kết nối</Text>
        <Text style={styles.apiText}>API Base URL: {API_BASE_URL}</Text>
        <Text style={styles.hint}>Token đăng nhập được bảo vệ bằng Expo SecureStore.</Text>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Ionicons name="log-out-outline" size={20} color={COLORS.rose} />
        <Text style={styles.logoutText}>Đăng xuất tài khoản</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 10,
  },
  name: { fontSize: 18, fontWeight: '800', color: COLORS.navy, textAlign: 'center' },
  email: { fontSize: 13.5, color: COLORS.textMuted, textAlign: 'center', marginTop: 2 },
  roleBadge: {
    alignSelf: 'center',
    marginTop: 10,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  roleText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  sectionTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.navy, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginTop: 10, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  apiText: { fontSize: 12.5, color: COLORS.navy, fontWeight: '600' },
  hint: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.roseSoft,
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 28,
  },
  logoutText: { color: COLORS.rose, fontWeight: '700', fontSize: 14.5 },
});
