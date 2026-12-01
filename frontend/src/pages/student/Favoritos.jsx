import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, User } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

export default function Favoritos() {
  const { user } = useAuth();
  const [cursos, setCursos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizandoId, setActualizandoId] = useState(null);

  useEffect(() => {
    let cancelado = false;

    api.get(`/favoritos/${user.id}`)
      .then((res) => {
        if (!cancelado) setCursos(res.data);
      })
      .catch(() => {
        if (!cancelado) setError('No se pudieron cargar tus cursos favoritos.');
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => { cancelado = true; };
  }, [user.id]);

  const quitarFavorito = async (curso) => {
    setActualizandoId(curso.id);
    setError('');

    try {
      await api.delete(`/favoritos/${user.id}/${curso.id}`);
      setCursos((actuales) => actuales.filter((item) => item.id !== curso.id));
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo quitar el curso de favoritos.');
    } finally {
      setActualizandoId(null);
    }
  };

  if (cargando) return <div className="container"><p>Cargando favoritos...</p></div>;

  return (
    <div className="container">
      <h1>Mis Cursos Favoritos</h1>
      <p style={{ color: 'var(--coffee-muted)', marginTop: '0.3rem' }}>
        Aquí puedes volver a tus cursos guardados y quitarlos de tu lista.
      </p>

      {error && <div className="alert-error" style={{ marginTop: '1rem' }}>{error}</div>}

      {cursos.length === 0 ? (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <p>Aún no has guardado cursos favoritos.</p>
          <Link to="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>Explorar cursos</Link>
        </div>
      ) : (
        <div className="grid" style={{ marginTop: '1.5rem' }}>
          {cursos.map((curso) => (
            <div key={curso.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                {curso.thumbnail_url && (
                  <img
                    src={curso.thumbnail_url}
                    alt=""
                    style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8, marginBottom: '0.8rem' }}
                  />
                )}
                <h3>{curso.title}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--coffee-muted)', margin: '0.4rem 0 0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <User size={14} /> Instructor: {curso.instructor_name}
                </p>
                <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>{curso.description}</p>
              </div>
              <div style={{ borderTop: '1px solid var(--coffee-border)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--coffee-900)' }}>${Number(curso.price).toFixed(2)}</span>
                <button
                  onClick={() => quitarFavorito(curso)}
                  disabled={actualizandoId === curso.id}
                  className="btn btn-outline"
                >
                  <Heart size={16} fill="currentColor" />
                  {actualizandoId === curso.id ? 'Quitando...' : 'Quitar'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
