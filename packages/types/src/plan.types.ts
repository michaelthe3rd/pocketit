export enum Plan {
  FREE = "FREE",
  PLUS = "PLUS",
  PRO = "PRO",
  BUSINESS = "BUSINESS",
}

export interface PlanLimits {
  scanLimit: number
  // Plus+
  canUseCustomCategories: boolean
  canSearch: boolean
  canEditReceipts: boolean
  canTagDeductible: boolean
  canViewBasicInsights: boolean
  canExportPdfLimited: boolean
  // Pro+
  canExportCsv: boolean
  canExportPdf: boolean
  canViewInsights: boolean
  canUseAiAssistant: boolean
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  [Plan.FREE]: {
    scanLimit: 5,
    canUseCustomCategories: false,
    canSearch: false,
    canEditReceipts: false,
    canTagDeductible: false,
    canViewBasicInsights: false,
    canExportPdfLimited: false,
    canExportCsv: false,
    canExportPdf: false,
    canViewInsights: false,
    canUseAiAssistant: false,
  },
  [Plan.PLUS]: {
    scanLimit: 30,
    canUseCustomCategories: true,
    canSearch: true,
    canEditReceipts: true,
    canTagDeductible: true,
    canViewBasicInsights: true,
    canExportPdfLimited: true,
    canExportCsv: false,
    canExportPdf: false,
    canViewInsights: false,
    canUseAiAssistant: false,
  },
  [Plan.PRO]: {
    scanLimit: Infinity,
    canUseCustomCategories: true,
    canSearch: true,
    canEditReceipts: true,
    canTagDeductible: true,
    canViewBasicInsights: true,
    canExportPdfLimited: false,
    canExportCsv: true,
    canExportPdf: true,
    canViewInsights: true,
    canUseAiAssistant: true,
  },
  [Plan.BUSINESS]: {
    scanLimit: Infinity,
    canUseCustomCategories: true,
    canSearch: true,
    canEditReceipts: true,
    canTagDeductible: true,
    canViewBasicInsights: true,
    canExportPdfLimited: false,
    canExportCsv: true,
    canExportPdf: true,
    canViewInsights: true,
    canUseAiAssistant: true,
  },
}

export interface UserPlanContext {
  plan: Plan
  limits: PlanLimits
  scanCreditsRemaining: number
  subscriptionStatus?: string
}
