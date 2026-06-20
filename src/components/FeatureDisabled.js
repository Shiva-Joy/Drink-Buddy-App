import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from 'tamagui';
import { Lock, ArrowLeft, ShieldOff } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';

/**
 * FeatureDisabled — full-screen friendly message shown when a user tries
 * to access a feature that has been disabled by an admin.
 */
export default function FeatureDisabled({
  feature = 'this feature',
  description,
  onBack,
}) {
  return (
    <View style={S.root}>
      <View style={[S.header, { paddingTop: safeTop + rp(10) }]}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
            <ArrowLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={S.center}>
        {/* Icon stack */}
        <View style={S.iconOuter}>
          <View style={S.iconInner}>
            <Lock size={rs(40)} color="#FF5C00" strokeWidth={2} />
          </View>
        </View>

        <View style={S.badge}>
          <ShieldOff size={rs(11)} color="#EF4444" strokeWidth={3} />
          <Text color="#EF4444" fontSize={rf(10)} fontWeight="900" letterSpacing={1.2} style={{ fontFamily: F.bold, marginLeft: 4 }}>
            ACCESS RESTRICTED
          </Text>
        </View>

        <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" letterSpacing={-0.4} style={{ fontFamily: F.bold, marginTop: rp(14), textAlign: 'center' }}>
          {feature} is unavailable
        </Text>

        <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(10), lineHeight: rf(20), textAlign: 'center', paddingHorizontal: rp(20) }}>
          {description || 'Your account does not have permission to use this feature. Contact support if you believe this is an error.'}
        </Text>

        {onBack && (
          <TouchableOpacity onPress={onBack} activeOpacity={0.85} style={S.cta}>
            <Text color="#100A03" fontSize={rf(13.5)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: 0.3 }}>
              Go Back
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },
  header: { paddingHorizontal: rp(16), paddingBottom: rp(10) },
  backBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: rp(24), paddingBottom: safeBottom + rp(40) },
  iconOuter: {
    width: rs(140), height: rs(140), borderRadius: rs(70),
    backgroundColor: 'rgba(255,159,67,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  iconInner: {
    width: rs(96), height: rs(96), borderRadius: rs(48),
    backgroundColor: 'rgba(255,159,67,0.14)',
    borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.32)',
    alignItems: 'center', justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(10), paddingVertical: rp(5),
    borderRadius: 999, marginTop: rp(20),
    backgroundColor: 'rgba(239,68,68,0.14)',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.36)',
  },
  cta: {
    marginTop: rp(28),
    paddingHorizontal: rp(28), paddingVertical: rp(14),
    borderRadius: rs(14),
    backgroundColor: '#FF5C00',
  },
});
