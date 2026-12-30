"use client";

import { useState, type FormEvent } from 'react';
import { buildMorningWaterCommand, type MorningWaterDraftValues } from '../../../../orson/morningRounds';
import type { OrsonCommand } from '../../../../shared/orsonAgentContract';

export type MorningEntryTarget = {
  pondId: string;
  pondName: string;
  dateKey: string;
};

export default function MorningWaterCard({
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

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!command) {
      setLocalError(isId ? 'Masukkan minimal satu angka yang valid.' : 'Enter at least one valid reading.');
      return;
    }
    setLocalError('');
    void onSubmit(command);
  };

  return (
    <form
      className="orson-morning-entry"
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !busy) onCancel();
      }}
      aria-label={isId ? `Catat air pagi ${target.pondName}` : `Morning water ${target.pondName}`}
    >
      <div className="orson-morning-entry-head">
        <strong>{isId ? `Catat air pagi · ${target.pondName}` : `Morning water · ${target.pondName}`}</strong>
        <span className="orson-morning-entry-date">{target.dateKey}</span>
      </div>

      <div className="orson-morning-entry-grid">
        <label className="orson-morning-field">
          <span>{isId ? 'DO pagi (mg/L)' : 'Morning DO (mg/L)'}</span>
          <input
            autoFocus
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            disabled={busy}
            placeholder="4.8"
            value={values.doMorning}
            onChange={(e) => {
              setLocalError('');
              setValues((prev) => ({ ...prev, doMorning: e.target.value }));
            }}
          />
        </label>
        <label className="orson-morning-field">
          <span>{isId ? 'pH pagi' : 'Morning pH'}</span>
          <input
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            disabled={busy}
            placeholder="7.8"
            value={values.phMorning}
            onChange={(e) => {
              setLocalError('');
              setValues((prev) => ({ ...prev, phMorning: e.target.value }));
            }}
          />
        </label>
        <label className="orson-morning-field">
          <span>{isId ? 'Suhu pagi (°C)' : 'Morning temp (°C)'}</span>
          <input
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            disabled={busy}
            placeholder="29.5"
            value={values.temperatureMorning}
            onChange={(e) => {
              setLocalError('');
              setValues((prev) => ({ ...prev, temperatureMorning: e.target.value }));
            }}
          />
        </label>
        <label className="orson-morning-field">
          <span>{isId ? 'Salinitas (ppt)' : 'Salinity (ppt)'}</span>
          <input
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            disabled={busy}
            placeholder="18"
            value={values.salinity}
            onChange={(e) => {
              setLocalError('');
              setValues((prev) => ({ ...prev, salinity: e.target.value }));
            }}
          />
        </label>
      </div>

      {Boolean(localError || error) && (
        <div className="orson-morning-entry-error" role="alert">{localError || error}</div>
      )}

      <div className="orson-morning-entry-actions">
        <button type="submit" className="orson-morning-save" disabled={busy || !command}>
          {busy ? (isId ? 'Menyimpan...' : 'Saving...') : (isId ? 'Simpan' : 'Save')}
        </button>
        <button type="button" className="orson-morning-cancel" disabled={busy} onClick={onCancel}>
          {isId ? 'Batal' : 'Cancel'}
        </button>
      </div>
    </form>
  );
}
