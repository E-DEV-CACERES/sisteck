import { Router } from 'express';
import { postsController } from '../controllers/posts.controller';
import { asyncHandler } from '../utils/asyncHandler';
import { checkPlanLimit } from '../middleware/checkPlanLimit';

const router = Router();

router.post('/generate', checkPlanLimit('text'), asyncHandler((req, res) => postsController.generate(req, res)));
router.post('/generate-image', checkPlanLimit('image'), asyncHandler((req, res) => postsController.generateImage(req, res)));
router.post('/schedule', asyncHandler((req, res) => postsController.schedule(req, res)));
router.get('/scheduled', (req, res) => postsController.getScheduled(req, res));
router.post('/:id/publish', asyncHandler((req, res) => postsController.publish(req, res)));
router.get('/', (req, res) => postsController.getAll(req, res));
router.get('/:id', (req, res) => postsController.getById(req, res));
router.post('/', (req, res) => postsController.create(req, res));
router.put('/:id', (req, res) => postsController.update(req, res));
router.delete('/:id', (req, res) => postsController.delete(req, res));

export default router;
