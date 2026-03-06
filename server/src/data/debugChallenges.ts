import { DebuggingChallenge, ProgrammingLanguage } from '../types';

export const debugChallenges: DebuggingChallenge[] = [

    {
        challengeId: 'debug-1',
        description: `🚨 Shirpur to Busan – Emergency Audit

Each coach is:
H → Human
Z → Zombie
E → Empty

The system must count zombies, but the code is buggy.

Example:
Input: HZHZHEZ
Output: 3`,
        buggyCode: `public static int countZombies(String train) {
    int count = 0;
    for (int i = 0; i < train.length(); i++) {
        if (train.charAt(i) = 'Z') {
            count++;
        }
    }
    return count;
}`,
        buggyCodes: {
            [ProgrammingLanguage.JAVA]: `public static int countZombies(String train) {
    int count = 0;
    for (int i = 0; i < train.length(); i++) {
        if (train.charAt(i) = 'Z') {
            count++;
        }
    }
    return count;
}`,
            [ProgrammingLanguage.PYTHON]: `def count_zombies(train):
    count = 0
    for i in range(len(train)):
        if train[i] = 'Z':
            count += 1
    return count`,
            [ProgrammingLanguage.C]: `int countZombies(char* train) {
    int count = 0;
    for (int i = 0; train[i] != '\\0'; i++) {
        if (train[i] = 'Z') {
            count++;
        }
    }
    return count;
}`,
            [ProgrammingLanguage.CPP]: `int countZombies(string train) {
    int count = 0;
    for (int i = 0; i < (int)train.size(); i++) {
        if (train[i] = 'Z') {
            count++;
        }
    }
    return count;
}`,
        },
        language: 'java',
        expectedBehavior: 'Return the number of zombies.',
        testCases: [
            { input: 'HZHZHEZ', expectedOutput: '3', isHidden: false },
            { input: 'EEE', expectedOutput: '0', isHidden: true },
        ],
        points: 20,
    },

    {
        challengeId: 'debug-2',
        description: `🟢 Last Coach Error

Find the last non-empty coach.
If all coaches are empty, return null.`,
        buggyCode: `public static Character lastNonEmpty(String train) {
    Character last = null;
    for (int i = 0; i < train.length(); i++) {
        if (train.charAt(i) == 'E') {
            last = train.charAt(i);
        }
    }
    return last;
}`,
        buggyCodes: {
            [ProgrammingLanguage.JAVA]: `public static Character lastNonEmpty(String train) {
    Character last = null;
    for (int i = 0; i < train.length(); i++) {
        if (train.charAt(i) == 'E') {
            last = train.charAt(i);
        }
    }
    return last;
}`,
            [ProgrammingLanguage.PYTHON]: `def last_non_empty(train):
    last = None
    for i in range(len(train)):
        if train[i] == 'E':
            last = train[i]
    return last`,
            [ProgrammingLanguage.C]: `char lastNonEmpty(char* train) {
    char last = '\\0';
    for (int i = 0; train[i] != '\\0'; i++) {
        if (train[i] == 'E') {
            last = train[i];
        }
    }
    return last;
}`,
            [ProgrammingLanguage.CPP]: `char lastNonEmpty(string train) {
    char last = '\\0';
    for (char c : train) {
        if (c == 'E') last = c;
    }
    return last;
}`,
        },
        language: 'java',
        expectedBehavior: 'Return last non-empty coach or null.',
        testCases: [
            { input: 'HEEZEH', expectedOutput: 'H', isHidden: true },
            { input: 'EEE', expectedOutput: 'null', isHidden: false },
        ],
        points: 20,
    },

    {
        challengeId: 'debug-3',
        description: `🟡 Zombie Movement Logic

Zombies move one coach right if next is empty.
Movement must be correct and safe.`,
        buggyCode: `public static String moveZombies(String train) {
    char[] coaches = train.toCharArray();
    for (int i = 0; i < coaches.length; i++) {
        if (coaches[i] == 'Z'
            && i + 1 < coaches.length
            && coaches[i + 1] == 'E') {
            coaches[i]     = 'E';
            coaches[i + 1] = 'Z';
        }
    }
    return new String(coaches);
}`,
        buggyCodes: {
            [ProgrammingLanguage.JAVA]: `public static String moveZombies(String train) {
    char[] coaches = train.toCharArray();
    for (int i = 0; i < coaches.length; i++) {
        if (coaches[i] == 'Z'
            && i + 1 < coaches.length
            && coaches[i + 1] == 'E') {
            coaches[i]     = 'E';
            coaches[i + 1] = 'Z';
        }
    }
    return new String(coaches);
}`,
            [ProgrammingLanguage.PYTHON]: `def move_zombies(train):
    train = list(train)
    for i in range(len(train)):
        if (i + 1 < len(train)
                and train[i] == 'Z'
                and train[i+1] == 'E'):
            train[i]   = 'E'
            train[i+1] = 'Z'
    return "".join(train)`,
            [ProgrammingLanguage.C]: `void moveZombies(char* train) {
    int len = strlen(train);
    for (int i = 0; i < len; i++) {
        if (train[i] == 'Z'
                && i + 1 < len
                && train[i+1] == 'E') {
            train[i]   = 'E';
            train[i+1] = 'Z';
        }
    }
}`,
            [ProgrammingLanguage.CPP]: `string moveZombies(string train) {
    for (int i = 0; i < (int)train.size(); i++) {
        if (train[i] == 'Z'
                && i + 1 < (int)train.size()
                && train[i+1] == 'E') {
            train[i]   = 'E';
            train[i+1] = 'Z';
        }
    }
    return train;
}`,
        },
        language: 'java',
        expectedBehavior: 'Zombies move exactly one coach right without chain-moving.',
        testCases: [
            { input: 'ZEEE', expectedOutput: 'EZEE', isHidden: false },
            { input: 'HZE', expectedOutput: 'HEZ', isHidden: true },
        ],
        points: 20,
    },

    {
        challengeId: 'debug-4',
        description: `🟡 Safe Zone Calculation

Humans surrounded by empty coaches on BOTH sides are Safe (S),
otherwise Dangerous (D).

Example:
Input:  E H E H Z H
Index:  0 1 2 3 4 5
        ↓ ↓ ↓ ↓ ↓ ↓
Output: E S E D Z D  →  ESEDZD

Reason:
  i=1  H → left=E,  right=E → S ✅
  i=3  H → left=E,  right=Z → D ✅
  i=5  H → no right coach   → D ✅`,
        buggyCode: `public static String safeZone(String train) {
    char[] coaches = train.toCharArray();
    for (int i = 0; i < coaches.length; i++) {
        if (coaches[i] == 'H') {
            if (coaches[i - 1] == 'E' && coaches[i + 1] == 'E') {
                coaches[i] = 'S';
            } else {
                coaches[i] = 'D';
            }
        }
    }
    return new String(coaches);
}`,
        buggyCodes: {
            [ProgrammingLanguage.JAVA]: `public static String safeZone(String train) {
    char[] coaches = train.toCharArray();
    for (int i = 0; i < coaches.length; i++) {
        if (coaches[i] == 'H') {
            if (coaches[i - 1] == 'E' && coaches[i + 1] == 'E') {
                coaches[i] = 'S';
            } else {
                coaches[i] = 'D';
            }
        }
    }
    return new String(coaches);
}`,
            [ProgrammingLanguage.PYTHON]: `def safe_zone(train):
    train = list(train)
    for i in range(len(train)):
        if train[i] == 'H':
            if train[i-1] == 'E' and train[i+1] == 'E':
                train[i] = 'S'
            else:
                train[i] = 'D'
    return "".join(train)`,
            [ProgrammingLanguage.C]: `void safeZone(char* train) {
    int len = strlen(train);
    for (int i = 0; i < len; i++) {
        if (train[i] == 'H') {
            if (train[i-1] == 'E' && train[i+1] == 'E') {
                train[i] = 'S';
            } else {
                train[i] = 'D';
            }
        }
    }
}`,
            [ProgrammingLanguage.CPP]: `string safeZone(string train) {
    for (int i = 0; i < (int)train.size(); i++) {
        if (train[i] == 'H') {
            if (train[i-1] == 'E' && train[i+1] == 'E') {
                train[i] = 'S';
            } else {
                train[i] = 'D';
            }
        }
    }
    return train;
}`,
        },
        language: 'java',
        expectedBehavior: 'Correctly mark humans as Safe (S) or Dangerous (D) without crashing on boundary positions.',
        testCases: [
            { input: 'EHEHZH', expectedOutput: 'ESEDZD', isHidden: false },
            { input: 'HEZE', expectedOutput: 'DEZE', isHidden: true },
        ],
        points: 20,
    },

    {
        challengeId: 'debug-5',
        description: `🔴 Time-Based Infection

Z infects adjacent H.
Spread is simultaneous.
Runs for T minutes.`,
        buggyCode: `function infect(train, t) {
  train = train.split('');
  for (let time = 0; time < t; time++) {
    for (let i = 0; i < train.length; i++) {
      if (train[i] === 'Z') {
        if (i > 0 && train[i-1] === 'H') train[i-1] = 'Z';
        if (i < train.length-1 && train[i+1] === 'H') train[i+1] = 'Z';
      }
    }
  }
  return train.join('');
}`,
        buggyCodes: {
            [ProgrammingLanguage.JAVA]: `public static String infect(String train, int t) {
    char[] coaches = train.toCharArray();
    for (int time = 0; time < t; time++) {
        for (int i = 0; i < coaches.length; i++) {
            if (coaches[i] == 'Z') {
                if (i > 0 && coaches[i-1] == 'H')                coaches[i-1] = 'Z';
                if (i < coaches.length-1 && coaches[i+1] == 'H') coaches[i+1] = 'Z';
            }
        }
    }
    return new String(coaches);
}`,
            [ProgrammingLanguage.PYTHON]: `def infect(train, t):
    train = list(train)
    for _ in range(t):
        for i in range(len(train)):
            if train[i] == 'Z':
                if i > 0 and train[i-1] == 'H':
                    train[i-1] = 'Z'
                if i < len(train)-1 and train[i+1] == 'H':
                    train[i+1] = 'Z'
    return "".join(train)`,
            [ProgrammingLanguage.C]: `void infect(char* train, int t) {
    int len = strlen(train);
    for (int time = 0; time < t; time++) {
        for (int i = 0; i < len; i++) {
            if (train[i] == 'Z') {
                if (i > 0 && train[i-1] == 'H')     train[i-1] = 'Z';
                if (i < len-1 && train[i+1] == 'H') train[i+1] = 'Z';
            }
        }
    }
}`,
            [ProgrammingLanguage.CPP]: `string infect(string train, int t) {
    for (int time = 0; time < t; time++) {
        for (int i = 0; i < (int)train.size(); i++) {
            if (train[i] == 'Z') {
                if (i > 0 && train[i-1] == 'H')
                    train[i-1] = 'Z';
                if (i < (int)train.size()-1 && train[i+1] == 'H')
                    train[i+1] = 'Z';
            }
        }
    }
    return train;
}`,
        },
        language: 'javascript',
        expectedBehavior: 'Infection spreads simultaneously per minute.',
        testCases: [
            { input: 'HZHH,1', expectedOutput: 'ZZZH', isHidden: false },
            { input: 'HHZHH,1', expectedOutput: 'HZZZH', isHidden: true },
        ],
        points: 20,
    },

];