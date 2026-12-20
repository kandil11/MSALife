import { Type } from 'class-transformer';
import {
  IsMongoId,
  IsInt,
  Min,
  Max,
  IsArray,
  ArrayMinSize,
  ArrayMaxSize,
  ValidateNested,
  IsObject,
  ArrayUnique,
} from 'class-validator';
class Line {
  @IsMongoId() itemId: string;
  @IsInt() @Min(1) @Max(20) quantity: number;
}
export class CreatePickupOrderDto {
  @IsMongoId() outletId: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ArrayUnique((line) => line?.itemId)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => Line)
  items: Line[];
}
