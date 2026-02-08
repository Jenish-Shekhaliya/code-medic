import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { runSupportAgent } from "../agents/support/agent";
import { insertTicket } from "../tools/database.tool";

async function main() {
  const rl = readline.createInterface({ input, output });

  console.log("Support agent — type your message (or 'exit' / 'quit' to stop)\n");

  while (true) {
    const userMessage = await rl.question("You: ");

    const trimmed = userMessage.trim().toLowerCase();
    if (!trimmed || trimmed === "exit" || trimmed === "quit") {
      break;
    }

    try {
      const result = await runSupportAgent(userMessage, {
        sessionId: "playground",
      });
      console.log("\nAgent:", JSON.stringify(result, null, 2));

      if ("summary" in result && "type" in result) {
        const { id } = await insertTicket(result);
        console.log("Inserted ticket id:", id);
      }
    } catch (err) {
      console.error("\nError:", err instanceof Error ? err.message : err);
    }
    console.log("");
  }

  rl.close();
  console.log("Bye.");
}

main();
