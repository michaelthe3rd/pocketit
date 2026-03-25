export const Font = {
  display:  "Gambarino",
  regular:  "SupremeLL-Regular",
  medium:   "SupremeLL-Medium",
  bold:     "SupremeLL-Bold",
  boldItalic: "SupremeLL-BoldItalic",
} as const

export const Type = {
  // Large screen titles
  pageTitle: {
    fontFamily: Font.bold,
    fontSize: 32,
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  // Section headings
  heading: {
    fontFamily: Font.bold,
    fontSize: 19,
    letterSpacing: -0.2,
    lineHeight: 24,
  },
  // Card/row labels
  label: {
    fontFamily: Font.medium,
    fontSize: 15,
    letterSpacing: -0.1,
    lineHeight: 20,
  },
  // Body text
  body: {
    fontFamily: Font.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  // Meta / captions
  meta: {
    fontFamily: Font.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  // Overline / section labels (uppercase)
  overline: {
    fontFamily: Font.medium,
    fontSize: 11,
    letterSpacing: 0.8,
    lineHeight: 14,
    textTransform: "uppercase" as const,
  },
  // Buttons
  button: {
    fontFamily: Font.medium,
    fontSize: 15,
    letterSpacing: -0.1,
  },
  buttonSm: {
    fontFamily: Font.medium,
    fontSize: 13,
    letterSpacing: -0.1,
  },
}
