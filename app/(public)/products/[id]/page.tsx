type Props = { params: Promise<{ id: string }> };

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  return (
    <main className="container mx-auto px-4 py-8">
      <p>Product {id}</p>
      {/* TODO: fetch product and render detail view */}
    </main>
  );
}
