import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { Award, Download, ExternalLink } from 'lucide-react';

export default function MisCertificados() {
  const { user } = useAuth();
  const [certificados, setCertificados] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api.get(`/certificados/mis-certificados/${user.id}`)
      .then((res) => setCertificados(res.data))
      .finally(() => setCargando(false));
  }, [user.id]);

  if (cargando) return <div className="container"><p>Cargando certificados...</p></div>;

  return (
    <div className="container">
      <h1>Mis Certificados Obtenidos</h1>
      <p style={{ color: 'var(--coffee-muted)', marginTop: '0.3rem' }}>
        Descarga tus diplomas en PDF o comparte el folio único para su validación pública.
      </p>

      {certificados.length === 0 ? (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <p>Aún no tienes certificados emitidos. Completa un curso al 100% para desbloquear tu diploma.</p>
        </div>
      ) : (
        <div className="grid">
          {certificados.map((cert) => (
            <div key={cert.id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--coffee-900)', marginBottom: '0.6rem' }}>
                <Award size={26} />
                <h3>{cert.curso_titulo}</h3>
              </div>

              <p style={{ fontSize: '0.9rem' }}><strong>Instructor:</strong> {cert.instructor_nombre}</p>
              <p style={{ fontSize: '0.9rem' }}><strong>Fecha de emisión:</strong> {new Date(cert.issued_at).toLocaleDateString('es-MX')}</p>
              <p style={{ fontSize: '0.9rem', marginTop: '0.4rem' }}>
                <strong>Folio:</strong>{' '}
                <code style={{ background: 'var(--coffee-100)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>{cert.code}</code>
              </p>

              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1.2rem', flexWrap: 'wrap' }}>
                <a
                  href={`${api.defaults.baseURL}/certificados/descargar/${cert.code}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                >
                  <Download size={16} /> Descargar PDF</a>
                <Link
  to={`/verificar/${cert.code}`}
  className="btn"
  style={{ color: 'var(--coffee-900)', border: '1px solid var(--coffee-600)', backgroundColor: 'var(--coffee-100)' }}
>
  <ExternalLink size={16} /> Validar Folio
</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
