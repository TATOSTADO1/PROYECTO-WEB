import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './conexion';

import cursosRoutes from './modulos/cursos/cursos';
import pagosRoutes from './modulos/pagos/pagos';
import inscripcionRoutes from './modulos/inscripcion/inscripcion';
import quizzesRoutes from './modulos/quizzes/quizzes';
import certificadosRoutes from './modulos/certificados/certificados';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const servicios = {
  autenticacion: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  favoritos: process.env.FAVORITES_SERVICE_URL || 'http://localhost:3002',
  qr: process.env.QR_SERVICE_URL || 'http://localhost:3003',
};

const reenviarAlServicio = (nombre: string, destino: string, prefijo: string) =>
  async (req: express.Request, res: express.Response) => {
    try {
      const ruta = req.originalUrl.slice(prefijo.length) || '/';
      const url = new URL(ruta, destino);
      const metodo = req.method.toUpperCase();
      const cuerpo = ['GET', 'HEAD'].includes(metodo) ? undefined : JSON.stringify(req.body ?? {});
      const headers: Record<string, string> = {};

      if (req.get('accept')) headers.accept = req.get('accept')!;
      if (cuerpo !== undefined) headers['content-type'] = 'application/json';

      const respuesta = await fetch(url, { method: metodo, headers, body: cuerpo });
      res.status(respuesta.status);

      for (const header of ['content-type', 'content-disposition', 'cache-control']) {
        const valor = respuesta.headers.get(header);
        if (valor) res.setHeader(header, valor);
      }

      res.send(Buffer.from(await respuesta.arrayBuffer()));
    } catch (error) {
      console.error(`No se pudo conectar con el servicio de ${nombre}:`, error);
      res.status(503).json({ error: `El servicio de ${nombre} no está disponible` });
    }
  };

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

// La API principal conserva cursos, pagos, inscripciones, quizzes y certificados.
// Autenticación, favoritos y QR se atienden en procesos Docker independientes.
app.use('/api/autenticacion', reenviarAlServicio('autenticación', servicios.autenticacion, '/api/autenticacion'));
app.use('/api/favoritos', reenviarAlServicio('favoritos', servicios.favoritos, '/api/favoritos'));
app.use('/api/qr', reenviarAlServicio('QR', servicios.qr, '/api/qr'));
app.use('/api/cursos', cursosRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/api/inscripcion', inscripcionRoutes);
app.use('/api/quizzes', quizzesRoutes);
app.use('/api/certificados', certificadosRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
