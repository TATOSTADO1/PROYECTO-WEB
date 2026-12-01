import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const obtenerConexion = () => {
  const connectionString = process.env.DATABASE_URL;
  const hostOverride = process.env.DATABASE_HOST_OVERRIDE;

  if (!connectionString || !hostOverride) return connectionString;

  try {
    const databaseUrl = new URL(connectionString);
    const host = databaseUrl.hostname.toLowerCase();
    const esLoopback = host === 'localhost'
      || host.endsWith('.localhost')
      || host === '::1'
      || host === '[::1]'
      || /^127\./.test(host);

    if (esLoopback) databaseUrl.hostname = hostOverride;
    return databaseUrl.toString();
  } catch {
    return connectionString;
  }
};

export const pool = new Pool({
  connectionString: obtenerConexion(),
});
