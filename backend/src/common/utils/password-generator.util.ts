const BIRD_NAMES = [
  'Sparrow', 'Peacock', 'Robin', 'Parrot', 'Eagle',
  'Falcon', 'Crane', 'Heron', 'Finch', 'Wren',
  'Ibis', 'Swift', 'Martin', 'Kestrel', 'Osprey',
  'Plover', 'Curlew', 'Snipe', 'Egret', 'Avocet',
  'Magpie', 'Pigeon', 'Cuckoo', 'Teal', 'Dunlin',
];

export function generateBirdPassword(): string {
  const bird = BIRD_NAMES[Math.floor(Math.random() * BIRD_NAMES.length)];
  const number = Math.floor(Math.random() * 900) + 100; // 100-999
  return `${bird}${number}`;
}
