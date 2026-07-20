/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.seed = async function(knex) {
  const createdAt = knex.fn.now();

  const countries = await knex('countries')
    .whereIn('countries_iso', ['IN'])
    .select('id', 'countries_iso');

  const countryIdByIso = countries.reduce((result, country) => {
    result[country.countries_iso] = country.id;
    return result;
  }, {});

  const indiaCountryId = countryIdByIso.IN;

  await knex('states').del();

  if (!indiaCountryId) {
    return;
  }

  await knex('states').insert([
    { country_id: indiaCountryId, name: 'Andaman and Nicobar Islands', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Andhra Pradesh', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Arunachal Pradesh', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Assam', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Bihar', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Chandigarh', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Chhattisgarh', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Dadra and Nagar Haveli and Daman and Diu', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Delhi', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Goa', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Gujarat', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Haryana', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Himachal Pradesh', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Jammu and Kashmir', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Jharkhand', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Karnataka', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Kerala', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Ladakh', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Lakshadweep', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Madhya Pradesh', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Maharashtra', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Manipur', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Meghalaya', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Mizoram', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Nagaland', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Odisha', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Puducherry', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Punjab', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Rajasthan', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Sikkim', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Tamil Nadu', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Telangana', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Tripura', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Uttar Pradesh', created_at: createdAt },
    { country_id: indiaCountryId, name: 'Uttarakhand', created_at: createdAt },
    { country_id: indiaCountryId, name: 'West Bengal', created_at: createdAt }
  ]);
};
