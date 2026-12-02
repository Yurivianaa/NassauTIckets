import { createContext, useContext, useState } from 'react';
import { api } from '../services/api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('user') || 'null'));

  const login = async (form) => {
    const r = await api.login(form);
    sessionStorage.setItem('token', r.token);
    sessionStorage.setItem('user', JSON.stringify(r.user));
    setUser(r.user);
  };
  const logout = () => { sessionStorage.clear(); setUser(null); };

  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}
