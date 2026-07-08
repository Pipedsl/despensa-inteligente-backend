import { getProducts, createProduct } from "./products.service.js";

export const getUserProducts = async (req, res) => {
    //Accedemos al ID del usuario desde el req.user que el middleware agrega
    const userId = parseInt(req.user.userId, 10);
    console.log("Fetching products for user ID:", userId);
    try {
        const products = await getProducts(userId);
        res.status(200).json(products);
    }
    catch (error) {
        console.error("Error retrieving products:", error);
        res.status(500).json({ error: "Failed to retrive products" });
    }
};

export const addProduct = async (req, res) => {
    const { name, expiryDate } = req.body;
    const userId = parseInt(req.user.userId, 10);
    console.log("Adding product for user ID:", userId, "with data:", req.body);

    if (!name || !expiryDate) {
        return res.status(400).json({ error: "Name and expiry date are required" });
    }

    try {
        const newProduct = await createProduct(userId, name, expiryDate);
        res.status(201).json(newProduct);
    } catch (error) {
        console.error("Error creating product:", error);
        if (error.message === "Free plan limit reached, Please upgrade to add more products.") {
            return res.status(403).json({ error: error.message });
        }
        res.status(500).json({ error: "Failed to create product" });
    }
};