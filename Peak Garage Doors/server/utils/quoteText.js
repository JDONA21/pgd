// The text message (SMS) for a quote. The admin page opens the team member's own
// Messages app with this already typed, so the text comes from their real number
// and the customer's replies go straight to them. Nothing is sent by the server.
//
// Kept short on purpose: the link opens the customer's quote page, where they see
// every line, approve it, and pay the deposit or the full amount (with financing).
import { business } from "../../src/data/business.js";
import { formatMoney } from "../../src/utils/money.js";
import { financing } from "../../src/data/financing.js";

/** The message text. `quoteUrl` is the customer's quote page (/pay/<token>). */
export function renderQuoteText(quote, quoteUrl) {
  const firstName = String(quote.customer_name || "").trim().split(/\s+/)[0];
  const lines = [
    `Hi${firstName ? ` ${firstName}` : ""}, here's your quote #${quote.id} from ${business.name}: ${formatMoney(quote.total_cents)} total.`,
    "",
    `Review and approve it here: ${quoteUrl}`,
  ];
  if (quote.deposit_cents > 0) {
    lines.push("", `A ${quote.deposit_percent}% deposit (${formatMoney(quote.deposit_cents)}) is due upon approval.`);
  }
  if (financing.available) {
    // Same wording rule as financing.js: no rates or monthly amounts
    lines.push(`Financing available through ${financing.providers.join(", ")} (subject to approval).`);
  }
  lines.push("", "Questions? Just reply to this text.");
  return lines.join("\n");
}
