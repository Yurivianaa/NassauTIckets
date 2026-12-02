import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Nav from './components/Nav.jsx';
import Totem from './pages/Totem.jsx';
import Panel from './pages/Panel.jsx';
import Login from './pages/Login.jsx';
import Attendant from './pages/Attendant.jsx';
import Manager from './pages/Manager.jsx';

function Private({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/atendente" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Nav />
        <main id="conteudo">
          <Routes>
            <Route path="/" element={<Totem />} />
            <Route path="/painel" element={<Panel />} />
            <Route path="/login" element={<Login />} />
            <Route path="/atendente" element={<Private><Attendant /></Private>} />
            <Route path="/gestor" element={<Private roles={['GESTOR']}><Manager /></Private>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}
