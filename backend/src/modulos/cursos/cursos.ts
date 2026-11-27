import { Router } from 'express';
import { pool } from '../../conexion';

const router = Router();

// 1. Crear un nuevo curso
router.post('/', async (req, res) => {
  const { title, description, price, thumbnail_url, published, instructor_id } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO courses (title, description, price, thumbnail_url, published, instructor_id) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
      [title, description, price || 0, thumbnail_url || null, published ?? true, instructor_id]
    );

    res.status(201).json({
      mensaje: 'Curso creado exitosamente',
      curso: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al crear el curso', detalle: error.message });
  }
});

// 2. Listar todos los cursos publicados (Catálogo general)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, u.name AS instructor_name 
       FROM courses c
       INNER JOIN users u ON c.instructor_id = u.id
       WHERE c.published = TRUE
       ORDER BY c.created_at DESC`
    );

    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: 'Error al obtener los cursos', detalle: error.message });
  }
});

// 3. Buscar videos en YouTube Data API v3 (con respaldo JSON directo)
router.get('/youtube/buscar', async (req, res) => {
  const query = String(req.query.q || '').trim();

  if (!query) {
    res.status(400).json({ error: 'Escribe un término de búsqueda.' });
    return;
  }

  const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
  if (!apiKey) {
    res.status(500).json({ error: 'YOUTUBE_API_KEY está vacía. Revisa tu archivo .env y reinicia el backend.' });
    return;
  }

  const limpiarTexto = (texto: string) =>
    texto
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&');

  const extraerVideos = (nodo: any, lista: any[]) => {
    if (!nodo || typeof nodo !== 'object' || lista.length >= 8) return;

    if (nodo.videoRenderer?.videoId) {
      const v = nodo.videoRenderer;
      if (!lista.some((item) => item.videoId === v.videoId)) {
        lista.push({
          videoId: v.videoId,
          titulo: v.title?.runs?.[0]?.text || v.title?.simpleText || 'Video de YouTube',
          canal: v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || 'YouTube',
          miniatura: `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${v.videoId}`,
        });
      }
      return;
    }

    if (Array.isArray(nodo)) {
      for (const item of nodo) extraerVideos(item, lista);
    } else {
      for (const key of Object.keys(nodo)) extraerVideos(nodo[key], lista);
    }
  };

  try {
    // 1. Consulta oficial a YouTube Data API v3
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=8&q=${encodeURIComponent(query)}&key=${apiKey}`;
    const response = await fetch(url);
    const data: any = await response.json();

    if (!response.ok) {
      console.error('Error YouTube API:', data);
      res.status(response.status).json({
        error: data.error?.message || 'Google rechazó la petición a YouTube Data API v3',
      });
      return;
    }

    let videos = (data.items || [])
      .filter((item: any) => item.id?.videoId)
      .map((item: any) => ({
        videoId: item.id.videoId,
        titulo: limpiarTexto(item.snippet.title),
        canal: item.snippet.channelTitle,
        miniatura: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      }));

    // 2. Respaldo JSON directo si Google Cloud aún devuelve totalResults: 0
    if (videos.length === 0) {
      const ytRes = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'WEB',
              clientVersion: '2.20250101.00.00',
              hl: 'es',
              gl: 'MX',
            },
          },
          query,
        }),
      });

      const ytData: any = await ytRes.json();
      const extraidos: any[] = [];
      extraerVideos(ytData, extraidos);
      videos = extraidos;
      console.log(`Búsqueda "${query}" resuelta por respaldo JSON: ${videos.length} videos`);
    }

    res.json(videos);
  } catch (error: any) {
    console.error('Fallo de red con YouTube:', error);
    res.status(500).json({ error: 'Error de conexión con YouTube', detalle: error.message });
  }
});

