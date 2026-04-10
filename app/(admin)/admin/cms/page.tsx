import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'

export const metadata: Metadata = {
  title: 'CMS — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const CMS_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const SECTIONS: {
  href: string
  title: string
  description: string
}[] = [
  {
    href: '/admin/cms/stuecke',
    title: 'Stücke',
    description:
      'Theaterstücke pflegen — Titel, Slugs, Beschreibungen, SEO-Metadaten und Aktiv/Archiv-Status.',
  },
  {
    href: '/admin/cms/news',
    title: 'News & Presse',
    description:
      'News-Artikel, Zeitungsartikel und Pressemitteilungen schreiben und publizieren.',
  },
  {
    href: '/admin/cms/faq',
    title: 'FAQ',
    description:
      'Häufig gestellte Fragen pflegen, sortieren und aktiv/inaktiv schalten.',
  },
  {
    href: '/admin/cms/seiteninhalt',
    title: 'Seiteninhalt',
    description:
      'Key-Value-Texte, die in der Public-Website eingebettet sind (Hero-Claims, Intro-Texte etc.).',
  },
]

export default async function AdminCmsHubPage() {
  const session = await auth()
  if (!hasRole(session, CMS_ROLES)) redirect('/admin')

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Admin">
        CMS
      </Heading>
      <Divider className="my-8" align="left" />
      <p className="mb-8 max-w-2xl font-sans text-sm text-foreground/70">
        Inhalte, die direkt auf der öffentlichen Website erscheinen. Änderungen
        sind nach ein paar Sekunden live.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5 transition hover:border-bordeaux-light/40 hover:bg-[#111]"
          >
            <h2 className="mb-2 font-display text-xl text-foreground group-hover:text-bordeaux-light">
              {s.title}
            </h2>
            <p className="font-sans text-sm text-foreground/60">
              {s.description}
            </p>
          </Link>
        ))}
      </div>
    </Container>
  )
}
