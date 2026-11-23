import {
  Platform,
  StyleSheet
} from 'react-native';
import { farmSurfaceColors } from '../../constants/Colors';
import { FARM_HEADER_OVERLAP } from '../../app/components/FarmEdgeGradient';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: farmSurfaceColors.background,
  },

  scrollContent: {
    padding: Platform.OS === 'android' ? 16 : 20,
    paddingTop: FARM_HEADER_OVERLAP,
  },

  listControls: { marginHorizontal: Platform.OS === 'android' ? -16 : -20, marginBottom: Platform.OS === 'android' ? 8 : 12 },

  cycleControl: {
    width: '100%',
    maxWidth: 260,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 34,
    paddingVertical: 5,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.control,
  },
  cycleControlChevron: {
    position: 'absolute',
    right: 12,
  },
  cycleControlTitle: {
    color: '#0d2137',
    fontSize: 14,
    fontWeight: '800',
    maxWidth: '100%',
  },
  cycleControlMeta: {
    color: '#39546c',
    fontSize: 10,
    fontWeight: '700',
    maxWidth: '100%',
  },
  cycleManagerCard: {
    marginHorizontal: Platform.OS === 'android' ? 16 : 20,
    marginTop: 8,
    padding: 14,
    backgroundColor: farmSurfaceColors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },
  dashboardModeSwitch: {
    flexDirection: 'row',
    marginHorizontal: Platform.OS === 'android' ? 16 : 20,
    marginTop: 8,
    padding: 3,
    borderRadius: 11,
    backgroundColor: '#E9F0F5',
  },
  dashboardModeOption: {
    flex: 1,
    minHeight: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashboardModeOptionSelected: {
    backgroundColor: '#FFFFFF',
  },
  dashboardModeText: {
    color: '#6B7F8E',
    fontSize: 12,
    fontWeight: '800',
  },
  dashboardModeTextSelected: {
    color: '#0F4C75',
  },
  cycleCompactMeta: {
    color: '#39546c',
    fontSize: 12,
    fontWeight: '700',
  },
  cycleSwitcherRow: {
    gap: 8,
    paddingTop: 14,
  },
  cycleSwitcherChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#d7e7f1',
    backgroundColor: '#f4f8fc',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cycleSwitcherChipActive: {
    borderColor: '#0F4C75',
    backgroundColor: '#0F4C75',
  },
  cycleSwitcherText: {
    color: '#5E7485',
    fontSize: 11,
    fontWeight: '800',
  },
  cycleSwitcherTextActive: {
    color: '#FFFFFF',
  },
  cycleStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cycleStat: {
    flex: 1,
    backgroundColor: '#f4f8fc',
    borderRadius: 12,
    padding: 12,
  },
  cycleStatValue: {
    color: '#0d2137',
    fontSize: 16,
    fontWeight: '900',
  },
  cycleStatLabel: {
    color: '#6b8aa0',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  cycleRenameRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cycleNameInput: {
    flex: 1,
    backgroundColor: '#f4f8fc',
    borderWidth: 1,
    borderColor: '#e8f2f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#0d2137',
    fontWeight: '700',
  },
  cycleSmallButton: {
    backgroundColor: '#0d2137',
    borderRadius: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cycleSmallButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  cyclePondList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  cyclePondChip: {
    backgroundColor: farmSurfaceColors.selected,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  cyclePondChipEnded: {
    borderWidth: 1,
    borderColor: farmSurfaceColors.pondSelected,
  },
  cyclePondChipText: {
    color: '#0d2137',
    fontSize: 12,
    fontWeight: '800',
  },
  closeFarmCycleButton: {
    marginTop: 14,
    backgroundColor: '#0d2137',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  closeFarmCycleText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  cycleEmptyText: {
    color: '#315f57',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
    marginTop: 12,
  },

  cycleFilterContainer: {
    marginHorizontal: Platform.OS === 'android' ? 16 : 20,
    marginTop: Platform.OS === 'android' ? 12 : 16,
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    color: '#0d2137',
    fontSize: 18,
    fontWeight: '700',
  },

  emptySubtitle: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 15 : 16,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 20
  },

  floatingButton: { position: 'absolute', right: 30, backgroundColor: '#0d2137', width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: '#dce8f2', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8 },

  deleteModalContainer: {
    flex: 1,
    backgroundColor: farmSurfaceColors.modalBackdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },

  deleteModalContent: {
    backgroundColor: '#0d2137',
    padding: Platform.OS === 'android' ? 20 : 24,
    borderRadius: 20,
    width: '90%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#315f57',
    alignItems: 'center'
  },

  deleteModalIcon: {
    marginBottom: Platform.OS === 'android' ? 12 : 16
  },

  deleteModalTitle: {
    fontSize: Platform.OS === 'android' ? 20 : 22,
    fontWeight: 'bold',
    color: '#f4f8fc',
    marginBottom: 12,
    textAlign: 'center'
  },

  deleteModalMessage: {
    fontSize: Platform.OS === 'android' ? 15 : 16,
    color: '#f4f8fc',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: Platform.OS === 'android' ? 20 : 22
  },

  deleteModalWarning: {
    fontSize: Platform.OS === 'android' ? 13 : 14,
    color: '#dce8f2',
    textAlign: 'center',
    marginBottom: Platform.OS === 'android' ? 20 : 24,
    fontStyle: 'italic',
    lineHeight: Platform.OS === 'android' ? 18 : 20
  },

  deleteModalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%'
  },

  deleteModalCancelButton: {
    flex: 1,
    paddingVertical: Platform.OS === 'android' ? 12 : 14,
    paddingHorizontal: Platform.OS === 'android' ? 16 : 20,
    borderRadius: 12,
    backgroundColor: '#315f57',
    alignItems: 'center'
  },

  deleteModalCancelText: {
    color: '#f4f8fc',
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: '600'
  },

  deleteModalConfirmButton: {
    flex: 1,
    paddingVertical: Platform.OS === 'android' ? 12 : 14,
    paddingHorizontal: Platform.OS === 'android' ? 16 : 20,
    borderRadius: 12,
    backgroundColor: '#e74c3c',
    alignItems: 'center'
  },

  deleteModalConfirmText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: 'bold'
  },

  pondCard: {
    backgroundColor: farmSurfaceColors.card,
    borderRadius: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    overflow: 'hidden',
  },

  pondHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 9,
  },

  pondHeaderOneAction: {
    paddingRight: 52,
  },

  pondHeaderTwoActions: {
    paddingRight: 96,
  },

  pondName: {
    maxWidth: '50%',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: farmSurfaceColors.selected,
    color: farmSurfaceColors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  pondTitleGroup: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },

  pondStatus: {
    color: '#455e72',
    fontSize: 11,
    fontWeight: '700',
  },

  pondStatusActive: {
    color: '#08665f',
  },

  pondMeta: {
    color: '#455e72',
    fontSize: 11,
  },

  pondActions: {
    position: 'absolute',
    top: 5,
    right: 6,
    flexDirection: 'row',
  },

  pondAction: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pondDetails: {
    paddingHorizontal: 12,
    paddingTop: 3,
    paddingBottom: 9,
    gap: 6,
  },

  detailRow: {
    flexDirection: 'row',
    gap: 12,
  },

  detailItem: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },

  detailLabel: {
    color: '#455e72',
    fontSize: 11,
    fontWeight: '500',
  },

  detailValue: {
    color: '#0d2137',
    fontSize: 14,
    fontWeight: '700',
  },

  logIndicator: {
    flex: 1.2,
    backgroundColor: farmSurfaceColors.inset,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },

  loggedIndicator: { backgroundColor: '#16a34a12' },

  logIndicatorTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 3 },

  logIndicatorLabel: { flexShrink: 1 },

  logIndicatorStatus: { color: farmSurfaceColors.text, fontSize: 11, fontWeight: '700' },

  pondFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 8,
    backgroundColor: farmSurfaceColors.background,
    borderTopWidth: 1,
    borderTopColor: farmSurfaceColors.border,
  },

  pondFooterText: {
    flex: 1,
    color: '#455e72',
    fontSize: 11,
  },

  menuModalContent: {
    backgroundColor: farmSurfaceColors.card,
    padding: 16,
    borderRadius: 20,
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },

  menuTitle: {
    fontSize: Platform.OS === 'android' ? 18 : 20,
    fontWeight: 'bold',
    color: '#0d2137',
    textAlign: 'center',
    marginBottom: 14,
  },

  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: farmSurfaceColors.inset,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
  },

  menuOptionText: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 15 : 16,
    fontWeight: '600',
    marginLeft: 0
  },

  cancelMenuButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelMenuText: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 15 : 16
  },

  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },

  modalContent: {
    backgroundColor: farmSurfaceColors.card,
    borderRadius: 20,
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    overflow: 'hidden'
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Platform.OS === 'android' ? 20 : 24,
    paddingBottom: 0
  },

  modalTitle: {
    flex: 1,
    marginRight: 8,
    fontSize: 20,
    fontWeight: '700',
    color: farmSurfaceColors.text,
  },

  modalScrollView: {
    flexGrow: 0,
    flexShrink: 1,
    padding: Platform.OS === 'android' ? 20 : 24,
    paddingTop: 0
  },

  modalScrollContent: {
    paddingBottom: 24,
  },

  inputContainer: {
    marginBottom: Platform.OS === 'android' ? 16 : 20
  },

  row: {
    flexDirection: 'row',
    gap: 12,
  },

  inputGroup: {
    flex: 1,
  },

  inputLabel: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 13 : 14,
    fontWeight: '600',
    marginBottom: 8
  },

  input: {
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    padding: Platform.OS === 'android' ? 14 : 16,
    borderRadius: 12,
    backgroundColor: farmSurfaceColors.inset,
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 15 : 16,
    includeFontPadding: false,
    textAlignVertical: 'center'
  },

  inputHint: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 11 : 12,
    marginTop: 4,
    fontStyle: 'italic',
    lineHeight: Platform.OS === 'android' ? 16 : 18
  },

  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },

  segmentOption: {
    flex: 1,
    paddingVertical: Platform.OS === 'android' ? 10 : 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.inset,
    alignItems: 'center',
  },

  segmentOptionSelected: {
    backgroundColor: farmSurfaceColors.selected,
    borderColor: farmSurfaceColors.selected,
  },

  segmentOptionText: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 12 : 13,
    fontWeight: '700',
    textAlign: 'center',
  },

  segmentOptionTextSelected: {
    color: farmSurfaceColors.text,
  },

  mortalityOptionList: {
    gap: 8,
  },

  mortalityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: Platform.OS === 'android' ? 11 : 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border,
    backgroundColor: farmSurfaceColors.inset,
  },

  mortalityOptionSelected: {
    backgroundColor: farmSurfaceColors.selected,
    borderColor: farmSurfaceColors.selected,
  },

  mortalityOptionText: {
    flex: 1,
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 13 : 14,
    fontWeight: '700',
  },

  mortalityOptionTextSelected: {
    color: farmSurfaceColors.text,
  },

  pondSelector: {
    maxHeight: 50
  },

  pondOption: {
    paddingHorizontal: Platform.OS === 'android' ? 14 : 16,
    paddingVertical: Platform.OS === 'android' ? 7 : 8,
    marginRight: 8,
    backgroundColor: farmSurfaceColors.inset,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: farmSurfaceColors.border
  },

  pondOptionSelected: {
    backgroundColor: farmSurfaceColors.selected,
    borderColor: farmSurfaceColors.selected
  },

  namedPondOption: {
    backgroundColor: farmSurfaceColors.selected,
  },

  namedPondOptionSelected: {
    backgroundColor: farmSurfaceColors.pondSelected,
    borderColor: farmSurfaceColors.pondSelected,
  },

  pondOptionText: {
    color: '#0d2137',
    fontSize: Platform.OS === 'android' ? 13 : 14,
    fontWeight: '600'
  },

  pondOptionTextSelected: {
    color: farmSurfaceColors.text
  },

  buttonContainer: {
    marginTop: 14,
  },

});
