import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Nav() {
  const { user, logout } = useAuth();
  return (
    <header className="nav">
      <a className="skip" href="#conteudo">Ir para o conteúdo</a>
      <strong className="brand">nassauTickets</strong>
      <nav aria-label="Principal">
        <NavLink to="/" end>Totem</NavLink>
        <NavLink to="/painel">Painel</NavLink>
        {user && <NavLink to="/atendente">Atendimento</NavLink>}
        {user?.role === 'GESTOR' && <NavLink to="/gestor">Gestão</NavLink>}
        {user ? <button className="link" onClick={logout}>Sair ({user.name})</button> : <NavLink to="/login">Entrar</NavLink>}
      </nav>
    </header>
  );
}
