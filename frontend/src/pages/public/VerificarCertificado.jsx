import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../api/axios';
import { CheckCircle, XCircle, Search } from 'lucide-react';

export default function VerificarCertificado() {
  const { codigo } = useParams();
  const [inputCodigo, setInputCodigo] = useState(codigo || '');
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');

  const consultarCodigo = async (folio) => {
    if (!folio.trim()) return;
    setError('');
    setResultado(null);

    try {
      const res = await api.get(`/certificados/verificar/${folio.trim()}`);
      setResultado(res.data.certificado);
    } catch (err) {
      setError(err.response?.data?.error || 'Certificado no encontrado o código inválido');
    }
  };

  useEffect(() => {
    if (codigo) {
      consultarCodigo(codigo);
    }
  }, [codigo]);

  const handleSubmit = (e) => {
    e.preventDefault();
    consultarCodigo(inputCodigo);
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: '600px', margin: '1rem auto' }}>
        <h2>Verificación Pública de Certificados</h2>
        <p style={{ color: 'var(--coffee-muted)', margin: '0.4rem 0 1.2rem' }}>
          Ingresa el folio único del certificado (ej. CERT-2026-A1B2C3) para comprobar su autenticidad.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            value={inputCodigo}
            onChange={(e) => setInputCodigo(e.target.value)}
            placeholder="CERT-2026-XXXXXX"
            style={{ flex: 1, padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--coffee-200)' }}
            required
          />
          <button type="submit" className="btn btn-primary">
            <Search size={16} /> Verificar
          </button>
        </form>

        {error && (
          <div className="alert-error" style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <XCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {resultado && (
          <div
            className="alert-success"
            style={{
              marginTop: '1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700', fontSize: '1.05rem', marginBottom: '0.6rem' }}>
                <CheckCircle size={22} />
                <span>Certificado Auténtico y Verificado</span>
              </div>
              <p><strong>Folio:</strong> {resultado.code}</p>
              <p><strong>Otorgado a:</strong> {resultado.alumno_nombre}</p>
              <p><strong>Curso completado:</strong> {resultado.curso_titulo}</p>
              <p><strong>Instructor:</strong> {resultado.instructor_nombre}</p>
              <p><strong>Fecha de emisión:</strong> {new Date(resultado.issued_at).toLocaleDateString('es-MX')}</p>
            </div>

            <div style={{ textAlign: 'center', background: 'white', padding: '0.5rem', borderRadius: '8px' }}>
              <img
                src={`${api.defaults.baseURL}/qr/qr?size=120&margin=1&text=${encodeURIComponent(
                  `${window.location.origin}/verificar/${resultado.code}`
                )}`}
                alt={`QR ${resultado.code}`}
                style={{ width: '110px', height: '110px', display: 'block' }}
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--coffee-700)' }}>Enlace directo</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
