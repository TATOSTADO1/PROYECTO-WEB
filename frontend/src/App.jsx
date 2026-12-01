import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Vistas públicas
import Catalogo from './pages/public/Catalogo';
import Login from './pages/public/Login';
import Registro from './pages/public/Registro';
import VerificarCertificado from './pages/public/VerificarCertificado';

// Vistas de estudiante
import MisCursos from './pages/student/MisCursos';
import ReproductorCurso from './pages/student/ReproductorCurso';
import MisCertificados from './pages/student/MisCertificados';
import Favoritos from './pages/student/Favoritos';

// Vistas de instructor
import PanelInstructor from './pages/instructor/PanelInstructor';
import GestionCurso from './pages/instructor/GestionCurso';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/" element={<Catalogo />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/verificar" element={<VerificarCertificado />} />
        <Route path="/verificar/:codigo" element={<VerificarCertificado />} />

        {/* Rutas del Estudiante */}
        <Route
          path="/mis-cursos"
          element={
            <ProtectedRoute allowedRoles={['ALUMNO']}>
              <MisCursos />
            </ProtectedRoute>
          }
        />
        <Route
          path="/curso/:courseId/inscripcion/:enrollmentId"
          element={
            <ProtectedRoute allowedRoles={['ALUMNO']}>
              <ReproductorCurso />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mis-certificados"
          element={
            <ProtectedRoute allowedRoles={['ALUMNO']}>
              <MisCertificados />
            </ProtectedRoute>
          }
        />
        <Route
          path="/favoritos"
          element={
            <ProtectedRoute>
              <Favoritos />
            </ProtectedRoute>
          }
        />

        {/* Rutas del Instructor */}
        <Route
          path="/instructor"
          element={
            <ProtectedRoute allowedRoles={['INSTRUCTOR', 'ADMIN']}>
              <PanelInstructor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/nuevo-curso"
          element={
            <ProtectedRoute allowedRoles={['INSTRUCTOR', 'ADMIN']}>
              <GestionCurso />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/curso/:id"
          element={
            <ProtectedRoute allowedRoles={['INSTRUCTOR', 'ADMIN']}>
              <GestionCurso />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}
