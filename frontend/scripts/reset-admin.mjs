import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const [email, newPassword] = process.argv.slice(2);

if (!email || !newPassword) {
  console.error(
    "Usage: node --env-file=.env.local scripts/reset-admin.mjs <email> <new-password>"
  );
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("Error: MONGODB_URI is missing in .env.local");
  process.exit(1);
}

async function run() {
  await mongoose.connect(uri);
  console.log("Connected database:", mongoose.connection.name);

  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(newPassword, 12);

  await mongoose.connection.db.collection("users").updateOne(
    { email: normalizedEmail },
    {
      $set: {
        name: "Fay Admin",
        email: normalizedEmail,
        passwordHash,
        role: "admin",
        status: "active",
        updatedAt: new Date(),
      },
      $setOnInsert: {
        instituteId: null,
        batchId: null,
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );

  const saved = await mongoose.connection.db
    .collection("users")
    .findOne({ email: normalizedEmail });

  console.log("Saved admin document:", {
    id: saved._id,
    email: saved.email,
    role: saved.role,
    status: saved.status,
    hasPasswordHash: Boolean(saved.passwordHash),
  });

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});