import axios from 'axios';
import prisma from '../prisma.js';

// GET /api/productos/:barcode
export const getProductByBarcode = async (req, res) => {
  const { barcode } = req.params;

  if (!barcode) {
    return res.status(400).json({ error: 'Barcode is required' });
  }

  try {
    // 1. Buscar en la base de datos local
    const localProduct = await prisma.product.findUnique({
      where: { barcode },
    });

    if (localProduct) {
      return res.status(200).json(localProduct);
    }

    // 2. Si no existe, buscar en OpenFoodFacts como fallback
    console.log(`Product not found locally. Fetching from OpenFoodFacts for barcode: ${barcode}`);
    const offUrl = `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`;
    
    const response = await axios.get(offUrl, {
      headers: {
        'User-Agent': 'DespensaInteligente - Web/Mobile App - Version 2.0'
      },
      timeout: 5000
    });

    if (response.data && response.data.status === 1 && response.data.product) {
      const offProduct = response.data.product;

      // Extraer datos nutricionales
      const nutriments = offProduct.nutriments || {};
      
      // Parsear porción
      let porcionG = null;
      if (offProduct.serving_quantity) {
        porcionG = parseFloat(offProduct.serving_quantity);
      } else if (typeof offProduct.serving_size === 'string') {
        const match = offProduct.serving_size.match(/(\d+(?:\.\d+)?)\s*g/i);
        if (match) porcionG = parseFloat(match[1]);
      }

      // El sodio en OpenFoodFacts viene en gramos (sodium_100g). Lo convertimos a mg (* 1000).
      const sodiumG = parseFloat(nutriments.sodium_100g || nutriments.sodium || 0);
      const sodioMg = sodiumG ? Math.round(sodiumG * 1000) : null;

      // Mapear al modelo local y convertir a MAYÚSCULAS
      const nombre = (offProduct.product_name_es || offProduct.product_name || 'PRODUCTO DESCONOCIDO').trim().toUpperCase();
      const marca = (offProduct.brands || 'GENÉRICO').trim().toUpperCase();
      const categoria = offProduct.categories ? offProduct.categories.split(',')[0].trim().toUpperCase() : 'VARIOS';

      const newProductData = {
        barcode,
        nombre,
        marca,
        categoria,
        imagenUrl: offProduct.image_front_url || offProduct.image_url || null,
        porcionG,
        energiaKcal: nutriments['energy-kcal_100g'] ? parseFloat(nutriments['energy-kcal_100g']) : (nutriments['energy-kcal'] ? parseFloat(nutriments['energy-kcal']) : null),
        proteinasG: nutriments.proteins_100g ? parseFloat(nutriments.proteins_100g) : null,
        grasasG: nutriments.fat_100g ? parseFloat(nutriments.fat_100g) : null,
        grasasSaturadasG: nutriments['saturated-fat_100g'] ? parseFloat(nutriments['saturated-fat_100g']) : null,
        carbosG: nutriments.carbohydrates_100g ? parseFloat(nutriments.carbohydrates_100g) : null,
        azucaresG: nutriments.sugars_100g ? parseFloat(nutriments.sugars_100g) : null,
        fibraG: nutriments.fiber_100g ? parseFloat(nutriments.fiber_100g) : null,
        sodioMg,
        source: 'openfoodfacts',
        contribuidores: ['system_off']
      };

      try {
        // Guardar en base de datos local para futuras consultas
        const savedProduct = await prisma.product.create({
          data: newProductData,
        });
        return res.status(200).json(savedProduct);
      } catch (dbError) {
        // En caso de que se haya insertado en paralelo por otra request
        console.error('Error saving OpenFoodFacts product to local DB:', dbError);
        const existingProduct = await prisma.product.findUnique({
          where: { barcode },
        });
        if (existingProduct) {
          return res.status(200).json(existingProduct);
        }
        return res.status(500).json({ error: 'Database error saving product' });
      }
    }

    // 3. Si no existe en OpenFoodFacts, retornar 404
    return res.status(404).json({ error: 'Product not found in global database or OpenFoodFacts' });

  } catch (error) {
    console.error('Error fetching product by barcode:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

// POST /api/productos
export const createProduct = async (req, res) => {
  const {
    barcode,
    nombre,
    marca,
    categoria,
    imagenUrl,
    porcionG,
    energiaKcal,
    proteinasG,
    grasasG,
    grasasSaturadasG,
    carbosG,
    azucaresG,
    fibraG,
    sodioMg,
    usuarioUid // UID del usuario de Firebase que lo propone
  } = req.body;

  if (!barcode || !nombre || !marca) {
    return res.status(400).json({ error: 'Barcode, nombre, and marca are required' });
  }

  try {
    // Verificar si ya existe
    const existing = await prisma.product.findUnique({
      where: { barcode },
    });

    if (existing) {
      // Si existe, agregamos al contribuidor si no está
      if (usuarioUid && !existing.contribuidores.includes(usuarioUid)) {
        const updatedProduct = await prisma.product.update({
          where: { barcode },
          data: {
            contribuidores: {
              push: usuarioUid
            }
          }
        });
        return res.status(200).json(updatedProduct);
      }
      return res.status(409).json({ error: 'Product already exists with this barcode', product: existing });
    }

    const newProduct = await prisma.product.create({
      data: {
        barcode,
        nombre, // El middleware toUpperCase ya lo convirtió
        marca,  // El middleware toUpperCase ya lo convirtió
        categoria: categoria || 'VARIOS', // El middleware toUpperCase ya lo convirtió
        imagenUrl: imagenUrl || null,
        porcionG: porcionG ? parseFloat(porcionG) : null,
        energiaKcal: energiaKcal ? parseFloat(energiaKcal) : null,
        proteinasG: proteinasG ? parseFloat(proteinasG) : null,
        grasasG: grasasG ? parseFloat(grasasG) : null,
        grasasSaturadasG: grasasSaturadasG ? parseFloat(grasasSaturadasG) : null,
        carbosG: carbosG ? parseFloat(carbosG) : null,
        azucaresG: azucaresG ? parseFloat(azucaresG) : null,
        fibraG: fibraG ? parseFloat(fibraG) : null,
        sodioMg: sodioMg ? parseFloat(sodioMg) : null,
        source: 'user',
        contribuidores: usuarioUid ? [usuarioUid] : []
      }
    });

    return res.status(201).json(newProduct);
  } catch (error) {
    console.error('Error creating product:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

// GET /api/productos/search
export const searchProducts = async (req, res) => {
  const { q } = req.query;

  if (!q) {
    return res.status(400).json({ error: 'Query parameter q is required' });
  }

  const queryUpper = q.toUpperCase();

  try {
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { nombre: { contains: queryUpper } },
          { marca: { contains: queryUpper } },
          { categoria: { contains: queryUpper } }
        ]
      },
      take: 20
    });

    return res.status(200).json(products);
  } catch (error) {
    console.error('Error searching products:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};
