import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

// one row per login (refresh-token session)
@Entity('sessions')
export class SessionEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @Column({ name: 'refresh_token_hash', type: 'varchar', length: 100, nullable: true })
  refreshTokenHash: string | null;

  // bigint comes back from pg as a string, so convert it to a number
  @Column({
    name: 'expires_at',
    type: 'bigint',
    default: 0,
    transformer: { to: (v: number) => v, from: (v: string) => Number(v) },
  })
  expiresAt: number;

  @Column({ default: false })
  revoked: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
