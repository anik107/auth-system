import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

/**
 * A single issued refresh token. Only the Argon2 hash of the raw token is
 * stored. Rotations of one login session share a `familyId`, enabling
 * reuse-detection: presenting a token whose hash matches no *active* row in the
 * family means the token was already rotated (or stolen), so the whole family is
 * revoked.
 */
@Entity('refresh_tokens')
@Index(['userId', 'familyId'])
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.refreshTokens, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  /** Argon2 hash of the raw refresh token. */
  @Column({ type: 'varchar' })
  tokenHash!: string;

  /** Session family — all rotations of one login share this id. */
  @Column({ type: 'uuid' })
  familyId!: string;

  /** Unique id (jti) of this specific token, also embedded in the JWT. */
  @Index({ unique: true })
  @Column({ type: 'uuid' })
  jti!: string;

  @Column({ type: 'boolean', default: false })
  revoked!: boolean;

  /** Id of the token that replaced this one on rotation (audit trail). */
  @Column({ type: 'uuid', nullable: true })
  replacedById!: string | null;

  @Column({ type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ type: 'varchar', nullable: true })
  userAgent!: string | null;

  @Column({ type: 'varchar', nullable: true })
  ip!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
