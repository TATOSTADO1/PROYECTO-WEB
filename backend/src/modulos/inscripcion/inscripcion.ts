import { Router } from 'express';
import crypto from 'crypto';
import { pool } from '../../conexion';

const router = Router();

// 1. Obtener los cursos inscritos de un alumno (Para el Panel del Alumno)
router.get('/mis-cursos/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const result = await pool.query(
      `SELECT e.id AS enrollment_id, e.progress, e.completed, e.completed_at, e.created_at AS enrolled_at,
              c.id AS course_id, c.title, c.description, c.thumbnail_url,
              u.name AS instructor_name
       FROM enrollments e
       INNER JOIN courses c ON e.course_id = c.id
       INNER JOIN users u ON c.instructor_id = u.id
       WHERE e.user_id = $1
       ORDER BY e.created_at DESC`,
      [userId]
    );

    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: 'Error al obtener los cursos del alumno', detalle: error.message });
  }
});

// 2. Obtener qué lecciones ya completó el alumno en una inscripción
router.get('/detalle/:enrollmentId', async (req, res) => {
  const { enrollmentId } = req.params;

  try {
    const inscRes = await pool.query('SELECT * FROM enrollments WHERE id = $1', [enrollmentId]);
    if (inscRes.rows.length === 0) {
      res.status(404).json({ error: 'Inscripción no encontrada' });
      return;
    }

    const vistasRes = await pool.query(
      'SELECT lesson_id, completed_at FROM lesson_progress WHERE enrollment_id = $1',
      [enrollmentId]
    );

    res.json({
      inscripcion: inscRes.rows[0],
      lecciones_completadas: vistasRes.rows.map((r) => r.lesson_id),
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al consultar progreso', detalle: error.message });
  }
});

// 3. Marcar lección como completada, recalcular % y emitir certificado al 100%
router.post('/completar-leccion', async (req, res) => {
  const { enrollment_id, lesson_id } = req.body;

  try {
    // Verificar que la inscripción exista
    const inscRes = await pool.query('SELECT * FROM enrollments WHERE id = $1', [enrollment_id]);
    if (inscRes.rows.length === 0) {
      res.status(404).json({ error: 'Inscripción no encontrada' });
      return;
    }
    const inscripcion = inscRes.rows[0];

    // Registrar la lección completada (ignora duplicados gracias a UNIQUE)
    await pool.query(
      `INSERT INTO lesson_progress (enrollment_id, lesson_id)
       VALUES ($1, $2)
       ON CONFLICT (enrollment_id, lesson_id) DO NOTHING`,
      [enrollment_id, lesson_id]
    );

    // Contar total de lecciones del curso
    const totalRes = await pool.query(
      `SELECT COUNT(l.id) AS total
       FROM lessons l
       INNER JOIN modules m ON l.module_id = m.id
       WHERE m.course_id = $1`,
      [inscripcion.course_id]
    );
    const totalLecciones = Number(totalRes.rows[0].total);

    // Contar lecciones completadas por este alumno
    const compRes = await pool.query(
      'SELECT COUNT(id) AS completadas FROM lesson_progress WHERE enrollment_id = $1',
      [enrollment_id]
    );
    const leccionesCompletadas = Number(compRes.rows[0].completadas);

    // Calcular porcentaje
    const porcentaje = totalLecciones > 0
      ? Number(((leccionesCompletadas / totalLecciones) * 100).toFixed(2))
      : 0;
    const cursoCompletado = porcentaje >= 100;

    // Actualizar progreso en enrollments
    const updateRes = await pool.query(
      `UPDATE enrollments
       SET progress = $1,
           completed = $2,
           completed_at = CASE WHEN $2 = TRUE THEN COALESCE(completed_at, CURRENT_TIMESTAMP) ELSE NULL END
       WHERE id = $3
       RETURNING *`,
      [porcentaje, cursoCompletado, enrollment_id]
    );

    // Disparar generación de código de certificado si llegó al 100%
    let certificado = null;
    if (cursoCompletado) {
      const codigoUnico = `CERT-2026-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const certRes = await pool.query(
        `INSERT INTO certificates (code, user_id, course_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, course_id) DO UPDATE SET code = certificates.code
         RETURNING *`,
        [codigoUnico, inscripcion.user_id, inscripcion.course_id]
      );
      certificado = certRes.rows[0];
    }

    res.json({
      mensaje: cursoCompletado
        ? '¡Felicidades! Has completado el curso al 100% y se generó tu certificado.'
        : 'Lección marcada como completada',
      progreso: updateRes.rows[0],
      certificado,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al registrar avance', detalle: error.message });
  }
});

// 4. Ver alumnos inscritos y su progreso (Para el Panel del Instructor)
router.get('/instructor/:instructorId', async (req, res) => {
  const { instructorId } = req.params;

  try {
    const result = await pool.query(
      `SELECT e.id AS enrollment_id, e.progress, e.completed, e.created_at AS fecha_inscripcion,
              u.id AS alumno_id, u.name AS alumno_nombre, u.email AS alumno_email,
              c.id AS course_id, c.title AS curso_titulo
       FROM enrollments e
       INNER JOIN courses c ON e.course_id = c.id
       INNER JOIN users u ON e.user_id = u.id
       WHERE c.instructor_id = $1
       ORDER BY e.created_at DESC`,
      [instructorId]
    );

    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: 'Error al obtener alumnos del instructor', detalle: error.message });
  }
});

export default router;