import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { PlayCircle, CheckCircle, User } from 'lucide-react';

export default function MisCursos() {
  const { user } = useAuth();
  const [cursos, setCursos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const cargarMisCursos = async () => {
      try {
        const res = await api.get(`/inscripcion/mis-cursos/${user.id}`);
        setCursos(res.data);
      } catch (err) {
        setError('Error al cargar tus cursos inscritos.');
      } finally {
        setCargando(false);
      }
    };
    cargarMisCursos();
  }, [user.id]);

  if (cargando) return <div className="container"><p>Cargando tus cursos...</p></div>;

  return (
    <div className="container">
      <h1>Mis Cursos Inscritos</h1>
      <p style={{ color: 'var(--coffee-muted)', marginTop: '0.3rem' }}>
        Continúa tu aprendizaje y completa el 100% de las lecciones para obtener tu certificado.
      </p>

      {error && <div className="alert-error" style={{ marginTop: '1rem' }}>{error}</div>}

      {cursos.length === 0 ? (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <p style={{ marginBottom: '1rem' }}>Aún no estás inscrito en ningún curso.</p>
          <Link to="/" className="btn btn-primary">Explorar Catálogo</Link>
        </div>
      ) : (
        <div className="grid">
          {cursos.map((item) => (
            <div key={item.enrollment_id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '0.5rem' }}>
                  <h3>{item.title}</h3>
                  {item.completed && <CheckCircle size={20} color="var(--coffee-600)" title="Curso completado" />}
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--coffee-muted)', margin: '0.4rem 0 0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <User size={14} /> Instructor: {item.instructor_name}
                </p>

                <div style={{ marginTop: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: '600' }}>
                    <span>Progreso</span>
                    <span>{Number(item.progress).toFixed(0)}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '1.2rem' }}>
                <Link
                  to={`/curso/${item.course_id}/inscripcion/${item.enrollment_id}`}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  <PlayCircle size={16} />
                  {item.completed ? 'Repasar Curso' : 'Continuar Aprendiendo'}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}