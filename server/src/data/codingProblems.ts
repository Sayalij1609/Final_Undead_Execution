import { CodingProblem } from '../types';

export const codingProblems: CodingProblem[] = [
    {
        problemId: 'code-1',
        title: 'Humans vs Zombies',
        description: `
In Zombie Land, every human has a secret infection code represented by an integer N.

The sum of digits of N represents the number of Zombies.
The product of digits of N represents the number of Humans.

Rules:
- If Zombies > Humans -> "ZOMBIE"
- If Humans > Zombies -> "SAFE"
- If Zombies == Humans -> "ZOMBIE"

Determine the final result.
        `,
        constraints: [
            '1 <= N <= 10^18',
            'N contains only digits (0-9)',
        ],
        examples: [
            {
                input: '123',
                output: 'ZOMBIE',
                explanation: 'Sum = 6, Product = 6 -> ZOMBIE',
            },
            {
                input: '39',
                output: 'SAFE',
                explanation: 'Sum = 12, Product = 27 -> SAFE',
            },
            {
                input: '405',
                output: 'ZOMBIE',
                explanation: 'Sum = 9, Product = 0 -> ZOMBIE',
            },
        ],
        testCases: [
            { input: '123', expectedOutput: 'ZOMBIE', isHidden: false },
            { input: '112', expectedOutput: 'ZOMBIE', isHidden: false },
            { input: '39', expectedOutput: 'SAFE', isHidden: false },
            { input: '405', expectedOutput: 'ZOMBIE', isHidden: true },
            { input: '1', expectedOutput: 'ZOMBIE', isHidden: true },
        ],
        points: 30,
        timeLimit: 5,
        memoryLimit: 256,
    },

    {
        problemId: 'code-2',
        title: 'Zombie Triplets',
        description: `
There are N zombies standing at integer coordinates.

A valid triplet is a set of three zombies such that:
(max position - min position) <= D

Count the number of valid triplets.
        `,
        constraints: [
            '1 <= N <= 2x10^5',
            '0 <= X[i] <= 10^9',
            '0 <= D <= 10^9',
        ],
        examples: [
            {
                input: `5 3
1 8 4 10 6`,
                output: '0',
                // FIX: Sorted positions are [1, 4, 6, 8, 10].
                // Closest triplet (4,6,8) has span 8-4=4 > 3, so no valid triplets exist.
                explanation: 'Sorted: [1,4,6,8,10]. Closest triplet (4,6,8) has span 4 > 3 -> no valid triplets',
            },
            {
                input: `6 0
2 2 2 2 2 2`,
                output: '20',
                explanation: 'All values equal -> C(6,3) = 20',
            },
            {
                input: `5 10
1 2 3 4 5`,
                output: '10',
                explanation: 'All triplets valid -> C(5,3) = 10',
            },
        ],
        testCases: [
            { input: `5 3\n1 8 4 10 6`, expectedOutput: '0', isHidden: false }, // FIX: was '1', correct answer is '0'
            { input: `6 0\n2 2 2 2 2 2`, expectedOutput: '20', isHidden: false },
            { input: `4 5\n1 2 3 10`, expectedOutput: '1', isHidden: true },
            { input: `3 1\n1 2 3`, expectedOutput: '0', isHidden: true },
            { input: `5 10\n1 2 3 4 5`, expectedOutput: '10', isHidden: true },
        ],
        points: 30,
        timeLimit: 5,
        memoryLimit: 256,
    },

    {
        problemId: 'code-3',
        title: 'Sort Elements by Decreasing Frequency',
        description: `
📝 Problem Statement

You are given an array of integers.
Your task is to sort the array based on the frequency of elements.

────────────────────────────────────────

📌 Sorting Rules

  • Elements with higher frequency must come first.
  • If two elements have the same frequency, the smaller number should come first.
  • Print the final sorted array.

────────────────────────────────────────

📥 Input Format

  Line 1 : An integer N — the size of the array.
  Line 2 : N space-separated integers.

📤 Output Format

  Print the sorted array in a single line, space-separated.

────────────────────────────────────────

🔎 Example 1

  Input:
    5
    5 5 4 6 4

  Explanation:
    Frequency of 5 = 2
    Frequency of 4 = 2
    Frequency of 6 = 1
    Since 4 and 5 have the same frequency, smaller (4) comes first.

  Output:
    4 4 5 5 6

🔎 Example 2

  Input:
    5
    9 9 9 2 5

  Explanation:
    Frequency of 9 = 3 (highest)
    Frequency of 2 = 1
    Frequency of 5 = 1
    Between 2 and 5 (same frequency), 2 comes first.

  Output:
    9 9 9 2 5

🔎 Example 3

  Input:
    3
    1 1 2

  Explanation:
    Frequency of 1 = 2
    Frequency of 2 = 1

  Output:
    1 1 2
        `,
        constraints: [
            '1 ≤ N ≤ 10^5',
            '1 ≤ arr[i] ≤ 10^5',
        ],
        examples: [
            {
                input: `5\n5 5 4 6 4`,
                output: '4 4 5 5 6',
                explanation: 'Both 4 and 5 have frequency 2. Since 4 < 5, 4 comes first. 6 has frequency 1.',
            },
            {
                input: `5\n9 9 9 2 5`,
                output: '9 9 9 2 5',
                explanation: '9 has frequency 3 (highest). 2 and 5 both have frequency 1, smaller comes first.',
            },
            {
                input: `3\n1 1 2`,
                output: '1 1 2',
                explanation: '1 has frequency 2, 2 has frequency 1.',
            },
        ],
        testCases: [
            { input: `5\n5 5 4 6 4`, expectedOutput: '4 4 5 5 6', isHidden: false },
            { input: `5\n9 9 9 2 5`, expectedOutput: '9 9 9 2 5', isHidden: false },
            { input: `3\n1 1 2`, expectedOutput: '1 1 2', isHidden: false },
            { input: `1\n3`, expectedOutput: '3', isHidden: true },
            { input: `5\n1 2 3 4 5`, expectedOutput: '1 2 3 4 5', isHidden: true },
            { input: `5\n5 5 5 5 5`, expectedOutput: '5 5 5 5 5', isHidden: true },
            { input: `6\n2 2 1 1 3 3`, expectedOutput: '1 1 2 2 3 3', isHidden: true },
            { input: `6\n10 10 10 5 5 1`, expectedOutput: '10 10 10 5 5 1', isHidden: true },
            { input: `9\n7 7 3 3 3 1 1 1 1`, expectedOutput: '1 1 1 1 3 3 3 7 7', isHidden: true },
            { input: `7\n4 4 4 2 2 2 1`, expectedOutput: '2 2 2 4 4 4 1', isHidden: true },
            { input: `6\n100 100 50 50 50 25`, expectedOutput: '50 50 50 100 100 25', isHidden: true },
            { input: `9\n8 8 8 8 2 2 2 2 5`, expectedOutput: '2 2 2 2 8 8 8 8 5', isHidden: true },
            { input: `7\n6 6 9 9 3 3 1`, expectedOutput: '3 3 6 6 9 9 1', isHidden: true },
        ],
        points: 30,
        timeLimit: 5,
        memoryLimit: 256,
    },
];