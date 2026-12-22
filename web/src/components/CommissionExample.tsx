'use client';

import { useState } from 'react';
import { commission } from '../../../functions/shared/referralCommission';
import styles from './EarnPage.module.css';

export default function CommissionExample({ locale }: { locale: 'en' | 'id' }) {
  const [amount, setAmount] = useState(150000);
  const id = locale === 'id';
  const money = (value: number) => 'Rp' + value.toLocaleString(id ? 'id-ID' : 'en-US');
  const levels = id ? [
    ['Langsung', 'Anda mengajak pemilik yang membayar. Anda mendapat 25% dari pembayarannya.'],
    ['Tingkat kedua', 'Orang yang Anda ajak mereferensikan pemilik tambak. Anda mendapat 10% dari pembayaran pemilik itu.'],
    ['Tingkat ketiga', 'Satu tingkat berikutnya, Anda mendapat 10% dari komisi pemberi referral langsung.'],
  ] : [
    ['Direct', 'You referred the paying owner. You earn 25% of their payment.'],
    ['Second level', 'Someone you invited referred the paying owner. You earn 10% of the payment.'],
    ['Third level', 'One more referral connects you to the payer. You earn 10% of the direct commission.'],
  ];
  return <section className={styles.example} aria-labelledby="example-title">
    <h2 className="section-title" id="example-title">{id ? <>Satu pembayaran, <em>tiga tingkat.</em></> : <>One payment, <em>three levels.</em></>}</h2>
    <p>{id ? 'Pilih contoh jumlah yang dibayar setelah diskon. Setiap orang hanya menerima satu komisi per pembayaran.' :
      'Choose a payment after discounts. Each amount below goes to a different person.'}</p>
    <div className={styles.options} role="group" aria-label={id ? 'Contoh pembayaran' : 'Example payment'}>
      {[120000, 150000, 450000].map(value =>
        <button key={value} type="button" aria-pressed={amount === value} onClick={() => setAmount(value)}>{money(value)}</button>)}
    </div>
    <ol className={styles.levels} aria-live="polite" aria-atomic="true">
      {levels.map(([label, text], index) => <li key={label}>
        <div className={styles.portrait} aria-hidden />
        <div>
          <h3>{label}</h3>
          <strong>{money(commission(amount, index + 1))}</strong>
          <p>{text}</p>
        </div>
      </li>)}
    </ol>
  </section>;
}
