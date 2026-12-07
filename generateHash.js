// import bcrypt from "bcryptjs";
// import readline from "node:readline/promises";
// import { stdin as input, stdout as output } from "node:process";

// const rl = readline.createInterface({ input, output });

// try {
//   const password = await rl.question("Enter your new admin password: ");

//   if (!password.trim()) {
//     throw new Error("Password cannot be empty");
//   }

//   const hash = await bcrypt.hash(password, 12);

//   console.log("\nYour bcrypt password hash:\n");
//   console.log(hash);
//   console.log("\nCopy this hash into your backend .env file.");
// } catch (error) {
//   console.error("Hash generation failed:", error.message);
// } finally {
//   rl.close();
// }

import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const rl = readline.createInterface({ input, output });

try {
  const password = await rl.question("Enter the admin password to hash: ");

  if (!password.trim()) {
    throw new Error("Password cannot be empty");
  }

  const hash = await bcrypt.hash(password, 12);
  console.log("Add this bcrypt hash to ADMIN_PASSWORD_HASH in .env:");
  console.log(hash);
} catch (error) {
  console.error("Hash generation failed:", error.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
