/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
const passwordHash = require('~/utils/passwordHash').default;

exports.seed = async function (knex) {
  /*const plainPassword = process.env.ADMIN_DEFAULT_PASSWORD;

  if (!plainPassword) {
    throw new Error('ADMIN_DEFAULT_PASSWORD is not set in environment');
  }

  const hashedPassword = await passwordHash.cryptPassword(plainPassword);

  await knex('admin').del();
  await knex('admin').insert([
    {
      fullname: 'admin',
      email: 'admin@adviet.com',
      password: hashedPassword,
    },
  ]);*/
};
