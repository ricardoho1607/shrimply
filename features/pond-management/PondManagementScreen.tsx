import { useFarmListState } from '../../app/components/FarmListState';
import Ionicons from '@expo/vector-icons/Ionicons';
import { lazy, Suspense, useCallback, useRef } from 'react';
import {
  ActivityIndicator, FlatList,
  ScrollView, StatusBar,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { farmEdgeStyles } from '../../app/components/FarmEdgeGradient';
import FarmTopBar from '../../app/components/FarmTopBar';
import FarmCompactFilter from '../../app/components/FarmCompactFilter';
import ProfileCompletionCard from "../../app/components/onboarding/ProfileCompletionCard";
import { isPondCycleActive, type Pond } from "../../app/store/pondStore";
import { useFarmTabBarSpace } from '../../app/hooks/useFarmTabBarSpace';
import { useFarmDateKey } from '../../app/hooks/useFarmDateKey';
import { DetailItem } from './DetailItem';
import { PondCard } from './PondCard';
import { PondDashboardModeSwitch } from './PondDashboardModeSwitch';
import { PondDataEntryModal } from './PondDataEntryModal';
import { styles } from './pondManagementStyles';
import { usePondManagement } from './usePondManagement';
const EnterpriseDashboard = lazy(() => import('../../app/components/enterprise/EnterpriseCycleDashboard'));

export default function PondManagementScreen() {
  const model = usePondManagement();
  const pondList = useRef<FlatList<Pond>>(null);
  const bottomTabSpace = useFarmTabBarSpace();
  const addPondButtonBottom = Math.max(bottomTabSpace + 12, 30);
  const {
    isEnterpriseFarm,
    canManageEnterpriseBlocks,
    dashboardMode,
    ponds,
    physicalPonds,
    enterpriseBlocks,
    cycles,
    company,
    handleSaveEnterpriseProductionCycle,
    handleCreateEnterprisePhysicalPond,
    handleEditEnterpriseCycle,
    handleCloseEnterpriseBlockCycle,
    openModal,
    user,
    router,
    cycleManagerExpanded,
    setCycleManagerExpanded,
    t,
    currentCycleTitle,
    currentCyclePonds,
    activeCyclePonds,
    currentCycleStatus,
    openAccessibleFarmCycles,
    activeFarmCycle,
    setSelectedDashboardCycleId,
    canManageFarmCycle,
    cycleNameDraft,
    setCycleNameDraft,
    handleRenameFarmCycle,
    handleCloseFarmCycle,
    cycleFilter,
    setCycleFilter,
    visiblePonds,
    idlePhysicalPonds,
    setFormData,
    canEditPonds,
    handleDeletePhysicalPond,
    setMenuModalVisible,
  } = model;
  const logDate = useFarmDateKey(company?.timeZone);
  const {
    calculateMetrics,
    openBaselineEditModal,
    handleEndPondCycle,
    handleDeletePond,
  } = model;
  const pondKeyExtractor = useCallback((item: Pond) => item.id, []);
  const renderPondItem = useCallback(
    ({ item }: { item: Pond }) => (
      <PondCard
        pond={item}
        calculateMetrics={calculateMetrics}
        router={router}
        timeZone={company?.timeZone}
        logDate={logDate}
        canEditPonds={canEditPonds}
        openBaselineEditModal={openBaselineEditModal}
        handleEndPondCycle={handleEndPondCycle}
        handleDeletePond={handleDeletePond}
      />
    ),
    [
      calculateMetrics,
      router,
      company?.timeZone,
      logDate,
      canEditPonds,
      openBaselineEditModal,
      handleEndPondCycle,
      handleDeletePond,
    ],
  );
  const listBottomPadding = canEditPonds ? addPondButtonBottom + 70 : bottomTabSpace + 16;
  const dataEntryModal = <PondDataEntryModal {...model} />;
  const dashboardModeSwitch = <PondDashboardModeSwitch {...model} />;
  const showEnterpriseDashboard = isEnterpriseFarm && canManageEnterpriseBlocks && dashboardMode === 'enterprise';
  const hasRows = showEnterpriseDashboard
    ? ponds.length > 0 || physicalPonds.length > 0
    : cycleFilter === 'inactive' ? idlePhysicalPonds.length > 0 : visiblePonds.length > 0;
  const list = useFarmListState('ponds', hasRows);
  const cycleMeta = currentCyclePonds.length > 0
    ? `${currentCyclePonds.length} ${t.farmCycle.ponds} · ${currentCycleStatus.toUpperCase()}`
    : t.farmCycle.noActiveCycle;
  const topBar = (
    <FarmTopBar>
      {!showEnterpriseDashboard && !list.blocked && (
        <TouchableOpacity
          onPress={() => {
            if (!cycleManagerExpanded) pondList.current?.scrollToOffset({ offset: 0, animated: true });
            setCycleManagerExpanded((expanded) => !expanded);
          }}
          style={styles.cycleControl}
          activeOpacity={0.8}
          accessibilityRole="button"
          aria-expanded={cycleManagerExpanded}
          accessibilityLabel={`${t.farmCycle.currentCycle}: ${currentCycleTitle}, ${cycleMeta}`}
        >
          <Text style={styles.cycleControlTitle} numberOfLines={1}>{currentCycleTitle}</Text>
          <Text style={styles.cycleControlMeta} numberOfLines={1}>{cycleMeta}</Text>
          <Ionicons
            name={cycleManagerExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
            size={16}
            color="#39546c"
            style={styles.cycleControlChevron}
          />
        </TouchableOpacity>
      )}
    </FarmTopBar>
  );
  if (list.blocked && (showEnterpriseDashboard || (!ponds.length && !physicalPonds.length))) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        {topBar}
        {list.notice}
        {list.placeholder}
      </SafeAreaView>
    );
  }
  if (showEnterpriseDashboard) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        {topBar}
        {list.notice}
        <Suspense fallback={<ActivityIndicator />}>
          <EnterpriseDashboard
            ponds={ponds}
            physicalPonds={physicalPonds}
            blocks={enterpriseBlocks.blocks}
            technicians={enterpriseBlocks.technicians}
            cycles={cycles}
            timeZone={company?.timeZone}
            loading={enterpriseBlocks.loading}
            error={enterpriseBlocks.error}
            bottomTabSpace={bottomTabSpace}
            dashboardModeSwitch={dashboardModeSwitch}
            onSaveProductionCycle={handleSaveEnterpriseProductionCycle}
            onCreatePond={handleCreateEnterprisePhysicalPond}
            onEditCycle={handleEditEnterpriseCycle}
            onCloseCycle={handleCloseEnterpriseBlockCycle}
            onAddSampling={() => openModal('sampling')}
            onAddMortality={() => openModal('mortality')}
            createBlock={enterpriseBlocks.createBlock}
            updateBlock={enterpriseBlocks.updateBlock}
            deleteBlock={enterpriseBlocks.deleteBlock}
            assignBlockTechnician={enterpriseBlocks.assignBlockTechnician}
          />
        </Suspense>
        {dataEntryModal}
      </SafeAreaView>
    );
  }
  const listControls = (
    <View style={styles.listControls}>
      {cycleManagerExpanded && (
        <View style={styles.cycleManagerCard}>
          {currentCyclePonds.length > 0 ? (
            <>
              <Text style={styles.cycleCompactMeta}>
                {t.farmCycle.cycleMeta
                  .replace('{{pondCount}}', String(currentCyclePonds.length))
                  .replace('{{activeCount}}', String(activeCyclePonds.length))}
              </Text>
              {openAccessibleFarmCycles.length > 1 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cycleSwitcherRow}>
                  {openAccessibleFarmCycles.map((cycle) => (
                    <TouchableOpacity
                      key={cycle.id}
                      style={[styles.cycleSwitcherChip, cycle.id === activeFarmCycle?.id && styles.cycleSwitcherChipActive]}
                      onPress={() => setSelectedDashboardCycleId(cycle.id)}
                    >
                      <Text style={[styles.cycleSwitcherText, cycle.id === activeFarmCycle?.id && styles.cycleSwitcherTextActive]}>
                        {cycle.cycleName}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : null}
              <View style={styles.cycleStatsRow}>
                <View style={styles.cycleStat}>
                  <Text style={styles.cycleStatValue}>{currentCyclePonds.length}</Text>
                  <Text style={styles.cycleStatLabel}>{t.farmCycle.ponds}</Text>
                </View>
                <View style={styles.cycleStat}>
                  <Text style={styles.cycleStatValue}>
                    {activeFarmCycle?.stockingStartDate || activeFarmCycle?.plannedStartDate || currentCyclePonds[0]?.docStart || '-'}
                  </Text>
                  <Text style={styles.cycleStatLabel}>{t.farmCycle.stockingStart}</Text>
                </View>
              </View>

              {canManageFarmCycle && activeFarmCycle && (
                <View style={styles.cycleRenameRow}>
                  <TextInput
                    value={cycleNameDraft}
                    onChangeText={setCycleNameDraft}
                    placeholder={t.farmCycle.cycleName}
                    placeholderTextColor="#6b8aa0"
                    style={styles.cycleNameInput}
                  />
                  <TouchableOpacity style={styles.cycleSmallButton} onPress={handleRenameFarmCycle}>
                    <Text style={styles.cycleSmallButtonText}>{t.farmCycle.rename}</Text>
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.cyclePondList}>
                {currentCyclePonds.slice(0, 4).map((pond) => (
                  <View
                    key={pond.id}
                    style={[
                      styles.cyclePondChip,
                      !isPondCycleActive(pond) && styles.cyclePondChipEnded
                    ]}
                  >
                    <Text style={styles.cyclePondChipText}>{pond.pondName}</Text>
                  </View>
                ))}
                {currentCyclePonds.length > 4 && (
                  <View style={styles.cyclePondChip}>
                    <Text style={styles.cyclePondChipText}>+{currentCyclePonds.length - 4} more</Text>
                  </View>
                )}
              </View>

              {canManageFarmCycle && activeFarmCycle && (
                <TouchableOpacity style={styles.closeFarmCycleButton} onPress={handleCloseFarmCycle}>
                  <Ionicons name="lock-closed-outline" size={18} color="#fff" />
                  <Text style={styles.closeFarmCycleText}>{t.farmCycle.endCycleAction}</Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <Text style={styles.cycleEmptyText}>
              {t.farmCycle.emptyTrackerMessage.replace('{{cycleNumber}}', String(cycles.length + 1))}
            </Text>
          )}
        </View>
      )}
      {(user?.role === 'owner' || user?.role === 'co-owner') ? (
        <ProfileCompletionCard
          company={company}
          onPress={() => router.push('/company-setup2?edit=true' as any)}
        />
      ) : null}

      {dashboardModeSwitch}

      <View style={styles.cycleFilterContainer}>
        <FarmCompactFilter
          value={cycleFilter}
          onChange={setCycleFilter}
          options={[
            { value: 'active', label: t.farmCycle.filterActive },
            { value: 'inactive', label: t.farmCycle.filterInactive },
            { value: 'ended', label: t.farmCycle.filterEnded },
          ]}
        />
      </View>
    </View>
  );
  return (
    <>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        {topBar}
        {list.notice}
        <FlatList
          ref={pondList}
          style={farmEdgeStyles.underHeaderScroll}
          data={visiblePonds}
          keyExtractor={pondKeyExtractor}
          renderItem={renderPondItem}
          initialNumToRender={8}
          maxToRenderPerBatch={6}
          windowSize={5}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: listBottomPadding }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={(
            <>
              {listControls}
              {cycleFilter === 'inactive' && idlePhysicalPonds.length > 0 ? (
                <>
                  {idlePhysicalPonds.map((pond) => (
                    <View key={pond.id} style={styles.pondCard}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityHint={t.farmCycle.addCycle}
                        onPress={() => {
                          setFormData((prev) => ({ ...prev, cyclePondId: pond.id }));
                          openModal('cycle');
                        }}
                      >
                        <View style={[styles.pondHeader, canEditPonds && styles.pondHeaderOneAction]}>
                          <Text style={styles.pondName} numberOfLines={1}>{pond.pondName}</Text>
                          <View style={styles.pondTitleGroup}>
                            <Text style={styles.pondStatus}>{t.farmCycle.filterInactive}</Text>
                            <Text style={styles.pondMeta}>{t.farmCycle.noActiveCycle}</Text>
                          </View>
                        </View>
                        <View style={[styles.pondDetails, styles.detailRow]}>
                          <DetailItem label={t.shrimpReports.area} value={`${pond.pondArea.toLocaleString()} m²`} />
                          <Ionicons name="play-outline" size={17} color="#315f57" />
                        </View>
                      </TouchableOpacity>
                      {canEditPonds && (
                        <View style={styles.pondActions}>
                          <TouchableOpacity
                            style={styles.pondAction}
                            onPress={() => handleDeletePhysicalPond(pond)}
                            accessibilityRole="button"
                            accessibilityLabel={`${t.home.deletePond} ${pond.pondName}`}
                          >
                            <Ionicons name="trash-outline" size={17} color="#a92924" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  ))}
                </>
              ) : null}
            </>
          )}
          ListEmptyComponent={
            list.blocked ? list.placeholder ?? undefined :
            cycleFilter === 'inactive' && idlePhysicalPonds.length > 0 ? undefined :
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>{t.home.noPondsYet}</Text>
                {cycleFilter === 'active' && (
                  <Text style={styles.emptySubtitle}>{canEditPonds ? t.home.noPondsSubtitle : t.home.contactOwnerToAdd}</Text>
                )}
              </View>
          }
        />

        {canEditPonds && (
          <TouchableOpacity
            style={[styles.floatingButton, { bottom: addPondButtonBottom }]}
            onPress={() => setMenuModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={t.home.whatToAdd}
          >
            <Ionicons name="add" size={28} color="#fff" />
          </TouchableOpacity>
        )}

        {dataEntryModal}
      </SafeAreaView>
    </>
  );
}
