import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createOrder, razorpayConfigured } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { GIFT_PHOTO_BUCKET } from "@/lib/gifts";
import {
  CARD_MESSAGE_MAX,
  GIFT_CHOICES,
  GIFT_DAILY_CAP,
  GIFT_PRICE_USD,
  GIFT_SLOTS,
  giftOccasion,
  openGiftDates,
} from "@/lib/christmas";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function text(form: FormData, key: string, max = 200) {
  const v = form.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

/**
 * Starts a gift booking: checks the details, saves the photo, creates a
 * Razorpay order for the fixed price and records the order as "created".
 * The price is set here on the server, so the browser can't change it.
 */
export async function POST(req: NextRequest) {
  if (!razorpayConfigured()) return bad("Payments are not set up yet", 503);
  const db = createAdminClient();
  if (!db) return bad("Bookings are not set up yet", 503);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("Could not read the form. Please try again.");
  }

  const o = {
    sender_name: text(form, "senderName"),
    sender_email: text(form, "senderEmail").toLowerCase(),
    sender_phone: text(form, "senderPhone", 40),
    recipient_names: text(form, "recipientNames"),
    recipient_phone: text(form, "recipientPhone", 40),
    address: text(form, "address", 500),
    pincode: text(form, "pincode", 6),
    delivery_date: text(form, "date", 10),
    delivery_slot: text(form, "slot", 10),
    gift_choice: text(form, "gift", 20),
    card_message: text(form, "cardMessage", CARD_MESSAGE_MAX),
    notes: text(form, "notes", 500) || null,
  };

  // --- Checks -------------------------------------------------------------
  if (!o.sender_name || !o.recipient_names || !o.address) return bad("Please fill in all the required fields.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.sender_email)) return bad("Please enter a valid email address.");
  if (o.sender_phone.replace(/\D/g, "").length < 8) return bad("Please enter your WhatsApp number with country code.");
  if (o.recipient_phone.replace(/\D/g, "").length < 10) return bad("Please enter your parents' phone number.");
  if (!o.card_message) return bad("Please write a message for the card.");
  if (!(o.delivery_slot in GIFT_SLOTS)) return bad("Please choose a delivery time.");
  if (!(o.gift_choice in GIFT_CHOICES)) return bad("Please choose cake or gift pack.");
  if (!openGiftDates().some((d) => d.date === o.delivery_date)) {
    return bad("Bookings for that date have closed. Please pick another date.");
  }
  if (!/^\d{6}$/.test(o.pincode)) return bad("Please enter a valid 6-digit PIN code.");

  const { data: pin } = await db
    .from("serviceable_pincodes")
    .select("pincode, city")
    .eq("pincode", o.pincode)
    .eq("active", true)
    .maybeSingle();
  if (!pin) {
    return bad(
      "Sorry, we only deliver in Delhi, Gurugram, Noida, Ghaziabad and Faridabad. Message us on WhatsApp if you think your PIN code is covered."
    );
  }

  const { count } = await db
    .from("gift_orders")
    .select("id", { count: "exact", head: true })
    .eq("delivery_date", o.delivery_date)
    .in("status", ["paid", "delivered"]);
  if ((count ?? 0) >= GIFT_DAILY_CAP) {
    return bad("Sorry, that date is fully booked. Please choose another date.", 409);
  }

  // --- Photo for the card (optional) --------------------------------------
  let photo_path: string | null = null;
  const photo = form.get("photo");
  if (photo && typeof photo !== "string" && photo.size > 0) {
    const ext = PHOTO_TYPES[photo.type];
    if (!ext) return bad("The photo must be a JPG, PNG or WEBP image.");
    if (photo.size > MAX_PHOTO_BYTES) return bad("The photo is too large. Please use one under 5 MB.");
    const path = `${o.delivery_date}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db.storage
      .from(GIFT_PHOTO_BUCKET)
      .upload(path, Buffer.from(await photo.arrayBuffer()), { contentType: photo.type, upsert: false });
    if (error) {
      console.error("Gift photo upload failed:", error.message);
      return bad("We couldn't upload your photo. Try a smaller one, or send it to us on WhatsApp after booking.", 502);
    }
    photo_path = path;
  }

  // --- Price (set on the server) ------------------------------------------
  const currency = (process.env.RAZORPAY_CURRENCY || "USD").toUpperCase();
  let amount = GIFT_PRICE_USD * 100;
  if (currency === "INR") {
    const rate = Number(process.env.RAZORPAY_INR_PER_USD || "0");
    if (!rate) return bad("Payments are not set up yet", 503);
    amount = Math.round(GIFT_PRICE_USD * rate) * 100;
  }

  try {
    const order = await createOrder({
      amount,
      currency,
      receipt: `gift_${Date.now()}`,
      notes: {
        type: "gift",
        occasion: giftOccasion(o.delivery_date) === "New Year" ? "new_year" : "christmas",
        name: o.sender_name,
        email: o.sender_email,
        phone: o.sender_phone,
        delivery_date: o.delivery_date,
        pincode: o.pincode,
      },
    });

    const { error } = await db.from("gift_orders").insert({
      ...o,
      razorpay_order_id: order.id,
      status: "created",
      occasion: giftOccasion(o.delivery_date) === "New Year" ? "new_year" : "christmas",
      amount,
      currency,
      city: pin.city ?? null,
      photo_path,
    });
    if (error) {
      console.error("Could not save gift order:", error.message);
      return bad("Could not start your booking. Please try again or book on WhatsApp.", 500);
    }

    return NextResponse.json({
      keyId: process.env.RAZORPAY_KEY_ID,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (e) {
    console.error("Razorpay gift order failed:", e);
    return bad("Could not start payment. Please try again or book on WhatsApp.", 502);
  }
}
