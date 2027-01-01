import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, GlucoseSlot } from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not defined in environment variables");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

function utcDate(dateString: string): Date {
  return new Date(`${dateString}T00:00:00.000Z`);
}

function todayInKolkata(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  if (!year || !month || !day)
    throw new Error("Could not resolve today's date");
  return `${year}-${month}-${day}`;
}

function monthOf(dateString: string): string {
  return dateString.slice(0, 7);
}

function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function day(month: string, d: number): string {
  return `${month}-${String(d).padStart(2, "0")}`;
}

async function main() {
  const demoEmail = "demo@sweety.app";
  const demoPassword = "DemoPass123";
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: { name: "Demo Patient", passwordHash },
    create: {
      name: "Demo Patient",
      email: demoEmail,
      passwordHash,
    },
    select: { id: true, email: true, name: true },
  });

  // Keep seed idempotent: remove old demo readings, then insert sample data.
  await prisma.glucoseReading.deleteMany({ where: { userId: user.id } });

  const today = todayInKolkata();
  const thisMonth = monthOf(today);
  const prevMonth = previousMonth(thisMonth);

  const readings: Array<{
    date: string;
    slot: GlucoseSlot;
    value: number;
  }> = [
    // Previous month (for Monthly report)
    { date: day(prevMonth, 5), slot: GlucoseSlot.MORNING_FASTING, value: 98 },
    { date: day(prevMonth, 5), slot: GlucoseSlot.AFTER_BREAKFAST, value: 142 },
    { date: day(prevMonth, 12), slot: GlucoseSlot.AFTER_LUNCH, value: 156 },
    { date: day(prevMonth, 12), slot: GlucoseSlot.AFTER_DINNER, value: 133 },
    { date: day(prevMonth, 20), slot: GlucoseSlot.MORNING_FASTING, value: 104 },

    // Current month (for Month-to-date report)
    { date: day(thisMonth, 2), slot: GlucoseSlot.MORNING_FASTING, value: 110 },
    { date: day(thisMonth, 2), slot: GlucoseSlot.AFTER_BREAKFAST, value: 165 },
    { date: day(thisMonth, 6), slot: GlucoseSlot.AFTER_LUNCH, value: 148 },
    { date: day(thisMonth, 6), slot: GlucoseSlot.AFTER_DINNER, value: 129 },
  ];

  // Add today's readings if today is valid and not already represented (it won't be).
  // Use safe values across slots.
  readings.push(
    { date: today, slot: GlucoseSlot.MORNING_FASTING, value: 96 },
    { date: today, slot: GlucoseSlot.AFTER_BREAKFAST, value: 138 },
    { date: today, slot: GlucoseSlot.AFTER_LUNCH, value: 152 },
  );

  await prisma.glucoseReading.createMany({
    data: readings.map((r) => ({
      userId: user.id,
      date: utcDate(r.date),
      slot: r.slot,
      value: r.value,
    })),
  });

  console.log("Seed completed.");
  console.log(`Demo user: ${user.email}`);
  console.log(`Password:  ${demoPassword}`);
  console.log(`Readings created: ${readings.length}`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
