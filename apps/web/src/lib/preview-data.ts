// Sample preview data — shown when the user has no real data yet.
// Remove this file (and all references) once users have real data.

export const PREVIEW_RECEIPTS = [
  { id: "p1",  merchant: "Whole Foods Market",   amount: 84.37,  currency: "CAD", date: new Date("2026-03-15"), category: { name: "Groceries" }, isDeductible: false },
  { id: "p2",  merchant: "Shell Gas Station",     amount: 62.10,  currency: "CAD", date: new Date("2026-03-12"), category: { name: "Transport" }, isDeductible: true  },
  { id: "p3",  merchant: "Adobe Creative Cloud",  amount: 54.99,  currency: "CAD", date: new Date("2026-03-10"), category: { name: "Software" },  isDeductible: true  },
  { id: "p4",  merchant: "Tim Hortons",           amount: 8.45,   currency: "CAD", date: new Date("2026-03-08"), category: { name: "Meals" },     isDeductible: false },
  { id: "p5",  merchant: "Canada Post",           amount: 19.20,  currency: "CAD", date: new Date("2026-03-05"), category: { name: "Shipping" },  isDeductible: true  },
  { id: "p6",  merchant: "Staples",               amount: 47.85,  currency: "CAD", date: new Date("2026-03-01"), category: { name: "Office" },    isDeductible: true  },
  { id: "p7",  merchant: "Uber",                  amount: 22.30,  currency: "CAD", date: new Date("2026-02-28"), category: { name: "Transport" }, isDeductible: true  },
  { id: "p8",  merchant: "Costco",                amount: 134.60, currency: "CAD", date: new Date("2026-02-22"), category: { name: "Groceries" }, isDeductible: false },
  { id: "p9",  merchant: "Dropbox",               amount: 13.99,  currency: "CAD", date: new Date("2026-02-15"), category: { name: "Software" },  isDeductible: true  },
  { id: "p10", merchant: "FedEx",                 amount: 31.40,  currency: "CAD", date: new Date("2026-02-10"), category: { name: "Shipping" },  isDeductible: true  },
  { id: "p11", merchant: "Harvey's",              amount: 14.75,  currency: "CAD", date: new Date("2026-02-05"), category: { name: "Meals" },     isDeductible: false },
  { id: "p12", merchant: "Rogers",                amount: 85.00,  currency: "CAD", date: new Date("2026-01-31"), category: { name: "Utilities" }, isDeductible: true  },
]

export const PREVIEW_CATEGORIES = [
  { id: "c1", name: "Groceries", color: "#f59e0b", isTaxDeductible: false },
  { id: "c2", name: "Transport", color: "#3b82f6", isTaxDeductible: true  },
  { id: "c3", name: "Software",  color: "#8b5cf6", isTaxDeductible: true  },
  { id: "c4", name: "Meals",     color: "#ef4444", isTaxDeductible: false },
  { id: "c5", name: "Shipping",  color: "#10b981", isTaxDeductible: true  },
  { id: "c6", name: "Office",    color: "#6366f1", isTaxDeductible: true  },
  { id: "c7", name: "Utilities", color: "#64748b", isTaxDeductible: true  },
]

export const PREVIEW_MONTHLY = [
  { month: "Jan", total: 85.00,  deductible: 85.00  },
  { month: "Feb", total: 278.04, deductible: 130.69 },
  { month: "Mar", total: 229.11, deductible: 136.29 },
  { month: "Apr", total: 0,      deductible: 0      },
  { month: "May", total: 0,      deductible: 0      },
  { month: "Jun", total: 0,      deductible: 0      },
  { month: "Jul", total: 0,      deductible: 0      },
  { month: "Aug", total: 0,      deductible: 0      },
  { month: "Sep", total: 0,      deductible: 0      },
  { month: "Oct", total: 0,      deductible: 0      },
  { month: "Nov", total: 0,      deductible: 0      },
  { month: "Dec", total: 0,      deductible: 0      },
]

export const PREVIEW_TAX_SUMMARY = {
  totalSpend: 592.15,
  totalDeductible: 351.98,
  receiptCount: 12,
  deductibleCount: 8,
  byCategory: [
    { name: "Software",  total: 68.98,  count: 2 },
    { name: "Transport", total: 84.40,  count: 2 },
    { name: "Shipping",  total: 50.60,  count: 2 },
    { name: "Office",    total: 47.85,  count: 1 },
    { name: "Utilities", total: 85.00,  count: 1 },
    { name: "Groceries", total: 219.00, count: 2 },
    { name: "Meals",     total: 23.20,  count: 2 },
  ],
}
