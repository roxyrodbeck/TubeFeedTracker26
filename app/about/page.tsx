import type { Metadata } from "next"
import Link from "next/link"
import { metadata as siteMetadata } from "../metadata"

const title = "About Tube Feed Tracker"
const description = "The story behind Tube Feed Tracker, a tool for tube feeding calculations, enteral formula information, and feeding logs."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/about" },
  openGraph: { ...siteMetadata.openGraph, title, description, url: "/about", type: "website" },
  twitter: { ...siteMetadata.twitter, card: "summary", title, description },
}

export default function AboutPage() {
  return (
    <main className="content-page">
      <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">Tube Feed Rate Calculator → Tube Feed Tracker</p>
      <h1>About Tube Feed Tracker</h1>
      <p>Calculate feeds, calories, search formulas, and keep a log.</p>
      <p>A tool for parents and medical professionals alike.</p>
      <h2>The Challenge</h2>
      <p>This web app was born from real-world healthcare challenges observed during multiple hospital visits. When managing complex pediatric cases involving <a href="https://rarediseases.org/rare-diseases/vacterl-association/">VACTERL Association</a> and failure to thrive diagnoses, precise <a href="https://kidshealth.org/en/parents/g-tube.html">gastrostomy tube</a> feeding calculations became critical.</p>
      <p>Healthcare teams often faced coordination challenges between dietitians, nursing staff, and families. Feed rate recommendations needed constant adjustment based on patient condition, meal schedules, and real-time clinical observations.</p>
      <h2>The Solution</h2>
      <p>Tube Feed Tracker helps families work through the arithmetic in their care team’s feeding plan, explore enteral formula information, and keep a feeding log.</p>
      <ul>
        <li>Tube feeding rate, volume, and duration calculations</li>
        <li>Enteral formula information</li>
        <li>A parent-friendly interface</li>
        <li>A log for recording calculations</li>
        <li>Community-driven development</li>
      </ul>
      <p>Your clinician or dietitian determines the appropriate feeding plan. Confirm results with your care team before changing a formula, rate, volume, or schedule.</p>
      <h2>Community Impact</h2>
      <p>The positive response from tubie communities on social platforms has motivated continued development. We appreciate the feedback and are continuously working on updates.</p>
      <h2>Tube Feed Tracker Demo</h2>
      <p>A quick demo excerpt of using the web app.</p>
      <iframe
        src="https://player.mux.com/NKLhq17oRZprMC5M8uQl100xC00CZoO4opSuLvZB01sH500"
        title="Tube Feed Tracker demo"
        className="aspect-video w-full rounded-lg border-0"
        loading="lazy"
        allow="fullscreen; picture-in-picture"
        allowFullScreen
      />
      <h2>Add a shortcut to your device</h2>
      <p>Open the <Link href="/">calculator</Link> and use your browser’s install or Add to Home Screen option to keep Tube Feed Tracker handy.</p>
      <h2>We value your feedback</h2>
      <p>Tube Feed Tracker represents an ongoing commitment to solving real-world challenges through web development. Feedback from families and healthcare providers helps shape its development.</p>
      <p>Please feel free to <a href="mailto:roxy.rodriguez@gmail.com">reach out</a> with questions, comments, or suggestions.</p>
      <p>Created by Roxana Rodriguez-Becker. Read the <Link href="/resources/how-to-calculate-tube-feed-rate">tube feed calculation guide</Link> for a walkthrough of the calculator’s math.</p>
    </main>
  )
}
