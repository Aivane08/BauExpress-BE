
import "dotenv/config";
import bcrypt from "bcrypt";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { prisma } from "../config/database.js";

async function ask(question: string): Promise<string> {
  const rl = createInterface({ input: stdin, output: stdout });

  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

// Read the password without displaying its characters.
function askHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || !stdin.setRawMode) {
      reject(new Error("Please run this script in a regular terminal."));
      return;
    }

    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let password = "";

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
    };

    const onData = (key: string) => {
      if (key === "\u0003") {
        cleanup();
        reject(new Error("Operation cancelled."));
        return;
      }

      if (key === "\r" || key === "\n") {
        cleanup();
        resolve(password);
        return;
      }

      if (key === "\u007f" || key === "\b") {
        password = password.slice(0, -1);
        return;
      }

      if (key >= " ") {
        password += key;
      }
    };

    stdin.on("data", onData);
  });
}

async function main() {
  try {
    console.log("\n=== BAUExpress Staff Account Setup ===\n");

    const firstName = await ask("First name: ");
    const lastName = await ask("Last name: ");
    const email = (await ask("Staff email: ")).toLowerCase();

    if (!firstName || !lastName || !email) {
      throw new Error("All fields are required.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please enter a valid email address.");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error(
        "An account with this email already exists. No account was created."
      );
    }

    const password = await askHidden("Password (hidden): ");

    if (password.length < 8) {
      throw new Error("Password must contain at least 8 characters.");
    }

    const confirmPassword = await askHidden("Confirm password (hidden): ");

    if (password !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const staff = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email,
        passwordHash,
        role: "STAFF",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
      },
    });

    console.log("\nStaff account created successfully!");
    console.log(staff);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("\nStaff account creation failed:");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
