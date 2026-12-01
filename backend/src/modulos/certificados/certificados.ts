import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { pool } from '../../conexion';

const router = Router();

// 1. Listar todos los certificados obtenidos por un alumno (Panel del Alumno)
router.get('/mis-certificados/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const result = await pool.query(
      `SELECT cert.id, cert.code, cert.issued_at,
              c.id AS course_id, c.title AS curso_titulo,
              u.name AS instructor_nombre
       FROM certificates cert
       INNER JOIN courses c ON cert.course_id = c.id
       INNER JOIN users u ON c.instructor_id = u.id
       WHERE cert.user_id = $1
       ORDER BY cert.issued_at DESC`,
      [userId]
    );

    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: 'Error al obtener certificados', detalle: error.message });
  }
});

// 2. Verificación pública de certificado por código (No requiere inicio de sesión)
router.get('/verificar/:codigo', async (req, res) => {
  const { codigo } = req.params;

  try {
    const result = await pool.query(
      `SELECT cert.code, cert.issued_at,
              alum.name AS alumno_nombre,
              c.title AS curso_titulo,
              inst.name AS instructor_nombre
       FROM certificates cert
       INNER JOIN users alum ON cert.user_id = alum.id
       INNER JOIN courses c ON cert.course_id = c.id
       INNER JOIN users inst ON c.instructor_id = inst.id
       WHERE cert.code = $1`,
      [codigo.toUpperCase()]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        valido: false,
        error: 'Certificado no encontrado o código inválido',
      });
      return;
    }

    res.json({
      valido: true,
      certificado: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al verificar el certificado', detalle: error.message });
  }
});

// 3. Generar y descargar el diploma en formato PDF con código QR escaneable
router.get('/descargar/:codigo', async (req, res) => {
  const { codigo } = req.params;

  try {
    const result = await pool.query(
      `SELECT cert.code, cert.issued_at,
              alum.name AS alumno_nombre,
              c.title AS curso_titulo,
              inst.name AS instructor_nombre
       FROM certificates cert
       INNER JOIN users alum ON cert.user_id = alum.id
       INNER JOIN courses c ON cert.course_id = c.id
       INNER JOIN users inst ON c.instructor_id = inst.id
       WHERE cert.code = $1`,
      [codigo.toUpperCase()]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Certificado no encontrado' });
      return;
    }

    const datos = result.rows[0];
    const fechaFormateada = new Date(datos.issued_at).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    // Construir URL dinámica (funciona tanto en local como detrás de Nginx en Docker)
    const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:5173';
    const frontendHost = String(host).replace(':3000', ':5173');
    const frontendBaseUrl = (process.env.FRONTEND_PUBLIC_URL || `${req.protocol}://${frontendHost}`).replace(/\/$/, '');
    const urlValidacion = `${frontendBaseUrl}/verificar/${datos.code}`;

    // Solicitar la imagen QR al microservicio para certificados.
    let qrBuffer: Buffer | null = null;
    try {
      const qrServiceUrl = process.env.QR_SERVICE_URL || 'http://localhost:3003';
      const qrApiUrl = `${qrServiceUrl}/qr?size=160&margin=1&text=${encodeURIComponent(urlValidacion)}`;
      const qrRes = await fetch(qrApiUrl);
      if (qrRes.ok) {
        const arrayBuffer = await qrRes.arrayBuffer();
        qrBuffer = Buffer.from(arrayBuffer);
      }
    } catch {
      qrBuffer = null;
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Certificado-${datos.code}.pdf"`);

    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 50 });
    doc.pipe(res);

    // Marco decorativo exterior e interior
    doc.rect(25, 25, doc.page.width - 50, doc.page.height - 50).lineWidth(3).stroke('#1e3a8a');
    doc.rect(32, 32, doc.page.width - 64, doc.page.height - 64).lineWidth(1).stroke('#93c5fd');

    // Encabezado y cuerpo del diploma
    doc.moveDown(1.8);
    doc.fontSize(14).fillColor('#2563eb').text('PLATAFORMA DE CURSOS ONLINE', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(32).fillColor('#1e293b').text('CERTIFICADO DE FINALIZACIÓN', { align: 'center' });

    doc.moveDown(1.3);
    doc.fontSize(15).fillColor('#475569').text('Se otorga el presente reconocimiento a:', { align: 'center' });

    doc.moveDown(0.7);
    doc.fontSize(28).fillColor('#0f172a').text(datos.alumno_nombre, { align: 'center' });

    doc.moveDown(0.7);
    doc.fontSize(15).fillColor('#475569').text('Por haber completado satisfactoriamente el curso:', { align: 'center' });

    doc.moveDown(0.6);
    doc.fontSize(22).fillColor('#1d4ed8').text(datos.curso_titulo, { align: 'center' });

    // Pie de página: Izquierda (Instructor/Fecha), Centro (QR), Derecha (Folio)
    doc.fontSize(12).fillColor('#334155').text(`Instructor: ${datos.instructor_nombre}`, 70, 445);
    doc.text(`Fecha de emisión: ${fechaFormateada}`, 70, 465);

    if (qrBuffer) {
      const qrSize = 78;
      const qrX = (doc.page.width - qrSize) / 2;
      doc.image(qrBuffer, qrX, 422, { width: qrSize, height: qrSize });
      doc.fontSize(8).fillColor('#64748b').text('Escanea para verificar', qrX - 10, 504, {
        width: qrSize + 20,
        align: 'center',
      });
    }

    doc.fontSize(11).fillColor('#64748b').text(`Folio: ${datos.code}`, 70, 445, {
      width: doc.page.width - 140,
      align: 'right',
    });
    doc.fontSize(9).fillColor('#2563eb').text(urlValidacion, 70, 465, {
      width: doc.page.width - 140,
      align: 'right',
    });

    doc.end();
  } catch (error: any) {
    res.status(500).json({ error: 'Error al generar el PDF', detalle: error.message });
  }
});

export default router;
