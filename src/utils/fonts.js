// Font family helper for Poppins
// Usage: fontFamily: F.bold  or  style={{ fontFamily: F.semibold }}

export const F = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  extrabold: 'Poppins_800ExtraBold',
  black: 'Poppins_900Black',
};

// Quick text style helpers
export const fontStyle = (weight = 'semibold', size = 14, color = '#F0ECE5') => ({
  fontFamily: F[weight] || F.semibold,
  fontSize: size,
  color,
});
