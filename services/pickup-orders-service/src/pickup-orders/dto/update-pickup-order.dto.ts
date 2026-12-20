import { IsIn } from 'class-validator';
export const stages = ['Pending', 'Preparing', 'Ready', 'PickedUp'] as const;
export class UpdatePickupOrderDto {
  @IsIn(stages.slice(1)) status: (typeof stages)[number];
}
