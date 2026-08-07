import { Country, State, City, ICountry, ICity } from 'country-state-city';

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

  const states = State.getStatesOfCountry(code);
  const stateMap = new Map(states.map(s => [s.isoCode, s.name]));

  const cities = City.getCitiesOfCountry(code) ?? [];

  const formattedCities = cities.map((c: ICity) => {
    const stateName = c.stateCode ? stateMap.get(c.stateCode) : undefined;
    return stateName ? `${c.name}, ${stateName}` : c.name;
  });

  return Array.from(new Set(formattedCities)).sort((a, b) => a.localeCompare(b));
}