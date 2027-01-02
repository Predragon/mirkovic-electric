import Link from 'next/link'

export default function CallBox({ city }: { city?: string }) {
  return (
    <div className="bg-navy-800 text-white rounded-2xl p-6 md:p-8 text-center">
      <p className="text-2xl font-bold">Need an electrician{city ? ` in ${city}` : ''}?</p>
      <p className="text-gray-300 mt-2">Licensed C-10 #627414 since 1991. Permits and inspections handled.</p>
      <div className="flex flex-wrap justify-center gap-3 mt-5">
        <a href="tel:+14089002672" className="bg-accent-500 hover:bg-accent-600 text-white font-bold rounded-lg px-6 py-3">Call (408) 900-2672</a>
        <Link href="/contact/" className="bg-white text-navy-800 font-bold rounded-lg px-6 py-3">Get an estimate</Link>
      </div>
    </div>
  )
}
