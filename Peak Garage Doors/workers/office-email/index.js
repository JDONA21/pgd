// Forwards every email sent to office@peakgaragedoorsco.com to the whole team.
//
// Cloudflare Email Routing receives the email and hands it to this Worker
// (Email Routing > Routing rules: office@ > Send to a Worker > peak-office-email).
// A normal routing rule can forward to only ONE address; a Worker can forward to many.
//
// Every address here must first be verified in Email Routing > Destination addresses
// (each person clicks the link Cloudflare emails them). Unverified addresses are skipped.

const TEAM = [
  "acejaral@gmail.com",
  "peakgaragedoorsjoseph@gmail.com",
  "peakgaragedoors@outlook.com",
  "peakgaragedoorsjr@gmail.com",
  "garciacardonaryan@gmail.com",
];

export default {
  async email(message) {
    // Forward to everyone at once. allSettled: one bad address doesn't stop the others.
    const results = await Promise.allSettled(TEAM.map((to) => message.forward(to)));

    results.forEach((result, i) => {
      if (result.status === "rejected") {
        console.error(`Could not forward to ${TEAM[i]}:`, result.reason);
      }
    });

    // If nobody got it, bounce it, so the sender knows it didn't arrive
    if (results.every((result) => result.status === "rejected")) {
      message.setReject("This message could not be delivered. Please call 719-377-0734.");
    }
  },
};
