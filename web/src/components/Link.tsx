import NextLink from 'next/link'
import type { ComponentProps } from 'react'

// Site-wide Link with prefetch OFF by default.
// Next.js prefetches every link that scrolls into view; on Vercel each prefetch
// is an ISR read, and pages with many links (footer, menus, course lists) were
// burning through the free ISR-reads quota. Pass prefetch explicitly to opt in.
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />
}
