import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class AddItemDto {
  @IsInt()
  @Min(1)
  productId!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  quantity?: number;
}
