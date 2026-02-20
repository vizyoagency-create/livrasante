export interface Product {
  id: string;
  pharmacyId: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  imageUrl: string | null;
  inStock: boolean;
  createdAt: Date;
}