// 4. Obtener el detalle completo de un curso con sus módulos y lecciones ordenadas
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const cursoRes = await pool.query(
      `SELECT c.*, u.name AS instructor_name 
       FROM courses c
       INNER JOIN users u ON c.instructor_id = u.id
       WHERE c.id = $1`,
      [id]
    );

    if (cursoRes.rows.length === 0) {
      res.status(404).json({ error: 'Curso no encontrado' });
      return;
    }

    const modulosRes = await pool.query(
      'SELECT * FROM modules WHERE course_id = $1 ORDER BY "order" ASC, id ASC',
      [id]
    );

    const leccionesRes = await pool.query(
      `SELECT l.* FROM lessons l
       INNER JOIN modules m ON l.module_id = m.id
       WHERE m.course_id = $1
       ORDER BY l."order" ASC, l.id ASC`,
      [id]
    );

    const modulosConLecciones = modulosRes.rows.map((modulo) => ({
      ...modulo,
      lecciones: leccionesRes.rows.filter((leccion) => leccion.module_id === modulo.id),
    }));

    res.json({
      ...cursoRes.rows[0],
      modulos: modulosConLecciones,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al obtener el detalle del curso', detalle: error.message });
  }
});

// 5. Agregar un módulo a un curso existente
router.post('/:cursoId/modulos', async (req, res) => {
  const { cursoId } = req.params;
  const { title, order } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO modules (title, "order", course_id) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [title, order, cursoId]
    );

    res.status(201).json({
      mensaje: 'Módulo agregado correctamente',
      modulo: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al crear el módulo', detalle: error.message });
  }
});

// 6. Editar un módulo existente
router.put('/modulos/:moduloId', async (req, res) => {
  const { moduloId } = req.params;
  const { title, order } = req.body;

  try {
    const result = await pool.query(
      `UPDATE modules 
       SET title = $1, "order" = $2 
       WHERE id = $3 
       RETURNING *`,
      [title, order, moduloId]
    );

    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Módulo no encontrado' });
      return;
    }

    res.json({
      mensaje: 'Módulo actualizado correctamente',
      modulo: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al actualizar el módulo', detalle: error.message });
  }
});

// 7. Eliminar un módulo (elimina sus lecciones en cascada)
router.delete('/modulos/:moduloId', async (req, res) => {
  const { moduloId } = req.params;

  try {
    const result = await pool.query('DELETE FROM modules WHERE id = $1 RETURNING id', [moduloId]);

    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Módulo no encontrado' });
      return;
    }

    res.json({ mensaje: 'Módulo eliminado correctamente' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al eliminar el módulo', detalle: error.message });
  }
});

// 8. Agregar una lección (VIDEO, TEXTO o QUIZ) a un módulo existente
router.post('/modulos/:moduloId/lecciones', async (req, res) => {
  const { moduloId } = req.params;
  const { title, type, content, order } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO lessons (title, type, content, "order", module_id) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [title, type, content, order, moduloId]
    );

    res.status(201).json({
      mensaje: 'Lección agregada correctamente',
      leccion: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al crear la lección', detalle: error.message });
  }
});

// 9. Editar una lección existente
router.put('/lecciones/:leccionId', async (req, res) => {
  const { leccionId } = req.params;
  const { title, type, content, order } = req.body;

  try {
    const result = await pool.query(
      `UPDATE lessons 
       SET title = $1, type = $2, content = $3, "order" = $4 
       WHERE id = $5 
       RETURNING *`,
      [title, type, content, order, leccionId]
    );

    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Lección no encontrada' });
      return;
    }

    res.json({
      mensaje: 'Lección actualizada correctamente',
      leccion: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al actualizar la lección', detalle: error.message });
  }
});

// 10. Eliminar una lección existente
router.delete('/lecciones/:leccionId', async (req, res) => {
  const { leccionId } = req.params;

  try {
    const result = await pool.query('DELETE FROM lessons WHERE id = $1 RETURNING id', [leccionId]);

    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Lección no encontrada' });
      return;
    }

    res.json({ mensaje: 'Lección eliminada correctamente' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al eliminar la lección', detalle: error.message });
  }
});

// 11. Eliminar un curso completo
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query('DELETE FROM courses WHERE id = $1 RETURNING id', [id]);

    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Curso no encontrado' });
      return;
    }

    res.json({ mensaje: 'Curso eliminado correctamente' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error al eliminar el curso', detalle: error.message });
  }
});

export default router;