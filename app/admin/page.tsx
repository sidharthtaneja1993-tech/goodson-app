import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { planName, termLabel } from "@/lib/plans";
import { formatAmount } from "@/lib/payments";
import type { IntakeData } from "@/lib/onboarding";
import { createAdminClient } from "@/lib/supabase/admin";
import { GIFT_CHOICES, GIFT_SLOTS, giftDateLabel, type GiftChoice, type GiftSlot } from "@/lib/christmas";
import { GIFT_PHOTO_BUCKET } from "@/lib/gifts";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ cancel?: string }>;
}) {
  const { cancel } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!profile?.is_admin) {
    redirect("/");
  }

  const { data: intakes } = await supabase
    .from("parent_intakes")
    .select("id, status, name, email, phone, plan, term, data, submitted_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const { data: subscriptions } = await supabase
    .from("subscriptions")
    .select(
      "id, razorpay_subscription_id, status, cancel_requested, plan, term, amount, currency, name, email, phone, paid_count, current_end, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const { data: payments } = await supabase
    .from("payments")
    .select("id, status, plan, term, amount, currency, name, email, phone, razorpay_payment_id, paid_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const { data: waitlist } = await supabase
    .from("waitlist")
    .select("id, name, email, phone, pincode, plan, billing_cycle, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  // Festive gift deliveries (goodson.in/christmas), soonest delivery first.
  const { data: giftRows } = await supabase
    .from("gift_orders")
    .select("*")
    .order("delivery_date", { ascending: true })
    .order("delivery_slot", { ascending: false })
    .limit(500);
  const gifts = (giftRows ?? []).filter((g) => g.status === "paid" || g.status === "delivered");
  const giftsAbandoned = (giftRows ?? []).filter((g) => g.status === "created" || g.status === "failed");
  // Photos are in a private bucket: make short-lived links for the ones we show.
  const photoLinks: Record<string, string> = {};
  const storageDb = createAdminClient();
  const paths = gifts.map((g) => g.photo_path).filter(Boolean) as string[];
  if (storageDb && paths.length) {
    const { data: signed } = await storageDb.storage.from(GIFT_PHOTO_BUCKET).createSignedUrls(paths, 60 * 60);
    signed?.forEach((x) => {
      if (x.path && x.signedUrl) photoLinks[x.path] = x.signedUrl;
    });
  }

  // A subscription is created in Razorpay the moment someone clicks Subscribe,
  // before they pay. Only show ones that got past that first payment.
  const realSubs = (subscriptions ?? []).filter((x) => x.status !== "created");

  // Emails that have actually paid, so leads can be marked paid / not paid.
  const paidEmails = new Set(
    [
      ...(payments ?? []).filter((p) => p.status === "paid").map((p) => p.email),
      ...(subscriptions ?? []).filter((s) => (s.paid_count ?? 0) > 0).map((s) => s.email),
    ]
      .filter(Boolean)
      .map((e) => String(e).trim().toLowerCase())
  );
  const unpaidLeads = (waitlist ?? []).filter(
    (w) => !paidEmails.has(String(w.email).trim().toLowerCase())
  ).length;

  return (
    <main className="min-h-screen bg-linen px-6 py-16 sm:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-display text-xl text-ink">
            Goodson
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-slate underline hover:text-ink">
              View website
            </Link>
            <form action="/auth/signout" method="post">
              <button type="submit" className="text-slate underline hover:text-ink">
                Sign out
              </button>
            </form>
          </div>
        </div>

        <h1 className="font-display mt-10 text-3xl text-ink sm:text-4xl">
          Admin
        </h1>

        {cancel === "ok" && (
          <p className="mt-6 rounded-lg bg-go-soft px-4 py-3 text-sm text-go">
            Done - that subscription won&apos;t renew again. Service continues until the end of the paid period.
          </p>
        )}
        {cancel === "error" && (
          <p className="mt-6 rounded-lg bg-alert-soft px-4 py-3 text-sm text-alert">
            Couldn&apos;t cancel that subscription. Try again, or cancel it in the Razorpay dashboard.
          </p>
        )}

        <section id="gifts" className="mt-10 scroll-mt-6">
          <h2 className="font-display text-xl text-ink">
            Christmas &amp; New Year gift orders ({gifts.filter((g) => g.status === "paid").length} to deliver,{" "}
            {gifts.filter((g) => g.status === "delivered").length} delivered)
          </h2>
          {giftsAbandoned.length > 0 && (
            <p className="mt-1 text-sm text-slate">
              {giftsAbandoned.length} started but didn&apos;t pay:{" "}
              {giftsAbandoned
                .slice(0, 8)
                .map((g) => `${g.sender_name} (${g.sender_phone})`)
                .join(", ")}
              {giftsAbandoned.length > 8 ? "…" : ""}. Worth a WhatsApp.
            </p>
          )}
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-paper">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-slate">
                  <th className="px-4 py-3">Delivery</th>
                  <th className="px-4 py-3">Parents</th>
                  <th className="px-4 py-3">Gift &amp; card</th>
                  <th className="px-4 py-3">Photo</th>
                  <th className="px-4 py-3">Booked by</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {gifts.map((g) => (
                  <tr key={g.id} className="border-b border-line align-top last:border-0">
                    <td className="px-4 py-3">
                      <span className="font-semibold text-ink">{giftDateLabel(g.delivery_date)}</span>
                      <span className="block text-xs text-slate">{GIFT_SLOTS[g.delivery_slot as GiftSlot] ?? g.delivery_slot}</span>
                    </td>
                    <td className="px-4 py-3">
                      {g.recipient_names}
                      <span className="block text-xs text-slate">{g.recipient_phone}</span>
                      <span className="block max-w-[220px] text-xs text-slate">
                        {g.address}, {g.pincode}
                        {g.city ? ` (${g.city})` : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {GIFT_CHOICES[g.gift_choice as GiftChoice] ?? g.gift_choice}
                      <span className="mt-1 block max-w-[260px] whitespace-pre-line text-xs italic text-slate">
                        &ldquo;{g.card_message}&rdquo;
                      </span>
                      {g.notes && <span className="mt-1 block max-w-[260px] text-xs text-alert">Note: {g.notes}</span>}
                    </td>
                    <td className="px-4 py-3">
                      {g.photo_path && photoLinks[g.photo_path] ? (
                        <a href={photoLinks[g.photo_path]} target="_blank" rel="noopener noreferrer" className="block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photoLinks[g.photo_path]} alt="Photo for the card" className="h-16 w-16 rounded object-cover" />
                          <span className="text-xs text-slate underline">Open</span>
                        </a>
                      ) : (
                        <span className="text-xs text-alert">No photo</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {g.sender_name}
                      <span className="block text-xs text-slate">{g.sender_phone}</span>
                      <span className="block text-xs text-slate">{g.sender_email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <form action="/api/admin/gifts/delivered" method="post">
                        <input type="hidden" name="id" value={g.id} />
                        {g.status === "delivered" ? (
                          <>
                            <span className="rounded-full bg-go-soft px-2.5 py-1 text-xs font-semibold text-go">Delivered</span>
                            <input type="hidden" name="undo" value="1" />
                            <button type="submit" className="mt-2 block text-xs text-slate underline">Undo</button>
                          </>
                        ) : (
                          <>
                            <span className="rounded-full bg-alert-soft px-2.5 py-1 text-xs font-semibold text-alert">To deliver</span>
                            <button type="submit" className="mt-2 block rounded-full bg-ink px-3 py-1 text-xs font-semibold text-paper">
                              Mark delivered
                            </button>
                          </>
                        )}
                      </form>
                    </td>
                  </tr>
                ))}
                {!gifts.length && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate">
                      No gift orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-display text-xl text-ink">
            Parents&apos; details ({intakes?.filter((x) => x.status === "submitted").length ?? 0} received,{" "}
            {intakes?.filter((x) => x.status !== "submitted").length ?? 0} waiting)
          </h2>
          <div className="mt-4 space-y-3">
            {intakes?.map((x) => {
              const d = x.data as IntakeData | null;
              return (
                <details key={x.id} className="rounded-2xl border border-line bg-paper px-5 py-4">
                  <summary className="flex cursor-pointer flex-wrap items-center gap-3 text-sm">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        x.status === "submitted" ? "bg-go-soft text-go" : "bg-alert-soft text-alert"
                      }`}
                    >
                      {x.status === "submitted" ? "received" : "waiting for family"}
                    </span>
                    <span className="font-semibold text-ink">{x.name}</span>
                    <span className="text-slate">
                      {planName(x.plan)} ({termLabel(x.term)}) · {x.phone}
                    </span>
                    {d?.parents?.length ? (
                      <span className="text-slate">· Parents: {d.parents.map((p) => p.name).join(" & ")}</span>
                    ) : null}
                  </summary>
                  {d ? (
                    <div className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                      {d.parents.map((p, i) => (
                        <div key={i} className="sm:col-span-2">
                          <p>
                            <span className="text-slate">Parent {i + 1}: </span>
                            <strong>
                              {[p.name, p.age && `${p.age} yrs`, p.gender, p.phone, p.languages]
                                .filter(Boolean)
                                .join(" · ")}
                            </strong>
                          </p>
                          {(
                            [
                              ["Conditions", p.conditions],
                              ["Medicines", p.medicines],
                              ["Doctor", p.doctor],
                              ["Mobility / allergies", p.mobility],
                            ] as [string, string][]
                          )
                            .filter(([, v]) => v)
                            .map(([k, v]) => (
                              <p key={k} className="pl-4">
                                <span className="text-slate">{k}: </span>
                                {v}
                              </p>
                            ))}
                        </div>
                      ))}
                      <p>
                        <span className="text-slate">Address: </span>
                        {d.address}, {d.city} {d.pincode}
                      </p>
                      {(
                        [
                          ["Lives with / help", d.livesWith],
                          ["Spare key", d.keys],
                          ["Preferred hospital", d.hospital],
                          ["Best time to call", d.callTime],
                          ["Updates", d.updates],
                          ["Never without asking", d.neverWithout],
                          ["Notes", d.notes],
                        ] as [string, string][]
                      )
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <p key={k}>
                            <span className="text-slate">{k}: </span>
                            {v}
                          </p>
                        ))}
                      {d.contacts.map((c, i) => (
                        <p key={`c${i}`}>
                          <span className="text-slate">Emergency contact {i + 1}: </span>
                          {[c.name, c.relation, c.phone].filter(Boolean).join(" · ")}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate">
                      Not filled in yet. The link was emailed to {x.email}. A gentle WhatsApp reminder helps.
                    </p>
                  )}
                </details>
              );
            })}
            {!intakes?.length && (
              <p className="rounded-2xl border border-line bg-paper px-5 py-6 text-center text-sm text-slate">
                No parents&apos; details yet.
              </p>
            )}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-xl text-ink">
            Auto-renew subscriptions (
            {subscriptions?.filter((x) => x.status === "active" && !x.cancel_requested).length ?? 0} active)
          </h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-paper">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-slate">
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Each renewal</th>
                  <th className="px-4 py-3">Payments</th>
                  <th className="px-4 py-3">Next renewal</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {realSubs.map((x) => {
                  const label = x.cancel_requested && x.status === "active" ? "ends at period end" : x.status;
                  const tone =
                    x.status === "active" && !x.cancel_requested
                      ? "bg-go-soft text-go"
                      : x.status === "halted" || x.status === "pending"
                        ? "bg-alert-soft text-alert"
                        : "bg-linen text-slate";
                  return (
                    <tr key={x.id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>
                      </td>
                      <td className="px-4 py-3">
                        {x.name}
                        <span className="block text-xs text-slate">
                          {x.email} · {x.phone}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {planName(x.plan)} ({termLabel(x.term)})
                      </td>
                      <td className="px-4 py-3">{formatAmount(x.amount, x.currency)}</td>
                      <td className="px-4 py-3">{x.paid_count}</td>
                      <td className="px-4 py-3 text-slate">
                        {x.current_end && !x.cancel_requested && x.status === "active"
                          ? new Date(x.current_end).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {x.status === "active" && !x.cancel_requested && (
                          <details>
                            <summary className="cursor-pointer text-xs font-semibold text-alert">Cancel…</summary>
                            <form action="/api/admin/subscriptions/cancel" method="post" className="mt-2">
                              <input type="hidden" name="subscription_id" value={x.razorpay_subscription_id} />
                              <button
                                type="submit"
                                className="rounded-full bg-alert px-3 py-1 text-xs font-semibold text-white"
                              >
                                Stop renewals
                              </button>
                            </form>
                          </details>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!realSubs.length && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate">
                      No auto-renew subscriptions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-xl text-ink">
            Payments ({payments?.filter((p) => p.status === "paid").length ?? 0} paid)
          </h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-paper">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-slate">
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Razorpay ID</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {payments?.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          p.status === "paid"
                            ? "bg-go-soft text-go"
                            : p.status === "failed"
                              ? "bg-alert-soft text-alert"
                              : "bg-linen text-slate"
                        }`}
                      >
                        {p.status === "created" ? "not completed" : p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {p.name}
                      <span className="block text-xs text-slate">{p.email}</span>
                    </td>
                    <td className="px-4 py-3">{p.phone}</td>
                    <td className="px-4 py-3 capitalize">
                      {planName(p.plan)} ({termLabel(p.term)})
                    </td>
                    <td className="px-4 py-3">{formatAmount(p.amount, p.currency)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.razorpay_payment_id || "—"}</td>
                    <td className="px-4 py-3 text-slate">
                      {new Date(p.paid_at || p.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {!payments?.length && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate">
                      No payments yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-xl text-ink">
            Subscription requests ({waitlist?.length ?? 0}
            {unpaidLeads ? `, ${unpaidLeads} not paid` : ""})
          </h2>
          <p className="mt-1 text-sm text-slate">
            Everyone who entered their details at checkout. &ldquo;Not paid&rdquo; means they stopped before
            paying: worth a WhatsApp within a day.
          </p>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-paper">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-slate">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">PIN</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {waitlist?.map((w) => (
                  <tr key={w.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">{w.name}</td>
                    <td className="px-4 py-3">{w.email}</td>
                    <td className="px-4 py-3">{w.phone}</td>
                    <td className="px-4 py-3">{w.pincode || "—"}</td>
                    <td className="px-4 py-3 capitalize">
                      {planName(w.plan) || "—"} {w.billing_cycle ? `(${termLabel(w.billing_cycle)})` : ""}
                    </td>
                    <td className="px-4 py-3">
                      {paidEmails.has(String(w.email).trim().toLowerCase()) ? (
                        <span className="rounded-full bg-go-soft px-2.5 py-1 text-xs font-semibold text-go">Paid</span>
                      ) : (
                        <span className="rounded-full bg-alert-soft px-2.5 py-1 text-xs font-semibold text-alert">
                          Not paid
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate">
                      {new Date(w.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {!waitlist?.length && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate">
                      No subscription requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
