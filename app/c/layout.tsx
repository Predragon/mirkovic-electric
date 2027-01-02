// A customer's private page (/c/<token>): never indexed.
export const metadata = {
  title: 'Your Project',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
}

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return children
}
