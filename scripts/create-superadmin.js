const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

// Load .env without external dotenv dependency
const envPath = path.join(__dirname, "../.env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("MONGODB_URI not found in .env");
  process.exit(1);
}

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["superadmin", "admin", "customer"], default: "customer" },
  isVerified: { type: Boolean, default: true },
  isBanned: { type: Boolean, default: false },
});

const User = mongoose.models.User || mongoose.model("User", userSchema);

async function createSuperAdmin() {
  const [, , emailArg, passwordArg, nameArg] = process.argv;

  if (!emailArg || !passwordArg) {
    console.error("Usage: node scripts/create-superadmin.js <email> <password> [name]");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    const email = emailArg.trim().toLowerCase();
    const name = (nameArg || "Super Admin").trim();
    const hashedPassword = await bcrypt.hash(passwordArg, 10);

    const user = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name,
          email,
          password: hashedPassword,
          role: "superadmin",
          isVerified: true,
          isBanned: false,
        },
      },
      { new: true, upsert: true }
    );

    console.log(`Super Admin ready: ${user.email} (role: ${user.role})`);
  } catch (error) {
    console.error("Failed to create superadmin:", error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
}

createSuperAdmin();
