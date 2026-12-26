import { useEffect } from 'react'

/* Per-route title, description, canonical and social copy. The crawler-visible
   copy in index.html is overwritten at publish by the owner's own settings, so
   this keeps the tab, the share card and the canonical correct as the visitor
   navigates — and is what each route declares for the page itself. */

export const SITE_ORIGIN = (import.meta.env.VITE_SITE_ORIGIN || 'https://aiworkhub.org').replace(/\/$/, '')

type MetaProps = {
  title: string
  description: string
  /** The path this page is served at, e.g. "/employers". */
  path: string
  /** Social title and description, when the page wants different words from
      the search title. Falls back to title and description. */
  socialTitle?: string
  socialDescription?: string
  /** Set on the not-found route so it is never indexed or shared as a page. */
  noindex?: boolean
}

function set(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let el = document.head.querySelector(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function Meta({
  title,
  description,
  path,
  socialTitle,
  socialDescription,
  noindex,
}: MetaProps) {
  const url = `${SITE_ORIGIN}${path}`

  useEffect(() => {
    document.title = title
    set('description', description)
    set('robots', noindex ? 'noindex, nofollow' : 'index, follow')

    set('og:title', socialTitle ?? title, 'property')
    set('og:description', socialDescription ?? description, 'property')
    set('og:url', url, 'property')
    set('og:type', 'website', 'property')
    set('og:site_name', 'AI WorkHub', 'property')
    set('og:image', `${SITE_ORIGIN}/favicon.svg`, 'property')

    set('twitter:card', 'summary')
    set('twitter:title', socialTitle ?? title)
    set('twitter:description', socialDescription ?? description)

    setCanonical(url)

    return () => {
      // A route that set noindex must not leave it behind for the next page.
      set('robots', 'index, follow')
    }
  }, [title, description, url, socialTitle, socialDescription, noindex])

  return null
}

/* Structured data describing the organisation and this site, so a search
   result can carry the name rather than a bare link. The site is served from
   one address, so the entry is the same on every route. */
const SITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_ORIGIN}/#organization`,
      name: 'AI WorkHub',
      url: `${SITE_ORIGIN}/`,
      description:
        'Companies post AI training roles. Trainers apply with an account. Public career-page links stay attached to the employer that published them.',
      logo: `${SITE_ORIGIN}/favicon.svg`,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      name: 'AI WorkHub',
      url: `${SITE_ORIGIN}/`,
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      description:
        'Search open AI training roles posted on AI WorkHub and roles imported from public employer career boards.',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_ORIGIN}/find-jobs?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ],
}

export function SiteJsonLd() {
  return (
    <script
      type="application/ld+json"
      // The values are this file's own constants, never anything typed by a visitor.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }}
    />
  )
}
