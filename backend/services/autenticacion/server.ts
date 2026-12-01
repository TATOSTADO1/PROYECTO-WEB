import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import autenticacionRoutes from './routes';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.get('/health', (_req, res) => res.json({ servicio: 'autenticacion', estado: 'ok' }));
app.use('/', autenticacionRoutes);

const port = Number(process.env.PORT) || 3001;
app.listen(port, () => console.log(`Microservicio de autenticación escuchando en ${port}`));
