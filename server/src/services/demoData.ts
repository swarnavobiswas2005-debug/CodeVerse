import type { LanguageId } from './languages.js';
import type { TranslationMode } from './aiProvider.js';

export interface DemoSample {
  id: string;
  title: string;
  description: string;
  category: string;
  defaultSource: LanguageId;
  defaultTarget: LanguageId;
  expectedOutput: string;
  testCases: Array<{ label: string; stdin: string; expectedOutput: string }>;
  implementations: Record<LanguageId, string>;
}

export const DEMO_SAMPLES: DemoSample[] = [
  {
    id: 'sum-two-numbers',
    title: 'Sum of Two Numbers',
    description: 'Simple arithmetic example matching the CodeVerse core concept.',
    category: 'Basics',
    defaultSource: 'java',
    defaultTarget: 'python',
    expectedOutput: '30',
    testCases: [{ label: 'Default constants', stdin: '', expectedOutput: '30' }],
    implementations: {
      java: `public class Main {\n    public static void main(String[] args) {\n        int a = 10;\n        int b = 20;\n        System.out.println(a + b);\n    }\n}`,
      python: `a = 10\nb = 20\nprint(a + b)`,
      c: `#include <stdio.h>\n\nint main(void) {\n    int a = 10;\n    int b = 20;\n    printf("%d\\n", a + b);\n    return 0;\n}`,
      cpp: `#include <iostream>\n\nint main() {\n    int a = 10;\n    int b = 20;\n    std::cout << (a + b) << std::endl;\n    return 0;\n}`,
      javascript: `const a = 10;\nconst b = 20;\nconsole.log(a + b);`,
      typescript: `const a: number = 10;\nconst b: number = 20;\nconsole.log(a + b);`,
      csharp: `using System;\n\nclass Program {\n    static void Main() {\n        int a = 10;\n        int b = 20;\n        Console.WriteLine(a + b);\n    }\n}`,
      php: `<?php\ndeclare(strict_types=1);\n\n$a = 10;\n$b = 20;\necho ($a + $b) . PHP_EOL;`,
      go: `package main\n\nimport "fmt"\n\nfunc main() {\n\ta := 10\n\tb := 20\n\tfmt.Println(a + b)\n}`,
      rust: `fn main() {\n    let a = 10;\n    let b = 20;\n    println!("{}", a + b);\n}`,
    },
  },
  {
    id: 'fibonacci-sequence',
    title: 'Fibonacci Sequence',
    description: 'Iterative loop computing the first 10 Fibonacci numbers cleanly.',
    category: 'Algorithms',
    defaultSource: 'python',
    defaultTarget: 'java',
    expectedOutput: '0 1 1 2 3 5 8 13 21 34',
    testCases: [{ label: 'First 10 terms', stdin: '', expectedOutput: '0 1 1 2 3 5 8 13 21 34' }],
    implementations: {
      java: `public class Main {\n    public static void main(String[] args) {\n        int n = 10;\n        int a = 0, b = 1;\n        StringBuilder out = new StringBuilder();\n        for (int i = 0; i < n; i++) {\n            if (i > 0) out.append(" ");\n            out.append(a);\n            int next = a + b;\n            a = b;\n            b = next;\n        }\n        System.out.println(out.toString());\n    }\n}`,
      python: `def fibonacci(n):\n    a, b = 0, 1\n    result = []\n    for _ in range(n):\n        result.append(str(a))\n        a, b = b, a + b\n    return " ".join(result)\n\nif __name__ == "__main__":\n    print(fibonacci(10))`,
      c: `#include <stdio.h>\n\nint main(void) {\n    int n = 10, a = 0, b = 1;\n    for (int i = 0; i < n; i++) {\n        if (i > 0) printf(" ");\n        printf("%d", a);\n        int next = a + b;\n        a = b;\n        b = next;\n    }\n    printf("\\n");\n    return 0;\n}`,
      cpp: `#include <iostream>\n\nint main() {\n    int n = 10, a = 0, b = 1;\n    for (int i = 0; i < n; i++) {\n        if (i > 0) std::cout << " ";\n        std::cout << a;\n        int next = a + b;\n        a = b;\n        b = next;\n    }\n    std::cout << std::endl;\n    return 0;\n}`,
      javascript: `function fibonacci(n) {\n  let a = 0, b = 1;\n  const result = [];\n  for (let i = 0; i < n; i++) {\n    result.push(a);\n    [a, b] = [b, a + b];\n  }\n  return result.join(" ");\n}\n\nconsole.log(fibonacci(10));`,
      typescript: `function fibonacci(n: number): string {\n  let a = 0;\n  let b = 1;\n  const result: number[] = [];\n  for (let i = 0; i < n; i++) {\n    result.push(a);\n    [a, b] = [b, a + b];\n  }\n  return result.join(" ");\n}\n\nconsole.log(fibonacci(10));`,
      csharp: `using System;\nusing System.Collections.Generic;\n\nclass Program {\n    static void Main() {\n        int n = 10, a = 0, b = 1;\n        var result = new List<int>();\n        for (int i = 0; i < n; i++) {\n            result.Add(a);\n            int next = a + b;\n            a = b;\n            b = next;\n        }\n        Console.WriteLine(string.Join(" ", result));\n    }\n}`,
      php: `<?php\ndeclare(strict_types=1);\n\nfunction fibonacci(int $n): string {\n    $a = 0;\n    $b = 1;\n    $result = [];\n    for ($i = 0; $i < $n; $i++) {\n        $result[] = $a;\n        [$a, $b] = [$b, $a + $b];\n    }\n    return implode(" ", $result);\n}\n\necho fibonacci(10) . PHP_EOL;`,
      go: `package main\n\nimport (\n\t"fmt"\n\t"strconv"\n\t"strings"\n)\n\nfunc main() {\n\tn, a, b := 10, 0, 1\n\tparts := make([]string, 0, n)\n\tfor i := 0; i < n; i++ {\n\t\tparts = append(parts, strconv.Itoa(a))\n\t\ta, b = b, a+b\n\t}\n\tfmt.Println(strings.Join(parts, " "))\n}`,
      rust: `fn main() {\n    let n = 10;\n    let (mut a, mut b) = (0, 1);\n    let mut parts: Vec<String> = Vec::with_capacity(n);\n    for _ in 0..n {\n        parts.push(a.to_string());\n        let next = a + b;\n        a = b;\n        b = next;\n    }\n    println!("{}", parts.join(" "));\n}`,
    },
  },
  {
    id: 'two-sum',
    title: 'Two Sum (Hash Map)',
    description: 'Finds two indices whose values sum to target using an O(n) lookup map.',
    category: 'Data Structures',
    defaultSource: 'typescript',
    defaultTarget: 'rust',
    expectedOutput: 'Indices: 0, 1',
    testCases: [{ label: '[2, 7, 11, 15], target 9', stdin: '', expectedOutput: 'Indices: 0, 1' }],
    implementations: {
      java: `import java.util.HashMap;\nimport java.util.Map;\n\npublic class Main {\n    public static int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int complement = target - nums[i];\n            if (seen.containsKey(complement)) {\n                return new int[] { seen.get(complement), i };\n            }\n            seen.put(nums[i], i);\n        }\n        return new int[] {};\n    }\n\n    public static void main(String[] args) {\n        int[] res = twoSum(new int[] { 2, 7, 11, 15 }, 9);\n        System.out.println("Indices: " + res[0] + ", " + res[1]);\n    }\n}`,
      python: `def two_sum(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        complement = target - num\n        if complement in seen:\n            return [seen[complement], i]\n        seen[num] = i\n    return []\n\nif __name__ == "__main__":\n    res = two_sum([2, 7, 11, 15], 9)\n    print(f"Indices: {res[0]}, {res[1]}")`,
      c: `#include <stdio.h>\n\nint main(void) {\n    int nums[] = {2, 7, 11, 15};\n    int n = 4;\n    int target = 9;\n    for (int i = 0; i < n; i++) {\n        for (int j = i + 1; j < n; j++) {\n            if (nums[i] + nums[j] == target) {\n                printf("Indices: %d, %d\\n", i, j);\n                return 0;\n            }\n        }\n    }\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <unordered_map>\n#include <vector>\n\nstd::vector<int> twoSum(const std::vector<int>& nums, int target) {\n    std::unordered_map<int, int> seen;\n    for (int i = 0; i < (int)nums.size(); i++) {\n        int comp = target - nums[i];\n        if (seen.count(comp)) return {seen[comp], i};\n        seen[nums[i]] = i;\n    }\n    return {};\n}\n\nint main() {\n    auto res = twoSum({2, 7, 11, 15}, 9);\n    std::cout << "Indices: " << res[0] << ", " << res[1] << std::endl;\n    return 0;\n}`,
      javascript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return [seen.get(complement), i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}\n\nconst res = twoSum([2, 7, 11, 15], 9);\nconsole.log(\`Indices: \${res[0]}, \${res[1]}\`);`,
      typescript: `function twoSum(nums: number[], target: number): [number, number] | null {\n  const seen = new Map<number, number>();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return [seen.get(complement)!, i];\n    }\n    seen.set(nums[i], i);\n  }\n  return null;\n}\n\nconst res = twoSum([2, 7, 11, 15], 9);\nif (res) console.log(\`Indices: \${res[0]}, \${res[1]}\`);`,
      csharp: `using System;\nusing System.Collections.Generic;\n\nclass Program {\n    static int[] TwoSum(int[] nums, int target) {\n        var seen = new Dictionary<int, int>();\n        for (int i = 0; i < nums.Length; i++) {\n            int complement = target - nums[i];\n            if (seen.TryGetValue(complement, out int idx)) {\n                return new[] { idx, i };\n            }\n            seen[nums[i]] = i;\n        }\n        return Array.Empty<int>();\n    }\n\n    static void Main() {\n        var res = TwoSum(new[] { 2, 7, 11, 15 }, 9);\n        Console.WriteLine($"Indices: {res[0]}, {res[1]}");\n    }\n}`,
      php: `<?php\ndeclare(strict_types=1);\n\nfunction twoSum(array $nums, int $target): array {\n    $seen = [];\n    foreach ($nums as $i => $num) {\n        $complement = $target - $num;\n        if (array_key_exists($complement, $seen)) {\n            return [$seen[$complement], $i];\n        }\n        $seen[$num] = $i;\n    }\n    return [];\n}\n\n$res = twoSum([2, 7, 11, 15], 9);\necho "Indices: {$res[0]}, {$res[1]}" . PHP_EOL;`,
      go: `package main\n\nimport "fmt"\n\nfunc twoSum(nums []int, target int) (int, int, bool) {\n\tseen := make(map[int]int)\n\tfor i, num := range nums {\n\t\tcomp := target - num\n\t\tif idx, ok := seen[comp]; ok {\n\t\t\treturn idx, i, true\n\t\t}\n\t\tseen[num] = i\n\t}\n\treturn 0, 0, false\n}\n\nfunc main() {\n\tif i, j, ok := twoSum([]int{2, 7, 11, 15}, 9); ok {\n\t\tfmt.Printf("Indices: %d, %d\\n", i, j)\n\t}\n}`,
      rust: `use std::collections::HashMap;\n\nfn two_sum(nums: &[i32], target: i32) -> Option<(usize, usize)> {\n    let mut seen: HashMap<i32, usize> = HashMap::new();\n    for (i, &num) in nums.iter().enumerate() {\n        let complement = target - num;\n        if let Some(&idx) = seen.get(&complement) {\n            return Some((idx, i));\n        }\n        seen.insert(num, i);\n    }\n    None\n}\n\nfn main() {\n    if let Some((i, j)) = two_sum(&[2, 7, 11, 15], 9) {\n        println!("Indices: {}, {}", i, j);\n    }\n}`,
    },
  },
  {
    id: 'palindrome-check',
    title: 'Palindrome Checker',
    description: 'Normalizes input string and verifies palindrome symmetry with conditionals.',
    category: 'Strings',
    defaultSource: 'cpp',
    defaultTarget: 'go',
    expectedOutput: 'racecar -> true\nhello -> false',
    testCases: [{ label: 'Built-in test words', stdin: '', expectedOutput: 'racecar -> true\nhello -> false' }],
    implementations: {
      java: `public class Main {\n    static boolean isPalindrome(String s) {\n        String clean = s.toLowerCase();\n        int l = 0, r = clean.length() - 1;\n        while (l < r) {\n            if (clean.charAt(l++) != clean.charAt(r--)) return false;\n        }\n        return true;\n    }\n\n    public static void main(String[] args) {\n        for (String w : new String[] { "racecar", "hello" }) {\n            System.out.println(w + " -> " + isPalindrome(w));\n        }\n    }\n}`,
      python: `def is_palindrome(s: str) -> bool:\n    clean = s.lower()\n    return clean == clean[::-1]\n\nif __name__ == "__main__":\n    for word in ["racecar", "hello"]:\n        print(f"{word} -> {str(is_palindrome(word)).lower()}")`,
      c: `#include <stdio.h>\n#include <string.h>\n#include <stdbool.h>\n#include <ctype.h>\n\nbool is_palindrome(const char* s) {\n    int l = 0, r = (int)strlen(s) - 1;\n    while (l < r) {\n        if (tolower((unsigned char)s[l++]) != tolower((unsigned char)s[r--])) return false;\n    }\n    return true;\n}\n\nint main(void) {\n    const char* words[] = {"racecar", "hello"};\n    for (int i = 0; i < 2; i++) {\n        printf("%s -> %s\\n", words[i], is_palindrome(words[i]) ? "true" : "false");\n    }\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <string>\n#include <vector>\n#include <cctype>\n\nbool isPalindrome(const std::string& s) {\n    int l = 0, r = (int)s.size() - 1;\n    while (l < r) {\n        if (std::tolower(s[l++]) != std::tolower(s[r--])) return false;\n    }\n    return true;\n}\n\nint main() {\n    std::vector<std::string> words = {"racecar", "hello"};\n    for (const auto& w : words) {\n        std::cout << w << " -> " << (isPalindrome(w) ? "true" : "false") << std::endl;\n    }\n    return 0;\n}`,
      javascript: `function isPalindrome(s) {\n  const clean = s.toLowerCase();\n  let l = 0, r = clean.length - 1;\n  while (l < r) {\n    if (clean[l++] !== clean[r--]) return false;\n  }\n  return true;\n}\n\nfor (const word of ["racecar", "hello"]) {\n  console.log(\`\${word} -> \${isPalindrome(word)}\`);\n}`,
      typescript: `function isPalindrome(s: string): boolean {\n  const clean = s.toLowerCase();\n  let l = 0;\n  let r = clean.length - 1;\n  while (l < r) {\n    if (clean[l++] !== clean[r--]) return false;\n  }\n  return true;\n}\n\nfor (const word of ["racecar", "hello"]) {\n  console.log(\`\${word} -> \${isPalindrome(word)}\`);\n}`,
      csharp: `using System;\n\nclass Program {\n    static bool IsPalindrome(string s) {\n        string clean = s.ToLower();\n        int l = 0, r = clean.Length - 1;\n        while (l < r) {\n            if (clean[l++] != clean[r--]) return false;\n        }\n        return true;\n    }\n\n    static void Main() {\n        foreach (var word in new[] { "racecar", "hello" }) {\n            Console.WriteLine($"{word} -> {IsPalindrome(word).ToString().ToLower()}");\n        }\n    }\n}`,
      php: `<?php\ndeclare(strict_types=1);\n\nfunction isPalindrome(string $s): bool {\n    $clean = strtolower($s);\n    return $clean === strrev($clean);\n}\n\nforeach (["racecar", "hello"] as $word) {\n    echo "{$word} -> " . (isPalindrome($word) ? "true" : "false") . PHP_EOL;\n}`,
      go: `package main\n\nimport (\n\t"fmt"\n\t"strings"\n)\n\nfunc isPalindrome(s string) bool {\n\tr := []rune(strings.ToLower(s))\n\tfor i, j := 0, len(r)-1; i < j; i, j = i+1, j-1 {\n\t\tif r[i] != r[j] {\n\t\t\treturn false\n\t\t}\n\t}\n\treturn true\n}\n\nfunc main() {\n\tfor _, w := range []string{"racecar", "hello"} {\n\t\tfmt.Printf("%s -> %t\\n", w, isPalindrome(w))\n\t}\n}`,
      rust: `fn is_palindrome(s: &str) -> bool {\n    let chars: Vec<char> = s.to_lowercase().chars().collect();\n    chars.iter().eq(chars.iter().rev())\n}\n\nfn main() {\n    for word in ["racecar", "hello"] {\n        println!("{} -> {}", word, is_palindrome(word));\n    }\n}`,
    },
  },
];

function normalizeCode(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

export function findDemoTranslation(
  sourceCode: string,
  sourceLanguage: LanguageId,
  targetLanguage: LanguageId,
  mode: TranslationMode
): {
  matchedSample: DemoSample | null;
  translatedCode: string;
  explanation: string;
  keyChanges: string[];
  complexityNotes: string;
  behaviorNotes: string;
  suggestedTests: Array<{ label: string; stdin: string; expectedOutput?: string }>;
} | null {
  const normalizedInput = normalizeCode(sourceCode);

  const sample = DEMO_SAMPLES.find(
    (s) => normalizeCode(s.implementations[sourceLanguage]) === normalizedInput
  );

  if (!sample) return null;

  const modeLabel =
    mode === 'logic' ? 'Logic Preservation' : mode === 'native' ? 'Native Idiomatic' : 'Optimized';

  return {
    matchedSample: sample,
    translatedCode: sample.implementations[targetLanguage],
    explanation: `[DEMO MODE — Pre-authored sample translation] Mapped "${sample.title}" from ${sourceLanguage.toUpperCase()} to ${targetLanguage.toUpperCase()} using ${modeLabel} conventions. Configure an AI API key in .env to translate arbitrary custom code.`,
    keyChanges: [
      `Converted entry point and standard output call from ${sourceLanguage} to ${targetLanguage}.`,
      `Preserved exact output format ("${sample.expectedOutput.replace(/\n/g, '\\n')}").`,
      `Selected idiomatic ${targetLanguage} constructs for clean readability.`,
    ],
    complexityNotes:
      sample.id === 'two-sum'
        ? 'Time: O(n) with hash map (O(n²) in minimal C variant), Space: O(n).'
        : 'Time: O(n), Space: O(1)–O(n) depending on output buffer.',
    behaviorNotes:
      'Demo Mode uses verified reference implementations for built-in samples. It is NOT a live LLM translation.',
    suggestedTests: sample.testCases,
  };
}
