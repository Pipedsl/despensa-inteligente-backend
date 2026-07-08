import { Router } from 'express';
import {
  getProductByBarcode,
  createProduct,
  searchProducts
} from '../controllers/productController.js';
import { apiKeyAuth } from '../middlewares/apiKeyAuth.js';
import { toUpperCase } from '../middlewares/toUpperCase.js';

const router = Router();

// Todas las rutas de productos requieren autenticación por API Key
router.use(apiKeyAuth);

// GET /api/productos/search?q=... (Debe estar arriba de /:barcode para que no se interprete "search" como un código de barra)
router.get('/search', searchProducts);

// GET /api/productos/:barcode
router.get('/:barcode', getProductByBarcode);

// POST /api/productos
router.post('/', toUpperCase, createProduct);

export default router;
