import { DynamicNav } from "./DynamicNav"

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#fafaf9] dark:bg-[#1a1a22]">
      <DynamicNav />
      <main className="pt-20">{children}</main>
    </div>
  )
}
