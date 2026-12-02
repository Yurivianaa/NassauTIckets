import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes.js';
import { discardExpired } from './service.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '50kb' }));
app.use('/api', routes);

// Falhas de banco/infra => 503, para o frontend entrar em modo degradado
app.use((e, _req, res, _next) => {
  if (e.status) return res.status(e.status).json({ error: e.message });
  console.error(e);
  res.status(503).json({ error: 'Serviço temporariamente indisponível' });
});

setInterval(() => discardExpired().catch(() => {}), 60_000);
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`nassauTickets API em http://localhost:${port}/api`));
