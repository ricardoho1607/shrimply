import type { LandingLocale } from './landing/publicRoutes';

const labels = {
  en: { published: 'Published', updated: 'Updated', link: 'Author and review status', review: 'Technical review has no public verification.' },
  id: { published: 'Terbit', updated: 'Diperbarui', link: 'Penulis dan status tinjauan', review: 'Belum ada verifikasi publik atas tinjauan teknis.' },
  th: { published: 'เผยแพร่', updated: 'อัปเดต', link: 'ผู้เขียนและสถานะการทบทวน', review: 'ยังไม่มีข้อมูลสาธารณะยืนยันการทบทวนทางวิชาการ' },
  vi: { published: 'Xuất bản', updated: 'Cập nhật', link: 'Tác giả và tình trạng thẩm định', review: 'Chưa có thông tin công khai xác nhận việc thẩm định chuyên môn.' },
};

export function ResourceEditorialLink({ locale, publishedAt, updatedAt, showUpdatedDate }: {
  locale: LandingLocale;
  publishedAt?: string;
  updatedAt?: string;
  showUpdatedDate?: boolean;
}) {
  const copy = labels[locale];
  const updatedDate = updatedAt && showUpdatedDate
    ? new Intl.DateTimeFormat(locale, {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', calendar: 'gregory',
      }).format(new Date(updatedAt))
    : updatedAt;
  return (
    <>
      {publishedAt && <span>{copy.published} <time dateTime={publishedAt}>{publishedAt}</time></span>}
      {updatedAt && (showUpdatedDate || updatedAt !== publishedAt) && <span>{copy.updated} <time dateTime={updatedAt}>{updatedDate}</time></span>}
      <a href="#article-editorial-details" style={{ color: 'var(--blue)', textDecoration: 'underline' }}>{copy.link}</a>
    </>
  );
}

export function ResourceReviewStatus({ locale }: { locale: LandingLocale }) {
  return <p style={{ borderTop: '1px solid var(--slate)', paddingTop: '18px' }}>{labels[locale].review}</p>;
}
