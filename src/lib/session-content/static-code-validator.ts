export interface CodeValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Performs safe, offline static syntax sanity validation on demonstration source code.
 * (No code execution in this phase).
 */
export function validateDemonstrationCode(
  code: string,
  language?: string | null,
  expectedOutput?: string | null
): CodeValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!code || code.trim().length === 0) {
    return {
      valid: false,
      errors: ['Code block is empty.'],
      warnings: [],
    };
  }

  const trimmed = code.trim();

  // 1. Placeholder-only rejection
  if (
    trimmed === '// TODO' ||
    trimmed === '/* TODO */' ||
    trimmed === '# TODO' ||
    trimmed === 'pass'
  ) {
    errors.push('Code block contains only a placeholder without substantive implementation.');
  }

  // 2. Delimiter Balancing Check (Braces, Brackets, Parentheses)
  const stack: string[] = [];
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const nextChar = code[i + 1];

    if (inLineComment) {
      if (char === '\n') inLineComment = false;
      continue;
    }

    if (inBlockComment) {
      if (char === '*' && nextChar === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }

    if (char === '/' && nextChar === '/') {
      inLineComment = true;
      i++;
      continue;
    }

    if (char === '/' && nextChar === '*') {
      inBlockComment = true;
      i++;
      continue;
    }

    if (char === '#' && (language?.toLowerCase().includes('python') || language?.toLowerCase().includes('bash'))) {
      inLineComment = true;
      continue;
    }

    if (char === '"' && !inSingleQuote && !inBacktick && code[i - 1] !== '\\') {
      inDoubleQuote = !inDoubleQuote;
      continue;
    }

    if (char === "'" && !inDoubleQuote && !inBacktick && code[i - 1] !== '\\') {
      inSingleQuote = !inSingleQuote;
      continue;
    }

    if (char === '`' && !inDoubleQuote && !inSingleQuote && code[i - 1] !== '\\') {
      inBacktick = !inBacktick;
      continue;
    }

    if (inDoubleQuote || inSingleQuote || inBacktick) continue;

    if (char === '(' || char === '{' || char === '[') {
      stack.push(char);
    } else if (char === ')' || char === '}' || char === ']') {
      const last = stack.pop();
      if (!last) {
        errors.push(`Unmatched closing delimiter "${char}" in code.`);
        break;
      }
      if (
        (char === ')' && last !== '(') ||
        (char === '}' && last !== '{') ||
        (char === ']' && last !== '[')
      ) {
        errors.push(`Mismatched delimiter: opened with "${last}" but closed with "${char}".`);
        break;
      }
    }
  }

  if (stack.length > 0) {
    errors.push(`Unclosed delimiter(s) in code: ${stack.join(', ')}.`);
  }

  // 3. Language-Specific Basic Sanity Checks
  if (language) {
    const langLower = language.toLowerCase();
    if (langLower.includes('python')) {
      if (!trimmed.includes('def ') && !trimmed.includes('import ') && !trimmed.includes('class ') && !trimmed.includes('print(')) {
        warnings.push('Python code does not appear to contain standard function definitions or print statements.');
      }
    } else if (langLower.includes('c++') || langLower === 'c' || langLower.includes('c17') || langLower.includes('c11')) {
      if (!trimmed.includes('#include') && !trimmed.includes('main')) {
        warnings.push('C/C++ code does not include standard headers (#include) or main function.');
      }
    } else if (langLower.includes('java')) {
      if (!trimmed.includes('class ') && !trimmed.includes('interface ')) {
        warnings.push('Java code does not declare a class or interface.');
      }
    } else if (langLower.includes('sql') || langLower.includes('postgres')) {
      const sqlKeywords = ['select', 'insert', 'update', 'delete', 'create', 'alter', 'explain', 'with'];
      const hasKeyword = sqlKeywords.some((kw) => trimmed.toLowerCase().includes(kw));
      if (!hasKeyword) {
        warnings.push('SQL demonstration code lacks standard SQL DDL or DML statements.');
      }
    }
  }

  // 4. Expected Output Check
  if (!expectedOutput || expectedOutput.trim().length === 0) {
    errors.push('Demonstration code must provide expected output/terminal results.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
