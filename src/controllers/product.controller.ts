
import type { Request, Response } from "express";
import {
  getAllProducts,
  getProductById,
} from "../services/product.service.js";

export async function getProducts(_req: Request, res: Response) {
  try {
    const products = await getAllProducts();

    return res.status(200).json({
      success: true,
      count: products.length,
      data: { products },
    });
  } catch (error) {
    console.error("Get products error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve products.",
    });
  }
}

export async function getProduct(req: Request, res: Response) {
  try {
    const productId = req.params.id;

if (typeof productId !== "string") {
  return res.status(400).json({
    success: false,
    message: "Invalid product ID.",
  });
}

const product = await getProductById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: { product },
    });
  } catch (error) {
    console.error("Get product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve product.",
    });
  }
}
