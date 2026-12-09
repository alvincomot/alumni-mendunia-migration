import countries from './countries.json'

export const countryNames = Object.values(countries).sort((a, b) => a.localeCompare(b, 'id'))
