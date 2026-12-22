import EarnPage, { earnMetadata } from '@/components/EarnPage';

export const metadata = earnMetadata('id');

export default function Page() {
  return <EarnPage locale="id" />;
}
