import type { Metadata } from "next";
import { MenuProductDetails } from "@/components/MenuProductDetails";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: slug.replaceAll("-", " "),
    description: `Découvrez ce plat de The Burger King à Lubumbashi.`,
  };
}

export default async function MenuProductPage({ params }: Props) {
  const { slug } = await params;
  return <MenuProductDetails slug={slug} />;
}
