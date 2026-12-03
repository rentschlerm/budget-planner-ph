import { StyleSheet } from 'react-native';

// Minimal palette: off-white canvas, white surfaces, one accent colour.
export const colors = {
  bg: '#F6F6F3',
  card: '#FFFFFF',
  text: '#111418',
  sub: '#5F6670',
  muted: '#A3A8AF',
  border: '#ECECE8',
  track: '#EEEEEA',
  primary: '#0F766E',
  primaryDark: '#0B4F4A',
  primaryLight: '#14B8A6',
  primarySoft: '#E5F2EF',
  accent: '#F59E0B',
  danger: '#E11D48',
  dangerSoft: '#FFE9EC',
  warn: '#D97706',
  warnSoft: '#FEF3C7',
  good: '#059669',
  goodSoft: '#DDF5EA',
};

// Flat design: no drop shadows, just space and soft surfaces.
export const shadow = {};

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 20, paddingBottom: 140 },
  title: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.8 },
  subtitle: { fontSize: 14, color: colors.sub, marginTop: 2 },
  h2: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 13 },
  sub: { color: colors.sub, fontSize: 14 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 18,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  input: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 10, marginTop: 22, letterSpacing: 0.4 },
  btn: {
    backgroundColor: colors.text,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  btnGhost: {
    borderRadius: 18,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: colors.card,
  },
  btnGhostText: { color: colors.text, fontWeight: '600', fontSize: 15 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.card,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: colors.text },
  chipText: { color: colors.sub, fontSize: 14, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
});
