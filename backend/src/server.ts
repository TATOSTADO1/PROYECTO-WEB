import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './conexion';

import autenticacionRoutes from './modulos/autenticacion/autenticacion';
import cursosRoutes from './modulos/cursos/cursos';
import pagosRoutes from './modulos/pagos/pagos';
import inscripcionRoutes from './modulos/inscripcion/inscripcion';
import quizzesRoutes from './modulos/quizzes/quizzes';
import certificadosRoutes from './modulos/certificados/certificados';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Ruta raíz de diagnóstico
app.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    );
    res.json({
      estado: 'API Plataforma de Cursos Operativa - PostgreSQL (PROYECTO_WEB)',
      total_tablas: result.rowCount,
    });
  } catch (error) {
    res.status(500).json({ error: 'Error de conexión con la base de datos' });
  }
});

// Conexión de los 6 módulos de negocio
app.use('/api/autenticacion', autenticacionRoutes);
app.use('/api/cursos', cursosRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/api/inscripcion', inscripcionRoutes);
app.use('/api/quizzes', quizzesRoutes);
app.use('/api/certificados', certificadosRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});