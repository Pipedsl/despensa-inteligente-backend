import { Router } from "express";
import { getUserProducts, addProduct } from "./products.controller.js";

import { authenticateToken } from '../auth/auth.middleware.js';

const router = Router();

// Esta ruta usa el middleware `authenticateToken` para protegerse
router.get("/", authenticateToken, getUserProducts);
router.post("/", authenticateToken, addProduct);



export default router;
