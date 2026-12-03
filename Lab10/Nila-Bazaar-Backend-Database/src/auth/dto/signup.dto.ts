import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, Length, Matches, MinLength } from 'class-validator';
import { Role } from '../../common/roles';

export class SignupDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 60)
  name!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  email!: string;

  @Matches(/^03[0-9]{2}-?[0-9]{7}$/, { message: 'phone must look like 0300-1234567' })
  phone!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsString()
  confirmPassword!: string;

  // people can sign up as customer or seller, never admin
  @IsOptional()
  @IsIn([Role.CUSTOMER, Role.SELLER], { message: 'role must be customer or seller' })
  role?: Role;
}
