# Design brief

AI WorkHub — gig discovery and employer posting, with every listing tied to
the source it came from.

## Palette

Three roles, all in `src/theme.css` in `oklch()`:

- **White paper** (`--background`, `--card`, `--secondary`, `--muted`) — a
  white ground with a faint cool tint, carrying most of the page. Navy type on
  it is 17.9:1.
- **Navy** (`--foreground`, `--primary`, close to black-blue) — the ink, and
  the dark band wherever the subject turns: the three steps on the home page,
  the employer guarantee strip, the closing call. Paper ink on it
  (`--primary-foreground`).
- **Electric blue** (`--electric` / `--electric-foreground`) — the primary
  action and the one accent: the source dot on a card, the "This page" stop on
  the path diagram, the numbered steps on the navy band. It is a **fill with a
  white label**, never type on paper — 6:1 with white, but only around 3.6:1 as
  small text on paper, so it is reserved for large display and for marks.
  `--electric-light` is the same blue lifted for use *on* the navy band.

The blue-to-purple wash (`--electric` → `--wash-violet`) appears only behind the
hero, very faintly behind the employers hero, and inside the closing band. The
discovery section sits on plain paper. Both ends are tokens, mixed with
`color-mix`; nothing is written as a literal colour except in
`public/favicon.svg`.

One scheme, deliberately. No `prefers-color-scheme` override.

## Type

Bricolage Grotesque for headings (`--font-heading`) against Figtree for body and
labels (`--font-body`, `--font-label`). The contrast is width and character, not
a serif — the body face stays neutral under long policy text. Headings are set
tight (`--heading-tracking`), sentence case throughout, with the display sizes
fluid through `--hero-size` (desktop) and `--hero-mobile` (at 360), and
per-section `clamp()`. Body copy sits at `--body-line: 1.62` and the policy
column is capped at 68ch, so the source policy reads as a document rather than
as marketing.

## Brand mark

`src/components/Brand.tsx`: an "A" and a "W" drawn as one continuous stroke in
an inline `<svg>`, with an electric blue dot where the strokes meet — a listing
joined to its origin. The name is set beside it only at full size.
`public/favicon.svg` is the same strokes on the navy tile, the dot in blue.
Icons are Lucide at **stroke width 1.75**, one weight across the site:
`Laptop`, `Briefcase`, `Clock`, `Store`, `BrainCircuit`, `UserGroup`,
`MapPin`, `ShieldCheck`, `ArrowRight`, `ExternalLink`, `BellDot`, `Menu`, `X`,
`BadgeCheck`, `ArrowUpRight`.

## Imagery

No photographs. The subject is the way a gig is presented, so the product's own
interface is the centrepiece, built in code in `ListingInterface.tsx` and
`SourcePath.tsx` from the design tokens: a feed panel of gig cards with skill
tags, and one application notice that overlaps the panel's edge. Every value
inside is a placeholder ("Role title", "Source name", "Skill", "Date") and each
instance is labelled an illustration, so no example reads as a real gig. The one
diagram — the path a listing takes from its source to the page — is drawn in
nodes and a dashed rule so it takes the palette rather than sitting on it.

The source line (`Source name`) is the largest element on every card, because
it is the thing the site promises; the role title is a size below it.

## Shell

A sticky top bar: mark left, three links (Browse gigs, Employers, Source policy)
and one electric action right — Publish a role, to `/employers#contact`. At 360
the links fold behind one control that opens a panel headed "Menu" with a
visible Close, and closes on Escape, on navigation and on a click outside. The
footer repeats the mark, says there is no server and no analytics, and carries
the same three links. No About page and no Contact page.

## Routes

`/` home, `/employers`, `/sources` (source policy and safety guidelines — the
privacy, safety and policy content lives here rather than on three placeholder
pages), and the not-found route. Those four are the whole set: no About and no
Contact.

The home page runs hero with the feed panel, then the browsable feed on a tinted
band, then the source path on plain paper, then the navy three-step band, then
the employer line, then the closing call on the wash. The employer page runs
hero, the field-by-field anatomy of a listing, what is checked before it goes
up, the navy guarantee strip, the guide to describing a role, and the contact
block — which offers no form, because there is no server behind it.

## Head and search

Each route sets its own title, description, canonical address (`SITE_ORIGIN` in
`src/components/Meta.tsx`), social title and description, and `robots`. The
home page carries one `@graph` of Organization and WebSite structured data.
`index.html` is locked, so the crawler-visible copy there and the sitemap are
set at publish; the routes declare what they want.

## Voice

Plain, specific, honest about limits. No invented listings, rates, employers,
counts or statistics. The site says in the body where it has no server, no
contact address and no analytics. No text claims guaranteed work or earnings.
