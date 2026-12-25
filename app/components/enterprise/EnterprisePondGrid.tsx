import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { farmSurfaceColors } from '../../../constants/Colors';
import { useLanguage } from '../../../context/LanguageContext';
import { FARM_HEADER_OVERLAP, farmEdgeStyles } from '../FarmEdgeGradient';
import {
  getEnterpriseTechnicianLabel,
  type EnterprisePondRisk,
  type EnterpriseTechnician,
  type FarmBlock,
} from '../../../shared/enterpriseBlocks';
import { groupEnterprisePondsByBlock } from './enterprisePondToneCache';

type TileTone = EnterprisePondRisk | 'neutral';

interface GridPond {
  id: string;
  pondName: string;
  blockId?: string | null;
}

interface EnterprisePondGridProps<TPond extends GridPond> {
  blocks: FarmBlock[];
  technicians?: EnterpriseTechnician[];
  ponds: TPond[];
  onPress: (pond: TPond) => void;
  getTone?: (pond: TPond) => TileTone;
  getSubtitle?: (pond: TPond) => string | undefined;
  emptyMessage: string;
  header: ReactNode;
  contentBottomPadding?: number;
}

const TILE_COLORS: Record<TileTone, { background: string; border: string; text: string }> = {
  unknown: { background: '#F1F5F9', border: '#CBD5E1', text: '#475569' },
  stable: { background: '#C1E1C1', border: '#C1E1C1', text: '#1F5132' },
  warning: { background: '#FAC898', border: '#FAC898', text: '#5A3700' },
  'high-risk': { background: '#FAA0A0', border: '#FAA0A0', text: '#721C24' },
  neutral: { background: farmSurfaceColors.selected, border: farmSurfaceColors.border, text: farmSurfaceColors.text },
};

const EMPTY_TECHNICIANS: EnterpriseTechnician[] = [];
const EMPTY_PONDS: never[] = [];
const DEFAULT_GET_TONE = (): TileTone => 'neutral';

function EnterprisePondGrid<TPond extends GridPond>({
  blocks,
  technicians = EMPTY_TECHNICIANS,
  ponds,
  onPress,
  getTone = DEFAULT_GET_TONE,
  getSubtitle,
  emptyMessage,
  header,
  contentBottomPadding = 100,
}: EnterprisePondGridProps<TPond>) {
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const columns = width < 600 ? 5 : width < 1000 ? 8 : Math.max(10, Math.min(14, Math.floor(width / 92)));
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { byBlockId: pondsByBlockId, unassigned } = useMemo(
    () => groupEnterprisePondsByBlock(ponds),
    [ponds],
  );
  const techniciansByUid = useMemo(() => {
    const map = new Map<string, EnterpriseTechnician>();
    for (const technician of technicians) {
      if (!map.has(technician.uid)) {
        map.set(technician.uid, technician);
      }
    }
    return map;
  }, [technicians]);
  const displayBlocks = useMemo(() => [
    ...blocks,
    ...(unassigned.length > 0 ? [{ id: '__unassigned__', companyId: '', name: t.enterprise.unassignedPonds }] : []),
  ], [blocks, t.enterprise.unassignedPonds, unassigned.length]);

  return (
    <ScrollView
      style={farmEdgeStyles.underHeaderScroll}
      contentContainerStyle={[styles.content, { paddingBottom: contentBottomPadding }, displayBlocks.length === 0 && styles.emptyContent]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.listHeader}>{header}</View>
      {displayBlocks.length === 0 && <View style={styles.empty}><Text style={styles.emptyText}>{emptyMessage}</Text></View>}
      {displayBlocks.map((block) => {
        const blockPonds = block.id === '__unassigned__'
          ? unassigned
          : (pondsByBlockId.get(block.id) ?? (EMPTY_PONDS as TPond[]));
        const isExpanded = Boolean(expanded[block.id]);
        const currentTechnician = block.assignedTechnicianId != null
          ? techniciansByUid.get(block.assignedTechnicianId)
          : undefined;
        const technicianLabel = getEnterpriseTechnicianLabel(
          currentTechnician?.name,
          currentTechnician?.email,
          getEnterpriseTechnicianLabel(
            block.assignedTechnicianName,
            block.assignedTechnicianEmail,
            t.enterprise.unassigned,
          ),
        );
        return (
          <View key={block.id} style={styles.block}>
            <TouchableOpacity style={styles.header} onPress={() => setExpanded((current) => ({ ...current, [block.id]: !current[block.id] }))}>
              <View style={styles.headerCopy}>
                <View style={styles.blockTitleRow}>
                  <Text style={styles.blockName} numberOfLines={1}>{block.name}</Text>
                  <View style={styles.technicianBadge}>
                    <Ionicons name="person-outline" size={12} color="#0F4C75" />
                    <Text style={styles.technicianBadgeText} numberOfLines={1}>{technicianLabel}</Text>
                  </View>
                </View>
                <Text style={styles.meta}>{t.enterprise.pondCount.replace('{{count}}', String(blockPonds.length))}</Text>
              </View>
              <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} color="#315f57" />
            </TouchableOpacity>
            {isExpanded ? (
              blockPonds.length > 0 ? (
                <View style={styles.grid}>
                  {blockPonds.map((pond) => {
                    const colors = TILE_COLORS[getTone(pond)];
                    return (
                      <View key={pond.id} style={[styles.column, { width: `${100 / columns}%` as `${number}%` }]}>
                        <TouchableOpacity style={[styles.tile, { backgroundColor: colors.background, borderColor: colors.border }]} onPress={() => onPress(pond)}>
                          <Text style={[styles.name, { color: colors.text }]} numberOfLines={2} adjustsFontSizeToFit>{pond.pondName}</Text>
                          {getSubtitle ? <Text style={[styles.subtitle, { color: colors.text }]} numberOfLines={1}>{getSubtitle(pond)}</Text> : null}
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              ) : <Text style={styles.noPonds}>{t.enterprise.noPondsInBlock}</Text>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

const MemoizedEnterprisePondGrid = memo(EnterprisePondGrid) as typeof EnterprisePondGrid;
export default MemoizedEnterprisePondGrid;

const styles = StyleSheet.create({
  content: { paddingHorizontal: 14, paddingTop: FARM_HEADER_OVERLAP, gap: 10 },
  emptyContent: { flexGrow: 1 },
  listHeader: { marginHorizontal: -14, marginBottom: -10 },
  block: { backgroundColor: farmSurfaceColors.card, borderRadius: 15, borderWidth: 1, borderColor: farmSurfaceColors.border, overflow: 'hidden' },
  header: { minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  headerCopy: { flex: 1 },
  blockTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  blockName: { flexShrink: 1, color: '#18384F', fontSize: 15, fontWeight: '800' },
  technicianBadge: {
    maxWidth: '58%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: farmSurfaceColors.inset,
  },
  technicianBadgeText: { flexShrink: 1, color: '#0F4C75', fontSize: 10, fontWeight: '800' },
  meta: { color: '#6B8191', fontSize: 10, marginTop: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 7 },
  column: { padding: 3 },
  tile: { aspectRatio: 1, borderRadius: 8, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', padding: 3 },
  name: { fontSize: 9, lineHeight: 11, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 7, marginTop: 2, opacity: 0.82 },
  noPonds: { paddingHorizontal: 14, paddingBottom: 14, color: '#6B8191', fontSize: 11 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 30 },
  emptyText: { color: '#6B8191', textAlign: 'center' },
});
