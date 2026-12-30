import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { COLORS } from '../theme/colors';

export default function AdminNoticeScreen() {
  const { user, logout } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Ionicons name="shield-checkmark-outline" size={56} color={COLORS.primary} />
        <Text style={styles.title}>Tài khoản Quản trị (ADMIN)</Text>
        <Text style={styles.desc}>
          Xin chào {user?.name}. Vai trò ADMIN thực hiện quản trị tổng quan, phân công Lead và phê duyệt báo giá trên{' '}
          <Text style={{ fontWeight: '700', color: COLORS.navy }}>Website / PWA Quản trị</Text>.
          {'\n\n'}
          Ứng dụng di động này dành cho luồng tác nghiệp của nhân viên kinh doanh (SALES).
        </Text>
        <TouchableOpacity style={styles.btn} onPress={logout}>
          <Text style={styles.btnText}>Đăng xuất</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.navy, marginTop: 14, textAlign: 'center' },
  desc: { fontSize: 14, color: COLORS.textSecondary, marginTop: 10, textAlign: 'center', lineHeight: 21 },
  btn: {
    marginTop: 22,
    backgroundColor: COLORS.navy,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 10,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14.5 },
});
