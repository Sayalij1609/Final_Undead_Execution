import { MCQ } from '../types';

export const mcqQuestions: MCQ[] = [
    {
        questionId: 'mcq-1',
        questionText: `A train has 15 coaches numbered 1 to 15 arranged in a straight line.
At time 0, infection starts at coach 8.
Every minute, infection spreads to all directly adjacent uninfected coaches (left and right side).
There are no locked doors and infection spreads symmetrically.

How many total coaches will be infected after exactly 3 minutes?`,
        options: [
            { optionId: 'a', optionText: '5' },
            { optionId: 'b', optionText: '6' },
            { optionId: 'c', optionText: '7' },
            { optionId: 'd', optionText: '8' },
        ],
        correctAnswerId: 'c',
        points: 10,
    },
    {
        questionId: 'mcq-2',

        questionText: `A survivor is running forward inside the train at a speed of 3 coaches per second.
Behind him, infection is spreading forward at 2 coaches per second.
At time 0, infection is exactly 5 coaches behind the survivor.

Assuming both continue moving at constant speeds in the same direction,
after how many seconds will infection catch the survivor?`,
        options: [
            { optionId: 'a', optionText: '5 seconds' },
            { optionId: 'b', optionText: '3 seconds' },
            { optionId: 'c', optionText: 'Never' },
            { optionId: 'd', optionText: '2 seconds' },
        ],
        correctAnswerId: 'a',
        points: 10,
    },
    {
        questionId: 'mcq-3',
        questionText: `In the zombie train, each coach is treated as a node in a graph, and doors between coaches are edges.

Some doors are permanently locked, meaning you cannot pass through them.
You are given a list of accessible connections between coaches.

The survivor starts at coach 1 and wants to reach the engine coach (coach N) in the minimum number of moves.
Each move between connected coaches takes exactly 1 second.

Which algorithm should be used to find the minimum time required?`,
        options: [
            { optionId: 'a', optionText: 'DFS' },
            { optionId: 'b', optionText: 'BFS' },
            { optionId: 'c', optionText: 'Linear Search' },
            { optionId: 'd', optionText: 'Greedy' },
        ],
        correctAnswerId: 'b',
        points: 10,
    },
    {
        questionId: 'mcq-4',
        questionText: `A survivor is standing at coach 2 and wants to reach coach 12.
He moves at a constant speed of 1 coach per second.
At the same time, infection starts at coach 7 and spreads at 1 coach per second toward both directions.

Will the survivor reach coach 12 safely before infection reaches it?`,
        options: [
            { optionId: 'a', optionText: 'Yes' },
            { optionId: 'b', optionText: 'No' },
            { optionId: 'c', optionText: 'Only if infection slows' },
            { optionId: 'd', optionText: 'Cannot determine' },
        ],
        correctAnswerId: 'b',
        points: 10,
    },
    {
        questionId: 'mcq-5',
        questionText: `Inside one coach, there are initially 50 zombies.
A team of 10 humans can eliminate 10 zombies per minute
(each human eliminates 1 zombie per minute).

However, every minute, 5 new zombies enter from another coach.

After 5 minutes, how many zombies remain?
`,
        options: [
            { optionId: 'a', optionText: '0' },
            { optionId: 'b', optionText: '5' },
            { optionId: 'c', optionText: '10' },
            { optionId: 'd', optionText: '25' },
        ],
        correctAnswerId: 'd',
        points: 10,
    },
    {
        questionId: 'mcq-6',
        questionText: `Now assume that each door between coaches has a different delay time due to obstacles.

For example:

Door (1 → 2) takes 2 seconds

Door (2 → 3) takes 5 seconds

Door (1 → 3) takes 10 seconds

Infection spreads by choosing the fastest available path.

Which algorithm should be used to compute the minimum infection arrival time to every coach?`,
        options: [
            { optionId: 'a', optionText: 'BFS' },
            { optionId: 'b', optionText: 'Dijkstra' },
            { optionId: 'c', optionText: 'Stack' },
            { optionId: 'd', optionText: 'Two-pointer' },
        ],
        correctAnswerId: 'b',
        points: 10,
    },
    {
        questionId: 'mcq-7',
        questionText: `In a particular coach, there are 24 passengers.
Initially, 8 passengers are infected and the remaining are safe.
After some time, 4 more passengers become infected.

What is the new ratio of safe passengers to infected passengers?`,
        options: [
            { optionId: 'a', optionText: '1:1' },
            { optionId: 'b', optionText: '3:2' },
            { optionId: 'c', optionText: '2:1' },
            { optionId: 'd', optionText: '5:3' },
        ],
        correctAnswerId: 'a',
        points: 10,
    },
    {
        questionId: 'mcq-8',
        questionText: `A train has 12 coaches arranged in a circular loop.
Coach 12 connects back to coach 1.

You are standing at coach 1 and want to reach coach 10.
You can move clockwise or anticlockwise, crossing one coach per second.

What is the minimum number of coaches you must cross?`,
        options: [
            { optionId: 'a', optionText: '9' },
            { optionId: 'b', optionText: '3' },
            { optionId: 'c', optionText: '10' },
            { optionId: 'd', optionText: '2' },
        ],
        correctAnswerId: 'b',
        points: 10,
    },
    {
        questionId: 'mcq-9',
        questionText: `Each coach has a survival score:

Example:
[5, 10, 20, 15, 25]

The survivor starts at coach 1 and must reach coach N.
He can move either 1 or 2 coaches forward at a time.
However, he cannot step into infected coaches.

He wants to maximize total survival score collected.

Which technique best solves this problem?` ,
        options: [
            { optionId: 'a', optionText: 'Greedy' },
            { optionId: 'b', optionText: 'Dynamic Programming' },
            { optionId: 'c', optionText: 'Sorting' },
            { optionId: 'd', optionText: 'Hashing' },
        ],
        correctAnswerId: 'b',
        points: 10,
    },
    {
        questionId: 'mcq-10',
        questionText: `Out of 12 coaches, 4 are infected randomly.
Two coaches are selected one after another without replacement.

What is the probability that both selected coaches are safe?
`,
        options: [
            { optionId: 'a', optionText: '(8/12) × (7/11)' },
            { optionId: 'b', optionText: '(4/12) × (3/11)' },
            { optionId: 'c', optionText: '(8/12)²' },
            { optionId: 'd', optionText: '1/3' },
        ],
        correctAnswerId: 'a',
        points: 10,
    },
];
