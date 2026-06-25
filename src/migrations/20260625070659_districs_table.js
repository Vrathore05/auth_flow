/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('districts', function(table) {
    table.increments('id').primary().comment("primary key");
    table
        .integer('state_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('countries')
        .onDelete('RESTRICT');
    table.string('name', 100).notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
   return knex.schema.dropTable('districts');
};
