import { planName, termLabel } from "@/lib/plans";

export type WaitlistDetails = {
  name: string;
  email: string;
  phone: string;
  pincode?: string | null;
  plan?: string | null;
  billing_cycle?: string | null;
  amount_usd?: number | null;
  message?: string | null;
};

// Mirrors the design tokens in app/globals.css (cream & antique gold palette).
const brand = {
  ink: "#3A2E22",
  linen: "#F1E4CC",
  paper: "#FBF5E9",
  marigold: "#C9A227",
  slate: "#7A6A50",
  charcoal: "#2E2418",
  line: "#E3D3B0",
};

function escapeHtml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrap(bodyHtml: string) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:${brand.linen};font-family:Georgia,'Lora',serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${brand.linen};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:${brand.paper};border-radius:16px;overflow:hidden;border:1px solid ${brand.line};">
            <tr>
              <td style="background:${brand.ink};padding:24px 32px;">
                <span style="color:${brand.marigold};font-size:20px;font-weight:600;letter-spacing:0.02em;">Goodson</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;color:${brand.charcoal};font-size:15px;line-height:1.6;font-family:Georgia,'Lora',serif;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;border-top:1px solid ${brand.line};color:${brand.slate};font-size:12px;font-family:Arial,sans-serif;">
                Goodson — premium care coordination for parents in India.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/** Sent to the person who submitted the Subscribe form. */
export function confirmationEmail(d: WaitlistDetails) {
  const planLine = d.plan
    ? `<p style="margin:0 0 16px;">Plan selected: <strong>${escapeHtml(
        planName(d.plan)
      )}</strong> · ${escapeHtml(termLabel(d.billing_cycle))}${
        d.amount_usd ? ` · $${d.amount_usd} total` : ""
      }</p>`
    : "";

  return {
    subject: "Your Goodson subscription request",
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:22px;color:${brand.ink};">Thank you, ${escapeHtml(d.name)}.</h1>
      <p style="margin:0 0 16px;">We've received your Goodson subscription request. Our team will contact you on WhatsApp at <strong>${escapeHtml(
        d.phone
      )}</strong> or by email <strong>within 3 days</strong> to collect your parents' details and get their care set up.</p>
      ${planLine}
      <p style="margin:0;">If anything changes in the meantime, just reply to this email.</p>
    `),
  };
}

/** Sent to the Goodson team when someone submits the Subscribe form. */
export function notificationEmail(d: WaitlistDetails) {
  const row = (label: string, value?: string | null) =>
    value
      ? `<tr><td style="padding:4px 12px 4px 0;color:${
          brand.slate
        };width:120px;vertical-align:top;">${label}</td><td style="padding:4px 0;color:${
          brand.charcoal
        };">${escapeHtml(value)}</td></tr>`
      : "";

  return {
    subject: `Started checkout: ${d.name}`,
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:20px;color:${brand.ink};">Someone started checkout</h1>
      <p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:14px;">You'll get a separate "Paid" email if they complete payment. If not, WhatsApp them within a day.</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:14px;font-family:Arial,sans-serif;">
        ${row("Name", d.name)}
        ${row("Email", d.email)}
        ${row("Phone", d.phone)}
        ${row("PIN code", d.pincode)}
        ${row(
          "Plan",
          d.plan
            ? `${planName(d.plan)} (${termLabel(d.billing_cycle)})${
                d.amount_usd ? ` · $${d.amount_usd}` : ""
              }`
            : null
        )}
        ${row("Message", d.message)}
      </table>
    `),
  };
}

export type PaymentDetails = {
  name: string;
  email: string;
  phone: string;
  plan: string;
  term: string;
  amount: string;
  paymentId: string;
  note?: string;
  onboardingUrl?: string | null;
};

function button(href: string, label: string) {
  return `<p style="margin:24px 0;"><a href="${escapeHtml(href)}" style="display:inline-block;background:${brand.ink};color:${brand.paper};text-decoration:none;font-family:Arial,sans-serif;font-weight:bold;font-size:15px;padding:14px 24px;border-radius:999px;">${escapeHtml(label)}</a></p>`;
}

/** Sent to the customer after a successful Razorpay payment. */
export function paymentReceivedEmail(d: PaymentDetails) {
  return {
    subject: `Payment received – Goodson ${d.plan}`,
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:22px;color:${brand.ink};">Thank you, ${escapeHtml(d.name)}.</h1>
      <p style="margin:0 0 16px;">We've received your payment of <strong>${escapeHtml(d.amount)}</strong> for the <strong>${escapeHtml(
        d.plan
      )}</strong> plan (${escapeHtml(d.term)}).</p>
      ${
        d.onboardingUrl
          ? `<p style="margin:0 0 4px;"><strong>Next step:</strong> tell us about your parents. It takes about 5 minutes and helps us prepare for the first visit.</p>${button(
              d.onboardingUrl,
              "Add your parents' details"
            )}`
          : ""
      }
      <p style="margin:0 0 16px;">Our team will message you on WhatsApp at <strong>${escapeHtml(
        d.phone
      )}</strong> <strong>within 3 days</strong> to complete your onboarding and schedule the first visit.</p>
      ${d.note ? `<p style="margin:0 0 16px;">${escapeHtml(d.note)}</p>` : ""}
      <p style="margin:0;color:${brand.slate};font-size:13px;">Payment reference: ${escapeHtml(d.paymentId)}</p>
    `),
  };
}

