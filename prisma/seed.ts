
import "dotenv/config";
import { PrismaClient, ProductCategory } from "@prisma/client";

const prisma = new PrismaClient();

const products = [
  {
    id: "polo-m",
    name: "Official RTU Polo (Male)",
    category: ProductCategory.UNIFORM,
    description:
      "White cotton-blend polo with embroidered RTU patch. Required for regular class days.",
    code: null,
    variants: [
      { size: "XS", price: 380, stock: 4 },
      { size: "S", price: 380, stock: 18 },
      { size: "M", price: 380, stock: 25 },
      { size: "L", price: 380, stock: 20 },
      { size: "XL", price: 420, stock: 9 },
      { size: "2XL", price: 460, stock: 0 },
    ],
  },
  {
    id: "blouse-f",
    name: "Official RTU Blouse (Female)",
    category: ProductCategory.UNIFORM,
    description:
      "White blouse with embroidered RTU patch. Pair with the official pleated skirt.",
    code: null,
    variants: [
      { size: "XS", price: 360, stock: 10 },
      { size: "S", price: 360, stock: 22 },
      { size: "M", price: 360, stock: 30 },
      { size: "L", price: 360, stock: 14 },
      { size: "XL", price: 400, stock: 6 },
      { size: "2XL", price: 440, stock: 3 },
    ],
  },
  {
    id: "slacks",
    name: "Navy Slacks (Male)",
    category: ProductCategory.UNIFORM,
    description:
      "Navy blue slacks for the official uniform. Hemming is not included.",
    code: null,
    variants: [
      { size: "XS", price: 450, stock: 0 },
      { size: "S", price: 450, stock: 12 },
      { size: "M", price: 450, stock: 16 },
      { size: "L", price: 450, stock: 15 },
      { size: "XL", price: 500, stock: 8 },
      { size: "2XL", price: 550, stock: 4 },
    ],
  },
  {
    id: "skirt",
    name: "Navy Pleated Skirt (Female)",
    category: ProductCategory.UNIFORM,
    description:
      "Knee-length navy pleated skirt for the official uniform.",
    code: null,
    variants: [
      { size: "XS", price: 420, stock: 6 },
      { size: "S", price: 420, stock: 15 },
      { size: "M", price: 420, stock: 20 },
      { size: "L", price: 420, stock: 11 },
      { size: "XL", price: 470, stock: 5 },
      { size: "2XL", price: 520, stock: 2 },
    ],
  },
  {
    id: "pe-shirt",
    name: "PE T-Shirt",
    category: ProductCategory.PE,
    description:
      "Blue dri-fit shirt with gold trims. For PATHFit and other PE classes.",
    code: null,
    variants: [
      { size: "XS", price: 320, stock: 8 },
      { size: "S", price: 320, stock: 20 },
      { size: "M", price: 320, stock: 34 },
      { size: "L", price: 320, stock: 28 },
      { size: "XL", price: 350, stock: 12 },
      { size: "2XL", price: 380, stock: 6 },
    ],
  },
  {
    id: "pe-pants",
    name: "PE Jogging Pants",
    category: ProductCategory.PE,
    description:
      "Blue jogging pants with gold side stripes. Partner of the PE T-Shirt.",
    code: null,
    variants: [
      { size: "XS", price: 380, stock: 5 },
      { size: "S", price: 380, stock: 14 },
      { size: "M", price: 380, stock: 22 },
      { size: "L", price: 380, stock: 18 },
      { size: "XL", price: 410, stock: 7 },
      { size: "2XL", price: 440, stock: 0 },
    ],
  },
  {
    id: "book-purcom",
    name: "Purposive Communication (Module)",
    category: ProductCategory.BOOK,
    description:
      "Official course module for GE Purposive Communication. 1st semester.",
    code: "GEC 104",
    variants: [
      { size: "Standard", price: 250, stock: 40 },
    ],
  },
  {
    id: "book-mmw",
    name: "Mathematics in the Modern World",
    category: ProductCategory.BOOK,
    description:
      "Official textbook for GE Mathematics in the Modern World.",
    code: "GEC 103",
    variants: [
      { size: "Standard", price: 320, stock: 25 },
    ],
  },
  {
    id: "book-rph",
    name: "Readings in Philippine History",
    category: ProductCategory.BOOK,
    description:
      "Official module for GE Readings in Philippine History.",
    code: "GEC 102",
    variants: [
      { size: "Standard", price: 230, stock: 0 },
    ],
  },
];

async function main() {
  console.log("Starting BAUExpress product seeding...");

  for (const product of products) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: {
        name: product.name,
        category: product.category,
        description: product.description,
        code: product.code,
        isAvailable: true,
      },
      create: {
        id: product.id,
        name: product.name,
        category: product.category,
        description: product.description,
        code: product.code,
        imageUrl: null,
        isAvailable: true,
      },
    });

    for (const variant of product.variants) {
      await prisma.productVariant.upsert({
        where: {
          productId_size: {
            productId: product.id,
            size: variant.size,
          },
        },
        update: {
          price: variant.price,
          stock: variant.stock,
        },
        create: {
          productId: product.id,
          size: variant.size,
          price: variant.price,
          stock: variant.stock,
        },
      });
    }

    console.log(`Added: ${product.name}`);
  }

  console.log("Product seeding completed successfully!");
  console.log(`Total products processed: ${products.length}`);
}

main()
  .catch((error) => {
    console.error("Product seeding failed:", error);
    throw error;
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 
