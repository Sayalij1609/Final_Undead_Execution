import { ProgrammingLanguage } from '../types';

export function injectBoilerplate(challengeId: string, language: ProgrammingLanguage, code: string): string {
    if (language === ProgrammingLanguage.PYTHON) {
        if (challengeId === 'debug-1') {
            return code + `\n\nif __name__ == '__main__':\n    import sys\n    s = sys.stdin.read().strip()\n    print(count_zombies(s) if 'count_zombies' in globals() else countZombies(s))`;
        }
        if (challengeId === 'debug-2') {
            return code + `\n\nif __name__ == '__main__':\n    import sys\n    s = sys.stdin.read().strip()\n    f = last_non_empty if 'last_non_empty' in globals() else lastNonEmpty\n    res = f(s)\n    print('null' if res is None or res == '' else res)`;
        }
        if (challengeId === 'debug-3') {
            return code + `\n\nif __name__ == '__main__':\n    import sys\n    s = sys.stdin.read().strip()\n    f = move_zombies if 'move_zombies' in globals() else moveZombies\n    print(f(s))`;
        }
        if (challengeId === 'debug-4') {
            return code + `\n\nif __name__ == '__main__':\n    import sys\n    s = sys.stdin.read().strip()\n    f = safe_zone if 'safe_zone' in globals() else safeZone\n    print(f(s))`;
        }
        if (challengeId === 'debug-5') {
            return code + `\n\nif __name__ == '__main__':\n    import sys\n    parts = sys.stdin.read().strip().split(',')\n    if len(parts) == 2:\n        print(infect(parts[0], int(parts[1])))`;
        }
    }

    if (language === ProgrammingLanguage.JAVA) {
        if (challengeId.startsWith('debug-')) {
            let mainCode = `Scanner sc = new Scanner(System.in);\nif(!sc.hasNextLine()) return;\nString s = sc.nextLine();`;
            if (challengeId === 'debug-1') mainCode += `\nSystem.out.println(countZombies(s));`;
            if (challengeId === 'debug-2') mainCode += `\nchar res = lastNonEmpty(s);\nSystem.out.println((res == '\\0' || res == ' ') ? "null" : String.valueOf(res));`;
            if (challengeId === 'debug-3') mainCode += `\nSystem.out.println(moveZombies(s));`;
            if (challengeId === 'debug-4') mainCode += `\nSystem.out.println(safeZone(s));`;
            if (challengeId === 'debug-5') mainCode += `\nString[] parts = s.split(",");\nif(parts.length == 2) System.out.println(infect(parts[0], Integer.parseInt(parts[1])));`;

            return `import java.util.*;\nclass Main {\n${code}\npublic static void main(String[] args) {\n${mainCode}\n}\n}`;
        }
    }

    if (language === ProgrammingLanguage.C) {
        if (challengeId.startsWith('debug-')) {
            let mainCode = `char buffer[4096] = {0};
if(fgets(buffer, sizeof(buffer), stdin) == NULL) return 0;
buffer[strcspn(buffer, "\\r\\n")] = 0;
`;
            if (challengeId === 'debug-1') mainCode += `printf("%d\\n", countZombies(buffer));`;
            if (challengeId === 'debug-2') mainCode += `char res = lastNonEmpty(buffer);\nif(res == '\\0' || res == ' ') printf("null\\n"); else printf("%c\\n", res);`;
            if (challengeId === 'debug-3') mainCode += `moveZombies(buffer);\nprintf("%s\\n", buffer);`;
            if (challengeId === 'debug-4') mainCode += `safeZone(buffer);\nprintf("%s\\n", buffer);`;
            if (challengeId === 'debug-5') mainCode += `char* t_str = strchr(buffer, ',');\nif(t_str != NULL) { *t_str = '\\0'; t_str++; int t = atoi(t_str); infect(buffer, t); printf("%s\\n", buffer); }`;

            return `#include <stdio.h>\n#include <string.h>\n#include <stdlib.h>\n${code}\nint main() {\n${mainCode}\nreturn 0;\n}`;
        }
    }

    if (language === ProgrammingLanguage.CPP) {
        if (challengeId.startsWith('debug-')) {
            let mainCode = `std::ostringstream oss; oss << std::cin.rdbuf(); std::string s = oss.str();\nwhile(!s.empty() && (s.back() == '\\n' || s.back() == '\\r')) s.pop_back();\n`;
            if (challengeId === 'debug-1') mainCode += `std::cout << countZombies(s) << std::endl;`;
            if (challengeId === 'debug-2') mainCode += `char res = lastNonEmpty(s);\nif(res == '\\0' || res == ' ') std::cout << "null" << std::endl; else std::cout << res << std::endl;`;
            if (challengeId === 'debug-3') mainCode += `std::cout << moveZombies(s) << std::endl;`;
            if (challengeId === 'debug-4') mainCode += `std::cout << safeZone(s) << std::endl;`;
            if (challengeId === 'debug-5') mainCode += `size_t pos = s.find(',');\nif(pos != std::string::npos) {\nstd::string train = s.substr(0, pos);\nint t = std::stoi(s.substr(pos+1));\nstd::cout << infect(train, t) << std::endl;\n}`;

            return `#include <iostream>\n#include <string>\n#include <sstream>\nusing namespace std;\n${code}\nint main() {\n${mainCode}\nreturn 0;\n}`;
        }
    }

    if (language === ProgrammingLanguage.JAVASCRIPT) {
        if (challengeId.startsWith('debug-')) {
            let mainCode = `\nconst fs = require('fs');\nconst input = fs.readFileSync('/dev/stdin', 'utf-8').trim();\nif (!input) process.exit(0);\n`;
            if (challengeId === 'debug-1') mainCode += `console.log(countZombies(input));`;
            if (challengeId === 'debug-2') mainCode += `const res = lastNonEmpty(input); console.log(res === null ? 'null' : res);`;
            if (challengeId === 'debug-3') mainCode += `console.log(moveZombies(input));`;
            if (challengeId === 'debug-4') mainCode += `console.log(safeZone(input));`;
            if (challengeId === 'debug-5') mainCode += `const parts = input.split(','); if(parts.length === 2) console.log(infect(parts[0], parseInt(parts[1], 10)));`;

            return `${code}\n\n${mainCode}`;
        }
    }

    return code;
}
