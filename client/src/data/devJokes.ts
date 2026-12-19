export const DEV_JOKES: string[] = [
  'There are two hard things in computer science: cache invalidation, naming things, and off-by-one errors.',
  'Java: write once, debug everywhere. Wait—wrong tagline.',
  'Python developers never lose an argument. They just raise a TabError.',
  'C gives you enough rope to shoot yourself in the foot with a pointer to the gun.',
  'JavaScript: typeof NaN === "number". Sure, why not.',
  'Rust: your code will not compile until you apologize to the borrow checker.',
  'Go solved error handling by making you type `if err != nil` until you achieve inner peace.',
  'A SQL query walks into a bar, sees two tables, and asks: "Can I join you?"',
  'I wrote a joke about UDP, but you might not get it.',
  '99 little bugs in the code. Fix one, patch it around... 127 little bugs in the code.',
  'PHP: the only language where `$money` starts with a dollar sign because it pays the bills.',
  'C++: where friends have access to your private members.',
  'TypeScript is just JavaScript with anxiety—and somehow it works.',
  'The best part about translating Java to Python is deleting 80% of the characters and watching it still work.',
  'Works on my container.',
  'To understand recursion, first understand recursion.',
];

export function pickRandomJoke(exclude?: string): string {
  const pool = exclude ? DEV_JOKES.filter((j) => j !== exclude) : DEV_JOKES;
  return pool[Math.floor(Math.random() * pool.length)] || DEV_JOKES[0];
}
