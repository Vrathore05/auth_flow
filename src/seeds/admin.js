/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> } 
 */
exports.seed = async function(knex) {
  
  // Deletes ALL existing entries
  await knex('admin').del()
  await knex('admin').insert([
    {fullname: 'admin', email:'admin@adviet.com', password: process.env.ADMIN_DEFAULT_PASSWORD},
  ]);
};
