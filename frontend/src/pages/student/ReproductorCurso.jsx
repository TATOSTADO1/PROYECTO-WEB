import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { CheckCircle, Circle, Play, FileText, HelpCircle, Award } from 'lucide-react';

export default function ReproductorCurso() {
  const { courseId, enrollmentId } = useParams();
  const { user } = useAuth();

  const [curso, setCurso] = useState(null);
  const [leccionActiva, setLeccionActiva] = useState(null);
  const [completadas, setCompletadas] = useState([]);
  const [progreso, setProgreso] = useState(0);

  // Estados para lecciones tipo QUIZ
  const [quiz, setQuiz] = useState(null);
  const [respuestas, setRespuestas] = useState({});
  const [resultadoQuiz, setResultadoQuiz] = useState(null);

  const [aviso, setAviso] = useState('');
  const [certificadoGenerado, setCertificadoGenerado] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [cursoRes, progRes] = await Promise.all([
          api.get(`/cursos/${courseId}`),
          api.get(`/inscripcion/detalle/${enrollmentId}`),
        ]);

        setCurso(cursoRes.data);
        setCompletadas(progRes.data.lecciones_completadas);
        setProgreso(Number(progRes.data.inscripcion.progress));

        // Seleccionar primera lección disponible por defecto
        const primerModulo = cursoRes.data.modulos?.[0];
        if (primerModulo?.lecciones?.length > 0) {
          setLeccionActiva(primerModulo.lecciones[0]);
        }
      } catch (err) {
        setError('No se pudo cargar el contenido del curso.');
      }
    };
    cargarDatos();
  }, [courseId, enrollmentId]);

  // Cargar preguntas si la lección seleccionada es de tipo QUIZ
  useEffect(() => {
    setQuiz(null);
    setRespuestas({});
    setResultadoQuiz(null);
    setAviso('');

    if (leccionActiva?.type === 'QUIZ') {
      api.get(`/quizzes/leccion/${leccionActiva.id}`)
        .then((res) => setQuiz(res.data))
        .catch(() => setError('Este examen aún no tiene preguntas configuradas.'));
    }
  }, [leccionActiva]);

  const marcarCompletada = async (lessonId) => {
    try {
      const res = await api.post('/inscripcion/completar-leccion', {
        enrollment_id: Number(enrollmentId),
        lesson_id: lessonId,
      });

      if (!completadas.includes(lessonId)) {
        setCompletadas([...completadas, lessonId]);
      }
      setProgreso(Number(res.data.progreso.progress));
      setAviso(res.data.mensaje);

      if (res.data.certificado) {
        setCertificadoGenerado(res.data.certificado);
      }
    } catch (err) {
      setError('Error al registrar el progreso de la lección.');
    }
  };

  const enviarQuiz = async (e) => {
    e.preventDefault();
    if (!quiz) return;

    const formatoRespuestas = Object.entries(respuestas).map(([questionId, optionId]) => ({
      question_id: Number(questionId),
      option_id: Number(optionId),
    }));

    try {
      const res = await api.post(`/quizzes/${quiz.id}/responder`, {
        user_id: user.id,
        respuestas: formatoRespuestas,
      });

      setResultadoQuiz(res.data);

      // Si aprobó el examen, marcar automáticamente la lección como completada
      if (res.data.intento.passed) {
        await marcarCompletada(leccionActiva.id);
      }
    } catch (err) {
      setError('Error al calificar el examen.');
    }
  };

  const obtenerUrlEmbed = (url) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) {
      const videoId = url.split('v=')[1]?.split('&')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    return url;
  };

  if (!curso) return <div className="container"><p>Cargando reproductor...</p></div>;

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
        <div>
          <Link to="/mis-cursos" style={{ fontSize: '0.9rem', color: 'var(--coffee-600)', textDecoration: 'none' }}>
            ← Volver a Mis Cursos
          </Link>
          <h2 style={{ marginTop: '0.2rem' }}>{curso.title}</h2>
        </div>

        <div style={{ minWidth: '220px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: '600' }}>
            <span>Avance del curso</span>
            <span>{progreso.toFixed(0)}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progreso}%` }} />
          </div>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {aviso && <div className="alert-success">{aviso}</div>}

      {certificadoGenerado && (
        <div className="alert-success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <span>
            <Award size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            <strong>¡Certificado emitido!</strong> Folio: {certificadoGenerado.code}
          </span>
          <Link to="/mis-certificados" className="btn btn-success">Ir a Descargar PDF</Link>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Columna izquierda: Temario */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Contenido del Curso</h3>
          {curso.modulos.length === 0 ? (
            <p style={{ color: 'var(--coffee-muted)' }}>El instructor aún no ha agregado módulos.</p>
          ) : (
            curso.modulos.map((mod) => (
              <div key={mod.id} style={{ marginBottom: '1.2rem' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--coffee-900)', marginBottom: '0.5rem' }}>
                  {mod.order}. {mod.title}
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {mod.lecciones.map((lec) => {
                    const estaVista = completadas.includes(lec.id);
                    const esActiva = leccionActiva?.id === lec.id;

                    return (
                      <button
                        key={lec.id}
                        onClick={() => setLeccionActiva(lec)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '0.55rem 0.75rem',
                          borderRadius: '6px',
                          border: esActiva ? '1px solid var(--coffee-600)' : '1px solid var(--coffee-border)',
                          background: esActiva ? 'var(--coffee-100)' : 'white',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontSize: '0.9rem',
                        }}
                      >
                        {estaVista ? <CheckCircle size={16} color="var(--coffee-600)" /> : <Circle size={16} color="var(--coffee-400)" />}
                        <span style={{ flex: 1 }}>{lec.title}</span>
                        {lec.type === 'VIDEO' && <Play size={14} color="var(--coffee-muted)" />}
                        {lec.type === 'TEXTO' && <FileText size={14} color="var(--coffee-muted)" />}
                        {lec.type === 'QUIZ' && <HelpCircle size={14} color="var(--coffee-600)" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Columna derecha: Área de visualización */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          {!leccionActiva ? (
            <p>Selecciona una lección del temario para comenzar.</p>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3>{leccionActiva.title}</h3>
                <span style={{ fontSize: '0.8rem', background: 'var(--coffee-border)', padding: '0.2rem 0.6rem', borderRadius: '4px', fontWeight: '600' }}>
                  {leccionActiva.type}
                </span>
              </div>

              {leccionActiva.type === 'VIDEO' && (
                <div>
                  <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: '8px', background: 'var(--coffee-950)' }}>
                    <iframe
                      src={obtenerUrlEmbed(leccionActiva.content)}
                      title={leccionActiva.title}
                      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                      allowFullScreen
                    />
                  </div>
                  <div style={{ marginTop: '1.2rem', textAlign: 'right' }}>
                    <button
                      onClick={() => marcarCompletada(leccionActiva.id)}
                      className="btn btn-success"
                      disabled={completadas.includes(leccionActiva.id)}
                    >
                      <CheckCircle size={16} />
                      {completadas.includes(leccionActiva.id) ? 'Lección Completada' : 'Marcar como Completada'}
                    </button>
                  </div>
                </div>
              )}

              {leccionActiva.type === 'TEXTO' && (
                <div>
                  <div style={{ whiteSpace: 'pre-line', background: 'var(--coffee-50)', padding: '1.2rem', borderRadius: '6px', border: '1px solid var(--coffee-border)' }}>
                    {leccionActiva.content}
                  </div>
                  <div style={{ marginTop: '1.2rem', textAlign: 'right' }}>
                    <button
                      onClick={() => marcarCompletada(leccionActiva.id)}
                      className="btn btn-success"
                      disabled={completadas.includes(leccionActiva.id)}
                    >
                      <CheckCircle size={16} />
                      {completadas.includes(leccionActiva.id) ? 'Lectura Completada' : 'Marcar Lectura Completada'}
                    </button>
                  </div>
                </div>
              )}

              {leccionActiva.type === 'QUIZ' && quiz && (
                <form onSubmit={enviarQuiz}>
                  <p style={{ color: 'var(--coffee-muted)', marginBottom: '1rem' }}>
                    Puntaje mínimo para aprobar: <strong>{quiz.passing_score}%</strong>
                  </p>

                  {quiz.preguntas.map((preg, idx) => (
                    <div key={preg.id} style={{ marginBottom: '1.2rem', padding: '1rem', background: 'var(--coffee-50)', borderRadius: '6px' }}>
                      <p style={{ fontWeight: '600', marginBottom: '0.6rem' }}>{idx + 1}. {preg.text}</p>
                      {preg.opciones.map((opt) => (
                        <label key={opt.id} style={{ display: 'block', marginBottom: '0.4rem', cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name={`pregunta_${preg.id}`}
                            value={opt.id}
                            checked={Number(respuestas[preg.id]) === opt.id}
                            onChange={() => setRespuestas({ ...respuestas, [preg.id]: opt.id })}
                            required
                            style={{ marginRight: '0.5rem' }}
                          />
                          {opt.text}
                        </label>
                      ))}
                    </div>
                  ))}

                  <button type="submit" className="btn btn-primary">Enviar Respuestas</button>

                  {resultadoQuiz && (
                    <div className={resultadoQuiz.intento.passed ? 'alert-success' : 'alert-error'} style={{ marginTop: '1rem' }}>
                      <p><strong>{resultadoQuiz.mensaje}</strong></p>
                      <p>
                        Calificación obtenida: <strong>{resultadoQuiz.intento.score}%</strong> ({resultadoQuiz.resumen.aciertos} de {resultadoQuiz.resumen.total_preguntas} aciertos)
                      </p>
                    </div>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}