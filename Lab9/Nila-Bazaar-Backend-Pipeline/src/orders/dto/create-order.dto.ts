import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';

export class CreateOrderDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 60)
  name!: string;

  @Matches(/^03[0-9]{2}-?[0-9]{7}$/, { message: 'phone must look like 0300-1234567' })
  phone!: string;

  @IsString()
  @Length(5, 200)
  address!: string;

  @IsString()
  @Length(2, 60)
  city!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  zip?: string;

  @IsIn(['cod', 'jazz', 'easy', 'card'], { message: 'payment must be cod, jazz, easy or card' })
  payment!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  coupon?: string;
}
