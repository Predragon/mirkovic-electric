export const metadata = {
  title: 'Privacy Policy',
  description: 'How Mirkovic Electric collects, uses and protects your information, including text messages.',
  alternates: { canonical: 'https://mirkovicelectric.com/privacy/' },
}

const h2 = 'text-xl font-semibold text-navy-900 mt-10 mb-3'

export default function Privacy() {
  return (
    <div className="w-full">
      <section className="section-padding">
        <div className="container-max max-w-3xl text-gray-700 leading-relaxed">
          <h1 className="text-navy-900 mb-2">Privacy Policy</h1>
          <p className="text-sm text-gray-500 mb-8">Effective December 31, 2026</p>

          <p>
            Mirkovic Electric (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is a licensed electrical contractor in San Jose,
            California (C-10 License #627414). This policy explains what information we collect through this
            website and when you contact us, and how we use it.
          </p>

          <h2 className={h2}>What we collect</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>What you send us: your name, phone number, email, address and city, the service you need, your message and any photos.</li>
            <li>Basic technical data our hosting and spam protection need, such as your IP address and browser type.</li>
            <li>How you found us: the first page you visited, the website or ad that sent you (for example Google or Nextdoor), and when you tap a Call button. Your browser keeps this for 30 days and sends it only with a request or a Call tap. It holds no name, number or other personal details.</li>
          </ul>

          <h2 className={h2}>How we use it</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>To answer your request, prepare an estimate, schedule visits and do the work.</li>
            <li>To pull permits and coordinate with your city and PG&amp;E when your job needs it.</li>
            <li>To keep records of our work, as the law and our license require.</li>
          </ul>
          <p className="mt-3">We do not sell your personal information.</p>

          <h2 className={h2}>Text messages (SMS)</h2>
          <p>
            If you check the box on our contact form, you agree that Mirkovic Electric may text you about your
            request, estimates and appointments. Message frequency varies. Message and data rates may apply.
            Reply <strong>STOP</strong> to stop texts at any time, or <strong>HELP</strong> for help. Agreeing to
            texts is not required to get service.
          </p>
          <p className="mt-3">
            <strong>
              We do not share or sell your mobile phone number or text-message consent with third parties or
              affiliates for marketing or promotional purposes.
            </strong>{' '}
            Mobile information is shared only with the service providers that deliver our messages.
          </p>

          <h2 className={h2}>Who else sees it</h2>
          <p>
            We use a small number of service providers to run our business, such as website hosting, our
            customer messaging system and our email provider. They may process your information only to provide
            those services to us. We may also share information with your city or utility when your job needs a
            permit or service change, or when the law requires it.
          </p>

          <h2 className={h2}>How long we keep it</h2>
          <p>
            We keep job records for as long as we need them for the work, warranties, taxes and licensing rules.
            You can ask us to delete information we no longer need to keep.
          </p>

          <h2 className={h2}>Your choices and California rights</h2>
          <p>
            You can ask us what information we have about you, ask us to correct it, or ask us to delete it.
            Contact us using the details below and we will respond.
          </p>

          <h2 className={h2}>Contact us</h2>
          <p>
            Mirkovic Electric, San Jose, CA<br />
            Phone: <a className="text-accent-600 underline" href="tel:4089002672">(408) 900-2672</a><br />
            Email: <a className="text-accent-600 underline" href="mailto:service@mirkovicelectric.com">service@mirkovicelectric.com</a>
          </p>
          <p className="mt-6 text-sm text-gray-500">We may update this policy. The effective date above shows the latest version.</p>
        </div>
      </section>
    </div>
  )
}
