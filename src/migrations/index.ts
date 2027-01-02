import * as migration_20261224_125626_initial from './20261224_125626_initial';
import * as migration_20261224_130349_order_closed_at from './20261224_130349_order_closed_at';
import * as migration_20261224_130853_operator from './20261224_130853_operator';
import * as migration_20261224_132423_order_consent_version from './20261224_132423_order_consent_version';
import * as migration_20261224_133510_seo from './20261224_133510_seo';
import * as migration_20261230_125030_order_idea_optional from './20261230_125030_order_idea_optional';
import * as migration_20270101_202226_portfolio_blocks from './20270101_202226_portfolio_blocks';
import * as migration_20270102_110658_upright_media_sizes from './20270102_110658_upright_media_sizes';
import * as migration_20270102_140332_telegram_order_notifications from './20270102_140332_telegram_order_notifications';

export const migrations = [
  {
    up: migration_20261224_125626_initial.up,
    down: migration_20261224_125626_initial.down,
    name: '20261224_125626_initial',
  },
  {
    up: migration_20261224_130349_order_closed_at.up,
    down: migration_20261224_130349_order_closed_at.down,
    name: '20261224_130349_order_closed_at',
  },
  {
    up: migration_20261224_130853_operator.up,
    down: migration_20261224_130853_operator.down,
    name: '20261224_130853_operator',
  },
  {
    up: migration_20261224_132423_order_consent_version.up,
    down: migration_20261224_132423_order_consent_version.down,
    name: '20261224_132423_order_consent_version',
  },
  {
    up: migration_20261224_133510_seo.up,
    down: migration_20261224_133510_seo.down,
    name: '20261224_133510_seo',
  },
  {
    up: migration_20261230_125030_order_idea_optional.up,
    down: migration_20261230_125030_order_idea_optional.down,
    name: '20261230_125030_order_idea_optional',
  },
  {
    up: migration_20270101_202226_portfolio_blocks.up,
    down: migration_20270101_202226_portfolio_blocks.down,
    name: '20270101_202226_portfolio_blocks',
  },
  {
    up: migration_20270102_110658_upright_media_sizes.up,
    down: migration_20270102_110658_upright_media_sizes.down,
    name: '20270102_110658_upright_media_sizes',
  },
  {
    up: migration_20270102_140332_telegram_order_notifications.up,
    down: migration_20270102_140332_telegram_order_notifications.down,
    name: '20270102_140332_telegram_order_notifications'
  },
];
