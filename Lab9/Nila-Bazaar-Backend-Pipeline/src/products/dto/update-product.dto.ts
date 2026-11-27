import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';

// same fields as CreateProductDto, but every one is optional
export class UpdateProductDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 80)
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  category?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  city?: string;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(10000000)
  price?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  stock?: number;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(20, 500)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  emoji?: string;
}
