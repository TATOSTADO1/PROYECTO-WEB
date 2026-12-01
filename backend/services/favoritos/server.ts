import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from '../../src/conexion';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ servicio: 'favoritos', estado: 'ok' }));

app.get('/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const result = await pool.query(
      `SELECT c.id, c.title, c.description, c.price, c.thumbnail_url,
              c.instructor_id, u.name AS instructor_name, f.created_at AS favorited_at
       FROM course_favorites f
       INNER JOIN courses c ON c.id = f.course_id
       INNER JOIN users u ON u.id = c.instructor_id
       WHERE f.user_id = $1
       ORDER BY f.created_at DESC`,
      [userId]
    );
    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: 'No se pudieron obtener los cursos favoritos', detalle: error.message });
  }
});

app.post('/', async (req, res) => {
  const { user_id: userId, course_id: courseId } = req.body;

  if (!userId || !courseId) {
    res.status(400).json({ error: 'user_id y course_id son obligatorios' });
    return;
  }

  try {
    const result = await pool.query(
      `INSERT INTO course_favorites (user_id, course_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, course_id) DO UPDATE SET course_id = EXCLUDED.course_id
       RETURNING id, user_id, course_id, created_at`,
      [userId, courseId]
    );
    res.status(201).json({ mensaje: 'Curso agregado a favoritos', favorito: result.rows[0] });
  } catch (error: any) {
    res.status(500).json({ error: 'No se pudo agregar el curso a favoritos', detalle: error.message });
  }
});

app.delete('/:userId/:courseId', async (req, res) => {
  const { userId, courseId } = req.params;

  try {
    await pool.query(
      'DELETE FROM course_favorites WHERE user_id = $1 AND course_id = $2',
      [userId, courseId]
    );
    res.json({ mensaje: 'Curso eliminado de favoritos' });
  } catch (error: any) {
    res.status(500).json({ error: 'No se pudo quitar el curso de favoritos', detalle: error.message });
  }
});

async function iniciar() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS course_favorites (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, course_id)
    )
  `);
  await pool.query(
    'CREATE INDEX IF NOT EXISTS idx_course_favorites_user ON course_favorites(user_id, created_at DESC)'
  );

  const port = Number(process.env.PORT) || 3002;
  app.listen(port, () => console.log(`Microservicio de favoritos escuchando en ${port}`));
}

iniciar().catch((error) => {
  console.error('No se pudo iniciar el microservicio de favoritos:', error);
  process.exitCode = 1;
});
