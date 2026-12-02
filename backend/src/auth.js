import jwt from 'jsonwebtoken';

const secret = () => process.env.JWT_SECRET || 'dev-secret';
export const sign = (user) => jwt.sign(user, secret(), { expiresIn: '10h' });

// auth()            -> qualquer usuário logado
// auth(['GESTOR'])  -> apenas os perfis informados
export const auth = (roles) => (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const user = jwt.verify(token, secret());
    if (roles && !roles.includes(user.role)) return res.status(403).json({ error: 'Acesso negado' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Não autenticado' });
  }
};
