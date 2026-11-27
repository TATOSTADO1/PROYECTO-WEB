import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { ShoppingCart, User } from 'lucide-react';

export default function Catalogo() {
  const [cursos, setCursos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [comprandoId, setComprandoId] = useState(null);

  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const cargarCursos = async () => {
      try {
        const res = await api.get('/cursos');
        setCursos(res.data);
      } catch (err) {
        setError('No se pudieron cargar los cursos. Verifica que el backend esté encendido.');
      } finally {
        setCargando(false);
      }
    };
    cargarCursos();
  }, []);

  const handleComprar = async (curso) => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role !== 'ALUMNO') {
      setError('Inicia sesión con una cuenta de ALUMNO para comprar e inscribirte a cursos.');
      return;
    }

    setError('');
    setMensaje('');
    setComprandoId(curso.id);

    try {
      const res = await api.post('/pagos/checkout', {
        user_id: user.id,
        course_id: curso.id,
        payment_method: 'SIMULADO',
        simulate_pending: true,
      });

      setMensaje(
        `Solicitud de compra registrada (Referencia: ${res.data.pago.transaction_ref}) con estado PENDIENTE. El curso "${curso.title}" aparecerá en "Mis Cursos" en cuanto el instructor valide tu pago.`
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar la solicitud de compra');
    } finally {
      setComprandoId(null);
    }
  };

  if (cargando) return <div className="container"><p>Cargando catálogo de cursos...</p></div>;

  return (
    <div className="container">
      <h1>Catálogo de Cursos Disponibles</h1>
      <p style={{ color: '#64748b', marginTop: '0.3rem' }}>
        Explora los cursos, solicita tu inscripción y obtén tu certificado verificable al completar el 100%.
      </p>

      {mensaje && <div className="alert-success" style={{ marginTop: '1rem' }}>{mensaje}</div>}
      {error && <div className="alert-error" style={{ marginTop: '1rem' }}>{error}</div>}

      {cursos.length === 0 ? (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <p>Aún no hay cursos publicados en la plataforma.</p>
        </div>
      ) : (
        <div className="grid">
          {cursos.map((curso) => (
            <div key={curso.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h3>{curso.title}</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.4rem 0 0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <User size={14} /> Instructor: {curso.instructor_name}
                </p>
                <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>{curso.description}</p>
              </div>

              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e3a8a' }}>
                  ${Number(curso.price).toFixed(2)}
                </span>
                <button
                  onClick={() => handleComprar(curso)}
                  disabled={comprandoId === curso.id}
                  className="btn btn-primary"
                >
                  <ShoppingCart size={16} />
                  {comprandoId === curso.id ? 'Registrando...' : 'Comprar Curso'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}