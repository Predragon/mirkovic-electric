import BookForm from '@/components/booking/BookForm'

export const metadata = {
  title: 'Book a Visit',
  description: 'Pick a time for Mirkovic Electric to come out for your estimate. Licensed San Jose electrician since 1991.',
  alternates: { canonical: 'https://mirkovicelectric.com/book/' },
}

export default function Book() {
  return (
    <div className="w-full bg-gray-50 min-h-[70vh] py-12 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow p-6 md:p-8">
        <h1 className="text-3xl font-bold text-navy-900 mb-2">Book a visit</h1>
        <p className="text-gray-700 mb-6">
          Pick a time that works for you. Lenny comes out, looks at the job and gives you a written estimate.
        </p>
        <BookForm />
      </div>
    </div>
  )
}
