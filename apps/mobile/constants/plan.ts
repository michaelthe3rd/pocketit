import { createContext, useContext } from "react"

interface PlanState {
  isPro: boolean
  isPlus: boolean
  planLabel: string
  credits: number
  refetch: () => Promise<void>
}

export const PlanContext = createContext<PlanState>({ isPro: false, isPlus: false, planLabel: "Free", credits: 0, refetch: async () => {} })
export const usePlan = () => useContext(PlanContext)
