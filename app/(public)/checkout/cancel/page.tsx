import Link from "next/link";

export default function CheckoutCancelPage() {
  return (
    <main className="container mx-auto px-4 py-8 text-center">
      <h1 className="text-2xl font-bold mb-2">Payment cancelled</h1>
      <p className="text-gray-600 mb-4">No charge was made.</p>
      <Link href="/cart" className="underline">
        Back to cart
      </Link>
    </main>
  );
}
