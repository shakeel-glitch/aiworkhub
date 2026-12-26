import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandMark } from '@/components/Brand'

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-[60vh] w-full max-w-content place-items-center px-gutter text-center">
      <div className="py-20">
        <BrandMark className="mx-auto size-12" />
        <p className="mt-6 font-label text-xs tracking-[0.18em] text-muted-foreground uppercase">Page not found</p>
        <h1 className="mt-3 text-[clamp(1.9rem,4vw,2.75rem)]">This address does not exist.</h1>
        <p className="mx-auto mt-3 max-w-prose text-muted-foreground">
          It may be mistyped, or a project it pointed to has since been closed.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild className="h-11 bg-electric px-5 text-electric-foreground hover:bg-electric/90">
            <Link to="/find-jobs">
              Browse projects
              <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-4">
            <Link to="/hire-trainers">Hire trainers</Link>
          </Button>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          <Link className="underline underline-offset-4 hover:text-foreground" to="/help">
            Ask the help desk
          </Link>
        </p>
      </div>
    </main>
  )
}
