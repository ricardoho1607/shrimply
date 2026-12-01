"use client";
import Link from "next/link";
import { sopMeasurementLabel } from "../../../../../shared/sop/editor";
import { useLanguage } from "@/contexts/LanguageContext";
import { SopDateTimeInput } from "@/components/SopDateTimeInput";
import { SOP_FIELDS } from "../../../../../shared/sop/registry";
import { sopText } from "../../../../../shared/sop/uiCopy";
import type { WaterQualityViewModel } from './useWaterQuality';

type Props = Pick<WaterQualityViewModel, 'formData' | 'setFormData' | 'sopTimes' | 'setSopTimes'> & {
  sopTask: NonNullable<WaterQualityViewModel['sopTask']>;
};

export default function WaterTaskFields({ sopTask, formData, setFormData, sopTimes, setSopTimes }: Props) {
  const { currentLanguage } = useLanguage();
  const ui = (text: string) => sopText(text, currentLanguage);
  const requestedField = SOP_FIELDS.find(field => field.key === `water.${sopTask.field}`);
  const numericTask = !['weatherEvent', 'sludgeLoad', 'surfaceScum', 'shrimpBehaviour'].includes(sopTask.field);
  return <>
    <div style={{gridColumn: '1 / -1'}}>
      <strong>{sopTask.pondName} · {sopTask.title}</strong>
      <p>{ui('Reading needed')}: {sopMeasurementLabel(`water.${sopTask.field}`, currentLanguage)} · {sopTask.date}</p>
      <p>{ui('Reading window')}: {new Date(sopTask.windowStart).toLocaleString(currentLanguage, {timeZone: sopTask.timeZone})} – {new Date(sopTask.dueAt).toLocaleString(currentLanguage, {timeZone: sopTask.timeZone})} · {sopTask.timeZone}</p>
      <Link href={`/dashboard/todo?taskId=${encodeURIComponent(sopTask.taskId)}`}>{ui('Back to task')}</Link>
    </div>
    <div style={{gridColumn:'1 / -1', display:'grid', gap:12}}>
      {numericTask && <label className="form-label">{sopMeasurementLabel(`water.${sopTask.field}`, currentLanguage)} {requestedField?.unit}
        <input type="number" step="any" required className="form-input" value={String(formData[sopTask.field as keyof typeof formData] ?? '')}
          onChange={e => setFormData({...formData, [sopTask.field]: e.target.value})} />
      </label>}
      {['ammonia', 'nitriteMgL'].includes(sopTask.field) && <label className="form-label">{ui('Check the test-kit label')}
        <select className="form-input" value={sopTask.field === 'ammonia' ? formData.ammoniaBasis : formData.nitriteBasis}
          onChange={e => setFormData({...formData, [sopTask.field === 'ammonia' ? 'ammoniaBasis' : 'nitriteBasis']: e.target.value})}>
          <option value="">{ui('Check the test-kit label')}</option>
          {(sopTask.field === 'ammonia' ? ['TAN-N','NH3-N','NH3'] : ['NO2-N','NO2']).map(unit => <option key={unit}>{unit}</option>)}
        </select>
      </label>}
      <SopDateTimeInput label={ui('When was this reading taken?')} language={currentLanguage} timeZone={sopTask.timeZone}
        value={sopTimes[sopTask.field] || ''} onChange={value => setSopTimes({...sopTimes, [sopTask.field]: value})} />
    </div>
  </>;
}
