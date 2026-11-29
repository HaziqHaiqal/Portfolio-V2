import { getImageProps } from 'next/image';
import { Mail, MessageCircle } from 'lucide-react';
import { SiGithub, SiLinkedin } from 'react-icons/si';
import { getCurrentYear } from '@lib/format';
import { DEFAULT_CONTACT } from '@constants/contact';
import type { Profile } from '@lib/supabase';

const painting = {
  alt: 'Painting of Haziq from behind, sitting on the beach in a white shirt and watching the sunset',
  loading: 'eager',
  fetchPriority: 'high',
  height: 1830,
} as const;

const focusClass =
  'rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#fff8ea]';
const linkClass = `inline-flex min-h-11 items-center gap-2 whitespace-nowrap focus-visible:outline-offset-4 sm:gap-2.5 ${focusClass}`;
const iconClass = 'h-5 w-5 shrink-0 text-[#ffc983]';
const socialClass = `flex h-11 w-11 items-center justify-center ${focusClass}`;

export default function ContactHero({ profile }: { profile: Profile | null }) {
  const chat = new URL(profile?.whatsapp_url || DEFAULT_CONTACT.whatsapp);
  chat.searchParams.set('text', 'Hi Haziq!');
  const email = profile?.email || DEFAULT_CONTACT.email;

  // Each painting covers the screen, so its width can follow the screen height.
  const { props: wide } = getImageProps({
    ...painting,
    src: '/contact/quiet-shore-wide.jpg',
    width: 3000,
    sizes:
      '(max-height: 480px) max(100vw, 797px), (min-aspect-ratio: 5/3) 100vw, 164vh',
  });
  const { props: tall } = getImageProps({
    ...painting,
    src: '/contact/quiet-shore-tall.jpg',
    width: 1400,
    sizes: '77vh',
  });

  return (
    <div className="relative z-10 flex h-dvh min-h-80 flex-col overflow-hidden bg-[#2b4a7b] text-[#fff8ea]">
      <picture>
        <source
          media="(max-aspect-ratio: 3/4)"
          srcSet={tall.srcSet}
          sizes={tall.sizes}
        />
        <img
          {...wide}
          alt={painting.alt}
          className="absolute inset-0 h-full w-full object-cover object-[50%_64%] [@media(max-height:480px)]:-top-4 [@media(max-height:480px)]:h-[max(100%+16px,486px)] [@media(max-height:480px)]:object-[25%_0%]"
        />
      </picture>
      {/* Keeps the links readable on short screens, where the pink clouds sit higher. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[340px] bg-gradient-to-b from-[#1e3a6c]/35 via-[#1e3a6c]/35 via-[68%] to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#2b1a24]/85 to-transparent" />

      <main className="relative flex flex-1 flex-col items-center px-5 pt-[clamp(118px,15svh,150px)] text-center [@media(max-height:480px)]:pt-[104px]">
        <h1 className="text-[clamp(3rem,min(12.4vw,8.4svh),4.5rem)] font-semibold leading-[1.1] tracking-[-0.035em] [@media(max-height:480px)]:text-[2.5rem]">
          Say hello
        </h1>
        <div className="mt-2.5 flex flex-wrap justify-center gap-x-4 text-[15px] font-semibold min-[360px]:gap-x-6 min-[360px]:text-[17px] sm:mt-4 sm:gap-x-9 sm:text-lg [@media(max-height:480px)]:mt-1">
          <a
            href={chat.toString()}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            <MessageCircle className={iconClass} aria-hidden="true" />
            Chat with me
          </a>
          <a href={`mailto:${email}`} className={linkClass}>
            <Mail className={iconClass} aria-hidden="true" />
            Send an email
          </a>
        </div>
      </main>

      <footer className="relative flex flex-wrap items-center gap-x-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-2.5 pr-20 sm:pb-5 sm:pl-5 sm:pr-28">
        <div className="flex">
          <a
            href={profile?.github_url || DEFAULT_CONTACT.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className={socialClass}
          >
            <SiGithub size={20} />
          </a>
          <a
            href={profile?.linkedin_url || DEFAULT_CONTACT.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className={socialClass}
          >
            <SiLinkedin size={20} />
          </a>
        </div>
        <p className="pl-3 text-xs sm:pl-0 sm:text-sm [@media(max-height:480px)]:max-w-40 [@media(max-height:480px)]:text-xs">
          © {getCurrentYear()} {profile?.full_name}
        </p>
      </footer>
    </div>
  );
}
