import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BookOpen, LogOut, Award, Heart, LayoutDashboard } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-brand">
          <BookOpen size={22} />
          <span>CURSOS PARA FARMEAR AURA</span>
        </Link>

        <div className="nav-links">
          <Link to="/">Cursos</Link>
          <Link to="/verificar">Verificar Certificado</Link>

          {!user && (
            <>
              <Link to="/login" className="btn btn-outline">Tienes cuenta?</Link>
              <Link to="/registro" className="btn btn-primary">Primera vez?</Link>
            </>
          )}

          {user && user.role === 'ALUMNO' && (
            <>
              <Link to="/mis-cursos">Mis Cursos</Link>
              <Link to="/mis-certificados">
                <Award size={16} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Certificados
              </Link>
            </>
          )}

          {user && (
            <Link to="/favoritos">
              <Heart size={16} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Favoritos
            </Link>
          )}

          {user && (user.role === 'INSTRUCTOR' || user.role === 'ADMIN') && (
            <Link to="/instructor">
              <LayoutDashboard size={16} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Panel Instructor
            </Link>
          )}

          {user && (
            <div className="nav-user">
              <span className="badge">{user.name} ({user.role})</span>
              <button onClick={handleLogout} className="btn btn-danger" title="Cerrar sesión">
                <LogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
