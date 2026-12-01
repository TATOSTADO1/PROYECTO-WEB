import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { Edit, Trash2, Save, X, PlusCircle, HelpCircle } from 'lucide-react';

const crearPreguntaVacia = () => ({
  text: '',
  opciones: [
    { text: '', is_correct: true },
    { text: '', is_correct: false },
  ],
});

export default function GestionCurso() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Estado creación de curso
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('199');

  // Estado curso existente
  const [curso, setCurso] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  // Formulario nuevo módulo
  const [modTitle, setModTitle] = useState('');
  const [modOrder, setModOrder] = useState(1);

  // Formulario nueva lección
  const [moduloSeleccionado, setModuloSeleccionado] = useState('');
  const [lecTitle, setLecTitle] = useState('');
  const [lecType, setLecType] = useState('VIDEO');
  const [lecContent, setLecContent] = useState('');
  const [lecOrder, setLecOrder] = useState(1);

  // Estados para búsqueda en YouTube
  const [busquedaYt, setBusquedaYt] = useState('');
  const [resultadosYt, setResultadosYt] = useState([]);
  const [buscandoYt, setBuscandoYt] = useState(false);

  // Estados para edición en línea de módulo y lección
  const [moduloEditando, setModuloEditando] = useState(null);
  const [leccionEditando, setLeccionEditando] = useState(null);

  // Formulario dinámico de Quiz (múltiples preguntas y opciones)
  const [quizLessonId, setQuizLessonId] = useState('');
  const [quizTitle, setQuizTitle] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [preguntas, setPreguntas] = useState([crearPreguntaVacia()]);

  const cargarDetalleCurso = async (cursoId) => {
    const res = await api.get(`/cursos/${cursoId}`);
    setCurso(res.data);
    setModOrder((res.data.modulos?.length || 0) + 1);

    const existeSeleccionado = res.data.modulos?.some(
      (m) => String(m.id) === String(moduloSeleccionado)
    );
    if (res.data.modulos?.length > 0 && !existeSeleccionado) {
      setModuloSeleccionado(res.data.modulos[0].id);
    } else if (!res.data.modulos || res.data.modulos.length === 0) {
      setModuloSeleccionado('');
    }
  };

  useEffect(() => {
    if (id) {
      cargarDetalleCurso(id);
    }
  }, [id]);

  const handleBuscarYoutube = async () => {
    if (!busquedaYt.trim()) return;
    setBuscandoYt(true);
    setError('');
    try {
      const res = await api.get('/cursos/youtube/buscar', {
        params: { q: busquedaYt.trim() },
      });
      setResultadosYt(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo buscar en YouTube.');
    } finally {
      setBuscandoYt(false);
    }
  };

  const seleccionarVideoYoutube = (video) => {
    setLecContent(video.url);
    if (!lecTitle.trim()) {
      setLecTitle(video.titulo);
    }
    setResultadosYt([]);
    setBusquedaYt('');
  };

  // --- Funciones para manipular preguntas y opciones dinámicas ---
  const abrirConfiguradorQuiz = (lessonId, lessonTitle) => {
    setError('');
    setMensaje('');
    setQuizLessonId(lessonId);
    setQuizTitle(`Examen: ${lessonTitle}`);
    setPassingScore(70);
    setPreguntas([crearPreguntaVacia()]);
  };

  const agregarPregunta = () => {
    setPreguntas([...preguntas, crearPreguntaVacia()]);
  };

  const eliminarPregunta = (qIndex) => {
    if (preguntas.length <= 1) return;
    setPreguntas(preguntas.filter((_, idx) => idx !== qIndex));
  };

  const actualizarTextoPregunta = (qIndex, texto) => {
    const copia = [...preguntas];
    copia[qIndex] = { ...copia[qIndex], text: texto };
    setPreguntas(copia);
  };

  const agregarOpcion = (qIndex) => {
    const copia = [...preguntas];
    copia[qIndex] = {
      ...copia[qIndex],
      opciones: [...copia[qIndex].opciones, { text: '', is_correct: false }],
    };
    setPreguntas(copia);
  };

  const eliminarOpcion = (qIndex, oIndex) => {
    const opcionesActuales = preguntas[qIndex].opciones;
    if (opcionesActuales.length <= 2) return;

    const filtradas = opcionesActuales.filter((_, idx) => idx !== oIndex);
    // Garantizar que siempre quede al menos una opción marcada como correcta
    if (!filtradas.some((opt) => opt.is_correct)) {
      filtradas[0].is_correct = true;
    }

    const copia = [...preguntas];
    copia[qIndex] = { ...copia[qIndex], opciones: filtradas };
    setPreguntas(copia);
  };

  const actualizarTextoOpcion = (qIndex, oIndex, texto) => {
    const copia = [...preguntas];
    const nuevasOpciones = copia[qIndex].opciones.map((opt, idx) =>
      idx === oIndex ? { ...opt, text: texto } : opt
    );
    copia[qIndex] = { ...copia[qIndex], opciones: nuevasOpciones };
    setPreguntas(copia);
  };

  const marcarOpcionCorrecta = (qIndex, oIndex) => {
    const copia = [...preguntas];
    const nuevasOpciones = copia[qIndex].opciones.map((opt, idx) => ({
      ...opt,
      is_correct: idx === oIndex,
    }));
    copia[qIndex] = { ...copia[qIndex], opciones: nuevasOpciones };
    setPreguntas(copia);
  };

  // --- Peticiones a la API ---
  const handleCrearCurso = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/cursos', {
        title,
        description,
        price: Number(price),
        published: true,
        instructor_id: user.id,
      });
      navigate(`/instructor/curso/${res.data.curso.id}`);
    } catch (err) {
      setError('No se pudo crear el curso.');
    }
  };

  const handleCrearModulo = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await api.post(`/cursos/${id}/modulos`, {
        title: modTitle,
        order: Number(modOrder),
      });
      setModTitle('');
      setMensaje('Módulo agregado correctamente.');
      cargarDetalleCurso(id);
    } catch (err) {
      setError('Error al crear el módulo.');
    }
  };

  const handleGuardarEdicionModulo = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await api.put(`/cursos/modulos/${moduloEditando.id}`, {
        title: moduloEditando.title,
        order: Number(moduloEditando.order),
      });
      setModuloEditando(null);
      setMensaje('Módulo actualizado correctamente.');
      cargarDetalleCurso(id);
    } catch (err) {
      setError('Error al actualizar el módulo.');
    }
  };

  const handleEliminarModulo = async (moduloId) => {
    if (!window.confirm('¿Eliminar este módulo y todas sus lecciones?')) return;
    setError('');
    setMensaje('');
    try {
      await api.delete(`/cursos/modulos/${moduloId}`);
      if (moduloEditando?.id === moduloId) setModuloEditando(null);
      setMensaje('Módulo eliminado correctamente.');
      cargarDetalleCurso(id);
    } catch (err) {
      setError('Error al eliminar el módulo.');
    }
  };

  const handleCrearLeccion = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      const res = await api.post(`/cursos/modulos/${moduloSeleccionado}/lecciones`, {
        title: lecTitle,
        type: lecType,
        content: lecType === 'QUIZ' ? 'Evaluación del módulo' : lecContent,
        order: Number(lecOrder),
      });
      const nuevaLeccion = res.data.leccion;
      setLecTitle('');
      setLecContent('');
      setMensaje('Lección agregada correctamente.');

      if (lecType === 'QUIZ') {
        abrirConfiguradorQuiz(nuevaLeccion.id, nuevaLeccion.title);
      }
      cargarDetalleCurso(id);
    } catch (err) {
      setError('Error al crear la lección.');
    }
  };

  const handleGuardarEdicionLeccion = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await api.put(`/cursos/lecciones/${leccionEditando.id}`, {
        title: leccionEditando.title,
        type: leccionEditando.type,
        content: leccionEditando.type === 'QUIZ' ? 'Evaluación del módulo' : leccionEditando.content,
        order: Number(leccionEditando.order),
      });
      setLeccionEditando(null);
      setMensaje('Lección actualizada correctamente.');
      cargarDetalleCurso(id);
    } catch (err) {
      setError('Error al actualizar la lección.');
    }
  };

  const handleEliminarLeccion = async (leccionId) => {
    if (!window.confirm('¿Seguro que deseas eliminar esta lección?')) return;
    setError('');
    setMensaje('');
    try {
      await api.delete(`/cursos/lecciones/${leccionId}`);
      if (leccionEditando?.id === leccionId) setLeccionEditando(null);
      if (String(quizLessonId) === String(leccionId)) setQuizLessonId('');
      setMensaje('Lección eliminada correctamente.');
      cargarDetalleCurso(id);
    } catch (err) {
      setError('Error al eliminar la lección.');
    }
  };

  const handleCrearQuiz = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await api.post('/quizzes', {
        title: quizTitle,
        passing_score: Number(passingScore),
        lesson_id: Number(quizLessonId),
        preguntas,
      });
      setQuizLessonId('');
      setPreguntas([crearPreguntaVacia()]);
      setMensaje(`Examen guardado correctamente con ${preguntas.length} pregunta(s).`);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar el examen.');
    }
  };

  // Vista 1: Formulario inicial cuando aún no existe el curso
  if (!id) {
    return (
      <div className="container">
        <div className="card form-card" style={{ maxWidth: '600px' }}>
          <Link to="/instructor" style={{ fontSize: '0.9rem', color: 'var(--coffee-600)', textDecoration: 'none' }}>
            ← Volver al Panel
          </Link>
          <h2 style={{ margin: '0.6rem 0 1rem' }}>Crear Nuevo Curso</h2>
          {error && <div className="alert-error">{error}</div>}

          <form onSubmit={handleCrearCurso}>
            <div className="form-group">
              <label>Título del curso</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Descripción</label>
              <textarea rows="3" value={description} onChange={(e) => setDescription(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Precio ($ MXN)</label>
              <input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Guardar y Continuar al Temario
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Vista 2: Gestión de módulos, lecciones y quizzes del curso creado
  return (
    <div className="container">
      <Link to="/instructor" style={{ fontSize: '0.9rem', color: 'var(--coffee-600)', textDecoration: 'none' }}>
        ← Volver al Panel del Instructor
      </Link>
      <h1 style={{ marginTop: '0.4rem' }}>Gestionar Temario: {curso?.title}</h1>

      {mensaje && <div className="alert-success" style={{ marginTop: '1rem' }}>{mensaje}</div>}
      {error && <div className="alert-error" style={{ marginTop: '1rem' }}>{error}</div>}

      <div className="grid">
        {/* Bloque 1: Agregar Módulo */}
        <div className="card">
          <h3>1. Agregar Módulo</h3>
          <form onSubmit={handleCrearModulo} style={{ marginTop: '1rem' }}>
            <div className="form-group">
              <label>Nombre del módulo</label>
              <input
                type="text"
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                placeholder="Ej. Módulo 1: Introducción"
                required
              />
            </div>
            <div className="form-group">
              <label>Orden</label>
              <input type="number" min="1" value={modOrder} onChange={(e) => setModOrder(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Agregar Módulo</button>
          </form>
        </div>

        {/* Bloque 2: Agregar Lección */}
        <div className="card">
          <h3>2. Agregar Lección</h3>
          {curso?.modulos?.length === 0 ? (
            <p style={{ color: 'var(--coffee-muted)', marginTop: '0.8rem' }}>Primero crea un módulo para poder añadir lecciones.</p>
          ) : (
            <form onSubmit={handleCrearLeccion} style={{ marginTop: '1rem' }}>
              <div className="form-group">
                <label>Módulo destino</label>
                <select value={moduloSeleccionado} onChange={(e) => setModuloSeleccionado(e.target.value)} required>
                  {curso?.modulos?.map((m) => (
                    <option key={m.id} value={m.id}>{m.order}. {m.title}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Título de la lección</label>
                <input type="text" value={lecTitle} onChange={(e) => setLecTitle(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Tipo de contenido</label>
                <select value={lecType} onChange={(e) => setLecType(e.target.value)}>
                  <option value="VIDEO">VIDEO (Enlace de YouTube)</option>
                  <option value="TEXTO">TEXTO (Lectura)</option>
                  <option value="QUIZ">QUIZ (Evaluación)</option>
                </select>
              </div>
              {lecType !== 'QUIZ' && (
                <div className="form-group">
                  {lecType === 'VIDEO' && (
                    <div style={{ background: 'var(--coffee-100)', padding: '0.75rem', borderRadius: '6px', marginBottom: '0.8rem' }}>
                      <label style={{ fontSize: '0.85rem', color: 'var(--coffee-900)' }}>
                        Buscar video directamente en YouTube:
                      </label>
                      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.3rem' }}>
                        <input
                          type="text"
                          value={busquedaYt}
                          onChange={(e) => setBusquedaYt(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleBuscarYoutube();
                            }
                          }}
                          placeholder="Ej. Curso PostgreSQL desde cero"
                        />
                        <button
                          type="button"
                          onClick={handleBuscarYoutube}
                          disabled={buscandoYt}
                          className="btn btn-primary"
                        >
                          {buscandoYt ? '...' : 'Buscar'}
                        </button>
                      </div>

                      {resultadosYt.length > 0 && (
                        <div style={{ marginTop: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: '240px', overflowY: 'auto' }}>
                          {resultadosYt.map((vid) => (
                            <div
                              key={vid.videoId}
                              onClick={() => seleccionarVideoYoutube(vid)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.6rem',
                                background: 'white',
                                padding: '0.4rem',
                                borderRadius: '6px',
                                border: '1px solid var(--coffee-200)',
                                cursor: 'pointer',
                              }}
                            >
                              <img
                                src={vid.miniatura}
                                alt={vid.titulo}
                                style={{ width: '80px', height: '45px', objectFit: 'cover', borderRadius: '4px' }}
                              />
                              <div style={{ flex: 1, overflow: 'hidden' }}>
                                <p style={{ fontSize: '0.82rem', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {vid.titulo}
                                </p>
                                <span style={{ fontSize: '0.75rem', color: 'var(--coffee-muted)' }}>{vid.canal}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <label>{lecType === 'VIDEO' ? 'URL del video' : 'Contenido de la lectura'}</label>
                  <textarea rows="2" value={lecContent} onChange={(e) => setLecContent(e.target.value)} required />
                </div>
              )}
              <div className="form-group">
                <label>Orden</label>
                <input type="number" min="1" value={lecOrder} onChange={(e) => setLecOrder(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Agregar Lección</button>
            </form>
          )}
        </div>
      </div>

      {/* Bloque 3: Configurador dinámico de Quiz */}
      {quizLessonId && (
        <div className="card" style={{ marginTop: '1.5rem', border: '2px solid var(--coffee-600)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3>3. Configurar Examen (Lección #{quizLessonId})</h3>
            <button type="button" onClick={() => setQuizLessonId('')} className="btn btn-danger" style={{ padding: '0.35rem 0.7rem', fontSize: '0.85rem' }}>
              <X size={15} /> Cerrar Configurador
            </button>
          </div>

          <form onSubmit={handleCrearQuiz} style={{ marginTop: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Título del examen</label>
                <input type="text" value={quizTitle} onChange={(e) => setQuizTitle(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Puntaje mínimo para aprobar (%)</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={passingScore}
                  onChange={(e) => setPassingScore(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Listado dinámico de preguntas */}
            {preguntas.map((preg, qIndex) => (
              <div
                key={qIndex}
                style={{
                  marginTop: '1rem',
                  padding: '1rem',
                  backgroundColor: 'var(--coffee-50)',
                  border: '1px solid var(--coffee-200)',
                  borderRadius: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                  <strong style={{ color: 'var(--coffee-900)' }}>Pregunta {qIndex + 1}</strong>
                  {preguntas.length > 1 && (
                    <button
                      type="button"
                      onClick={() => eliminarPregunta(qIndex)}
                      className="btn btn-danger"
                      style={{ padding: '0.25rem 0.55rem', fontSize: '0.8rem' }}
                    >
                      <Trash2 size={13} /> Quitar Pregunta
                    </button>
                  )}
                </div>

                <div className="form-group">
                  <input
                    type="text"
                    value={preg.text}
                    onChange={(e) => actualizarTextoPregunta(qIndex, e.target.value)}
                    placeholder="Escribe el enunciado de la pregunta..."
                    required
                  />
                </div>

                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.4rem', color: 'var(--coffee-700)' }}>
                  Opciones (marca el círculo de la respuesta correcta):
                </label>

                {preg.opciones.map((opt, oIndex) => (
                  <div
                    key={oIndex}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <input
                      type="radio"
                      name={`correcta_pregunta_${qIndex}`}
                      checked={opt.is_correct}
                      onChange={() => marcarOpcionCorrecta(qIndex, oIndex)}
                      title="Marcar como respuesta correcta"
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) => actualizarTextoOpcion(qIndex, oIndex, e.target.value)}
                      placeholder={`Opción ${oIndex + 1}`}
                      style={{
                        flex: 1,
                        padding: '0.5rem',
                        borderRadius: '6px',
                        border: opt.is_correct ? '1.5px solid var(--coffee-600)' : '1px solid var(--coffee-200)',
                        backgroundColor: opt.is_correct ? 'var(--coffee-50)' : 'white',
                      }}
                      required
                    />
                    {preg.opciones.length > 2 && (
                      <button
                        type="button"
                        onClick={() => eliminarOpcion(qIndex, oIndex)}
                        className="btn btn-danger"
                        style={{ padding: '0.4rem 0.55rem' }}
                        title="Eliminar opción"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => agregarOpcion(qIndex)}
                  className="btn btn-primary"
                  style={{ marginTop: '0.4rem', padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                >
                  <PlusCircle size={14} /> Agregar Opción
                </button>
              </div>
            ))}

            <div style={{ display: 'flex', gap: '0.8rem', marginTop: '1.2rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={agregarPregunta} className="btn btn-primary">
                <PlusCircle size={16} /> Agregar Pregunta
              </button>

              <button type="submit" className="btn btn-success">
                <Save size={16} /> Guardar Examen ({preguntas.length} {preguntas.length === 1 ? 'pregunta' : 'preguntas'})
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Temario Actual con Edición y Eliminación */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3>Temario del Curso (Editar / Eliminar)</h3>

        {curso?.modulos?.length === 0 ? (
          <p style={{ color: 'var(--coffee-muted)', marginTop: '0.8rem' }}>Aún no hay módulos creados en este curso.</p>
        ) : (
          curso?.modulos?.map((m) => (
            <div
              key={m.id}
              style={{
                marginTop: '1.2rem',
                padding: '1rem',
                border: '1px solid var(--coffee-200)',
                borderRadius: '8px',
                backgroundColor: 'var(--coffee-50)',
              }}
            >
              {/* Cabecera del Módulo o Formulario de Edición */}
              {moduloEditando?.id === m.id ? (
                <form onSubmit={handleGuardarEdicionModulo} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="number"
                    min="1"
                    value={moduloEditando.order}
                    onChange={(e) => setModuloEditando({ ...moduloEditando, order: e.target.value })}
                    style={{ width: '75px', padding: '0.45rem', borderRadius: '6px', border: '1px solid var(--coffee-200)' }}
                    required
                  />
                  <input
                    type="text"
                    value={moduloEditando.title}
                    onChange={(e) => setModuloEditando({ ...moduloEditando, title: e.target.value })}
                    style={{ flex: 1, minWidth: '200px', padding: '0.45rem', borderRadius: '6px', border: '1px solid var(--coffee-200)' }}
                    required
                  />
                  <button type="submit" className="btn btn-success">
                    <Save size={15} /> Guardar
                  </button>
                  <button type="button" onClick={() => setModuloEditando(null)} className="btn btn-danger">
                    <X size={15} /> Cancelar
                  </button>
                </form>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1.05rem', color: 'var(--coffee-900)' }}>
                    {m.order}. {m.title}
                  </strong>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      onClick={() => setModuloEditando({ id: m.id, title: m.title, order: m.order })}
                      className="btn btn-primary"
                      style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                    >
                      <Edit size={14} /> Editar Módulo
                    </button>
                    <button
                      onClick={() => handleEliminarModulo(m.id)}
                      className="btn btn-danger"
                      style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                    >
                      <Trash2 size={14} /> Eliminar
                    </button>
                  </div>
                </div>
              )}

              {/* Lista de Lecciones del Módulo */}
              <div style={{ marginTop: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {m.lecciones.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--coffee-muted)', marginLeft: '0.5rem' }}>Sin lecciones en este módulo.</p>
                ) : (
                  m.lecciones.map((l) => (
                    <div
                      key={l.id}
                      style={{
                        background: 'white',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '6px',
                        border: '1px solid var(--coffee-border)',
                      }}
                    >
                      {leccionEditando?.id === l.id ? (
                        <form onSubmit={handleGuardarEdicionLeccion}>
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                            <input
                              type="number"
                              min="1"
                              value={leccionEditando.order}
                              onChange={(e) => setLeccionEditando({ ...leccionEditando, order: e.target.value })}
                              style={{ width: '70px', padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--coffee-200)' }}
                              required
                            />
                            <input
                              type="text"
                              value={leccionEditando.title}
                              onChange={(e) => setLeccionEditando({ ...leccionEditando, title: e.target.value })}
                              style={{ flex: 1, minWidth: '180px', padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--coffee-200)' }}
                              required
                            />
                            <select
                              value={leccionEditando.type}
                              onChange={(e) => setLeccionEditando({ ...leccionEditando, type: e.target.value })}
                              style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--coffee-200)' }}
                            >
                              <option value="VIDEO">VIDEO</option>
                              <option value="TEXTO">TEXTO</option>
                              <option value="QUIZ">QUIZ</option>
                            </select>
                          </div>

                          {leccionEditando.type !== 'QUIZ' && (
                            <div style={{ marginBottom: '0.5rem' }}>
                              <textarea
                                rows="2"
                                value={leccionEditando.content}
                                onChange={(e) => setLeccionEditando({ ...leccionEditando, content: e.target.value })}
                                style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--coffee-200)' }}
                                required
                              />
                            </div>
                          )}

                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button type="submit" className="btn btn-success" style={{ padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}>
                              <Save size={14} /> Guardar Cambios
                            </button>
                            <button
                              type="button"
                              onClick={() => setLeccionEditando(null)}
                              className="btn btn-danger"
                              style={{ padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                            >
                              <X size={14} /> Cancelar
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <div>
                            <span>
                              {l.order}. {l.title}{' '}
                              <span style={{ fontSize: '0.75rem', background: 'var(--coffee-border)', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: '600' }}>
                                {l.type}
                              </span>
                            </span>
                            {l.type !== 'QUIZ' && (
                              <p style={{ fontSize: '0.8rem', color: 'var(--coffee-muted)', marginTop: '0.2rem', wordBreak: 'break-all' }}>
                                {l.content}
                              </p>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            {l.type === 'QUIZ' && (
                              <button
                                onClick={() => abrirConfiguradorQuiz(l.id, l.title)}
                                className="btn btn-success"
                                style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                              >
                                <HelpCircle size={13} /> Configurar Examen
                              </button>
                            )}
                            <button
                              onClick={() =>
                                setLeccionEditando({
                                  id: l.id,
                                  title: l.title,
                                  type: l.type,
                                  content: l.content,
                                  order: l.order,
                                })
                              }
                              className="btn btn-primary"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                            >
                              <Edit size={13} /> Editar
                            </button>
                            <button
                              onClick={() => handleEliminarLeccion(l.id)}
                              className="btn btn-danger"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}