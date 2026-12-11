import { NextRequest, NextResponse } from "next/server";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { markGiftPaid } from "@/lib/gifts";

// Called by the browser right after Razorpay Checkout succeeds.
// The webhook (app/api/razorpay/webhook) also marks the order paid, in case
// the customer closes the page before this runs.
export async function POST(req: NextRequest) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();

  if (
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature ||
    !verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)
  ) {
    return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
  }

  await markGiftPaid(razorpay_order_id, razorpay_payment_id);
  return NextResponse.json({ ok: true });
}
