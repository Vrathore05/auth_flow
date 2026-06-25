/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.increments('id').primary().comment("primary key");
    table.string('first_name', 20);
    table.string('middle_name', 20).nullable();
    table.string('last_name', 20).nullable();
    table.string('email', 100).nullable();
    table.string('image', 100).nullable();
    table.specificType('title', 'char(6)').nullable();
    table.specificType('language', 'char(6)').defaultTo("en");
    table.string('dial_code', 6).nullable();
    table.string('phone_number', 20).nullable();
    table.string('phone_country_code', 6).nullable();
    table
    .integer('country_id')
    .unsigned()
    .notNullable()
    .references('id')
    .inTable('countries')
    .onDelete('RESTRICT');

    table
    .integer('state_id')
    .unsigned()
    .notNullable()
    .references('id')
    .inTable('states')
    .onDelete('RESTRICT');

    table
    .integer('district_id')
    .unsigned()
    .notNullable()
    .references('id')
    .inTable('districts')
    .onDelete('RESTRICT');
    
    table.string('organization_name', 250).notNullable();
    table
      .boolean('status')
      .notNullable()
      .defaultTo(true)
      .comment('0: not activated, 1: activated');
    table.string('self_refferal_code', 30).nullable();
    table.string('join_with_refferal_code', 30).nullable();
    table
      .enum('signup_type', ['normal', 'social'])
      .notNullable()
      .comment('normal, social');
    table.string('social_id', 200).nullable();
    table
      .enum('social_type', ['google', 'apple'])
      .notNullable()
      .comment('google, apple');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').nullable();
    table
      .boolean('is_deleted')
      .notNullable()
      .defaultTo(false)
      .comment('0: Not deleted, 1: deleted');
    table.timestamp('deleted_at').nullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
   return knex.schema.dropTable('users');
};
