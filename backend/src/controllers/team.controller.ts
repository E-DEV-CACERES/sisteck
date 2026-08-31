import type { Request, Response } from 'express';
import { teamService } from '../services/team.service';
import { organizationService } from '../services/organization.service';
import { setRefreshCookie } from '../services/auth.service';
import type { CreateInvitationDto } from '../models/team.model';
import type { MemberRole } from '../models/auth.model';

export class TeamController {
  async listMembers(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = req.user!.organizationId;
      const members = await teamService.listMembers(organizationId);
      const seats = await teamService.getSeatUsage(organizationId);
      res.json({ members, seats });
    } catch {
      res.status(500).json({ error: 'Error al listar miembros' });
    }
  }

  async listInvitations(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = req.user!.organizationId;
      const invitations = await teamService.listInvitations(organizationId);
      res.json({ invitations });
    } catch {
      res.status(500).json({ error: 'Error al listar invitaciones' });
    }
  }

  async createInvitation(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = req.user!.organizationId;
      const result = await teamService.createInvitation(
        organizationId,
        req.user!.id,
        req.body as CreateInvitationDto,
      );
      res.status(201).json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al crear invitación';
      res.status(400).json({ error: message });
    }
  }

  async cancelInvitation(req: Request, res: Response): Promise<void> {
    const organizationId = req.user!.organizationId;
    const { id } = req.params;
    const ok = await teamService.cancelInvitation(organizationId, id);
    if (!ok) {
      res.status(404).json({ error: 'Invitación no encontrada' });
      return;
    }
    res.json({ canceled: true });
  }

  async previewInvitation(req: Request, res: Response): Promise<void> {
    const { token } = req.params;
    const preview = await teamService.previewInvitation(token);
    if (!preview) {
      res.status(404).json({ error: 'Invitación no válida' });
      return;
    }
    res.json(preview);
  }

  async acceptInvitation(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.body as { token: string };
      const accepted = await teamService.acceptInvitation(req.user!.id, token);
      const switched = await organizationService.switchOrganization(req.user!.id, accepted.organizationId);
      if (!switched) {
        res.status(500).json({ error: 'No se pudo cambiar a la organización' });
        return;
      }
      setRefreshCookie(res, switched.refreshToken);
      res.json(switched.auth);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al aceptar invitación';
      res.status(400).json({ error: message });
    }
  }

  async removeMember(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = req.user!.organizationId;
      await teamService.removeMember(organizationId, req.user!.id, req.params.userId);
      res.json({ removed: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al eliminar miembro';
      res.status(400).json({ error: message });
    }
  }

  async updateMemberRole(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = req.user!.organizationId;
      const { role } = req.body as { role: MemberRole };
      await teamService.updateMemberRole(organizationId, req.params.userId, role);
      res.json({ updated: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al actualizar rol';
      res.status(400).json({ error: message });
    }
  }
}

export const teamController = new TeamController();
