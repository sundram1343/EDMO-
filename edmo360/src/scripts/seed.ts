import { connectDB } from "../lib/db";
import { seedSampleData } from "../lib/seed";

async function main() {
  console.log("Connecting to MongoDB...");
  await connectDB();
  console.log("Seeding Connected University demo users and sample campaigns...");
  const result = await seedSampleData();
  console.log(
    `Done! Demo users verified. New sample campaigns created: ${result.createdCampaigns}.`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
