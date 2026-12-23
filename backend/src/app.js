import { ENV } from './config/env.js';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import routes from './routes/index.js';
import { errorHandler } from './middlewares/error.middleware.js';

const app = express();

// Middlewares globaux
app.use(
  cors({
    origin: ENV.CORS_ORIGIN.split(',').map(v=>v.trim()).filter(v=>v && v !== '*'),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.disable('x-powered-by');
app.use((req,res,next)=>{
  res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
  next();
});
if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy',1);
const attempts = new Map();
setInterval(()=>{ for (const [key,v] of attempts) if (v.until <= Date.now()) attempts.delete(key); },60000).unref();
app.use(['/api/auth/login','/api/tracking'],(req,res,next)=>{
  const key = req.baseUrl.toLowerCase() + req.ip;
  let v = attempts.get(key);
  if (!v || v.until <= Date.now()) attempts.set(key,v={count:0,until:Date.now()+60000});
  if (++v.count > (key.includes('login') ? 15 : 90)) return res.status(429).json({message:'Trop de requêtes. Réessayez dans une minute.'});
  next();
});
app.use(express.json({limit:'1mb'}));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(':method :status :response-time ms'));

// Déclaration des routes de l'API
app.use('/api', routes);

// Gestion 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route introuvable : ${req.method} ${req.originalUrl}`,
  });
});

// Middleware d'erreur global
app.use(errorHandler);

export default app;
