import { Country, City, ICountry, ICity } from 'country-state-city';

export function getAllCountries(): ICountry[] {
  return Country.getAllCountries().sort((a, b) => a.name.localeCompare(b.name));
}

export function getCountryNames(): string[] {
  return getAllCountries().map(c => c.name);
}

export function getCountryCodeByName(name: string): string | undefined {
  return getAllCountries().find(c => c.name === name)?.isoCode;
}

export function getCitiesForCountry(countryName: string): string[] {
  const code = getCountryCodeByName(countryName);
  if (!code) return [];
  return (City.getCitiesOfCountry(code) ?? [])
    .map((c: ICity) => c.name)
    .sort((a, b) => a.localeCompare(b));
}
