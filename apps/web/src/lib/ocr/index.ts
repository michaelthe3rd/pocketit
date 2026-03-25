import type { OcrProvider } from "./types"

export function getOcrProvider(): OcrProvider {
  const provider = process.env.OCR_PROVIDER ?? "claude-vision"

  switch (provider) {
    case "claude-vision": {
      const { ClaudeVisionProvider } = require("./providers/claude-vision")
      return new ClaudeVisionProvider()
    }
    case "mindee": {
      const { MindeeProvider } = require("./providers/mindee")
      return new MindeeProvider(process.env.MINDEE_API_KEY!)
    }
    case "google-vision": {
      const { GoogleVisionProvider } = require("./providers/google-vision")
      return new GoogleVisionProvider()
    }
    case "aws-textract": {
      const { AwsTextractProvider } = require("./providers/aws-textract")
      return new AwsTextractProvider()
    }
    case "openai-vision": {
      const { OpenAIVisionProvider } = require("./providers/openai-vision")
      return new OpenAIVisionProvider()
    }
    default:
      throw new Error(`Unknown OCR provider: ${provider}`)
  }
}

export type { OcrProvider, OcrResult } from "./types"
