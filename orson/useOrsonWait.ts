import { useEffect, useState } from 'react';

const copy: Record<string, [string, string]> = {
  en: ['Orson is working on it…', 'Still working…'],
  id: ['Orson sedang memproses…', 'Masih diproses…'],
  th: ['Orson กำลังประมวลผล…', 'ยังคงประมวลผลอยู่…'],
  vi: ['Orson đang xử lý…', 'Vẫn đang xử lý…'],
  zh: ['Orson 正在处理…', '仍在处理…'],
};

// Local UI only. A preview or a change of backend step is not an answer
// and must not restart the five-second clock.
export function useOrsonWait(waiting: boolean, language: string): string | null {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting]);
  return waiting ? (copy[language] ?? copy.en)[slow ? 1 : 0] : null;
}
