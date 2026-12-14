
import { prisma } from "../config/database.js";

export async function getAllProducts() {
  const products = await prisma.product.findMany({
    where: {
      isAvailable: true,
    },
    include: {
      variants: {
        orderBy: {
          price: "asc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => ({
      ...variant,
      price: Number(variant.price),
    })),
  }));
}

export async function getProductById(id: string) {
  const product = await prisma.product.findFirst({
    where: {
      id,
      isAvailable: true,
    },
    include: {
      variants: {
        orderBy: {
          price: "asc",
        },
      },
    },
  });

  if (!product) {
    return null;
  }

  return {
    ...product,
    variants: product.variants.map((variant) => ({
      ...variant,
      price: Number(variant.price),
    })),
  };
}
