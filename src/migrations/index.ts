import * as migration_20261224_125626_initial from './20261224_125626_initial';
import * as migration_20261224_130407_operator from './20261224_130407_operator';

export const migrations = [
  {
    up: migration_20261224_125626_initial.up,
    down: migration_20261224_125626_initial.down,
    name: '20261224_125626_initial',
  },
  {
    up: migration_20261224_130407_operator.up,
    down: migration_20261224_130407_operator.down,
    name: '20261224_130407_operator'
  },
];