/** Sent to the customer when an auto-renewal payment goes through. */
export function renewalChargedEmail(d: PaymentDetails & { every: string; nextDate: string | null }) {
  return {
    subject: `Your Goodson ${d.plan} plan has renewed`,
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:22px;color:${brand.ink};">Thank you, ${escapeHtml(d.name)}.</h1>
      <p style="margin:0 0 16px;">Your <strong>${escapeHtml(d.plan)}</strong> plan has renewed for another ${escapeHtml(
        d.every
      )}. We've received <strong>${escapeHtml(d.amount)}</strong>.</p>
      ${
        d.nextDate
          ? `<p style="margin:0 0 16px;">Next renewal: <strong>${escapeHtml(d.nextDate)}</strong>.</p>`
          : ""
      }
      <p style="margin:0 0 16px;">Want to change or cancel your plan? Just message us on WhatsApp.</p>
      <p style="margin:0;color:${brand.slate};font-size:13px;">Payment reference: ${escapeHtml(d.paymentId)}</p>
    `),
  };
}

/** Sent to the customer a few days before an automatic renewal. */
export function renewalReminderEmail(d: {
  name: string;
  plan: string;
  every: string;
  amount: string;
  date: string;
}) {
  return {
    subject: `Reminder: your Goodson plan renews on ${d.date}`,
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:22px;color:${brand.ink};">Hi ${escapeHtml(d.name)},</h1>
      <p style="margin:0 0 16px;">A quick reminder that your <strong>${escapeHtml(d.plan)}</strong> plan renews automatically on <strong>${escapeHtml(
        d.date
      )}</strong> for <strong>${escapeHtml(d.amount)}</strong>, covering the next ${escapeHtml(d.every)}.</p>
      <p style="margin:0 0 16px;">There's nothing you need to do. If you'd like to change or cancel your plan, just message us on WhatsApp before that date.</p>
    `),
  };
}

/** Sent to the Goodson team when a subscription fails to renew or is cancelled. */
export function subscriptionAlertEmail(d: {
  status: string;
  name: string;
  email: string;
  phone: string;
  plan: string;
  term: string;
}) {
  const label =
    d.status === "cancelled"
      ? "Subscription cancelled"
      : d.status === "halted"
        ? "Renewal failed - subscription paused"
        : "Renewal payment failed - Razorpay is retrying";
  return {
    subject: `⚠️ ${label}: ${d.name}`,
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:20px;color:${brand.ink};">${escapeHtml(label)}</h1>
      <p style="margin:0 0 8px;"><strong>${escapeHtml(d.name)}</strong> · ${escapeHtml(d.email)} · ${escapeHtml(d.phone)}</p>
      <p style="margin:0 0 8px;">${escapeHtml(d.plan)} · ${escapeHtml(d.term)}</p>
      <p style="margin:0;color:${brand.slate};font-size:13px;">Consider a quick WhatsApp to the family.</p>
    `),
  };
}

/** Sent to the Goodson team after a successful payment. */
export function paymentNotificationEmail(d: PaymentDetails) {
  return {
    subject: `💰 Paid: ${d.name} – ${d.plan} (${d.term}) – ${d.amount}`,
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:20px;color:${brand.ink};">New payment received</h1>
      <p style="margin:0 0 8px;"><strong>${escapeHtml(d.name)}</strong> · ${escapeHtml(d.email)} · ${escapeHtml(d.phone)}</p>
      <p style="margin:0 0 8px;">${escapeHtml(d.plan)} · ${escapeHtml(d.term)} · <strong>${escapeHtml(d.amount)}</strong></p>
      <p style="margin:0;color:${brand.slate};font-size:13px;">Razorpay payment: ${escapeHtml(d.paymentId)}</p>
    `),
  };
}

