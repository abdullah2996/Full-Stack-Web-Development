import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../../common/roles';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id: number;

  @Column({ length: 60 })
  name: string;

  @Column({ length: 120, unique: true })
  email: string;

  @Column({ length: 20 })
  phone: string;

  @Column({ name: 'password_hash', length: 100 })
  passwordHash: string;

  @Column({ type: 'varchar', length: 10 })
  role: Role;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
