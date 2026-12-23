import operations from './operations.js';
import { Router } from 'express';
import authRoutes from './authentification.routes.js';
import userRoutes from './utilisateur.routes.js';
import zoneRoutes from './zone.routes.js';
import orderRoutes from './commande.routes.js';
import deliveryRoutes from './livraison.routes.js';
import trackingRoutes from './suivi.routes.js';
import statsRoutes from './statistiques.routes.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import { notifications } from '../controllers/notifications.js';

const router = Router();
router.get('/notifications', authenticate, authorize('ADMIN', 'SELLER', 'DELIVERY'), notifications);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/zones', zoneRoutes);
router.use('/orders', orderRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/tracking', trackingRoutes);
router.use('/stats', statsRoutes);

// Route de santé (Health check)
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date(),
    service: 'Livreo API',
  });
});

router.use(operations);
export default router;
