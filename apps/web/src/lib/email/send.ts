import { Resend } from "resend"

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM_EMAIL ?? "noreply@pocketit.app"

export async function sendEmail(params: {
  to: string
  subject: string
  react: React.ReactElement
}) {
  return resend.emails.send({
    from: FROM,
    to: params.to,
    subject: params.subject,
    react: params.react,
  })
}
