import { createAdminClient } from "@/lib/supabase/admin";
import { getResendClient } from "@/lib/email/resend";
import { giftConfirmationEmail, giftNotificationEmail } from "@/lib/email/templates";
import { formatAmount } from "@/lib/payments";
import { GIFT_CHOICES, GIFT_SLOTS, giftDateLabel, giftOccasion, type GiftChoice, type GiftSlot } from "@/lib/christmas";

export const GIFT_PHOTO_BUCKET = "gift-photos";

/**
 * Marks a gift order as paid and sends the emails. Safe to call twice (from
 * the checkout callback and from the Razorpay webhook): the emails only go
 * out the first time. Returns false if there is no gift order with this id.
 */
export async function markGiftPaid(orderId: string, paymentId: string) {
  const db = createAdminClient();
  if (!db) {
    console.warn("SUPABASE_SERVICE_ROLE_KEY not set - gift payment verified but not saved:", orderId);
    return false;
  }

  const { data: updated, error } = await db
    .from("gift_orders")
    .update({ status: "paid", razorpay_payment_id: paymentId, paid_at: new Date().toISOString() })
    .eq("razorpay_order_id", orderId)
    .in("status", ["created", "failed"])
    .select("*");

  if (error) {
    console.error("Could not mark gift order paid:", error.message);
    return false;
  }
  const row = updated?.[0];
  if (!row) return false; // not a gift order, or already marked paid

  const resend = getResendClient();
  if (!resend) return true;

  let photoUrl: string | null = null;
  if (row.photo_path) {
    const { data } = await db.storage.from(GIFT_PHOTO_BUCKET).createSignedUrl(row.photo_path, 60 * 60 * 24 * 7);
    photoUrl = data?.signedUrl ?? null;
  }

  const details = {
    senderName: row.sender_name,
    senderEmail: row.sender_email,
    senderPhone: row.sender_phone,
    recipientNames: row.recipient_names,
    recipientPhone: row.recipient_phone,
    address: row.address,
    pincode: row.pincode,
    occasion: giftOccasion(row.delivery_date),
    date: giftDateLabel(row.delivery_date),
    slot: GIFT_SLOTS[row.delivery_slot as GiftSlot] ?? row.delivery_slot,
    gift: GIFT_CHOICES[row.gift_choice as GiftChoice] ?? row.gift_choice,
    cardMessage: row.card_message,
    amount: formatAmount(row.amount, row.currency),
    paymentId,
  };

  const from = process.env.RESEND_FROM_EMAIL || "Goodson <onboarding@resend.dev>";
  const jobs = [resend.emails.send({ from, to: row.sender_email, ...giftConfirmationEmail(details) })];
  if (process.env.NOTIFY_EMAIL) {
    jobs.push(
      resend.emails.send({ from, to: process.env.NOTIFY_EMAIL, ...giftNotificationEmail({ ...details, photoUrl }) })
    );
  }
  const results = await Promise.allSettled(jobs);
  results.forEach((r) => r.status === "rejected" && console.error("Gift email failed:", r.reason));
  return true;
}

export async function markGiftFailed(orderId: string, paymentId: string) {
  const db = createAdminClient();
  if (!db) return;
  await db
    .from("gift_orders")
    .update({ status: "failed", razorpay_payment_id: paymentId })
    .eq("razorpay_order_id", orderId)
    .eq("status", "created");
}
