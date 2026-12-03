import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('reviews')
export class ReviewEntity {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id: number;

  @Column({ name: 'product_id', type: 'int' })
  productId: number;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId: number | null;

  @Column({ name: 'user_name', length: 60 })
  userName: string;

  @Column({ type: 'int' })
  rating: number;

  @Column({ length: 500 })
  comment: string;

  // a DATE column comes back as "2026-09-12" (plain text), same as before
  @Column({ name: 'review_date', type: 'date', default: () => 'CURRENT_DATE' })
  date: string;
}
