import { SignUp } from "@clerk/nextjs"
import { MarketingNav } from "@/components/layout/MarketingNav"

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf9]">
      <MarketingNav />
      <div className="flex-1 flex items-center justify-center p-5 pt-24">
        <SignUp />
      </div>
    </div>
  )
}
