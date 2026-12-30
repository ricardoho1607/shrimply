import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { farmSurfaceColors } from '../../constants/Colors';
import { buildMorningWaterCommand, type MorningWaterDraftValues } from '../../orson/morningRounds';
import type { OrsonCommand } from '../../shared/orsonAgentContract';

export type MorningEntryTarget = {
  pondId: string;
  pondName: string;
  dateKey: string;
};

export default function OrsonMorningWaterCard({
  target,
  language,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  target: MorningEntryTarget;
  language: string;
  busy: boolean;
  error?: string;
  onSubmit: (command: OrsonCommand) => Promise<void> | void;
  onCancel: () => void;
}) {
  const isId = language === 'id';
  const [values, setValues] = useState<MorningWaterDraftValues>({
    doMorning: '',
    phMorning: '',
    temperatureMorning: '',
    salinity: '',
  });
  const [localError, setLocalError] = useState('');

  const command = buildMorningWaterCommand(target.pondId, target.dateKey, values);

  const handleSave = () => {
    if (busy) return;
    if (!command) {
      setLocalError(isId ? 'Masukkan minimal satu angka yang valid.' : 'Enter at least one valid reading.');
      return;
    }
    setLocalError('');
    void onSubmit(command);
  };

  return (
    <View style={styles.card} accessibilityRole="summary">
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {isId ? `Catat air pagi · ${target.pondName}` : `Morning water · ${target.pondName}`}
        </Text>
        <Text style={styles.datePill}>{target.dateKey}</Text>
      </View>

      <View style={styles.grid}>
        <View style={styles.field}>
          <Text style={styles.label}>{isId ? 'DO pagi (mg/L)' : 'Morning DO (mg/L)'}</Text>
          <TextInput
            autoFocus
            editable={!busy}
            keyboardType="decimal-pad"
            value={values.doMorning}
            onChangeText={(text) => {
              setLocalError('');
              setValues((prev) => ({ ...prev, doMorning: text }));
            }}
            placeholder="4.8"
            placeholderTextColor={farmSurfaceColors.mutedText}
            accessibilityLabel={isId ? 'DO pagi (mg/L)' : 'Morning DO (mg/L)'}
            style={styles.input}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>{isId ? 'pH pagi' : 'Morning pH'}</Text>
          <TextInput
            editable={!busy}
            keyboardType="decimal-pad"
            value={values.phMorning}
            onChangeText={(text) => {
              setLocalError('');
              setValues((prev) => ({ ...prev, phMorning: text }));
            }}
            placeholder="7.8"
            placeholderTextColor={farmSurfaceColors.mutedText}
            accessibilityLabel={isId ? 'pH pagi' : 'Morning pH'}
            style={styles.input}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>{isId ? 'Suhu pagi (°C)' : 'Morning temp (°C)'}</Text>
          <TextInput
            editable={!busy}
            keyboardType="decimal-pad"
            value={values.temperatureMorning}
            onChangeText={(text) => {
              setLocalError('');
              setValues((prev) => ({ ...prev, temperatureMorning: text }));
            }}
            placeholder="29.5"
            placeholderTextColor={farmSurfaceColors.mutedText}
            accessibilityLabel={isId ? 'Suhu pagi (°C)' : 'Morning temp (°C)'}
            style={styles.input}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>{isId ? 'Salinitas (ppt)' : 'Salinity (ppt)'}</Text>
          <TextInput
            editable={!busy}
            keyboardType="decimal-pad"
            value={values.salinity}
            onChangeText={(text) => {
              setLocalError('');
              setValues((prev) => ({ ...prev, salinity: text }));
            }}
            placeholder="18"
            placeholderTextColor={farmSurfaceColors.mutedText}
            accessibilityLabel={isId ? 'Salinitas (ppt)' : 'Salinity (ppt)'}
            style={styles.input}
          />
        </View>
      </View>

      {Boolean(localError || error) && (
        <Text style={styles.error}>{localError || error}</Text>
      )}

      <View style={styles.actions}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isId ? 'Simpan air pagi' : 'Save morning water'}
          disabled={busy || !command}
          onPress={handleSave}
          style={[styles.primaryBtn, (busy || !command) && styles.btnDisabled]}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>{isId ? 'Simpan' : 'Save'}</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isId ? 'Batal catat pagi' : 'Cancel morning water'}
          disabled={busy}
          onPress={onCancel}
          style={[styles.secondaryBtn, busy && styles.btnDisabled]}
        >
          <Text style={styles.secondaryBtnText}>{isId ? 'Batal' : 'Cancel'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#dbe5ef',
    borderRadius: 14,
    padding: 12,
    gap: 10,
    backgroundColor: '#fff',
    marginTop: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  datePill: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  field: {
    width: '48%',
    flexGrow: 1,
    gap: 4,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '600',
  },
  error: {
    color: '#b91c1c',
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: '#0f4c75',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  secondaryBtnText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  btnDisabled: {
    opacity: 0.45,
  },
});
