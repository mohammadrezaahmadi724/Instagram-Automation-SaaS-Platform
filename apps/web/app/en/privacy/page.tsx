import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { loadSession } from '../../../src/auth/service';
import { EN_PRIVACY_SECTIONS } from '../../../src/marketing/legal-en-content';
import { MarketingShell } from '../../../src/marketing/shell';

export const metadata: Metadata = {
  title: 'Privacy Policy | Directora',
  description: 'How Directora collects and uses Instagram and account data.',
};

export default async function EnPrivacyPage() {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  return (
    <MarketingShell loggedIn={Boolean(session)}>
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 text-left">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="text-muted">
          <Link href="/privacy" className="text-link">
            فارسی
          </Link>
        </p>
        {EN_PRIVACY_SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold">{section.title}</h2>
            <p className="mt-2 leading-relaxed text-foreground">{section.body}</p>
          </section>
        ))}
      </article>
    </MarketingShell>
  );
}