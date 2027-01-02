import LeadForm from '@/components/forms/LeadForm'
import { formDef } from '@/lib/forms'

// The EV charger quote: questions, photo asks and prices all come from JM (Settings → Website forms).
const def = formDef('ev_quote')

export const metadata = {
  title: 'EV Charger Installation Price Estimate',
  description: 'See a price range for your home EV charger installation in a minute. Licensed Bay Area electrician since 1991. Call or text (408) 900-2672.',
  openGraph: {
    title: 'EV Charger Installation Price Estimate | Mirkovic Electric',
    description: 'Answer four questions and see a price range for your EV charger installation right away.',
    url: 'https://mirkovicelectric.com/ev-charger-quote/',
  },
  alternates: { canonical: 'https://mirkovicelectric.com/ev-charger-quote/' },
}

export default function EvChargerQuote() {
  return (
    <div className="w-full">
      <section className="relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900">
        <div className="relative z-10 container-max py-14 sm:py-16 text-center text-white">
          <p className="text-accent-400 font-semibold mb-2 tracking-wide uppercase text-sm">EV charger installation</p>
          <h1 className="mb-4 text-white">{def.title}</h1>
          {def.intro && <p className="text-lg sm:text-xl text-gray-200 max-w-2xl mx-auto">{def.intro}</p>}
        </div>
      </section>
      <section className="section-padding">
        <div className="container-max">
          <div className="max-w-2xl mx-auto bg-white border-2 border-gray-100 rounded-xl p-5 sm:p-8 shadow-lg">
            <LeadForm formId="ev_quote" />
          </div>
          <p className="max-w-2xl mx-auto mt-6 text-center text-gray-600 text-sm">
            Rather talk it through? Call or text <a href="tel:+14089002672" className="font-semibold text-accent-500">(408) 900-2672</a>.
          </p>
        </div>
      </section>
    </div>
  )
}
