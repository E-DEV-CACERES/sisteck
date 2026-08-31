import { Router } from 'express';
import { teamController } from '../controllers/team.controller';
import { requireRole } from '../middleware/requireRole';
import { validateBody } from '../middleware/validate';
import {
  acceptInvitationSchema,
  createInvitationSchema,
  updateMemberRoleSchema,
} from '../validators/team.validator';

const router = Router();

router.get('/members', (req, res) => teamController.listMembers(req, res));
router.get('/invitations', requireRole('owner', 'admin'), (req, res) =>
  teamController.listInvitations(req, res));
router.post(
  '/invitations',
  requireRole('owner', 'admin'),
  validateBody(createInvitationSchema),
  (req, res) => teamController.createInvitation(req, res),
);
router.delete(
  '/invitations/:id',
  requireRole('owner', 'admin'),
  (req, res) => teamController.cancelInvitation(req, res),
);
router.post(
  '/invitations/accept',
  validateBody(acceptInvitationSchema),
  (req, res) => teamController.acceptInvitation(req, res),
);
router.delete(
  '/members/:userId',
  requireRole('owner', 'admin'),
  (req, res) => teamController.removeMember(req, res),
);
router.patch(
  '/members/:userId',
  requireRole('owner'),
  validateBody(updateMemberRoleSchema),
  (req, res) => teamController.updateMemberRole(req, res),
);

export default router;
