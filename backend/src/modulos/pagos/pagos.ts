import { Router } from 'express';
import { pool } from '../../conexion';

const router = Router();

// 1. Registrar intención de compra (PENDIENTE) o pago directo (PAGADO)
router.post('/checkout', async (req, res) => {
  const { user_id, course_id, payment_method, simulate_pending } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Verificar que el curso exista y obtener su precio
    const cursoRes = await client.query('SELECT id, title, price FROM courses WHERE id = $1', [course_id]);
    if (cursoRes.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'El curso no existe' });
      return;
    }
    const curso = cursoRes.rows[0];

    // Verificar que el alumno no esté ya inscrito en ese curso
    const existeInscripcion = await client.query(
      'SELECT id FROM enrollments WHERE user_id = $1 AND course_id = $2',
      [user_id, course_id]
    );
    if (existeInscripcion.rows.length > 0) {
      await client.query('ROLLBACK');
      res.status(400).json({ error: 'Ya estás inscrito en este curso' });
      return;
    }

    // Si ya existe un pago PENDIENTE para este alumno y curso, reutilizarlo
    const pagoPendienteRes = await client.query(
      `SELECT * FROM payments 
       WHERE user_id = $1 AND course_id = $2 AND status = 'PENDIENTE' 
       ORDER BY created_at DESC LIMIT 1`,
      [user_id, course_id]
    );

    if (simulate_pending && pagoPendienteRes.rows.length > 0) {
      await client.query('COMMIT');
      res.status(200).json({
        mensaje: 'Orden de pago pendiente lista para confirmar',
        pago: pagoPendienteRes.rows[0],
        inscripcion: null,
      });
      return;
    }

    // Generar referencia única de transacción y registrar el pago
    const status = simulate_pending ? 'PENDIENTE' : 'PAGADO';
    const transactionRef = `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const pagoRes = await client.query(
      `INSERT INTO payments (amount, status, payment_method, transaction_ref, user_id, course_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [curso.price, status, payment_method || 'SIMULADO', transactionRef, user_id, course_id]
    );
    const pago = pagoRes.rows[0];

    // Si el pago quedó PAGADO, crear automáticamente la inscripción
    let inscripcion = null;
    if (status === 'PAGADO') {
      const inscRes = await client.query(
        `INSERT INTO enrollments (user_id, course_id, payment_id)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [user_id, course_id, pago.id]
      );
      inscripcion = inscRes.rows[0];
    }

    await client.query('COMMIT');

    res.status(201).json({
      mensaje: status === 'PAGADO' ? 'Compra aprobada e inscripción activada' : 'Orden de pago creada en estado PENDIENTE',
      pago,
      inscripcion,
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Error al procesar el pago', detalle: error.message });
  } finally {
    client.release();
  }
});

// 2. Confirmar un pago PENDIENTE -> PAGADO y activar inscripción (Simulación de Pasarela)
router.put('/:pagoId/confirmar', async (req, res) => {
  const { pagoId } = req.params;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const pagoRes = await client.query('SELECT * FROM payments WHERE id = $1', [pagoId]);
    if (pagoRes.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Registro de pago no encontrado' });
      return;
    }

    const pago = pagoRes.rows[0];
    if (pago.status === 'PAGADO') {
      await client.query('ROLLBACK');
      res.status(400).json({ error: 'Este pago ya fue confirmado anteriormente' });
      return;
    }

    // Actualizar estado a PAGADO
    const updatePagoRes = await client.query(
      `UPDATE payments SET status = 'PAGADO' WHERE id = $1 RETURNING *`,
      [pagoId]
    );

    // Crear la inscripción correspondiente
    const inscRes = await client.query(
      `INSERT INTO enrollments (user_id, course_id, payment_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, course_id) DO NOTHING
       RETURNING *`,
      [pago.user_id, pago.course_id, pago.id]
    );

    await client.query('COMMIT');

    res.json({
      mensaje: 'Pago confirmado (PAGADO) e inscripción activada',
      pago: updatePagoRes.rows[0],
      inscripcion: inscRes.rows[0] || null,
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Error al confirmar el pago', detalle: error.message });
  } finally {
    client.release();
  }
});

// 3. Consultar ventas e ingresos de un instructor (Para el Panel del Instructor)
router.get('/instructor/:instructorId', async (req, res) => {
  const { instructorId } = req.params;

  try {
    const ventasRes = await pool.query(
      `SELECT p.id, p.amount, p.status, p.payment_method, p.transaction_ref, p.created_at,
              u.name AS alumno_nombre, u.email AS alumno_email,
              c.title AS curso_titulo
       FROM payments p
       INNER JOIN courses c ON p.course_id = c.id
       INNER JOIN users u ON p.user_id = u.id
       WHERE c.instructor_id = $1
       ORDER BY p.created_at DESC`,
      [instructorId]
    );

    const totalIngresos = ventasRes.rows
      .filter((v) => v.status === 'PAGADO')
      .reduce((acc, v) => acc + Number(v.amount), 0);

    res.json({
      total_ingresos: totalIngresos,
      total_ventas: ventasRes.rowCount,
      ventas: ventasRes.rows,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al consultar las ventas', detalle: error.message });
  }
});

export default router;