// The text opt-in, worded like the Contact form's (see /privacy). Never ticked for the customer.
export default function SmsConsent({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex items-start gap-3 text-sm text-gray-600 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} disabled={disabled}
             className="mt-1 h-4 w-4 shrink-0 accent-accent-500" data-testid="sms-consent" />
      <span>
        Yes, Mirkovic Electric may text me about my request and appointments, including a reminder the evening before
        my visit. Msg frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help. Consent is
        not required to get service. See our <a href="/privacy/" target="_blank" className="underline">Privacy Policy</a>.
      </span>
    </label>
  )
}
