'use client'
// /paid text: Square sends deposits to /paid and invoice payments to /paid?for=invoice.
import { useEffect, useState } from 'react'

export default function PaidNote() {
  const [invoice, setInvoice] = useState(false)
  useEffect(() => { setInvoice(new URLSearchParams(window.location.search).get('for') === 'invoice') }, [])
  return invoice ? (
    <p className="text-gray-700 mb-3">Square will email you a receipt. Your payment is on the invoice now. Thank you for your business.</p>
  ) : (
    <p className="text-gray-700 mb-3">
      Square will email you a receipt. We have your signed estimate and your deposit, and Lenny will be in touch
      to schedule the work.
    </p>
  )
}
