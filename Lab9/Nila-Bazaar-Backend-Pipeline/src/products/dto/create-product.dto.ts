import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';

export class CreateProductDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 80)
  name!: string;

  @IsString()
  @IsNotEmpty()
  category!: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsInt()
  @Min(100, { message: 'price must be at least Rs. 100' })
  @Max(10000000)
  price!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  stock?: number;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(20, 500)
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  emoji?: string;
}
