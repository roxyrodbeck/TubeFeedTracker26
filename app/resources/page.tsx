import type { Metadata } from "next"
import Link from "next/link"
import { metadata as siteMetadata } from "../metadata"

const title = "Tube Feeding Resources | Tube Feed Tracker"
const description = "Browse educational tube feeding guides and calculator help from Tube Feed Tracker, including rate, volume, and duration calculations."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/resources" },
  openGraph: { ...siteMetadata.openGraph, title, description, url: "/resources", type: "website" },
  twitter: { ...siteMetadata.twitter, card: "summary", title, description },
}

export default function ResourcesPage() {
  return (
    <main className="content-page">
      <h1>Tube Feeding Resources</h1>
      <p>Educational guides and practical help for using Tube Feed Tracker alongside your care team’s feeding plan.</p>
      <section aria-labelledby="educational-guides">
        <h2 id="educational-guides">Educational guides</h2>
        <h3 className="mt-4 text-lg font-semibold">
          <Link href="/resources/how-to-calculate-tube-feed-rate">How to Calculate Tube Feed Rates without Getting Lost in the Numbers</Link>
        </h3>
        <p className="mt-2">Work through feeding rate, duration, and total volume calculations with a step-by-step example. By Roxana Rodriguez-Becker.</p>
      </section>
            <section aria-labelledby="calculator-help" className="mt-8 space-y-4 text-gray-700 dark:text-gray-300">
              <h2 id="calculator-help" className="text-xl font-semibold text-gray-900 dark:text-white">
                Using the tube feed calculator
              </h2>
              <p>
                Tube Feed Tracker was created by Roxana Rodriguez-Becker to help families and caregivers
                work with tube feeding calculations. Use the volume, duration, and rate from your care
                team’s feeding plan. The calculator handles the arithmetic; it does not determine an
                appropriate feeding prescription.
              </p>
              <h3 className="font-semibold">How is tube feeding rate calculated?</h3>
              <p>
                Rate in mL/hour = total volume in mL ÷ feeding time in hours. Enter any two values in
                the calculator to find the third. To find volume, multiply rate by time. To find time,
                divide volume by rate.
              </p>
              <h3 className="font-semibold">What else can I do with Tube Feed Tracker?</h3>
              <p>
                The Formulas tab lets you explore enteral formula information. The Log tab helps you
                record calculations. These tools support organization and discussion with your care team.
              </p>
              <h3 className="font-semibold">Does this tool replace advice from my care team?</h3>
              <p>
                No. Follow your clinician or dietitian’s instructions for formula, volume, rate, and
                schedule. Confirm results with your care team before changing a feeding plan, including
                when using the weight-based calculator.
              </p>
            </section>
      <p><Link href="/about">Learn about Tube Feed Tracker</Link></p>
    </main>
  )
}
