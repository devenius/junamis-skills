export type Team = 'Platform' | 'Design' | 'Support' | 'Finance' | 'Research';

export type DirectoryRecord = {
  id: string;
  name: string;
  team: Team;
  location: string;
  joined: string;
  email: string;
  website: string;
};

const FIRST_NAMES = [
  'Avery',
  'Blake',
  'Casey',
  'Devon',
  'Emery',
  'Finley',
  'Harper',
  'Indigo',
  'Jordan',
  'Kai',
];

const LAST_NAMES = [
  'Arden',
  'Bell',
  'Costa',
  'Dahl',
  'Ellis',
  'Frost',
  'Gray',
  'Holt',
  'Ito',
  'Jensen',
];

const TEAMS: Team[] = ['Platform', 'Design', 'Support', 'Finance', 'Research'];
const LOCATIONS = ['Berlin', 'Lisbon', 'Austin', 'Osaka', 'Toronto'];

/**
 * 100 synthetic directory records. Names, addresses and dates are invented;
 * every address uses the reserved example.test domain.
 */
export const directory: DirectoryRecord[] = Array.from({ length: 100 }, (_, index) => {
  const first = FIRST_NAMES[index % FIRST_NAMES.length]!;
  const last = LAST_NAMES[Math.floor(index / FIRST_NAMES.length) % LAST_NAMES.length]!;
  const team = TEAMS[index % TEAMS.length]!;
  const location = LOCATIONS[(index * 3) % LOCATIONS.length]!;
  const day = String((index % 27) + 1).padStart(2, '0');
  const month = String((index % 12) + 1).padStart(2, '0');
  const serial = String(index + 1).padStart(3, '0');

  return {
    id: `person-${serial}`,
    name: `${first} ${last}`,
    team,
    location,
    joined: `20${20 + (index % 6)}-${month}-${day}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}${index}@example.test`,
    website: `https://example.test/people/person-${serial}`,
  };
});
