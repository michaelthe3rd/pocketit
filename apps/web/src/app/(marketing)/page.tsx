import Link from "next/link"
import { ArrowRight, Check, X } from "lucide-react"
import { BrandName } from "@/components/brand/BrandName"
import { GradientWord } from "@/components/brand/GradientWord"
import { HeroGlow } from "@/components/brand/HeroGlow"
import { RotatingWord } from "@/components/marketing/RotatingWord"
import { HeroScansBadge } from "@/components/HeroScansBadge"
import { HomePricingCards } from "@/components/HomePricingCards"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#1a1a22] text-[#1a1a1a] dark:text-white overflow-x-hidden">

      {/* ─── HERO ─────────────────────────────────────────────────── */}
      <section className="relative pt-36 pb-24 px-5 overflow-hidden">
        {/* gradient wash */}
        <HeroGlow />

        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <HeroScansBadge />

          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-normal tracking-[-0.02em] leading-[1.05] mb-6">
            Stop losing money,<br />
            and just{" "}
            <BrandName suffix="." />
          </h1>

          <p className="text-lg text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed mb-10 tracking-[-0.01em]">
            Snap receipts on the go, auto-categorize spending, and stay on top of your finances year-round.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href="#" className="group inline-flex items-center gap-3.5 bg-[#111] dark:bg-white text-white dark:text-[#111] pl-4 pr-6 py-3.5 rounded-full border border-white/10 dark:border-black/10 shadow-[0_2px_12px_rgba(0,0,0,0.18)] hover:shadow-[0_4px_20px_rgba(0,0,0,0.28)] hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm transition-all duration-150">
              <svg width="22" height="26" viewBox="0 0 20 24" fill="none" aria-hidden className="shrink-0 opacity-90 group-hover:opacity-100 transition-opacity">
                <path d="M16.5 12.5c-.02-2.5 2.04-3.7 2.13-3.76-1.16-1.7-2.97-1.93-3.62-1.96-1.54-.16-3 .9-3.78.9-.78 0-1.98-.88-3.25-.86C6.3 6.84 4.7 7.8 3.8 9.3 1.96 12.36 3.34 16.9 5.1 19.38c.9 1.28 1.96 2.72 3.36 2.67 1.35-.05 1.86-.87 3.5-.87 1.63 0 2.1.87 3.52.84 1.45-.02 2.37-1.3 3.26-2.6.03-.02-3.23-1.25-3.24-4.92z" fill="currentColor"/>
                <path d="M13.9 3.6c.74-.9 1.24-2.16 1.1-3.42-1.06.04-2.34.7-3.1 1.6-.68.78-1.27 2.02-1.11 3.22 1.18.09 2.38-.6 3.1-1.4z" fill="currentColor"/>
              </svg>
              <div className="text-left">
                <div className="text-[10px] leading-none opacity-50 tracking-wide">Download on the</div>
                <div className="text-[15px] font-semibold leading-tight mt-0.5 tracking-[-0.01em]">App Store</div>
              </div>
            </a>
            <a href="#" className="group inline-flex items-center gap-3.5 bg-[#111] dark:bg-white text-white dark:text-[#111] pl-4 pr-6 py-3.5 rounded-full border border-white/10 dark:border-black/10 shadow-[0_2px_12px_rgba(0,0,0,0.18)] hover:shadow-[0_4px_20px_rgba(0,0,0,0.28)] hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm transition-all duration-150">
              <svg width="20" height="22" viewBox="0 0 20 22" fill="none" aria-hidden className="shrink-0 opacity-90 group-hover:opacity-100 transition-opacity">
                <path d="M1.5 1.07A1 1 0 000 2v18a1 1 0 001.5.93l17-9a1 1 0 000-1.86l-17-9z" fill="currentColor"/>
              </svg>
              <div className="text-left">
                <div className="text-[10px] leading-none opacity-50 tracking-wide">Get it on</div>
                <div className="text-[15px] font-semibold leading-tight mt-0.5 tracking-[-0.01em]">Google Play</div>
              </div>
            </a>
          </div>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-4">Also available on the web — <Link href="/sign-up" className="underline hover:text-neutral-600 dark:hover:text-neutral-300">sign up free</Link></p>

          <div className="flex items-center justify-center gap-2.5 mt-8">
            <div className="flex -space-x-2">
              {["#e2e8f0","#dbeafe","#dcfce7","#fef9c3","#fce7f3"].map((bg,i) => (
                <div key={i} className="w-7 h-7 rounded-full border-2 border-white dark:border-neutral-900" style={{ background: bg }} />
              ))}
            </div>
            <p className="text-xs text-neutral-400 dark:text-neutral-500">Joined by <span className="text-[#1a1a1a] dark:text-white font-semibold">2,400+</span> freelancers & small businesses</p>
          </div>
        </div>
      </section>

      {/* ─── STATS ────────────────────────────────────────────────── */}
      <section className="py-16 px-5 border-y border-neutral-100 dark:border-neutral-800 bg-[#fafaf9] dark:bg-[#1d1d25]">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: "$2,800+", label: "avg. annual savings" },
            { value: "< 2s",   label: "to scan a receipt" },
            { value: "98%",    label: "OCR accuracy" },
            { value: "5 min",  label: "to get set up" },
          ].map(({ value, label }) => (
            <div key={label}>
              <p className="font-display text-4xl font-normal tracking-[-0.02em] mb-1">{value}</p>
              <p className="text-sm text-neutral-400 dark:text-neutral-500 tracking-[-0.01em]">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── DARK STATEMENT ───────────────────────────────────────── */}
      <section className="bg-[#0f0f0f] text-white py-24 px-5">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl font-normal tracking-[-0.02em] leading-[1.05] mb-8">
            Capture.<br />
            <span className="text-neutral-500">Organize.</span><br />
            <GradientWord>Deduct.</GradientWord>
          </h2>
          <p className="text-neutral-400 text-lg max-w-md mx-auto leading-relaxed mb-10">
            <BrandName /> is the only receipt tool built to make tax season something you actually look forward to.
          </p>
          <Link href="/sign-up" className="inline-flex items-center gap-2 bg-white text-[#0f0f0f] text-sm font-semibold px-6 py-3 rounded-full hover:bg-neutral-100 transition-colors">
            Start for free <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ─── FEATURE — AI SCANNING ────────────────────────────────── */}
      <section id="features" className="py-24 px-5 max-w-5xl mx-auto">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          <div>
            <p className="text-xs font-semibold tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mb-4">Scanning</p>
            <h2 className="font-display text-4xl font-normal tracking-[-0.02em] leading-tight mb-5">
              AI reads every receipt <em>in under two seconds</em>
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed mb-6">
              Snap a photo on your phone or upload a PDF. <BrandName /> extracts the merchant, amount, date, and category automatically — no manual entry.
            </p>
            <Link href="/sign-up" className="inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 decoration-neutral-300 dark:decoration-neutral-600 hover:decoration-[#1a1a1a] dark:hover:decoration-white transition-all">
              Try it free <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="bg-[#fafaf9] dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6">
            <div className="bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-700 rounded-2xl p-5 shadow-sm space-y-3.5">
              {[
                { label: "Merchant",  value: "Adobe Inc.",   done: true },
                { label: "Amount",   value: "$54.99",        done: true },
                { label: "Date",     value: "Mar 14, 2024",  done: true },
                { label: "Category", value: "Software",      done: true },
                { label: "Tax year", value: "2024",          done: true },
              ].map(({ label, value, done }) => (
                <div key={label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${done ? "bg-green-100 dark:bg-green-900/30" : "bg-neutral-100 dark:bg-neutral-800"}`}>
                      {done && <Check className="w-3 h-3 text-green-600" />}
                    </div>
                    <span className="text-sm text-neutral-400 dark:text-neutral-500">{label}</span>
                  </div>
                  <span className="text-sm font-semibold">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── FEATURE — INSIGHTS (flipped) ─────────────────────────── */}
      <section className="py-24 px-5 bg-[#fafaf9] dark:bg-[#1d1d25] border-y border-neutral-100 dark:border-neutral-800">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div className="order-2 md:order-1 bg-white dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-sm">
            <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-4">Deductible by category — 2024</p>
            <div className="space-y-4">
              {[
                { cat: "Software & tools", amount: "$1,240", pct: 82 },
                { cat: "Travel",           amount: "$890",   pct: 60 },
                { cat: "Meals & client",   amount: "$430",   pct: 38 },
                { cat: "Home office",      amount: "$320",   pct: 28 },
              ].map(({ cat, amount, pct }) => (
                <div key={cat}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-neutral-600 dark:text-neutral-300">{cat}</span>
                    <span className="font-semibold">{amount}</span>
                  </div>
                  <div className="h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div className="h-full bg-[#1a1a1a] dark:bg-white rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-800 flex justify-between items-center">
              <span className="text-sm text-neutral-400 dark:text-neutral-500">Total deductible</span>
              <span className="text-2xl font-semibold tracking-tight">$2,880</span>
            </div>
          </div>
          <div className="order-1 md:order-2">
            <p className="text-xs font-semibold tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mb-4">Insights</p>
            <h2 className="font-display text-4xl font-normal tracking-[-0.02em] leading-tight mb-5">
              See <em>exactly</em> what you can deduct this year
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed mb-6">
              Category breakdowns, monthly trends, and a running deduction total — always current, never a surprise at filing time.
            </p>
            <Link href="/sign-up" className="inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 decoration-neutral-300 dark:decoration-neutral-600 hover:decoration-[#1a1a1a] dark:hover:decoration-white transition-all">
              See your insights <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── FEATURE — EXPORT ─────────────────────────────────────── */}
      <section className="py-24 px-5 max-w-5xl mx-auto">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          <div>
            <p className="text-xs font-semibold tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mb-4">Export</p>
            <h2 className="font-display text-4xl font-normal tracking-[-0.02em] leading-tight mb-5">
              Your accountant wants a CSV. Send it <em>in one click.</em>
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed mb-6">
              Filter by tax year, category, or deductibility. Export as CSV for spreadsheets or PDF for records. Done in under ten seconds.
            </p>
            <Link href="/sign-up" className="inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 decoration-neutral-300 dark:decoration-neutral-600 hover:decoration-[#1a1a1a] dark:hover:decoration-white transition-all">
              Export your receipts <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="bg-[#fafaf9] dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6">
            <div className="space-y-3">
              {[
                { label: "CSV export", sub: "Filtered by year & category", active: true },
                { label: "PDF report", sub: "Formatted for your records",  active: false },
              ].map(({ label, sub, active }) => (
                <div key={label} className={`flex items-center justify-between p-4 rounded-2xl border ${active ? "bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 shadow-sm" : "border-neutral-100 dark:border-neutral-800"}`}>
                  <div>
                    <p className="text-sm font-semibold">{label}</p>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">{sub}</p>
                  </div>
                  <div className={`text-xs font-medium px-3 py-1.5 rounded-full ${active ? "bg-[#1a1a1a] dark:bg-white text-white dark:text-[#1a1a1a]" : "bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500"}`}>
                    {active ? "Download" : "Pro"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── BOLD STATEMENT ───────────────────────────────────────── */}
      <section className="py-24 px-5 border-y border-neutral-100 dark:border-neutral-800">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl font-normal tracking-[-0.02em] leading-[1.1]">
            For all the<br />
            <RotatingWord /><br />
            <em>who want to stop leaving money on the table.</em>
          </h2>
        </div>
      </section>

      {/* ─── TESTIMONIAL ──────────────────────────────────────────── */}
      <section className="py-24 px-5 bg-[#fafaf9] dark:bg-[#1d1d25] border-b border-neutral-100 dark:border-neutral-800">
        <div className="max-w-3xl mx-auto">
          <p className="text-xs font-semibold tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mb-12 text-center">Those who tracked, won.</p>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              { quote: "I found $1,400 in deductions I would have missed. The OCR is shockingly accurate.", name: "Sarah K.", title: "Freelance designer" },
              { quote: "Tax season used to take me a full weekend. Now it's an afternoon. PocketIt is the real deal.", name: "Marcus T.", title: "Independent consultant" },
            ].map(({ quote, name, title }) => (
              <div key={name} className="bg-white dark:bg-[#1e1e26] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-7 shadow-sm">
                <p className="text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300 mb-6">&ldquo;{quote}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-neutral-200 dark:bg-neutral-700" />
                  <div>
                    <p className="text-sm font-semibold">{name}</p>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">{title}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── COMPARISON ───────────────────────────────────────────── */}
      <section className="py-24 px-5 max-w-2xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-xs font-semibold tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mb-3">Comparison</p>
          <h2 className="font-display text-4xl font-normal tracking-[-0.02em]"><BrandName /> vs. spreadsheets</h2>
        </div>
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-3xl overflow-hidden">
          <div className="grid grid-cols-3 px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 bg-[#fafaf9] dark:bg-[#1e1e26]">
            <span />
            <span className="text-sm text-center"><BrandName /></span>
            <span className="text-sm text-neutral-400 dark:text-neutral-500 text-center">Manual</span>
          </div>
          {["AI OCR scanning","Auto-categorize","Deduction tracking","CSV + PDF export","Mobile app","Instant search"].map((f) => (
            <div key={f} className="grid grid-cols-3 px-6 py-3.5 border-b border-neutral-50 dark:border-neutral-900 last:border-0 items-center">
              <span className="text-sm text-neutral-600 dark:text-neutral-300">{f}</span>
              <div className="flex justify-center"><Check className="w-4 h-4 text-green-600" /></div>
              <div className="flex justify-center"><X className="w-4 h-4 text-neutral-200 dark:text-neutral-700" /></div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── PRICING ──────────────────────────────────────────────── */}
      <section id="pricing" className="py-24 px-5 bg-[#fafaf9] dark:bg-[#1d1d25] border-y border-neutral-100 dark:border-neutral-800">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold tracking-widest text-neutral-400 dark:text-neutral-500 uppercase mb-3">Pricing</p>
            <h2 className="font-display text-4xl sm:text-5xl font-normal tracking-[-0.02em] mb-2">Simple pricing</h2>
            <p className="text-neutral-500 dark:text-neutral-400">Start free. No credit card required.</p>
          </div>
          <HomePricingCards />
        </div>
      </section>

      {/* ─── DARK CTA ─────────────────────────────────────────────── */}
      <section className="bg-[#0f0f0f] text-white py-28 px-5">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-display text-4xl sm:text-5xl font-normal tracking-[-0.02em] leading-tight mb-4">
            No setup required.<br /><em>Sign up to get in.</em>
          </h2>
          <p className="text-neutral-500 text-base mb-10 leading-relaxed">
            Join thousands of freelancers who use <BrandName /> to stop losing receipts and start keeping more of what they earn.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/sign-up" className="inline-flex items-center gap-2 bg-white text-[#0f0f0f] text-sm font-semibold px-7 py-3.5 rounded-full hover:bg-neutral-100 transition-colors">
              Start for free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/sign-in" className="text-sm text-neutral-500 hover:text-white transition-colors">
              Already have an account →
            </Link>
          </div>
        </div>
      </section>

    </div>
  )
}
