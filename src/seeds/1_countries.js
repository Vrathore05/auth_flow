/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.seed = async function(knex) {
  const createdAt = knex.fn.now();
  await knex('countries').del();
  await knex('countries').insert([
    { countries_iso: 'IN', name: 'India', created_at: createdAt },
  ]);
};
