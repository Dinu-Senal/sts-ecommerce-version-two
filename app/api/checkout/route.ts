import { NextRequest, NextResponse } from "next/server";
import { CheckoutBodySchema } from "@/lib/validation/checkout";
import { createServerClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe/client";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = CheckoutBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const supabase = createServerClient();
  const { items } = parsed.data;

  // Fetch products fresh — never trust client prices.
  const ids = items.map((i) => i.id);
  const { data: products, error } = await supabase
    .from("products")
    .select("id, name, price_cents, stock_quantity, active")
    .in("id", ids);

  if (error || !products) {
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }

  // Validate stock and active status for each item.
  for (const item of items) {
    const product = products.find((p) => p.id === item.id);
    if (!product || !product.active) {
      return NextResponse.json({ error: `Product ${item.id} is unavailable` }, { status: 400 });
    }
    if (product.stock_quantity < item.quantity) {
      return NextResponse.json({ error: `Insufficient stock for ${product.name}` }, { status: 400 });
    }
  }

  // Build Stripe line items from validated DB prices.
  const lineItems = items.map((item) => {
    const product = products.find((p) => p.id === item.id)!;
    return {
      price_data: {
        currency: "usd",
        unit_amount: product.price_cents,
        product_data: { name: product.name },
      },
      quantity: item.quantity,
    };
  });

  const totalCents = items.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.id)!;
    return sum + product.price_cents * item.quantity;
  }, 0);

  // Insert order as pending before creating the Stripe session.
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({ status: "pending", total_cents: totalCents, stripe_session_id: "placeholder" })
    .select("id")
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: "Could not create order" }, { status: 500 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: lineItems,
    metadata: { order_id: order.id },
    success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/checkout/cancel`,
  });

  // Store the real session ID now that we have it.
  await supabase
    .from("orders")
    .update({ stripe_session_id: session.id })
    .eq("id", order.id);

  // Insert order items.
  const orderItems = items.map((item) => {
    const product = products.find((p) => p.id === item.id)!;
    return {
      order_id: order.id,
      product_id: item.id,
      quantity: item.quantity,
      price_cents_at_purchase: product.price_cents,
    };
  });
  await supabase.from("order_items").insert(orderItems);

  return NextResponse.json({ url: session.url });
}
