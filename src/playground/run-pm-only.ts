import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { runProductManagerAgent } from "../agents/productManager/agent";
import { getOpenTickets } from "../tools/database.tool";

async function main() {
  const rl = readline.createInterface({ input, output });

  console.log("Product Manager Agent — Process tickets from the database\n");
  console.log("Options:");
  console.log("  1. Process all open tickets");
  console.log("  2. Process a specific ticket by ID");
  console.log("  3. View all open tickets");
  console.log("  Type 'exit' or 'quit' to stop\n");

  while (true) {
    const choice = await rl.question("Choose option (1/2/3): ");
    const trimmed = choice.trim().toLowerCase();

    if (trimmed === "exit" || trimmed === "quit") {
      break;
    }

    try {
      if (trimmed === "1") {
        // Process all open tickets
        console.log("\n📋 Fetching all open tickets...");
        const result = await runProductManagerAgent({ processAllOpen: true });

        if (Array.isArray(result)) {
          console.log(`\n✅ Processed ${result.length} ticket(s):\n`);
          result.forEach((decision, idx) => {
            console.log(`--- Ticket ${idx + 1} ---`);
            console.log(JSON.stringify(decision, null, 2));
            console.log();
          });
        }
      } else if (trimmed === "2") {
        // Process specific ticket
        const ticketId = await rl.question("Enter ticket ID: ");

        if (!ticketId.trim()) {
          console.log("❌ Invalid ticket ID\n");
          continue;
        }

        console.log(`\n📋 Processing ticket ${ticketId}...`);
        const result = await runProductManagerAgent({ ticketId: ticketId.trim() });

        console.log("\n✅ Decision made:\n");
        console.log(JSON.stringify(result, null, 2));
        console.log();
      } else if (trimmed === "3") {
        // View all open tickets
        console.log("\n📋 Fetching open tickets...");
        const tickets = await getOpenTickets();

        if (tickets.length === 0) {
          console.log("No open tickets found.\n");
        } else {
          console.log(`\nFound ${tickets.length} open ticket(s):\n`);
          tickets.forEach((ticket) => {
            console.log(`--- Ticket ID: ${ticket.id} ---`);
            console.log(`Summary: ${ticket.summary}`);
            console.log(`Type: ${ticket.type}`);
            console.log(`Suspected Area: ${ticket.suspected_area}`);
            console.log(`Confidence: ${(ticket.confidence * 100).toFixed(0)}%`);
            console.log(`Status: ${ticket.status}`);
            console.log();
          });
        }
      } else {
        console.log("❌ Invalid option. Please choose 1, 2, or 3.\n");
      }
    } catch (err) {
      console.error("\n❌ Error:", err instanceof Error ? err.message : err);
      console.log();
    }
  }

  rl.close();
  console.log("Bye.");
}

main();
