import PayForm from '@/components/pay/PayForm'

export const metadata = {
  title: 'Pay an Invoice',
  description: 'Pay your Mirkovic Electric invoice online with your invoice number and zip code.',
  alternates: { canonical: 'https://mirkovicelectric.com/pay/' },
  referrer: 'no-referrer',
}

export default function Pay() {
  return (
    <div className="w-full bg-gray-50 min-h-[70vh] py-12 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow p-6 md:p-8">
        <h1 className="text-3xl font-bold text-navy-900 mb-2">Pay an invoice</h1>
        <p className="text-gray-700 mb-6">
          Enter the invoice number and the zip code where we did the work. You&apos;ll see the amount due and pay on
          Square&apos;s secure page.
        </p>
        <PayForm />
        <p className="text-gray-700 mt-8">
          Questions about a bill? Call or text Lenny at{' '}
          <a className="text-blue-700 font-semibold" href="tel:+14089002672">(408) 900-2672</a>.
        </p>
      </div>
    </div>
  )
}
