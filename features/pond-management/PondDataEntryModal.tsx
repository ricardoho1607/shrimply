import { PhysicalPondForm } from './PhysicalPondForm';
import { PondBaselineForm } from './PondBaselineForm';
import { PondCycleForm } from './PondCycleForm';
import { PondMortalityForm } from './PondMortalityForm';
import { PondSamplingForm } from './PondSamplingForm';
import FarmFormActions from '../../app/components/FarmFormActions';
import FarmModal from '../../app/components/FarmModal';
import FarmModalBackdrop from '../../app/components/FarmModalBackdrop';
import { FarmHeaderButton } from '../../app/components/FarmPageHeader';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform, ScrollView,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import { styles } from './pondManagementStyles';
import type { PondManagementViewModel } from './usePondManagement';
export function PondDataEntryModal(model: PondManagementViewModel) {
  const {
    menuModalVisible, setMenuModalVisible, openModal, modalVisible, modalType, t, setModalVisible,
    isSubmitting, handleAddPond, handleAddCycle, handleUpdateBaseline, handleAddMortalityRecord, handleAddSamplingData,
  } = model;
  const closeModal = () => {
    if (isSubmitting) return;
    setMenuModalVisible(false);
    setModalVisible(false);
  };
  const options = [
    ['pond', t.home.newPond],
    ['cycle', t.farmCycle.addCycle],
    ['sampling', t.home.samplingData],
    ['mortality', t.home.dailyMortality],
  ] as const;

  return (<FarmModal visible={menuModalVisible || modalVisible} animationType="fade" transparent onRequestClose={closeModal}>{() => (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <FarmModalBackdrop />
        {menuModalVisible ? (
          <View style={styles.menuModalContent}>
            <Text style={styles.menuTitle}>{t.home.whatToAdd}</Text>
            {options.map(([type, label]) => (
              <TouchableOpacity
                key={type}
                style={styles.menuOption}
                accessibilityRole="button"
                onPress={() => openModal(type)}
              >
                <Text style={styles.menuOptionText}>{label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.cancelMenuButton} accessibilityRole="button" onPress={closeModal}>
              <Text style={styles.cancelMenuText}>{t.actions.cancel}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalType === 'pond'
                  ? t.home.addNewPond
                  : modalType === 'cycle'
                    ? t.farmCycle.addCycle
                    : modalType === 'baseline'
                      ? t.enterpriseCycle.editBaseline
                      : modalType === 'mortality'
                        ? t.home.addDailyMortality
                        : t.home.addSamplingData}
              </Text>
              <FarmHeaderButton icon="close" label={t.actions.cancel} onPress={closeModal} disabled={isSubmitting} />
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              bounces={false}
            >
              {modalType === 'pond'
                ? <PhysicalPondForm {...model} />
                : modalType === 'cycle'
                  ? <PondCycleForm {...model} />
                  : modalType === 'baseline'
                    ? <PondBaselineForm {...model} />
                    : modalType === 'mortality'
                      ? <PondMortalityForm {...model} />
                      : <PondSamplingForm {...model} />}

              <View style={styles.buttonContainer}>
                <FarmFormActions
                  saving={isSubmitting}
                  onCancel={closeModal}
                  onSave={modalType === 'pond'
                    ? handleAddPond
                    : modalType === 'cycle'
                      ? handleAddCycle
                      : modalType === 'baseline'
                        ? handleUpdateBaseline
                        : modalType === 'mortality'
                          ? handleAddMortalityRecord
                          : handleAddSamplingData}
                />
              </View>
            </ScrollView>
          </View>
        )}
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  )}</FarmModal>);
}
