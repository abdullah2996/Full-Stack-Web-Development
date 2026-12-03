import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CartQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(20)
  coupon?: string;
}
