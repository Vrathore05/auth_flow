/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('user_devices', function(table) {
    table.increments('id').primary().comment("primary key");
    table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT');
    table.text('device_token').nullable();
    table.string('device_id', 100).nullable();
    table.enum('device_type', ['web', 'android', 'ios']).notNullable().defaultTo('web').comment('web, android, ios');
    table.text('refresh_token').nullable();
    table.timestamp('refresh_token_expires_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').nullable();
    table.unique(['user_id', 'device_id'], 'user_devices_user_device_unique');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
   return knex.schema.dropTable('user_devices');
};
