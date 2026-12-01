import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());

app.get('/health', (_req, res) => res.json({ servicio: 'qr', estado: 'ok' }));

app.get('/qr', async (req, res) => {
  const text = String(req.query.text || '').trim();
  const size = Number(req.query.size || 160);
  const margin = Number(req.query.margin || 1);

  if (!text) {
    res.status(400).json({ error: 'El parámetro text es obligatorio' });
    return;
  }

  if (!Number.isInteger(size) || size < 64 || size > 1024 || !Number.isInteger(margin) || margin < 0 || margin > 10) {
    res.status(400).json({ error: 'Los parámetros size o margin no son válidos' });
    return;
  }

  try {
    const providerUrl = new URL(process.env.QR_PROVIDER_URL || 'https://quickchart.io/qr');
    providerUrl.searchParams.set('size', String(size));
    providerUrl.searchParams.set('margin', String(margin));
    providerUrl.searchParams.set('text', text);

    const response = await fetch(providerUrl, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      res.status(502).json({ error: 'El proveedor QR no pudo generar la imagen' });
      return;
    }

    res.setHeader('Content-Type', response.headers.get('content-type') || 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error('No se pudo generar el código QR:', error);
    res.status(502).json({ error: 'No se pudo conectar con el proveedor QR' });
  }
});

const port = Number(process.env.PORT) || 3003;
app.listen(port, () => console.log(`Microservicio QR escuchando en ${port}`));