/** Sent to the Goodson team when a family submits (or updates) their parents' details. */
export function intakeNotificationEmail(d: {
  updated: boolean;
  customer: string;
  email: string;
  phone: string;
  plan: string;
  data: import("@/lib/onboarding").IntakeData;
}) {
  const row = (label: string, value?: string | null) =>
    value
      ? `<tr><td style="padding:4px 12px 4px 0;color:${brand.slate};width:150px;vertical-align:top;">${escapeHtml(
          label
        )}</td><td style="padding:4px 0;color:${brand.charcoal};">${escapeHtml(value)}</td></tr>`
      : "";
  const parents = d.data.parents
    .map((p) => {
      const head = escapeHtml([p.name, p.age && `${p.age} yrs`, p.gender, p.phone, p.languages].filter(Boolean).join(" · "));
      const health = (
        [
          ["Conditions", p.conditions],
          ["Medicines", p.medicines],
          ["Doctor", p.doctor],
          ["Mobility / allergies", p.mobility],
        ] as [string, string][]
      )
        .filter(([, v]) => v)
        .map(([k, v]) => `<br><span style="color:${brand.slate};">${k}:</span> ${escapeHtml(v)}`)
        .join("");
      return `<strong>${head}</strong>${health}`;
    })
    .join("<br><br>");
  const contacts = d.data.contacts
    .map((c) => [c.name, c.relation, c.phone].filter(Boolean).join(" · "))
    .join("\n");
  return {
    subject: `${d.updated ? "✏️ Parents' details updated" : "📋 Parents' details received"}: ${d.customer}`,
    html: wrap(`
      <h1 style="margin:0 0 8px;font-size:20px;color:${brand.ink};">${
        d.updated ? "Parents' details updated" : "New parents' details"
      }</h1>
      <p style="margin:0 0 16px;">${escapeHtml(d.customer)} · ${escapeHtml(d.email)} · ${escapeHtml(d.phone)}<br>${escapeHtml(
        d.plan
      )}</p>
      <p style="margin:0 0 4px;font-weight:bold;">Parents</p>
      <p style="margin:0 0 16px;">${parents}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:14px;font-family:Arial,sans-serif;">
        ${row("Address", `${d.data.address}, ${d.data.city} ${d.data.pincode}`)}
        ${row("Lives with / help", d.data.livesWith)}
        ${row("Spare key", d.data.keys)}
        ${row("Preferred hospital", d.data.hospital)}
        ${row("Emergency contacts", contacts)}
        ${row("Best time to call", d.data.callTime)}
        ${row("Updates", d.data.updates)}
        ${row("Never without asking", d.data.neverWithout)}
        ${row("Notes", d.data.notes)}
      </table>
      <p style="margin:16px 0 0;color:${brand.slate};font-size:13px;">Everything is also in the admin page.</p>
    `),
  };
}

/** Sent once, the day after someone entered their details at checkout but didn't pay. */
export function checkoutFollowupEmail(d: { name: string; plan?: string | null; whatsappUrl: string }) {
  const plan = d.plan ? planName(d.plan) : null;
  return {
    subject: "Still thinking about Goodson for your parents?",
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:22px;color:${brand.ink};">Hi ${escapeHtml(d.name)},</h1>
      <p style="margin:0 0 16px;">You started subscribing${
        plan ? ` to the <strong>${escapeHtml(plan)}</strong> plan` : ""
      } yesterday but didn't finish. If the payment didn't go through, or you have questions first, we're happy to help.</p>
      ${button("https://goodson.in/#plans", "Finish subscribing")}
      <p style="margin:0 0 16px;">Prefer to talk first? <a href="${escapeHtml(
        d.whatsappUrl
      )}" style="color:${brand.ink};">Message us on WhatsApp</a> and we'll answer within the day.</p>
      <p style="margin:0;color:${brand.slate};font-size:13px;">We'll only send this once.</p>
    `),
  };
}

/** Sent once if a paying family hasn't filled in their parents' details after a day. */
export function intakeReminderEmail(d: { name: string; onboardingUrl: string }) {
  return {
    subject: "One step left: tell us about your parents",
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:22px;color:${brand.ink};">Hi ${escapeHtml(d.name)},</h1>
      <p style="margin:0 0 16px;">Thank you for subscribing to Goodson. To plan the first visit or call, we need a few details about your parents: address, health, medicines and emergency contacts. It takes about 5 minutes.</p>
      ${button(d.onboardingUrl, "Add your parents' details")}
      <p style="margin:0;">Rather do it on a call? Just reply to this email or message us on WhatsApp.</p>
    `),
  };
}

