export type MenuCategory = {
  id: string;
  name: string;
  slug: string;
};

export type MenuOption = {
  id: string;
  name: string;
  priceDelta: string;
};

export type MenuProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  price: string;
  popular: boolean;
  preparationMinutes: number | null;
  categoryId: string;
  category?: { name: string };
  options: MenuOption[];
};

export type CartLine = {
  product: MenuProduct;
  quantity: number;
  options: MenuOption[];
};
