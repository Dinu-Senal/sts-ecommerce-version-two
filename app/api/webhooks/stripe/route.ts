import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/client";
import { createServerClient } from "@/lib/supabase/server";
import Stripe from "stripe";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const orderId = session.metadata?.order_id;

  if (!orderId) {
    return NextResponse.json({ error: "Missing order_id in metadata" }, { status: 400 });
  }

  const supabase = createServerClient();

  // Idempotency: update order status. UNIQUE constraint on stripe_session_id
  // means a duplicate delivery becomes a no-op (upsert not needed — we just
  // update by stripe_session_id so a second call is harmless).
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .update({ status: "paid", customer_email: session.customer_details?.email })
    .eq("stripe_session_id", session.id)
    .eq("status", "pending") // guard against re-processing
    .select("id")
    .maybeSingle();

  if (orderError) {
    console.error("Failed to update order:", orderError.message);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }

  if (!order) {
    // Already processed — idempotent no-op.
    return NextResponse.json({ received: true });
  }

  // Decrement stock atomically for each order item.
  const { data: orderItems, error: itemsError } = await supabase
    .from("order_items")
    .select("product_id, quantity")
    .eq("order_id", order.id);

  if (itemsError || !orderItems) {
    console.error("Failed to fetch order items:", itemsError?.message);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }

  for (const item of orderItems) {
    const { data: ok, error: rpcError } = await supabase.rpc(
      "decrement_stock_atomic",
      { p_product_id: item.product_id, p_quantity: item.quantity }
    );

    if (rpcError) {
      console.error("Stock decrement RPC error:", rpcError.message);
      return NextResponse.json({ error: "Stock update failed" }, { status: 500 });
    }

    if (!ok) {
      // Insufficient stock — issue refund.
      console.error(
        `Insufficient stock for product ${item.product_id} on order ${order.id}. Refunding.`
      );
      await stripe.refunds.create({ payment_intent: session.payment_intent as string });
      await supabase
        .from("orders")
        .update({ status: "refunded" })
        .eq("id", order.id);
      return NextResponse.json({ received: true });
    }
  }

  return NextResponse.json({ received: true });
}
