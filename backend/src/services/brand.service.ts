import { brandRepository } from '../db/repositories/brand.repository';
import { BrandConfig } from '../models/brand.model';

export class BrandService {
  async get(organizationId: string): Promise<BrandConfig> {
    return brandRepository.get(organizationId);
  }

  async update(organizationId: string, config: Partial<BrandConfig>): Promise<BrandConfig> {
    return brandRepository.update(organizationId, config);
  }
}

export const brandService = new BrandService();
