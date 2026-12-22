import EarnPage, { earnMetadata } from '@/components/EarnPage';

export const metadata = earnMetadata('en');

export default function Page() {
  return <EarnPage locale="en" />;
}
