#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/86263d8abef65739f1142db69933c16b74a4fef6d9f981c8d2e37fa839ee3394/contract';
import endContract from '../../snapshots/86263d8abef65739f1142db69933c16b74a4fef6d9f981c8d2e37fa839ee3394/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/a3d5bb171d96e0b3387e344d8cd1b09c0ff53151dd2f6da4c5bdbc5fc3eacb08/contract';
import startContract from '../../snapshots/a3d5bb171d96e0b3387e344d8cd1b09c0ff53151dd2f6da4c5bdbc5fc3eacb08/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({ schema: 'public', table: 'User', constraint: 'User_uid_key' }),
      this.dropTable({ schema: 'public', table: 'Post' }),
      this.dropColumn({ schema: 'public', table: 'User', column: 'address' }),
      this.dropColumn({ schema: 'public', table: 'User', column: 'birthday' }),
      this.dropColumn({ schema: 'public', table: 'User', column: 'contact_no' }),
      this.dropColumn({ schema: 'public', table: 'User', column: 'full_name' }),
      this.dropColumn({ schema: 'public', table: 'User', column: 'nickname' }),
      this.dropColumn({ schema: 'public', table: 'User', column: 'uid' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
