import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SOURCE_LABELS } from '../theme/colors';
import { formatCurrencyVND } from '../utils/format';
import { StatusBadge } from './CommonUI';

export function LeadCard({ lead, isFavorite, onPress, onToggleFavorite }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text style={styles.title} numberOfLines={1}>
            {lead.fullName}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {lead.company}
          </Text>
        </View>
        {onToggleFavorite ? (
          <TouchableOpacity onPress={onToggleFavorite} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons
              name={isFavorite ? 'bookmark' : 'bookmark-outline'}
              size={22}
              color={isFavorite ? COLORS.amber : COLORS.textMuted}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.metaRow}>
        <Ionicons name="call-outline" size={13} color={COLORS.textMuted} />
        <Text style={styles.metaText}>{lead.phone}</Text>
        <Text style={styles.dot}>•</Text>
        <Text style={styles.metaText}>{SOURCE_LABELS[lead.source] || lead.source}</Text>
      </View>

      <View style={[styles.rowBetween, { marginTop: 10 }]}>
        <StatusBadge status={lead.stage} type="lead" />
        <Text style={styles.money}>{formatCurrencyVND(lead.estimatedValue)}</Text>
      </View>

      {lead.hasApprovedQuote ? (
        <View style={styles.approvedBar}>
          <Ionicons name="checkmark-circle" size={14} color={COLORS.emerald} />
          <Text style={styles.approvedText}>Đã có báo giá duyệt: {lead.approvedQuoteCode}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.navy,
  },
  company: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 5,
  },
  metaText: {
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  dot: {
    color: COLORS.textMuted,
    marginHorizontal: 3,
  },
  money: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navy,
  },
  approvedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  approvedText: {
    fontSize: 12,
    color: COLORS.emerald,
    fontWeight: '600',
  },
});
