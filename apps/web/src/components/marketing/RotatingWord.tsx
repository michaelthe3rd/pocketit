"use client"
import { useState, useEffect } from "react"

const WORDS = ["freelancers", "students", "employees", "small business owners"]

export function RotatingWord() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setIndex(i => (i + 1) % WORDS.length), 1800)
    return () => clearInterval(id)
  }, [])

  return (
    <>
      <style>{`
        @keyframes word-rise {
          from { transform: translateY(0.3em); opacity: 0; }
          to   { transform: translateY(0);     opacity: 1; }
        }
        .rotating-word {
          display: inline-block;
          animation: word-rise 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          background: linear-gradient(135deg, var(--accent-from), var(--accent-to));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          font-style: italic;
          padding: 0 0.08em 0.05em 0;
        }
      `}</style>
      <span key={index} className="rotating-word">{WORDS[index]}</span>
    </>
  )
}
