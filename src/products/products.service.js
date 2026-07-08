import prisma from "../prisma.js";

export const getProducts = async (userId) => {
    return prisma.product.findMany({
        where: { userId },
    });
};

// <--- Aquí debes escribir tu nueva función para crear un producto --->
export const createProduct = async (userId, name, expiryDate) => {
    // 1. Obtener la cantidad de productos del usuario
    const productCount = await prisma.product.count({
        where: { userId },
    });

    // 2. Si el conteo es 10 o más, lanzar un error. Este es nuestro check para el plan gratuito.
    if (productCount >= 10) {
        throw new Error("Free plan limit reached. Please upgrade to add more products.");
    }

    // 3. Crear el nuevo producto en la base de datos
    const newProduct = await prisma.product.create({
        data: {
            name,
            expiryDate: new Date(expiryDate), // Convertir la fecha a un objeto Date
            userId,
        },
    });

    // 4. Devolver el producto recién creado
    return newProduct;
};