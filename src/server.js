import express from "express";
import dotenv from "dotenv";
import authRoutes from './auth/auth.route.js';

dotenv.config();

const app = express();

app.use(express.json());// Middleware para parsear el JSON del body

//Definr las rutas de la API
app.use('/api/auth', authRoutes);


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});