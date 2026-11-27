import { Router } from 'express';
import crypto from 'crypto';
import { pool } from '../../conexion';

const router = Router();

const encriptarClave = (password: string): string => {
  return crypto.createHash('sha256').update(password).digest('hex');
};

// Registro de usuario (ALUMNO, INSTRUCTOR o ADMIN)
router.post('/registro', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    res.status(400).json({ error: 'Todos los campos son obligatorios' });
    return;
  }

  try {
    const passwordHash = encriptarClave(password);

    const result = await pool.query(
      `INSERT INTO users (name, email, password, role) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, name, email, role, created_at`,
      [name.trim(), email.trim().toLowerCase(), passwordHash, role || 'ALUMNO']
    );

    res.status(201).json({
      mensaje: 'Usuario registrado correctamente',
      usuario: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === '23505') {
      res.status(400).json({ error: 'Ese correo electrónico ya está registrado' });
      return;
    }
    res.status(500).json({ error: 'Error al registrar usuario', detalle: error.message });
  }
});

// Login con validación SHA-256
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Ingresa tu correo y contraseña' });
    return;
  }

  try {
    const passwordHash = encriptarClave(password);

    const result = await pool.query(
      'SELECT id, name, email, role FROM users WHERE email = $1 AND password = $2 AND active = TRUE',
      [email.trim().toLowerCase(), passwordHash]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos' });
      return;
    }

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      usuario: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error en el servidor', detalle: error.message });
  }
});

export default router;