/**
 * Upgrades all users (or a specific email) to PRO plan.
 * Usage: npx tsx scripts/make-pro.ts
 *        npx tsx scripts/make-pro.ts you@email.com
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  const emailFilter = process.argv[2]

  const users = await prisma.user.findMany({
    where: emailFilter ? { email: emailFilter } : undefined,
    include: { subscription: true },
  })

  if (users.length === 0) {
    console.log("No users found.")
    return
  }

  for (const user of users) {
    await prisma.subscription.update({
      where: { userId: user.id },
      data: {
        plan: "PRO",
        status: "ACTIVE",
        stripePriceId: "admin_grant",
      },
    })
    console.log(`✓ Upgraded ${user.email} → PRO`)
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
