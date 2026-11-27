import { Router } from 'express';
import { pool } from '../../conexion';

const router = Router();

// 1. Crear un Quiz completo (título, preguntas y opciones) asociado a una lección tipo QUIZ
router.post('/', async (req, res) => {
  const { title, passing_score, lesson_id, preguntas } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Si ya existía un examen en esta lección, reemplazarlo limpiamente
    await client.query('DELETE FROM quizzes WHERE lesson_id = $1', [lesson_id]);
    // Insertar cabecera del quiz
    const quizRes = await client.query(
      `INSERT INTO quizzes (title, passing_score, lesson_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [title, passing_score || 70, lesson_id]
    );
    const quiz = quizRes.rows[0];

    // Insertar cada pregunta y sus opciones
    for (const preg of preguntas) {
      const pregRes = await client.query(
        'INSERT INTO questions (text, quiz_id) VALUES ($1, $2) RETURNING id',
        [preg.text, quiz.id]
      );
      const questionId = pregRes.rows[0].id;

      for (const opt of preg.opciones) {
        await client.query(
          'INSERT INTO options (text, is_correct, question_id) VALUES ($1, $2, $3)',
          [opt.text, opt.is_correct || false, questionId]
        );
      }
    }

    await client.query('COMMIT');
    res.status(201).json({
      mensaje: 'Quiz creado correctamente',
      quiz_id: quiz.id,
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Error al crear el quiz', detalle: error.message });
  } finally {
    client.release();
  }
});

// 2. Obtener el quiz de una lección para que el alumno lo responda (sin enviar is_correct)
router.get('/leccion/:lessonId', async (req, res) => {
  const { lessonId } = req.params;

  try {
    const quizRes = await pool.query(
      'SELECT id, title, passing_score, lesson_id FROM quizzes WHERE lesson_id = $1',
      [lessonId]
    );

    if (quizRes.rows.length === 0) {
      res.status(404).json({ error: 'No hay un quiz configurado para esta lección' });
      return;
    }
    const quiz = quizRes.rows[0];

    const preguntasRes = await pool.query(
      'SELECT id, text FROM questions WHERE quiz_id = $1 ORDER BY id ASC',
      [quiz.id]
    );

    const opcionesRes = await pool.query(
      `SELECT o.id, o.text, o.question_id
       FROM options o
       INNER JOIN questions q ON o.question_id = q.id
       WHERE q.quiz_id = $1
       ORDER BY o.id ASC`,
      [quiz.id]
    );

    const preguntasConOpciones = preguntasRes.rows.map((p) => ({
      ...p,
      opciones: opcionesRes.rows.filter((o) => o.question_id === p.id),
    }));

    res.json({
      ...quiz,
      preguntas: preguntasConOpciones,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al cargar el quiz', detalle: error.message });
  }
});

// 3. Calificar automáticamente las respuestas enviadas por el alumno
router.post('/:quizId/responder', async (req, res) => {
  const { quizId } = req.params;
  const { user_id, respuestas } = req.body;
  // Formato esperado de respuestas: [{ "question_id": 1, "option_id": 2 }, ...]

  try {
    const quizRes = await pool.query('SELECT * FROM quizzes WHERE id = $1', [quizId]);
    if (quizRes.rows.length === 0) {
      res.status(404).json({ error: 'Quiz no encontrado' });
      return;
    }
    const quiz = quizRes.rows[0];

    // Obtener las respuestas correctas de la base de datos
    const correctasRes = await pool.query(
      `SELECT q.id AS question_id, o.id AS correct_option_id
       FROM questions q
       INNER JOIN options o ON o.question_id = q.id
       WHERE q.quiz_id = $1 AND o.is_correct = TRUE`,
      [quizId]
    );

    const totalPreguntas = correctasRes.rows.length;
    let aciertos = 0;

    for (const correcta of correctasRes.rows) {
      const respuestaAlumno = respuestas.find(
        (r: any) => Number(r.question_id) === Number(correcta.question_id)
      );
      if (respuestaAlumno && Number(respuestaAlumno.option_id) === Number(correcta.correct_option_id)) {
        aciertos++;
      }
    }

    const score = totalPreguntas > 0 ? Number(((aciertos / totalPreguntas) * 100).toFixed(2)) : 0;
    const passed = score >= quiz.passing_score;

    // Guardar el intento en el historial
    const intentoRes = await pool.query(
      `INSERT INTO quiz_attempts (score, passed, user_id, quiz_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [score, passed, user_id, quizId]
    );

    res.json({
      mensaje: passed ? '¡Quiz aprobado!' : 'No alcanzaste el puntaje mínimo, intenta de nuevo',
      intento: intentoRes.rows[0],
      resumen: {
        total_preguntas: totalPreguntas,
        aciertos,
        puntaje_minimo: quiz.passing_score,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al calificar el quiz', detalle: error.message });
  }
});

export default router;