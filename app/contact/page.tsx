import type { Metadata } from 'next';
import { getCachedPortfolio } from '@lib/data';
import HomeShell from '@app/HomeShell';
import ContactHero from '@components/ContactHero';
import SplashScreen from '@components/Layout/SplashScreen';

export const metadata: Metadata = {
  title: 'Contact | Haziq Haiqal',
  description:
    'Chat with me or send an email about a website, system, app or automation project.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const { profile } = await getCachedPortfolio();

  return (
    <>
      <SplashScreen />
      <HomeShell profile={profile} footer={null} decorations={false}>
        <ContactHero profile={profile} />
      </HomeShell>
    </>
  );
}
