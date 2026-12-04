import * as migration_20261204_165132_initial from './20261204_165132_initial';

export const migrations = [
  {
    up: migration_20261204_165132_initial.up,
    down: migration_20261204_165132_initial.down,
    name: '20261204_165132_initial'
  },
];
