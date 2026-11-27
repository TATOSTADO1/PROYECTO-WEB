import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

export default function Registro() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('ALUMNO');
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Por favor ingresa tu nombre completo.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      setError('El correo ingresado no tiene un formato válido (ejemplo: nombre@dominio.com).');
      return;
    }

    if (password.length < 3) {
      setError('La contraseña debe tener al menos 3 caracteres.');
      return;
    }

    try {
      const res = await api.post('/autenticacion/registro', {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      const usuario = res.data.usuario;
      login(usuario);

      if (usuario.role === 'INSTRUCTOR') {
        navigate('/instructor');
      } else {
        navigate('/mis-cursos');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo completar el registro');
    }
  };

  return (
    <div className="container">
      <div className="card form-card">
        <h2 style={{ marginBottom: '1rem' }}>Crear Cuenta</h2>
        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label>Nombre completo</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre"
            />
          </div>

          <div className="form-group">
            <label>Correo electrónico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@ejemplo.com"
            />
          </div>

          <div className="form-group">
            <label>Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <div className="form-group">
            <label>Tipo de cuenta (Rol)</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="ALUMNO">Alumno (Comprar y tomar cursos)</option>
              <option value="INSTRUCTOR">Instructor (Crear y vender cursos)</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Registrarme
          </button>
        </form>

        <p style={{ marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center' }}>
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
}