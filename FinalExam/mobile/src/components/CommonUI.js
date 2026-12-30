import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  COLORS,
  STAGE_LABELS,
  QUOTE_STATUS_LABELS,
  CONSULTATION_STATUS_LABELS,
} from '../theme/colors';

const BADGE_MAP = {
  NEW: { bg: '#E0F2FE', fg: '#0369A1' },
  CONTACTED: { bg: '#EDE9FE', fg: '#6D28D9' },
  QUALIFIED: { bg: '#FEF3C7', fg: '#B45309' },
  PROPOSAL: { bg: '#DBEAFE', fg: '#1D4ED8' },
  WON: { bg: COLORS.emeraldSoft, fg: COLORS.emerald },
  LOST: { bg: COLORS.roseSoft, fg: COLORS.rose },
  DRAFT: { bg: '#F1F5F9', fg: '#475569' },
  SUBMITTED: { bg: COLORS.amberSoft, fg: COLORS.amber },
  APPROVED: { bg: COLORS.emeraldSoft, fg: COLORS.emerald },
  REJECTED: { bg: COLORS.roseSoft, fg: COLORS.rose },
  PLANNED: { bg: COLORS.amberSoft, fg: COLORS.amber },
  DONE: { bg: COLORS.emeraldSoft, fg: COLORS.emerald },
  CANCELLED: { bg: COLORS.roseSoft, fg: COLORS.rose },
};

export function StatusBadge({ status, type = 'lead' }) {
  const palette = BADGE_MAP[status] || { bg: '#F1F5F9', fg: '#475569' };
  let label = status;
  if (type === 'lead') label = STAGE_LABELS[status] || status;
  if (type === 'quote') label = QUOTE_STATUS_LABELS[status] || status;
  if (type === 'consultation') label = CONSULTATION_STATUS_LABELS[status] || status;

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function LoadingView({ message = 'Đang tải dữ liệu...' }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.stateDesc}>{message}</Text>
    </View>
  );
}

export function EmptyState({ icon = 'folder-open-outline', title, description, actionLabel, onAction }) {
  return (
    <View style={styles.center}>
      <Ionicons name={icon} size={46} color={COLORS.textMuted} />
      <Text style={styles.stateTitle}>{title}</Text>
      {description ? <Text style={styles.stateDesc}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <TouchableOpacity style={styles.actionBtn} onPress={onAction}>
          <Text style={styles.actionBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }) {
  return (
    <View style={styles.center}>
      <Ionicons name="cloud-offline-outline" size={46} color={COLORS.rose} />
      <Text style={styles.stateTitle}>Không thể tải dữ liệu</Text>
      <Text style={styles.stateDesc}>{message || 'Vui lòng kiểm tra kết nối mạng.'}</Text>
      {onRetry ? (
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.navy }]} onPress={onRetry}>
          <Text style={styles.actionBtnText}>Thử lại</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navy,
    marginTop: 12,
    textAlign: 'center',
  },
  stateDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 19,
  },
  actionBtn: {
    marginTop: 16,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
});
