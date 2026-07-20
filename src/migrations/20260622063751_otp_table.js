/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTable('otps', function(table) {
    table.specificType('id', 'int(11) NOT NULL AUTO_INCREMENT').primary().comment("primary key");
    table.string('dial_code', 6);
    table.string('phone_number', 20).nullable();
    table.string('email', 100).nullable();
    table.specificType('otp_code', 'char(6)').notNullable();
    table
      .enum('verification_steps', ['signUp', 'login', 'forgotPassword'])
      .notNullable()
      .comment('signUp, login, forgotPassword');
    table
      .boolean('verify_status')
      .notNullable()
      .defaultTo(false)
      .comment('0: not verified, 1: verified');
    table.timestamp('otp_expire_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
   return knex.schema.dropTable('otps');
};
