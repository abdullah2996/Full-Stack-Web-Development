import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('products')
export class ProductEntity {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id: number;

  @Column({ name: 'seller_id', type: 'int' })
  sellerId: number;

  @Column({ length: 80 })
  name: string;

  @Column({ length: 40 })
  category: string;

  @Column({ length: 60 })
  city: string;

  @Column({ type: 'int' })
  price: number;

  @Column({ type: 'int', default: 1 })
  stock: number;

  // NUMERIC comes back from pg as text ("4.8"), so convert it to a number
  @Column({
    type: 'numeric',
    precision: 2,
    scale: 1,
    default: 0,
    transformer: { to: (v: number) => v, from: (v: string) => parseFloat(v) },
  })
  rating: number;

  @Column({ length: 500 })
  description: string;

  @Column({ length: 10, default: '🎁' })
  emoji: string;
}