// ---------------------------------------------------------------------------
// Festive gift deliveries (goodson.in/christmas)
// ---------------------------------------------------------------------------

export type GiftOrderDetails = {
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  recipientNames: string;
  recipientPhone: string;
  address: string;
  pincode: string;
  occasion: string; // "Christmas" or "New Year"
  date: string;   // already formatted, e.g. "Fri, 25 Dec · Christmas Day"
  slot: string;   // already formatted
  gift: string;   // already formatted
  cardMessage: string;
  amount: string;
  paymentId: string;
  photoUrl?: string | null; // team email only
};

function giftSummary(d: GiftOrderDetails) {
  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px 6px 0;color:${brand.slate};font-size:13px;vertical-align:top;white-space:nowrap;">${k}</td><td style="padding:6px 0;font-size:14px;">${v}</td></tr>`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;border-top:1px solid ${brand.line};border-bottom:1px solid ${brand.line};">
    ${row("For", escapeHtml(d.recipientNames))}
    ${row("Address", `${escapeHtml(d.address)}, ${escapeHtml(d.pincode)}`)}
    ${row("Delivery", `${escapeHtml(d.date)}<br/>${escapeHtml(d.slot)}`)}
    ${row("Gift", `Festive bouquet + ${escapeHtml(d.gift)} + handwritten card with your photo`)}
    ${row("Card", `<em>&ldquo;${escapeHtml(d.cardMessage).replace(/\n/g, "<br/>")}&rdquo;</em>`)}
  </table>`;
}

/** Sent to the person who booked, right after payment. */
export function giftConfirmationEmail(d: GiftOrderDetails) {
  return {
    subject: `Your ${d.occasion} gift for ${d.recipientNames} is booked ${d.occasion === "New Year" ? "🎆" : "🎄"}`,
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:22px;color:${brand.ink};">Thank you, ${escapeHtml(d.senderName)}.</h1>
      <p style="margin:0 0 16px;">Your gift is booked and paid (<strong>${escapeHtml(d.amount)}</strong>). A Goodson team member will deliver it to your parents personally.</p>
      ${giftSummary(d)}
      <p style="margin:0 0 16px;"><strong>What happens next</strong><br/>
      We'll message you on WhatsApp at <strong>${escapeHtml(d.senderPhone)}</strong> to confirm the details. On the day, we'll call your parents shortly before we arrive, and after the visit we'll send you <strong>a video of the moment</strong>.</p>
      <p style="margin:0 0 16px;">Need to change something? Just reply on WhatsApp.</p>
      <p style="margin:0;color:${brand.slate};font-size:13px;">Payment reference: ${escapeHtml(d.paymentId)}</p>
    `),
  };
}

/** Sent to the Goodson team when a gift order is paid. */
export function giftNotificationEmail(d: GiftOrderDetails) {
  return {
    subject: `${d.occasion === "New Year" ? "🎆" : "🎄"} Gift order: ${d.date} – ${d.recipientNames} (${d.pincode})`,
    html: wrap(`
      <h1 style="margin:0 0 16px;font-size:20px;color:${brand.ink};">New gift delivery booked</h1>
      <p style="margin:0 0 8px;"><strong>From:</strong> ${escapeHtml(d.senderName)} · ${escapeHtml(d.senderEmail)} · ${escapeHtml(d.senderPhone)}</p>
      <p style="margin:0 0 16px;"><strong>Parents' phone:</strong> ${escapeHtml(d.recipientPhone)}</p>
      ${giftSummary(d)}
      ${d.photoUrl ? button(d.photoUrl, "Open the photo for the card") + `<p style="margin:-12px 0 16px;color:${brand.slate};font-size:12px;">Link works for 7 days. It's also in /admin.</p>` : `<p style="margin:0 0 16px;color:${brand.slate};">No photo uploaded. Ask for one on WhatsApp.</p>`}
      <p style="margin:0;color:${brand.slate};font-size:13px;">${escapeHtml(d.amount)} · Razorpay payment: ${escapeHtml(d.paymentId)}</p>
    `),
  };
}
