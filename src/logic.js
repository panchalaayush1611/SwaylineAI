export const areas = [
  "Sales",
  "Marketing",
  "Operations",
  "People",
  "Finance",
  "Legal",
  "Customer success",
  "Commerce",
  "ERP",
];
export const workflows = [
  "Qualify a lead and draft a follow-up",
  "Compare campaign cost per conversion",
  "Assign a request or plan a meeting",
  "Prepare an interview invitation",
  "Reconcile invoices and draft reminders",
  "Flag contract clauses for review",
  "Triage an issue and draft a reply",
  "Calculate replenishment needs",
  "Compare system and ledger balances",
];
export const toolkits = [
  "Gmail",
  "Slack",
  "Google Calendar",
  "HubSpot",
  "Outlook",
  "Instagram",
  "Mailchimp",
  "Meta Ads",
  "Facebook",
  "Cal.com",
  "Twilio",
  "SendGrid",
  "WordPress",
  "Reddit",
  "Google Search Console",
  "Instantly",
  "Smartlead",
  "Drip",
];
export const fields = [
  ["Budget", "Timeline"],
  ["Spend", "Conversions"],
  ["Owner", "Location"],
  ["Role", "Location"],
  ["Total", "Paid", "Currency", "Invoice ID"],
  ["Clause", "Proposed wording"],
  ["Priority", "Owner"],
  ["Stock", "Target stock", "Cost", "Margin %"],
  ["System balance", "Ledger balance"],
];
export function analyze(r, day) {
  const v = r.values || {},
    n = (k) =>
      v[k] !== "" && v[k] != null && Number.isFinite(Number(v[k]))
        ? Number(v[k])
        : null;
  const intro = "Hi " + (r.contact || "there") + ",\n\n",
    context = r.notes || r.title;
  const late = !!r.due && r.due < day;
  let flag = late ? "Past due" : "Review",
    draft = "",
    reason = "";
  switch (r.area) {
    case "Sales": {
      const missing = fields[0].filter((k) => !v[k]);
      reason = missing.length
        ? "Clarify " + missing.join(" and ")
        : "Budget and timing recorded. Verify fit.";
      draft =
        intro +
        "Thanks for your interest in " +
        r.title +
        ". " +
        (missing.length
          ? "Could you share your " + missing.join(" and ").toLowerCase() + "?"
          : "Would a short call work to review the scope and timing?");
      if (r.stage === "Contacted")
        draft =
          intro +
          "Is a review of " +
          r.title +
          " worth scheduling this week? If the timing is off, I can close the loop here.";
      if (r.stage === "Discovery")
        draft =
          intro +
          "Thanks for the conversation. Which outcome should the proposal prioritize for " +
          r.title +
          "?";
      if (r.stage === "Proposal")
        draft =
          intro +
          "Did the proposal for " +
          r.title +
          " cover your main concern? I can clarify the scope or timing.";
      if (r.stage === "Won")
        draft =
          intro +
          "How is the first phase of " +
          r.title +
          " going? What should we change before the next delivery?";
      if (["Lost", "Opted out"].includes(r.stage)) draft = "";
      break;
    }
    case "Marketing": {
      const a = n("Spend"),
        b = n("Conversions");
      reason =
        a === null || b === null || a < 0 || b < 0
          ? "Check spend and conversions"
          : b === 0
            ? "No conversions recorded"
            : (a / b).toFixed(2) + " per conversion";
      draft =
        "A · Explore " +
        r.title +
        " today.\nB · What would change for you with " +
        r.title +
        "?\n\nCompare equal audiences and review cost per conversion before changing spend.";
      break;
    }
    case "Operations":
      reason = v.Owner ? "Assigned to " + v.Owner : "Owner needed";
      draft =
        r.title +
        " · " +
        (r.due || "Set a deadline") +
        (r.notes ? "\n" + r.notes : "");
      break;
    case "People":
      reason = "Interview planning · " + (v.Role || "Check role");
      draft =
        intro +
        "Could we arrange a conversation about " +
        (v.Role || r.title) +
        (r.due ? " on " + r.due : " this week") +
        "? Please confirm a convenient time and time zone.";
      break;
    case "Finance": {
      const a = n("Total"),
        b = n("Paid");
      if (a === null || b === null || a < 0 || b < 0) {
        flag = "Check inputs";
        reason = "Enter a nonnegative total and amount paid";
        break;
      }
      const cents = Math.round(a * 100) - Math.round(b * 100),
        sum = (v.Currency || "") + " " + (Math.abs(cents) / 100).toFixed(2);
      reason =
        cents < 0
          ? "Overpayment " + sum
          : cents === 0
            ? "Settled"
            : "Open balance " + sum;
      flag =
        cents < 0
          ? "Check credit"
          : !cents
            ? "Matched"
            : late
              ? "Overdue"
              : "Open";
      if (cents > 0 && !/disput|hold|contest/i.test(context))
        draft =
          intro +
          "Could you confirm the payment status for " +
          (v["Invoice ID"] || r.title) +
          "? Our records show " +
          sum.trim() +
          " outstanding" +
          (r.due ? ", due " + r.due : "") +
          ". Please let us know if our records need updating.";
      else if (cents > 0) flag = "On hold";
      break;
    }
    case "Legal": {
      const hits = (context + " " + (v.Clause || "")).match(
        /indemni\w*|auto.renew\w*|unlimited|exclusiv\w*|terminat\w*|liability|perpetual/gi,
      );
      reason = hits
        ? "Review " + [...new Set(hits)].join(", ")
        : "Manual clause review required";
      draft =
        "Original\n" +
        (v.Clause || context) +
        "\n\nProposed\n" +
        (v["Proposed wording"] || "Awaiting reviewer wording");
      break;
    }
    case "Customer success":
      if (
        /refund|cancel|urgent|outage/i.test(context) ||
        v.Priority?.toLowerCase() === "high"
      )
        flag = "Escalate";
      reason =
        (v.Owner || "Unassigned") + " · " + (v.Priority || "Verify priority");
      draft =
        intro +
        "Thanks for flagging " +
        r.title +
        ". We are reviewing this" +
        (r.due ? " and will follow up by " + r.due : "") +
        ". Could you confirm when the issue first occurred?";
      break;
    case "Commerce": {
      const a = n("Stock"),
        b = n("Target stock"),
        m = n("Margin %"),
        c = n("Cost");
      reason =
        a === null || b === null || a < 0 || b < 0
          ? "Check inventory"
          : "Reorder " + Math.max(0, Math.ceil(b - a)) + " units";
      draft =
        reason +
        (m !== null && m >= 0 && m < 100 && c !== null && c >= 0
          ? "\nTarget price " + (c / (1 - m / 100)).toFixed(2)
          : "");
      break;
    }
    case "ERP": {
      const a = n("System balance"),
        b = n("Ledger balance");
      reason =
        a === null || b === null
          ? "Both balances required"
          : "Variance " +
            ((Math.round(a * 100) - Math.round(b * 100)) / 100).toFixed(2);
      flag = reason === "Variance 0.00" ? "Matched" : "Investigate";
      draft = reason + " · " + context;
      break;
    }
  }
  return { flag, reason, draft };
}
export function brief(records, day) {
  const open = records.filter((x) => x.status === "Open"),
    due = open.filter((x) => x.due && x.due <= day);
  const group = Object.fromEntries(
    areas.map((a) => [a, open.filter((x) => x.area === a).length]),
  );
  return {
    open: open.length,
    due: due.length,
    closed: records.length - open.length,
    group,
    exceptions: open
      .filter((r) =>
        [
          "Escalate",
          "Overdue",
          "Investigate",
          "Check credit",
          "On hold",
          "Check inputs",
        ].includes(analyze(r, day).flag),
      )
      .map((r) => r.id),
  };
}
