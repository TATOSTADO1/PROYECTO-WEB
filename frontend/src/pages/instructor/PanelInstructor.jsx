import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { PlusCircle, Trash2, Settings, DollarSign, Users, BookOpen, CheckCircle } from 'lucide-react';

export default function PanelInstructor() {
  const { user } = useAuth();
  const [misCursos, setMisCursos] = useState([]);
  const [ventasData, setVentasData] = useState({ total_ingresos: 0, total_ventas: 0, ventas: [] });
  const [alumnos, setAlumnos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const cargarDashboard = async () => {
    try {
      const [cursosRes, ventasRes, alumnosRes] = await Promise.all([
        api.get('/cursos'),
        api.get(`/pagos/instructor/${user.id}`),
        api.get(`/inscripcion/instructor/${user.id}`),
      ]);

      const propios = cursosRes.data.filter((c) => Number(c.instructor_id) === Number(user.id));
      setMisCursos(propios);
      setVentasData(ventasRes.data);
      setAlumnos(alumnosRes.data);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDashboard();
  }, [user.id]);

  const eliminarCurso = async (courseId) => {
    if (!window.confirm('¿Seguro que deseas eliminar este curso y todo su contenido?')) return;
    await api.delete(`/cursos/${courseId}`);
    cargarDashboard();
  };

  const handleAprobarPago = async (pagoId) => {
    setError('');
    setMensaje('');
    try {
      const res = await api.put(`/pagos/${pagoId}/confirmar`);
      setMensaje(res.data.mensaje);
      cargarDashboard();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo aprobar el pago.');
    }
  };

  if (cargando) return <div className="container"><p>Cargando panel del instructor...</p></div>;

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Panel del Instructor</h1>
          <p style={{ color: 'var(--coffee-muted)' }}>Administra tus cursos, supervisa el avance de tus alumnos y valida tus ventas.</p>
        </div>
        <Link to="/instructor/nuevo-curso" className="btn btn-primary">
          <PlusCircle size={18} /> Crear Nuevo Curso
        </Link>
      </div>

      {mensaje && <div className="alert-success" style={{ marginTop: '1rem' }}>{mensaje}</div>}
      {error && <div className="alert-error" style={{ marginTop: '1rem' }}>{error}</div>}

      {/* Tarjetas de métricas */}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--coffee-600)' }}>
            <DollarSign size={24} />
            <span style={{ fontWeight: '600' }}>Ingresos Validados</span>
          </div>
          <p style={{ fontSize: '1.8rem', fontWeight: '700', marginTop: '0.5rem' }}>
            ${Number(ventasData.total_ingresos).toFixed(2)}
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--coffee-600)' }}>
            <Users size={24} />
            <span style={{ fontWeight: '600' }}>Alumnos Inscritos</span>
          </div>
          <p style={{ fontSize: '1.8rem', fontWeight: '700', marginTop: '0.5rem' }}>{alumnos.length}</p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--coffee-900)' }}>
            <BookOpen size={24} />
            <span style={{ fontWeight: '600' }}>Cursos Publicados</span>
          </div>
          <p style={{ fontSize: '1.8rem', fontWeight: '700', marginTop: '0.5rem' }}>{misCursos.length}</p>
        </div>
      </div>

      {/* Sección 1: Mis Cursos */}
      <h2 style={{ marginTop: '2.2rem' }}>Mis Cursos</h2>
      {misCursos.length === 0 ? (
        <div className="card" style={{ marginTop: '1rem' }}>
          <p>Aún no has creado ningún curso. Haz clic en "Crear Nuevo Curso" para empezar.</p>
        </div>
      ) : (
        <div className="grid">
          {misCursos.map((curso) => (
            <div key={curso.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h3>{curso.title}</h3>
                <p style={{ color: 'var(--coffee-600)', fontWeight: '700', margin: '0.3rem 0' }}>${Number(curso.price).toFixed(2)}</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--coffee-700)' }}>{curso.description}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.2rem' }}>
                <Link to={`/instructor/curso/${curso.id}`} className="btn btn-primary" style={{ flex: 1 }}>
                  <Settings size={16} /> Gestionar Temario
                </Link>
                <button onClick={() => eliminarCurso(curso.id)} className="btn btn-danger" title="Eliminar curso">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sección 2: Historial de Ventas y Validación Manual */}
      <h2 style={{ marginTop: '2.2rem' }}>Historial de Ventas y Validación de Pagos</h2>
      <div className="card" style={{ marginTop: '1rem', overflowX: 'auto' }}>
        {ventasData.ventas.length === 0 ? (
          <p>Aún no se registran solicitudes de compra.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Referencia</th>
                <th>Curso</th>
                <th>Alumno</th>
                <th>Monto</th>
                <th>Estado</th>
                <th>Validación</th>
              </tr>
            </thead>
            <tbody>
              {ventasData.ventas.map((v) => (
                <tr key={v.id}>
                  <td><code>{v.transaction_ref}</code></td>
                  <td>{v.curso_titulo}</td>
                  <td>{v.alumno_nombre}</td>
                  <td>${Number(v.amount).toFixed(2)}</td>
                  <td>
                    <span
                      style={{
                        padding: '0.2rem 0.55rem',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        backgroundColor: v.status === 'PAGADO' ? 'var(--coffee-100)' : 'var(--coffee-200)',
                        color: v.status === 'PAGADO' ? 'var(--coffee-900)' : 'var(--coffee-800)',
                      }}
                    >
                      {v.status}
                    </span>
                  </td>
                  <td>
                    {v.status === 'PENDIENTE' ? (
                      <button
                        onClick={() => handleAprobarPago(v.id)}
                        className="btn btn-success"
                        style={{ padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                      >
                        <CheckCircle size={14} /> Aprobar Pago
                      </button>
                    ) : (
                      <span style={{ color: 'var(--coffee-muted)', fontSize: '0.85rem' }}>Confirmado</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Sección 3: Progreso de Alumnos */}
      <h2 style={{ marginTop: '2.2rem' }}>Alumnos Inscritos y Avance</h2>
      <div className="card" style={{ marginTop: '1rem', overflowX: 'auto' }}>
        {alumnos.length === 0 ? (
          <p>Todavía no hay alumnos inscritos en tus cursos.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Alumno</th>
                <th>Correo</th>
                <th>Curso</th>
                <th>Progreso</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {alumnos.map((al) => (
                <tr key={al.enrollment_id}>
                  <td>{al.alumno_nombre}</td>
                  <td>{al.alumno_email}</td>
                  <td>{al.curso_titulo}</td>
                  <td><strong>{Number(al.progress).toFixed(0)}%</strong></td>
                  <td>{al.completed ? 'Completado' : 'En curso'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}