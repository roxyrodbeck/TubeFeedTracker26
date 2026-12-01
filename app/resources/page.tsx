import type { Metadata } from "next"
import Link from "next/link"
import { metadata as siteMetadata } from "../metadata"

const title = "Tube Feeding Resources | Tube Feed Tracker"
const description = "Learn how to calculate tube feed rate, volume, and duration with practical examples from Roxana Rodriguez-Becker."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/resources" },
  openGraph: { ...siteMetadata.openGraph, title, description, url: "/resources", type: "article" },
  twitter: { ...siteMetadata.twitter, card: "summary", title, description },
}

export default function ResourcesPage() {
  return (
    <main className="content-page">
      <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">Resources · By Roxana Rodriguez-Becker</p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: "How to Calculate Tube Feed Rates without Getting Lost in the Numbers",
        description,
        mainEntityOfPage: "https://tubefeedrate.com/resources",
        author: { "@type": "Person", name: "Roxana Rodriguez-Becker", url: "https://tubefeedrate.com/about" },
      }).replace(/</g, "\\u003c") }} />
      <article>
        <h1>How to Calculate Tube Feed Rates without Getting Lost in the Numbers</h1>
        <p>Math is miraculous, but it can also be overwhelming. Milliliters, hours, milliliters PER hour. These are all very easy to mix up when a feeding plan is making your eyes cross.</p>
        <p>I built the Tube Feed Tracker to make those calculations easier to work through. Here’s the math behind the calculator, with one example we can follow all the way around. :)</p>
        <p>First check out this relationship:</p>
        <div className="equations">
          <p>4 × 60 = 240</p>
          <p>240 ÷ 4 = 60</p>
          <p>240 ÷ 60 = 4</p>
        </div>
        <p>Got it? Okay. Here we go!</p>
        <p>Start with the feeding plan your clinician or dietitian has provided you. They determine the appropriate volume, rate, and schedule for your child. The examples below explain how those numbers relate to each other.</p>
        <p>The basic calculation is total volume in milliliters divided by feeding time in hours. That gives you the rate in mL/hour.</p>
        <p className="equations">mL ÷ hr = mL/hr</p>
        <h2>What do those numbers mean?</h2>
        <p><strong>Volume</strong> is how much you’re delivering, measured in milliliters, or mL.</p>
        <p><strong>Duration</strong> is how long the feed runs, which is measured in hours (hr).</p>
        <p><strong>Rate</strong> is how much feed is delivered each hour, written as mL/hour or mL/hr.</p>
        <p>For a feed running at a constant rate, knowing two of those values lets you calculate the third.</p>
        <h2>Finding the feeding rate</h2>
        <p>Let’s use a hypothetical plan of 240 mL over 4 hours. That is to say your kiddo requires 240 mL of their formula within a 4-hour window.</p>
        <p>Divide the volume by the time.</p>
        <p className="equations">240 mL ÷ 4 hours = 60 mL/hr</p>
        <p>That means that your child is receiving 60 mL each hour for four hours, which adds up to 240 mL.</p>
        <p>The 60 mL/hr result comes from our example. Your care team will tell you which rate is appropriate for your feeding plan.</p>
        <h2>Finding how long a feed takes</h2>
        <p>Now let’s say you know the volume is 240 mL and the prescribed rate is 60 mL/hr.</p>
        <p>Divide the volume by the rate.</p>
        <p className="equations">240 mL ÷ 60 mL/hr = 4 hours</p>
        <p>That’s four hours of feeding time at that constant rate. Any pauses would add to the elapsed time.</p>
        <h2>Finding the total volume</h2>
        <p>If you know the rate is 60 mL/hr and the feed runs for 4 hours, you multiply them.</p>
        <p className="equations">60 mL/hr × 4 hr = 240 mL</p>
        <p>Same three numbers. We’re just changing which one we need to find. :)</p>
        <h2>Watch the minutes</h2>
        <p>The time needs to be in hours when you’re calculating a rate in mL/hr.</p>
        <p>Thirty minutes is 0.5 hours. An hour and a half is 1.5 hours.</p>
        <p>To convert minutes to hours, simply divide by 60. For example, 90 minutes ÷ 60 = 1.5 hours.</p>
        <p>That decimal is worth a second look before you calculate. Entering 30 in an hours field means thirty hours! Oopsies!</p>
        <h2>Using the Tube Feed Tracker</h2>
        <p>Open the <Link href="/">Tube Feed Tracker</Link> and enter the two values from your feeding plan, then click Calculate to find the missing one.</p>
        <p>For our example, enter 240 under total milliliters and 4 under total hours. The result is 60 mL/hr.</p>
        <p>You can also enter the volume and rate to calculate duration, or the rate and duration to calculate volume.</p>
        <p>Before using a result, check the units and confirm it matches your care team’s instructions. If a calculation produces a decimal your pump can’t accept, ask your team how to handle it. If a feed is interrupted or the schedule needs to change, ask them how to adjust the plan.</p>
        <p>I want the Tube Feed Tracker to make one small part of managing feeds easier. Sometimes that starts with being able to look at the numbers and say, “Ohhh. I see how those fit together now.” &lt;3</p>
        <p>For clinical context, the Royal Children’s Hospital guidance explains that a child’s feeding regimen is determined by the medical team and dietitian, and that pump feeds follow the prescribed rate. Read more <a href="https://www.rch.org.au/rchcpg/hospital_clinical_guideline_index/Enteral_feeding_and_medication_administration/">here</a>.</p>
      </article>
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
