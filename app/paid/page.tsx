// Square sends customers here after they pay a deposit. It carries no job or
// customer details: the private link stays private, even from Square.
export const metadata = {
  title: 'Thank You',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
}

export default function Paid() {
  return (
    <div className="w-full bg-gray-50 min-h-[70vh] py-12 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow p-6 md:p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Thank you, your payment went through</h1>
        <p className="text-gray-700 mb-3">
          Square will email you a receipt. We have your signed estimate and your deposit, and Lenny will be in touch
          to schedule the work.
        </p>
        <p className="text-gray-700 mb-3">You can open your private link again at any time to see where things stand.</p>
        <p className="text-gray-700">
          Questions? Call or text <a className="text-blue-700 font-semibold" href="tel:+14089002672">(408) 900-2672</a>.
        </p>
      </div>
    </div>
  )
}
