import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LostReport } from './schemas/lost-report.schema';
import { CreateLostReportDto } from './dto/create-lost-report.dto';
import { UpdateLostReportDto } from './dto/update-lost-report.dto';

export interface RequestUser {
  sub: string;
  name?: string;
  role?: string;
}

const STAFF_ROLES = ['Admin', 'Vendor/Club Admin'];

function escapeRegex(input: string) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class LostReportsService {
  constructor(@InjectModel(LostReport.name) private readonly reportModel: Model<LostReport>) {}

  async findAll(filters: { status?: string; category?: string; search?: string; reporterId?: string }) {
    const filter: Record<string, any> = {};
    if (filters.status && filters.status !== 'all') filter.status = filters.status;
    if (filters.category && filters.category !== 'All') filter.category = filters.category;
    if (filters.reporterId) filter.reporterId = filters.reporterId;
    if (filters.search) {
      const rx = { $regex: escapeRegex(filters.search), $options: 'i' };
      filter.$or = [{ itemName: rx }, { lastSeenLocation: rx }, { description: rx }];
    }
    return this.reportModel.find(filter).sort({ status: 1, lostDate: -1 }).limit(200).lean();
  }

  async stats() {
    const [byStatus, byCategory] = await Promise.all([
      this.reportModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      this.reportModel.aggregate([
        { $match: { status: 'open' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);
    const counts = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
    return {
      open: counts.open || 0,
      resolved: counts.resolved || 0,
      openByCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
    };
  }

  async findOne(id: string) {
    const report = await this.reportModel.findById(id).lean();
    if (!report) throw new NotFoundException(`Lost report ${id} not found`);
    return report;
  }

  async create(dto: CreateLostReportDto, user: RequestUser) {
    const created = await this.reportModel.create({
      ...dto,
      lostDate: new Date(dto.lostDate),
      reporterId: user.sub,
      reporterName: user.name || 'MSA student',
      status: 'open',
    });
    return created.toObject();
  }

  async update(id: string, dto: UpdateLostReportDto, user: RequestUser) {
    await this.assertCanModify(id, user);
    const payload: Record<string, any> = { ...dto };
    if (dto.lostDate) payload.lostDate = new Date(dto.lostDate);
    if (dto.status === 'resolved') payload.resolvedAt = new Date();
    if (dto.status === 'open') payload.resolvedAt = null;

    return this.reportModel.findByIdAndUpdate(id, { $set: payload }, { new: true }).lean();
  }

  async resolve(id: string, user: RequestUser) {
    await this.assertCanModify(id, user);
    return this.reportModel
      .findByIdAndUpdate(id, { $set: { status: 'resolved', resolvedAt: new Date() } }, { new: true })
      .lean();
  }

  async remove(id: string, user: RequestUser) {
    await this.assertCanModify(id, user);
    await this.reportModel.findByIdAndDelete(id);
    return { deleted: true, id };
  }

  private async assertCanModify(id: string, user: RequestUser) {
    const report = await this.reportModel.findById(id).select('reporterId').lean();
    if (!report) throw new NotFoundException(`Lost report ${id} not found`);
    const isOwner = report.reporterId === user.sub;
    const isStaff = STAFF_ROLES.includes(user.role || '');
    if (!isOwner && !isStaff) {
      throw new ForbiddenException('Only the student who filed this report or campus staff can change it');
    }
  }
}
