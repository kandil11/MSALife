import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Suggestion } from './schemas/suggestion.schema';
import { CreateSuggestionDto } from './dto/create-suggestion.dto';
import { UpdateSuggestionDto, UpdateSuggestionStatusDto } from './dto/update-suggestion.dto';

type JwtUser = { sub: string; name?: string; role?: string };

@Injectable()
export class SuggestionsService {
  constructor(
    @InjectModel(Suggestion.name) private readonly suggestionModel: Model<Suggestion>,
  ) {}

  async findAll(status?: string, department?: string, sort?: string, search?: string) {
    const filter: Record<string, any> = {};
    if (status && status !== 'all') filter.status = status;
    if (department && department !== 'All') filter.department = department;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { body: { $regex: search, $options: 'i' } },
      ];
    }
    const order: Record<string, 1 | -1> =
      sort === 'new' ? { createdAt: -1 } : { upvotes: -1, createdAt: -1 };
    return this.suggestionModel.find(filter).sort(order).lean();
  }

  async findOne(id: string) {
    const suggestion = await this.suggestionModel.findById(id).lean();
    if (!suggestion) {
      throw new NotFoundException(`Suggestion ${id} not found`);
    }
    return suggestion;
  }

  async create(dto: CreateSuggestionDto, user: JwtUser) {
    const created = await this.suggestionModel.create({
      title: dto.title,
      body: dto.body,
      department: dto.department,
      isAnonymous: !!dto.isAnonymous,
      authorUserId: user.sub,
      authorName: dto.isAnonymous ? 'Anonymous student' : user.name || 'MSA Student',
      upvotes: 0,
      upvoterIds: [],
      status: 'submitted',
    });
    const { upvoterIds, ...rest } = created.toObject();
    return rest;
  }

  async update(id: string, dto: UpdateSuggestionDto, user: JwtUser) {
    const existing = await this.suggestionModel.findById(id);
    if (!existing) throw new NotFoundException(`Suggestion ${id} not found`);
    if (existing.authorUserId !== user.sub) {
      throw new ForbiddenException('You can only edit your own suggestions');
    }
    if (existing.status !== 'submitted') {
      throw new ForbiddenException('Suggestions can no longer be edited once under review');
    }
    Object.assign(existing, dto);
    await existing.save();
    return this.findOne(id);
  }

  async updateStatus(id: string, dto: UpdateSuggestionStatusDto) {
    const $set: Record<string, any> = { status: dto.status };
    if (dto.adminResponse !== undefined) $set.adminResponse = dto.adminResponse;
    const updated = await this.suggestionModel.findByIdAndUpdate(id, { $set }, { new: true }).lean();
    if (!updated) throw new NotFoundException(`Suggestion ${id} not found`);
    return updated;
  }

  /** Atomic, idempotent upvote: a student can upvote a suggestion only once. */
  async upvote(id: string, userId: string): Promise<Record<string, any>> {
    const updated = await this.suggestionModel
      .findOneAndUpdate(
        { _id: id, upvoterIds: { $ne: userId } },
        { $addToSet: { upvoterIds: userId }, $inc: { upvotes: 1 } },
        { new: true },
      )
      .lean();
    if (updated) return { ...updated, upvotedByMe: true };
    const existing = await this.findOne(id);
    return { ...existing, upvotedByMe: true };
  }

  async removeUpvote(id: string, userId: string): Promise<Record<string, any>> {
    const updated = await this.suggestionModel
      .findOneAndUpdate(
        { _id: id, upvoterIds: userId },
        { $pull: { upvoterIds: userId }, $inc: { upvotes: -1 } },
        { new: true },
      )
      .lean();
    if (updated) return { ...updated, upvotedByMe: false };
    const existing = await this.findOne(id);
    return { ...existing, upvotedByMe: false };
  }

  /** IDs of suggestions the current student already upvoted (so the UI can highlight them). */
  async myUpvotes(userId: string) {
    const docs = await this.suggestionModel.find({ upvoterIds: userId }).select('_id').lean();
    return docs.map((d) => String(d._id));
  }

  async remove(id: string, user: JwtUser) {
    const existing = await this.suggestionModel.findById(id).lean();
    if (!existing) throw new NotFoundException(`Suggestion ${id} not found`);
    if (user.role !== 'Admin' && existing.authorUserId !== user.sub) {
      throw new ForbiddenException('Only the author or an Admin can delete this suggestion');
    }
    await this.suggestionModel.deleteOne({ _id: id });
    return { deleted: true, id };
  }
}
