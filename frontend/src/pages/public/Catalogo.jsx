import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { Heart, ShoppingCart, User } from 'lucide-react';

export default function Catalogo() {
  const [cursos, setCursos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [comprandoId, setComprandoId] = useState(null);
  const [favoritos, setFavoritos] = useState(new Set());
  const [favoritoEnProceso, setFavoritoEnProceso] = useState(null);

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

  useEffect(() => {
    let cancelado = false;

    if (!user) {
      setFavoritos(new Set());
      return () => { cancelado = true; };
    }

    api.get(`/favoritos/${user.id}`)
      .then((res) => {
        if (!cancelado) setFavoritos(new Set(res.data.map((curso) => Number(curso.id))));
      })
      .catch(() => {
        if (!cancelado) setError('No se pudieron cargar tus favoritos.');
      });

    return () => { cancelado = true; };
  }, [user?.id, user?.role]);

  const handleFavorito = async (curso) => {
    if (!user) {
      navigate('/login');
      return;
    }

    setError('');
    setFavoritoEnProceso(curso.id);
    const yaEsFavorito = favoritos.has(Number(curso.id));

    try {
      if (yaEsFavorito) {
        await api.delete(`/favoritos/${user.id}/${curso.id}`);
        setFavoritos((actuales) => {
          const siguientes = new Set(actuales);
          siguientes.delete(Number(curso.id));
          return siguientes;
        });
      } else {
        await api.post('/favoritos', { user_id: user.id, course_id: curso.id });
        setFavoritos((actuales) => new Set(actuales).add(Number(curso.id)));
      }
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo actualizar tu lista de favoritos.');
    } finally {
      setFavoritoEnProceso(null);
    }
  };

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
      <p style={{ color: 'var(--coffee-muted)', marginTop: '0.3rem' }}>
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
                <p style={{ fontSize: '0.85rem', color: 'var(--coffee-muted)', margin: '0.4rem 0 0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <User size={14} /> Instructor: {curso.instructor_name}
                </p>
                <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>{curso.description}</p>
              </div>

              <div style={{ borderTop: '1px solid var(--coffee-border)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--coffee-900)' }}>
                  ${Number(curso.price).toFixed(2)}
                </span>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    onClick={() => handleFavorito(curso)}
                    disabled={favoritoEnProceso === curso.id}
                    className="btn btn-outline"
                    aria-label={favoritos.has(Number(curso.id)) ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                    title={favoritos.has(Number(curso.id)) ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                  >
                    <Heart size={16} fill={favoritos.has(Number(curso.id)) ? 'currentColor' : 'none'} />
                  </button>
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
