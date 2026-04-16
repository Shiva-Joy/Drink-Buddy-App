import { StyleSheet, Platform } from 'react-native';
import ResponsiveStyles, {
  responsiveSize,
  responsivePadding,
  responsiveFontSize,
  spacing,
  fontSize,
  colors,
  borderRadius,
  shadows,
} from './responsive';

const accent = colors.accent;
const primary = colors.primary;
const glass = 'rgba(40,30,60,0.6)';
const glassBorder = 'rgba(192,132,252,0.20)';
const glassStrong = 'rgba(40,30,60,0.8)';
const accentGlow = 'rgba(192,132,252,0.15)';
const primaryGlow = 'rgba(192,132,252,0.15)';

const styles = StyleSheet.create({
  // ============================================================
  //  LAYOUT
  // ============================================================
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bgCircleTop: {
    position: 'absolute', top: -160, right: -100,
    width: 340, height: 340, borderRadius: 170,
    backgroundColor: 'rgba(192,132,252,0.08)',
  },
  bgCircleBottom: {
    position: 'absolute', bottom: -180, left: -80,
    width: 380, height: 380, borderRadius: 190,
    backgroundColor: 'rgba(168,85,247,0.08)',
  },

  // ============================================================
  //  SPLASH SCREEN — PREMIUM
  // ============================================================
  splashGlow: {
    position: 'absolute', width: 300, height: 300, borderRadius: 150,
    backgroundColor: primaryGlow,
  },
  splashRingOuter: {
    position: 'absolute', width: 320, height: 320, borderRadius: 160,
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.25)',
    backgroundColor: 'transparent',
  },
  ring: {
    position: 'absolute', width: 260, height: 260, borderRadius: 130,
    borderWidth: 2, borderColor: primary,
    backgroundColor: primaryGlow,
  },
  splashLogoContainer: {
    alignItems: 'center', justifyContent: 'center',
  },
  splashLogoGlow: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(196,30,58,0.08)',
  },
  logoWrapper: {
    width: 160, height: 160, borderRadius: 36,
    backgroundColor: colors.bg.card,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: glassBorder,
    ...shadows.xl,
  },
  logoInner: { width: 120, height: 120, borderRadius: 28, overflow: 'hidden' },
  logoImage: { width: '100%', height: '100%', resizeMode: 'contain' },
  textBlock: { marginTop: responsiveSize(32), alignItems: 'center' },
  splashBrand: {
    color: colors.text.primary, fontSize: responsiveFontSize(28), fontWeight: '900',
    letterSpacing: 8, textAlign: 'center',
  },
  splashDivider: {
    width: 40, height: 2, backgroundColor: accent,
    borderRadius: 1, marginVertical: 14, opacity: 0.8,
  },
  appNameTop: {
    color: colors.text.primary, letterSpacing: 8, fontSize: responsiveFontSize(14), fontWeight: '600',
  },
  appNameMain: {
    color: colors.text.primary, fontSize: responsiveFontSize(36), fontWeight: '900',
    letterSpacing: 6, marginTop: 6,
  },
  tagline: {
    color: colors.text.tertiary, fontSize: responsiveFontSize(13),
    lineHeight: responsiveSize(20), textAlign: 'center', paddingHorizontal: 40,
  },
  splashDotsRow: {
    position: 'absolute', bottom: 60, flexDirection: 'row', gap: 8,
  },
  splashDot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: accent,
  },

  // ============================================================
  //  AUTH SHELL — PREMIUM
  // ============================================================
  authRoot: { flex: 1, width: '100%' },
  authScroll: {
    flexGrow: 1, paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 30,
  },
  authGlow: {
    position: 'absolute', top: '15%', alignSelf: 'center',
    width: 260, height: 260, borderRadius: 130,
    backgroundColor: primaryGlow,
  },
  authHeaderNew: {
    alignItems: 'center', marginBottom: 24,
  },
  authLogoBox: {
    width: 72, height: 72, borderRadius: 22,
    backgroundColor: colors.bg.card,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: glassBorder,
    marginBottom: 16, overflow: 'hidden',
    ...shadows.lg,
  },
  authLogoGlow: {
    position: 'absolute', width: 90, height: 90, borderRadius: 45,
    backgroundColor: primaryGlow,
  },
  authLogoImg: { width: 48, height: 48, resizeMode: 'contain', borderRadius: 14 },
  authBrandLabel: {
    color: accent, fontSize: 11, fontWeight: '700',
    letterSpacing: 3, marginBottom: 6, textTransform: 'uppercase',
  },
  authBrandTitle: {
    color: colors.text.primary, fontSize: responsiveFontSize(28), fontWeight: '900', letterSpacing: 1,
  },
  authBrandSub: {
    color: colors.text.muted, fontSize: 13, marginTop: 8,
    textAlign: 'center', lineHeight: 19, maxWidth: '85%',
  },

  // Auth form card
  authFormCard: {
    backgroundColor: glassStrong,
    borderRadius: 28, paddingHorizontal: 20, paddingVertical: 24,
    borderWidth: 1, borderColor: glassBorder,
    overflow: 'hidden',
    ...shadows.lg,
  },
  authFormCardGlow: {
    position: 'absolute', top: -40, right: -40,
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: primaryGlow,
  },
  authForm: {
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius['3xl'],
    paddingHorizontal: spacing.lg, paddingVertical: spacing.xl,
    marginTop: spacing.xl,
  },

  // ============================================================
  //  INPUTS — MODERN
  // ============================================================
  inputGroup: { marginBottom: 16 },
  inputLabelNew: {
    color: colors.text.secondary, fontSize: 13, fontWeight: '600',
    marginBottom: 8, letterSpacing: 0.3,
  },
  inputLabelIcon: { fontSize: 13 },
  inputLabel: {
    color: colors.text.secondary, fontSize: fontSize.md,
    marginTop: spacing.md, marginBottom: spacing.sm, fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.bg.card,
    borderRadius: 16, borderWidth: 1.5,
    borderColor: glassBorder,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  inputWrapperFocused: {
    borderColor: primary,
    backgroundColor: colors.bg.cardLight,
  },
  inputWrapperError: { borderColor: colors.error },
  inputNew: {
    flex: 1, color: colors.text.primary, fontSize: 14, paddingVertical: 14,
  },
  inputCheck: {
    color: accent, fontSize: 16, fontWeight: '800', marginLeft: 8,
  },
  input: {
    backgroundColor: colors.bg.card, borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    color: colors.text.primary, fontSize: fontSize.md,
    borderWidth: 1, borderColor: glassBorder, marginBottom: spacing.md,
  },
  inputError: { borderColor: colors.error, borderWidth: 1.5 },
  fieldError: {
    color: colors.error, fontSize: 11, marginTop: 4, fontWeight: '600',
  },
  eyeBtn: {
    position: 'absolute', right: 14, top: 0, bottom: 0,
    justifyContent: 'center', paddingHorizontal: 4,
  },
  eyeIcon: { fontSize: 18 },
  passwordRow: { position: 'relative' },
  passwordInput: { paddingRight: 50 },
  nameRow: { flexDirection: 'row' },

  // Forgot password
  forgotBtn: { alignSelf: 'flex-end', marginTop: 4, marginBottom: 4, paddingVertical: 6 },
  forgotText: { color: accent, fontSize: 13, fontWeight: '600' },
  forgotRow: { marginTop: spacing.sm, alignItems: 'flex-end' },

  // ============================================================
  //  AUTH BUTTONS — PREMIUM
  // ============================================================
  authBtnNew: {
    borderRadius: 18, paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: accent, overflow: 'hidden',
    ...shadows.md,
  },
  authBtnGlow: {
    position: 'absolute', top: -20, right: -20,
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.20)',
  },
  authBtnText: {
    color: colors.bg.primary, fontWeight: '800', fontSize: 16, letterSpacing: 0.5,
  },
  authBtnSecondary: {
    backgroundColor: 'transparent', borderWidth: 1.5, borderColor: accent,
  },
  authBtnTextSecondary: { color: accent },
  authBtnDisabled: { opacity: 0.5 },
  authButton: {
    marginTop: spacing.xl, backgroundColor: accent,
    borderRadius: borderRadius.xl, paddingVertical: spacing.lg,
    alignItems: 'center', ...shadows.md,
  },
  authButtonSecondary: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: primary },
  authButtonText: { color: colors.bg.primary, fontWeight: '700', fontSize: fontSize.lg, letterSpacing: 0.5 },
  authButtonTextSecondary: { color: primary },

  // Loading button
  loadingBtnNew: {
    marginTop: 20, backgroundColor: accent, borderRadius: 18,
    paddingVertical: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 10,
    ...shadows.md,
  },
  loadingBtnText: { color: colors.bg.primary, fontWeight: '700', fontSize: 15 },
  loadingButton: {
    marginTop: spacing.xl, backgroundColor: accent, borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: spacing.md, ...shadows.md,
  },
  loadingButtonText: { color: colors.bg.primary, fontWeight: '700', fontSize: fontSize.lg },

  // Divider
  authDividerRow: {
    flexDirection: 'row', alignItems: 'center', marginVertical: 20,
  },
  authDividerLine: { flex: 1, height: 1, backgroundColor: glassBorder },
  authDividerText: {
    color: colors.text.muted, fontSize: 12, marginHorizontal: 14, fontWeight: '600',
  },

  // Bottom row
  authBottomRow: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    paddingBottom: 8,
  },
  bottomText: { color: colors.text.muted, fontSize: 13 },
  bottomLink: { color: accent, fontSize: fontSize.md, fontWeight: '600' },
  bottomLinkNew: {
    color: accent, fontSize: 13, fontWeight: '700',
    textDecorationLine: 'underline',
  },
  authSubtitle: {
    color: colors.text.tertiary, marginTop: spacing.md,
    fontSize: responsiveFontSize(14), lineHeight: 20, width: '90%',
  },
  authHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: spacing.xl,
  },
  authHeaderText: { flex: 1, paddingRight: spacing.md },
  authLogoMiniWrapper: {
    width: 70, height: 70, borderRadius: borderRadius['2xl'],
    backgroundColor: colors.bg.secondary,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(196,30,58,0.2)',
  },
  authLogoMini: { width: 52, height: 52, resizeMode: 'contain', borderRadius: 18 },
  errorText: {
    color: colors.error, fontSize: fontSize.sm, marginTop: spacing.sm, fontWeight: '600',
  },

  // ============================================================
  //  REGISTER STEPS
  // ============================================================
  stepProgress: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', marginBottom: 24,
  },
  stepDot: { alignItems: 'center' },
  stepDotInner: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)',
  },
  stepDotActive: {
    backgroundColor: primaryGlow, borderColor: primary,
  },
  stepDotLabel: {
    color: colors.text.muted, fontSize: 10, marginTop: 6, fontWeight: '600',
  },
  stepDotLabelActive: { color: primary },
  stepLine: {
    width: 60, height: 2, backgroundColor: 'rgba(255,255,255,0.08)',
    marginHorizontal: 8, borderRadius: 1,
  },
  stepLineActive: { backgroundColor: primary },
  stepBackBtn: { marginBottom: 16, paddingVertical: 6 },
  stepBackText: { color: accent, fontSize: 13, fontWeight: '600' },

  // Password strength
  strengthRow: { flexDirection: 'row', gap: 6, marginBottom: 12, marginTop: -8 },
  strengthBar: {
    flex: 1, height: 3, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  strengthBarOk: { backgroundColor: accent },

  // Register progress (legacy)
  registerProgress: { marginBottom: spacing.xl },
  registerProgressBg: { height: 4, backgroundColor: colors.border.light, borderRadius: 2, overflow: 'hidden' },
  registerProgressFill: { height: '100%', backgroundColor: primary, borderRadius: 2 },
  registerStepText: { color: colors.text.muted, fontSize: fontSize.xs, marginTop: spacing.sm, textAlign: 'center', fontWeight: '600' },
  stepBackButton: { marginBottom: spacing.lg, paddingVertical: spacing.sm },

  // Verify email
  codeInput: { textAlign: 'center', fontSize: fontSize['2xl'], letterSpacing: 8, fontWeight: '800' },
  resendRow: { marginTop: spacing.lg, alignItems: 'center' },
  resendTimer: { color: colors.text.muted, fontSize: fontSize.sm, fontWeight: '600' },

  // ============================================================
  //  HOME TAB CONTENT
  // ============================================================
  homeContent: { flex: 1, width: '100%' },
  homeContentScroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 110 },
  homeHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 20, paddingTop: 8,
  },
  homeTitle: {
    color: colors.text.primary, fontSize: responsiveFontSize(26), fontWeight: '900', letterSpacing: 0.5,
  },
  homeSubtitle: {
    color: colors.text.muted, marginTop: 4,
    fontSize: 13, lineHeight: 18, maxWidth: '90%',
  },
  section: { width: '100%', marginBottom: 24 },
  sectionTitle: {
    color: colors.text.secondary, fontSize: 15, fontWeight: '700',
    marginBottom: 14, letterSpacing: 0.3,
  },
  sectionHeaderRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 14,
  },
  sectionLink: { color: accent, fontSize: 12, fontWeight: '700' },

  // Glass cards
  glassGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  glassCardGrid: {
    flex: 1, minWidth: '45%',
    paddingVertical: 18, paddingHorizontal: 16,
    borderRadius: 20, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder,
    ...shadows.sm,
  },
  glassTitle: { color: colors.text.primary, fontSize: 14, fontWeight: '700', marginBottom: 4 },
  glassText: { color: colors.text.muted, fontSize: 12, lineHeight: 18 },
  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },

  // ============================================================
  //  TAB BAR — PREMIUM
  // ============================================================
  tabBarContainer: { paddingBottom: 0, paddingTop: 0, width: '100%', alignSelf: 'stretch' },
  tabBarInner: {
    backgroundColor: colors.bg.card,
    paddingHorizontal: 8, paddingVertical: 8,
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
    borderTopWidth: 1, borderColor: glassBorder, width: '100%',
  },
  tabIndicator: {
    position: 'absolute', left: spacing.md, top: spacing.md,
    width: 64, height: 44, borderRadius: borderRadius.round,
    backgroundColor: accentGlow,
  },
  tabTouchable: {
    flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8,
  },
  tabIconWrapper: { alignItems: 'center', justifyContent: 'center' },
  tabIconCircle: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabIconCircleActive: {
    backgroundColor: primaryGlow,
    borderWidth: 1, borderColor: primary,
  },
  tabIconText: { fontSize: 22, color: colors.text.muted },
  tabIconTextActive: { color: primary },
  tabLabel: { color: colors.text.muted, fontSize: 9, marginTop: 3, fontWeight: '600' },
  tabLabelActive: { color: primary },

  // ============================================================
  //  FAB
  // ============================================================
  fabContainer: {
    position: 'absolute', bottom: 70, left: '50%', marginLeft: -30,
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: accent, alignItems: 'center', justifyContent: 'center',
    ...shadows.xl,
  },
  fabInner: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.bg.card,
    alignItems: 'center', justifyContent: 'center',
  },
  fabIcon: { fontSize: 22, color: accent },

  // ============================================================
  //  PICKER MODAL
  // ============================================================
  pickerOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    paddingBottom: 110, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(5,4,10,0.6)',
  },
  pickerCard: {
    width: '88%', borderRadius: 28, paddingVertical: 20, paddingHorizontal: 20,
    backgroundColor: glassStrong, borderWidth: 1,
    borderColor: glassBorder, ...shadows.xl,
  },
  pickerTitle: { color: colors.text.primary, fontSize: 18, fontWeight: '800', marginBottom: 4 },
  pickerSubtitle: { color: colors.text.muted, fontSize: 13, marginBottom: 16 },
  pickerItem: {
    paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder, marginTop: 8,
  },
  pickerText: { color: colors.text.secondary, fontSize: 14, fontWeight: '600' },
  pickerCancel: { backgroundColor: glassStrong, borderColor: glassBorder },
  pickerCancelText: { color: colors.text.muted, fontSize: 14, textAlign: 'center', fontWeight: '600' },
  pickerInputBlock: { marginTop: 12 },
  pickerInputLabel: { color: colors.text.secondary, fontSize: 13, marginBottom: 8, fontWeight: '600' },
  pickerInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pickerInput: {
    flex: 1, backgroundColor: colors.bg.card, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, color: colors.text.primary, fontSize: 14,
    borderWidth: 1, borderColor: glassBorder,
  },
  pickerAddButton: {
    paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, backgroundColor: accent,
  },
  pickerAddText: { color: colors.bg.primary, fontWeight: '700', fontSize: 14 },

  // ============================================================
  //  SESSION SCREEN
  // ============================================================
  sessionHeader: {
    position: 'absolute', top: 16, left: 16, right: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 10,
  },
  backButton: {
    paddingVertical: 10, paddingHorizontal: 16, borderRadius: 14,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  backButtonText: { color: colors.text.secondary, fontSize: 13, fontWeight: '600' },
  sessionTitle: { color: colors.text.primary, fontSize: 17, fontWeight: '800' },
  sessionTopCard: {
    width: '88%', borderRadius: 24, paddingVertical: 18, paddingHorizontal: 18,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
    marginTop: 100, ...shadows.md,
  },
  sessionMetaRow: { flexDirection: 'row', gap: 10 },
  sessionTimeRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  sessionTimePill: {
    flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14,
    backgroundColor: glassStrong, borderWidth: 1, borderColor: glassBorder,
  },
  sessionMetaPill: {
    flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14,
    backgroundColor: glassStrong, borderWidth: 1, borderColor: glassBorder,
  },
  sessionMetaLabel: { color: colors.text.muted, fontSize: 11, fontWeight: '600' },
  sessionMetaValue: { color: colors.text.primary, fontSize: 14, fontWeight: '700', marginTop: 4 },
  sessionCenter: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  counterRingOuter: {
    position: 'absolute', width: 240, height: 240, borderRadius: 120,
    borderWidth: 2, borderColor: primary,
    backgroundColor: primaryGlow,
  },
  counterCard: {
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: glassStrong, borderWidth: 2,
    borderColor: primary,
    alignItems: 'center', justifyContent: 'center', ...shadows.xl,
  },
  counterTitle: {
    color: colors.text.muted, fontSize: 11, letterSpacing: 2,
    textTransform: 'uppercase', fontWeight: '700',
  },
  counterValue: {
    color: accent, fontSize: 52, fontWeight: '900', marginVertical: 4,
  },
  counterHint: { color: colors.text.muted, fontSize: 11 },
  sessionFooter: { width: '100%', paddingBottom: 20, alignItems: 'center' },
  endSessionButton: {
    marginTop: 16, paddingVertical: 14, paddingHorizontal: 32,
    borderRadius: 18, backgroundColor: accent, ...shadows.md,
  },
  endSessionText: { color: colors.bg.primary, fontWeight: '800', fontSize: 14, letterSpacing: 0.5 },
  sessionHint: {
    color: colors.text.muted, marginTop: 14, fontSize: 12,
    lineHeight: 18, width: '88%', textAlign: 'center',
  },

  // Session rating
  sessionRateLabel: { color: colors.text.secondary, fontSize: 15, fontWeight: '700', marginBottom: 10 },
  ratingRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  starButton: { padding: 4 },
  starIcon: { fontSize: 32, color: 'rgba(255,255,255,0.15)' },
  starActive: { color: colors.warning },
  ratingLabel: { color: colors.text.muted, fontSize: 12, fontWeight: '600', marginBottom: 16 },
  sessionNotesInput: {
    width: '88%', backgroundColor: colors.bg.card, borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 14, color: colors.text.primary, fontSize: 14,
    borderWidth: 1, borderColor: glassBorder, minHeight: 80,
    textAlignVertical: 'top', marginBottom: 16,
  },
  saveSessionButton: { backgroundColor: accent },
  savedConfirmation: { alignItems: 'center', paddingVertical: 24 },
  savedIcon: { fontSize: 48, marginBottom: 10 },
  savedText: { color: colors.text.primary, fontSize: 18, fontWeight: '800' },

  // ============================================================
  //  BARS SCREEN
  // ============================================================
  barsRoot: { flex: 1, width: '100%', paddingTop: 16, backgroundColor: colors.bg.primary },
  barsScroll: { paddingHorizontal: 20, paddingBottom: 24 },
  barsHeaderNew: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 20, paddingTop: 8,
  },
  barsTitle: { color: colors.text.primary, fontSize: responsiveFontSize(26), fontWeight: '900', letterSpacing: 0.5 },
  barsSubtitle: { color: colors.text.muted, fontSize: 13, marginTop: 4 },
  barsLocationPill: {
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  barsLocationText: { color: colors.text.secondary, fontSize: 12, fontWeight: '600' },
  searchBlockNew: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: glass, borderRadius: 18,
    paddingHorizontal: 16, paddingVertical: 12,
    borderWidth: 1, borderColor: glassBorder, marginBottom: 16,
  },
  searchIcon: { color: colors.text.muted, fontSize: 16 },
  searchInputNew: { flex: 1, color: colors.text.primary, fontSize: 14 },
  chipRow: { gap: 8, paddingVertical: 8, paddingRight: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  chipActive: { backgroundColor: accentGlow, borderColor: 'rgba(196,30,58,0.3)' },
  chipText: { color: colors.text.muted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: primary, fontWeight: '700' },

  // Place cards
  placeCardNew: {
    flex: 1, minWidth: '45%', borderRadius: 20,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
    padding: 14, overflow: 'hidden', ...shadows.sm,
  },
  placeMedia: {
    height: 90, borderRadius: 14, backgroundColor: accentGlow,
    borderWidth: 1, borderColor: 'rgba(196,30,58,0.15)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  placeMediaAlt: { backgroundColor: 'rgba(185,174,207,0.08)', borderColor: 'rgba(185,174,207,0.15)' },
  placeMediaIcon: { fontSize: 26, zIndex: 2 },
  placeMediaGlow: {
    position: 'absolute', width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(196,30,58,0.08)',
  },
  placeMetaNew: { flex: 1 },
  placeTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 },
  placeNameNew: { flex: 1, color: colors.text.primary, fontSize: 13, fontWeight: '800' },
  placeRatingPill: {
    color: colors.text.primary, fontSize: 11, fontWeight: '700',
    backgroundColor: primaryGlow, borderWidth: 1,
    borderColor: primary, paddingHorizontal: 8,
    paddingVertical: 4, borderRadius: 10, textAlign: 'center',
  },
  placeTypeNew: { color: colors.text.muted, fontSize: 11, marginTop: 6 },
  placeDistanceNew: { color: accent, fontSize: 11, fontWeight: '700', marginTop: 8 },

  // ============================================================
  //  BAR DETAILS
  // ============================================================
  barsDetailsHeader: {
    position: 'absolute', top: 16, left: 16, right: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 10,
  },
  barsDetailsScroll: { paddingTop: 100, paddingBottom: 24, paddingHorizontal: 20 },
  barsHeroCard: {
    width: '100%', borderRadius: 24, padding: 18,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
    marginBottom: 20, ...shadows.md,
  },
  barsHeroThumb: {
    height: 130, borderRadius: 18, backgroundColor: accentGlow,
    borderWidth: 1, borderColor: 'rgba(196,30,58,0.15)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  barsHeroIcon: { fontSize: 36 },
  barsHeroMeta: { marginTop: 4 },
  barsHeroName: { color: colors.text.primary, fontSize: 20, fontWeight: '900' },
  barsHeroType: { color: colors.text.muted, fontSize: 13, marginTop: 4 },
  barsHeroRow: { marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barsHeroRating: {
    color: colors.text.primary, fontSize: 12, fontWeight: '800',
    backgroundColor: primaryGlow, borderWidth: 1,
    borderColor: primary, paddingHorizontal: 10,
    paddingVertical: 5, borderRadius: 10,
  },
  barsHeroDistance: { color: accent, fontSize: 13, fontWeight: '700' },
  barsActionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  barsActionCard: {
    flex: 1, borderRadius: 18, paddingVertical: 16,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
    alignItems: 'center',
  },
  barsActionIcon: { fontSize: 20 },
  barsActionText: { color: colors.text.secondary, marginTop: 6, fontSize: 12, fontWeight: '700' },
  barsInfoRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  barsInfoPill: {
    flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  barsMapCard: {
    width: '100%', height: 140, borderRadius: 18,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
    alignItems: 'center', justifyContent: 'center', marginTop: 12,
  },
  barsMapText: { color: colors.text.muted, fontSize: 14, fontWeight: '700' },
  barsReviewCard: {
    width: '100%', borderRadius: 18, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder, padding: 16, marginTop: 10,
  },
  barsReviewTitle: { color: colors.text.primary, fontWeight: '800', fontSize: 14 },
  barsReviewText: { color: colors.text.muted, fontSize: 12, marginTop: 6, lineHeight: 18 },
  aboutCard: {
    width: '100%', borderRadius: 18, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder, padding: 16, marginTop: 10,
  },
  aboutText: { color: colors.text.muted, fontSize: 13, lineHeight: 20 },
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, justifyContent: 'space-between' },
  amenityItem: {
    width: '48%', borderRadius: 18, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder,
    padding: 14, marginBottom: 10, alignItems: 'center',
  },
  amenityText: { color: colors.text.secondary, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  contactCard: {
    width: '100%', borderRadius: 18, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder, padding: 16, marginTop: 10,
  },
  contactItem: { color: colors.text.muted, fontSize: 12, lineHeight: 24, marginBottom: 4 },

  // ============================================================
  //  PROFILE SCREEN
  // ============================================================
  profileScreenScroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  profileHeaderSection: { alignItems: 'center', marginBottom: 24, paddingTop: 8 },
  profileAvatarNew: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: primaryGlow, borderWidth: 2,
    borderColor: primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  profileAvatarIcon: { fontSize: 36, color: primary, fontWeight: '900' },
  profileLevelBadge: {
    position: 'absolute', bottom: -4, right: -4,
    backgroundColor: accent, borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 2, borderColor: colors.bg.primary,
  },
  profileLevelText: { color: colors.bg.primary, fontSize: 10, fontWeight: '800' },
  profileNameNew: { color: colors.text.primary, fontSize: 22, fontWeight: '900', marginBottom: 4 },
  profileTitleNew: { color: primary, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  profileBioNew: {
    color: colors.text.muted, fontSize: 13, textAlign: 'center',
    lineHeight: 19, marginBottom: 14, maxWidth: '85%',
  },
  profileMetaRow: { flexDirection: 'row', gap: 16 },
  profileMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  profileMetaLabel: { fontSize: 14 },
  profileMetaValue: { color: colors.text.muted, fontSize: 12, fontWeight: '600' },

  // Stats
  profileStatsSection: { marginBottom: 24 },
  profileSectionTitle: { color: colors.text.secondary, fontSize: 15, fontWeight: '700', marginBottom: 14 },
  profileStatsGrid: { flexDirection: 'row', gap: 10 },
  profileStatItem: {
    flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 18,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  profileStatIcon: { fontSize: 22, marginBottom: 6 },
  profileStatNumber: { color: '#fff', fontSize: 20, fontWeight: '900' },
  profileStatName: { color: colors.text.muted, fontSize: 11, marginTop: 4, fontWeight: '600' },

  // Achievements
  profileAchievementsSection: { marginBottom: 24 },
  profileAchievementsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  profileAchievementCard: {
    flex: 1, minWidth: '45%', alignItems: 'center', paddingVertical: 16,
    borderRadius: 18, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder,
  },
  profileAchievementLocked: { opacity: 0.45 },
  profileAchievementBadge: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: accentGlow, alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  profileAchievementIcon: { fontSize: 20 },
  profileAchievementLabel: { color: '#fff', fontSize: 12, fontWeight: '700' },
  profileAchievementDesc: { color: colors.text.muted, fontSize: 10, marginTop: 2 },

  // Settings
  profileSettingsSection: { marginBottom: 24 },
  profileSettingsList: {
    borderRadius: 20, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder, overflow: 'hidden',
  },
  profileSettingItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 16, paddingHorizontal: 18,
  },
  profileSettingItemBorder: { borderBottomWidth: 1, borderBottomColor: glassBorder },
  profileSettingLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  profileSettingItemIcon: { fontSize: 20, marginRight: 14 },
  profileSettingTextGroup: { flex: 1 },
  profileSettingItemTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  profileSettingItemDesc: { color: colors.text.muted, fontSize: 11, marginTop: 2 },
  profileSettingArrow: { color: colors.text.muted, fontSize: 22 },

  // Premium
  profilePremiumSection: {
    alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20,
    borderRadius: 24, marginBottom: 24,
    backgroundColor: 'rgba(196,30,58,0.06)',
    borderWidth: 1, borderColor: 'rgba(196,30,58,0.15)',
  },
  profilePremiumBadge: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: accentGlow, alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  profilePremiumIcon: { fontSize: 24 },
  profilePremiumTitle: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 6 },
  profilePremiumDesc: {
    color: colors.text.muted, fontSize: 12, textAlign: 'center', lineHeight: 18, marginBottom: 16,
  },
  profilePremiumButton: {
    backgroundColor: accent, borderRadius: 14,
    paddingHorizontal: 24, paddingVertical: 12,
  },
  profilePremiumButtonText: { color: colors.bg.primary, fontWeight: '700', fontSize: 13 },

  // Logout
  profileDangerZone: { alignItems: 'center', paddingBottom: 20 },
  profileLogoutButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, paddingHorizontal: 28, borderRadius: 18,
    backgroundColor: 'rgba(255,107,129,0.1)', borderWidth: 1,
    borderColor: 'rgba(255,107,129,0.25)',
  },
  profileLogoutIcon: { fontSize: 18 },
  profileLogoutText: { fontSize: 14, fontWeight: '800', color: colors.error },
  profileLogoutHint: { fontSize: 11, color: colors.text.muted, fontWeight: '600', textAlign: 'center', marginTop: 8 },

  // Edit profile
  editSection: { width: '100%', paddingHorizontal: 16, marginTop: 16 },
  editButtons: { flexDirection: 'row', gap: 10, marginTop: 16 },
  editSaveButton: { flex: 1, backgroundColor: accent, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  editSaveText: { color: colors.bg.primary, fontWeight: '700', fontSize: 14 },
  editCancelButton: { flex: 1, backgroundColor: glass, borderRadius: 14, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: glassBorder },
  editCancelText: { color: colors.text.secondary, fontWeight: '700', fontSize: 14 },

  // ============================================================
  //  ROOM CREATE SCREEN
  // ============================================================
  roomCreateScroll: { paddingHorizontal: 0, paddingVertical: 0, paddingBottom: 120, minHeight: '100%' },
  roomCreateHeaderNew: { alignItems: 'center', paddingTop: 20, paddingBottom: 16, paddingHorizontal: 20 },
  roomCreateHeaderIcon: { fontSize: 40, marginBottom: 8 },
  roomCreateHeaderTitle: { color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 4 },
  roomCreateHeaderSubtitle: { color: colors.text.muted, fontSize: 13, textAlign: 'center' },

  // Progress bar
  progressBarContainer: { paddingHorizontal: 20, marginBottom: 20 },
  progressBarBackground: { height: 4, backgroundColor: glassBorder, borderRadius: 2, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: accent, borderRadius: 2 },
  progressText: { color: colors.text.muted, fontSize: 11, marginTop: 6, textAlign: 'center', fontWeight: '600' },

  // Input section
  inputSectionNew: { paddingHorizontal: 20, marginBottom: 20 },
  inputLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  charCountNew: { color: colors.text.muted, fontSize: 11, fontWeight: '600' },
  charCountWarning: { color: colors.warning },
  inputFieldNew: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: glass,
    borderRadius: 16, borderWidth: 1.5, borderColor: glassBorder, paddingHorizontal: 14,
  },
  inputFieldFocusedNew: { borderColor: 'rgba(196,30,58,0.3)' },
  inputPrefix: { fontSize: 16, marginRight: 8 },
  inputTextNew: { flex: 1, color: colors.text.primary, fontSize: 14, paddingVertical: 14 },
  inputSuffix: { color: accent, fontSize: 16, fontWeight: '800' },
  inputHint: { color: accent, fontSize: 11, marginTop: 4, fontWeight: '600' },

  // Size selection
  sizeSelectionNew: { paddingHorizontal: 20, marginBottom: 20 },
  sizeTitle: { color: '#fff', fontSize: 16, fontWeight: '800', marginBottom: 4 },
  sizeSubtitleText: { color: colors.text.muted, fontSize: 12, marginBottom: 14 },
  sizeGridNew: { flexDirection: 'row', gap: 10 },
  sizeCardNew: {
    flex: 1, alignItems: 'center', paddingVertical: 18, borderRadius: 18,
    backgroundColor: glass, borderWidth: 2, borderColor: glassBorder,
  },
  sizeCardSelectedNew: { borderColor: accent, backgroundColor: accentGlow },
  sizeCardRecommendedNew: { borderColor: colors.warning, backgroundColor: 'rgba(245,158,11,0.08)' },
  sizeCardHeaderNew: { alignItems: 'center', marginBottom: 8 },
  sizeCardEmoji: { fontSize: 28 },
  recommendedBadgeNew: {
    position: 'absolute', top: -4, right: -4,
    backgroundColor: colors.warning, borderRadius: 8,
    paddingHorizontal: 4, paddingVertical: 2,
  },
  recommendedBadgeTextNew: { fontSize: 10 },
  sizeCardLabel: { color: '#fff', fontSize: 13, fontWeight: '700' },
  sizeCardSubtitle: { color: colors.text.muted, fontSize: 10, marginTop: 2 },
  sizeCheckmark: {
    position: 'absolute', top: 8, right: 8,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: accent, alignItems: 'center', justifyContent: 'center',
  },
  sizeCheckmarkIcon: { color: colors.bg.primary, fontSize: 14, fontWeight: '900' },

  // Privacy
  privacySectionNew: { paddingHorizontal: 20, marginBottom: 20 },
  privacyHeader: { marginBottom: 12 },
  privacyTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  privacySubtext: { color: colors.text.muted, fontSize: 12, marginTop: 4 },
  privacyCardNew: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 16, paddingHorizontal: 18, borderRadius: 18,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  privacyCardActiveNew: { borderColor: accent, backgroundColor: accentGlow },
  privacyContentNew: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  privacyIconNew: { fontSize: 24, marginRight: 14 },
  privacyTextNew: { flex: 1 },
  privacyCardTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  privacyCardDesc: { color: colors.text.muted, fontSize: 11, marginTop: 2 },
  toggleSwitch: {
    width: 48, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(143,133,163,0.25)', padding: 2,
  },
  toggleSwitchOn: { backgroundColor: accent },
  toggleThumb: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: colors.text.muted, alignSelf: 'flex-start',
  },
  toggleThumbOn: { backgroundColor: colors.bg.primary, alignSelf: 'flex-end' },

  // Features
  featuresBoxNew: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingVertical: 16, marginHorizontal: 20, marginBottom: 20,
    borderRadius: 18, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder,
  },
  featureItemNew: { alignItems: 'center' },
  featureIcon: { fontSize: 22, marginBottom: 4 },
  featureLabel: { color: colors.text.muted, fontSize: 11, fontWeight: '600' },

  // CTA Button
  buttonSectionNew: { paddingHorizontal: 20, marginBottom: 16, alignItems: 'center' },
  createButtonNew: {
    width: '100%', borderRadius: 18, backgroundColor: accent,
    paddingVertical: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    ...shadows.lg,
  },
  createButtonDisabledNew: { opacity: 0.45 },
  buttonIcon: { fontSize: 18, marginRight: 8 },
  buttonText: { color: colors.bg.primary, fontWeight: '900', fontSize: 16, letterSpacing: 0.5 },
  buttonGlow: {
    position: 'absolute', top: -10, right: -10,
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  buttonHint: { color: colors.text.muted, fontSize: 11, marginTop: 8, textAlign: 'center' },
  footerInfoNew: { paddingHorizontal: 20, paddingBottom: 20, alignItems: 'center' },
  footerText: { color: colors.text.muted, fontSize: 11, textAlign: 'center', lineHeight: 16 },

  // ============================================================
  //  ROOM SCREEN
  // ============================================================
  roomScreenScroll: { paddingHorizontal: 20, paddingBottom: 100 },
  roomBackButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, marginTop: 8 },
  roomBackIcon: { color: accent, fontSize: 18, fontWeight: '700' },
  roomBackText: { color: accent, fontSize: 14, fontWeight: '600' },
  roomHeroSection: { alignItems: 'center', paddingVertical: 20 },
  roomHeroBadge: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: accentGlow, alignItems: 'center', justifyContent: 'center', marginBottom: 14,
    borderWidth: 2, borderColor: 'rgba(196,30,58,0.2)',
  },
  roomHeroBadgeIcon: { fontSize: 28 },
  roomHeroTitle: { color: '#fff', fontSize: 24, fontWeight: '900', marginBottom: 10 },
  roomInfoRow: { flexDirection: 'row', gap: 10 },
  roomInfoBadge: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  roomInfoBadgeLabel: { color: colors.text.secondary, fontSize: 12, fontWeight: '600' },
  roomStatsSection: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 24 },
  roomStatCard: {
    flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 18,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  roomStatNumber: { color: '#fff', fontSize: 22, fontWeight: '900' },
  roomStatLabel: { color: colors.text.muted, fontSize: 11, marginTop: 4, fontWeight: '600' },
  roomDescriptionSection: { marginBottom: 24 },
  roomDescriptionTitle: { color: '#fff', fontSize: 16, fontWeight: '800', marginBottom: 8 },
  roomDescriptionText: { color: colors.text.muted, fontSize: 13, lineHeight: 20 },
  roomFeaturesSection: { marginBottom: 24 },
  roomFeaturesTitle: { color: '#fff', fontSize: 16, fontWeight: '800', marginBottom: 14 },
  roomFeaturesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  roomFeatureCard: {
    flex: 1, minWidth: '30%', alignItems: 'center', paddingVertical: 16,
    borderRadius: 18, backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  roomFeatureIcon: { fontSize: 22, marginBottom: 6 },
  roomFeatureTitle: { color: '#fff', fontSize: 12, fontWeight: '700' },
  roomFeatureDesc: { color: colors.text.muted, fontSize: 10, marginTop: 2 },
  roomMembersSection: { marginBottom: 24 },
  roomMembersTitle: { color: '#fff', fontSize: 16, fontWeight: '800', marginBottom: 12 },
  roomMembersPlaceholder: {
    alignItems: 'center', paddingVertical: 24, borderRadius: 18,
    backgroundColor: glass, borderWidth: 1, borderColor: glassBorder,
  },
  roomMembersPlaceholderIcon: { fontSize: 28, marginBottom: 8 },
  roomMembersPlaceholderText: { color: colors.text.muted, fontSize: 13 },
  roomCTASection: { alignItems: 'center', marginBottom: 20 },
  roomJoinButton: {
    width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, borderRadius: 18, backgroundColor: accent,
    ...shadows.lg,
  },
  roomJoinIcon: { fontSize: 18, marginRight: 8 },
  roomJoinText: { color: colors.bg.primary, fontWeight: '900', fontSize: 16 },
  roomCTAHint: { color: colors.text.muted, fontSize: 11, marginTop: 8 },
  roomFooter: { alignItems: 'center', paddingBottom: 16 },
  roomFooterText: { color: colors.text.muted, fontSize: 12, textAlign: 'center' },

  // ============================================================
  //  EMPTY STATE & MISC
  // ============================================================
  emptyCard: {
    width: '100%', borderRadius: 18, backgroundColor: glass,
    borderWidth: 1, borderColor: glassBorder, padding: 20, alignItems: 'center',
  },
  emptyTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  emptyText: { color: colors.text.muted, fontSize: 13, marginTop: 6 },

  // Toast
  toastContainer: {
    position: 'absolute', top: 50, left: 20, right: 20, zIndex: 9999, alignItems: 'center',
  },
  toastWrapper: { marginBottom: 8, width: '100%' },
  toast: {
    paddingHorizontal: 20, paddingVertical: 14, borderRadius: 16,
    backgroundColor: 'rgba(12,6,18,0.95)', borderWidth: 1, borderColor: glassBorder,
    ...shadows.lg,
  },
  toast_success: { borderColor: accent },
  toast_error: { borderColor: colors.error },
  toast_warning: { borderColor: colors.warning },
  toast_info: { borderColor: accent },
  toastText: { color: colors.text.primary, fontSize: 13, fontWeight: '600' },
});

export default styles;
