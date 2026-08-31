import { templates } from '../data/store';
import { Template } from '../models/template.model';
import { PostType } from '../models/post.model';

export class TemplatesService {
  findAll(type?: PostType): Template[] {
    if (type) {
      return templates.filter((t) => t.type === type);
    }
    return templates;
  }

  findById(id: string): Template | undefined {
    return templates.find((t) => t.id === id);
  }
}

export const templatesService = new TemplatesService();
