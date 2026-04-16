import React from 'react';
import { TouchableOpacity, View, StyleSheet, Platform } from 'react-native';
import { Text } from 'tamagui';
import { ArrowRight } from '@tamagui/lucide-icons';
import { rs, rf, rp } from '../utils/responsive';
import { F } from '../utils/fonts';

export default function AuthButton({ label, onPress, variant = 'primary', disabled }) {
  const isPrimary = variant === 'primary';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled}
      style={{ marginTop: rp(48), marginHorizontal: rp(16), opacity: disabled ? 0.6 : 1 }}
    >
      <View style={[S.btn, isPrimary ? S.btnPrimary : S.btnOutline]}>
        <Text
          style={isPrimary ? S.btnTextPrimary : S.btnTextOutline}
        >
          {label}
        </Text>
        {isPrimary && <ArrowRight size={rs(20)} color="#FFFFFF" />}
      </View>
    </TouchableOpacity>
  );
}

const S = StyleSheet.create({
  btn: {
    height: rs(76),
    borderRadius: rs(24),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(12),
    overflow: 'hidden',
  },
  btnPrimary: {
    backgroundColor: '#C084FC',
    ...Platform.select({
      ios: {
        shadowColor: '#A855F7',
        shadowOffset: { width: 0, height: rs(14) },
        shadowOpacity: 0.6,
        shadowRadius: rs(24),
      },
      android: { elevation: 14 },
    }),
  },
  btnOutline: {
    backgroundColor: 'rgba(37,41,54,0.8)',
    borderWidth: 1.5,
    borderColor: 'rgba(192,132,252,0.25)',
    ...Platform.select({
      ios: {
        shadowColor: '#A855F7',
        shadowOffset: { width: 0, height: rs(8) },
        shadowOpacity: 0.3,
        shadowRadius: rs(12),
      },
      android: { elevation: 6 },
    }),
  },
  btnTextPrimary: {
    color: '#FFFFFF',
    fontFamily: F.bold,
    fontSize: rf(19),
    letterSpacing: rs(1),
    zIndex: 10,
  },
  btnTextOutline: {
    color: '#FFFFFF',
    fontFamily: F.bold,
    fontSize: rf(18),
    letterSpacing: rs(0.8),
  },
});
