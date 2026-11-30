type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  max: (...args) => {
    if (args.length === 0) throw new Error('max() requires at least 1 argument.')
    return Math.max(...args)
  },
  min: (...args) => {
    if (args.length === 0) throw new Error('min() requires at least 1 argument.')
    return Math.min(...args)
  },
  floor: (a) => {
    if (a === undefined) throw new Error('floor() requires 1 argument.')
    return Math.floor(a)
  },
  ceil: (a) => {
    if (a === undefined) throw new Error('ceil() requires 1 argument.')
    return Math.ceil(a)
  },
  round: (a) => {
    if (a === undefined) throw new Error('round() requires 1 argument.')
    return Math.round(a)
  },
  abs: (a) => {
    if (a === undefined) throw new Error('abs() requires 1 argument.')
    return Math.abs(a)
  },
  sqrt: (a) => {
    if (a === undefined) throw new Error('sqrt() requires 1 argument.')
    return Math.sqrt(a)
  },
  pow: (a, b) => {
    if (a === undefined || b === undefined) throw new Error('pow() requires 2 arguments.')
    return Math.pow(a, b)
  },
  log: (a) => {
    if (a === undefined) throw new Error('log() requires 1 argument.')
    return Math.log(a)
  },
}

function tokenize(expression: string): Token[] {
  const tokens: Token[] = []
  let i = 0

  while (i < expression.length) {
    const ch = expression[i]

    if (/\s/.test(ch)) {
      i++
      continue
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = ''
      let dotCount = 0
      while (i < expression.length && /[0-9.]/.test(expression[i])) {
        if (expression[i] === '.') dotCount++
        if (dotCount > 1) throw new Error(`Invalid number near "${numStr}."`)
        numStr += expression[i++]
      }
      const value = Number(numStr)
      if (!Number.isFinite(value)) throw new Error(`Invalid number "${numStr}"`)
      tokens.push({ type: 'number', value })
      continue
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = ''
      while (i < expression.length && /[a-zA-Z0-9_]/.test(expression[i])) {
        ident += expression[i++]
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() })
      continue
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%' || ch === '^') {
      tokens.push({ type: 'op', value: ch })
      i++
      continue
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' })
      i++
      continue
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' })
      i++
      continue
    }

    if (ch === ',') {
      tokens.push({ type: 'comma' })
      i++
      continue
    }

    throw new Error(`Unsupported character "${ch}" in formula.`)
  }

  return tokens
}

/**
 * Compiles a safe math formula in variable `x` (rank), e.g. `max(0, 75 - x) + 10`.
 */
export function compileRankFormula(formula: string): (x: number) => number {
  const trimmed = formula.trim()
  if (!trimmed) {
    throw new Error('Formula cannot be empty.')
  }
  if (trimmed.length > 200) {
    throw new Error('Formula must be 200 characters or fewer.')
  }

  const tokens = tokenize(trimmed)
  if (tokens.length === 0) {
    throw new Error('Formula cannot be empty.')
  }

  // Validate syntax eagerly using a sample rank x = 1 before returning evaluator.
  const evaluate = (x: number): number => {
    let pos = 0

    const peek = () => tokens[pos]
    const consume = () => tokens[pos++]

    const parseExpression = (): number => parseAddSub()

    const parseAddSub = (): number => {
      let left = parseMulDiv()
      while (true) {
        const tok = peek()
        if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
          consume()
          const right = parseMulDiv()
          left = tok.value === '+' ? left + right : left - right
        } else {
          break
        }
      }
      return left
    }

    const parseMulDiv = (): number => {
      let left = parsePower()
      while (true) {
        const tok = peek()
        if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/' || tok.value === '%')) {
          consume()
          const right = parsePower()
          if ((tok.value === '/' || tok.value === '%') && right === 0) {
            throw new Error('Division by zero in formula.')
          }
          left =
            tok.value === '*' ? left * right : tok.value === '/' ? left / right : left % right
        } else {
          break
        }
      }
      return left
    }

    const parsePower = (): number => {
      const base = parseUnary()
      const tok = peek()
      if (tok?.type === 'op' && tok.value === '^') {
        consume()
        const exp = parsePower()
        return Math.pow(base, exp)
      }
      return base
    }

    const parseUnary = (): number => {
      const tok = peek()
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume()
        const val = parseUnary()
        return tok.value === '-' ? -val : val
      }
      return parsePrimary()
    }

    const parsePrimary = (): number => {
      const tok = peek()
      if (!tok) {
        throw new Error('Unexpected end of formula.')
      }

      if (tok.type === 'number') {
        consume()
        return tok.value
      }

      if (tok.type === 'ident') {
        consume()
        if (tok.value === 'x') {
          return x
        }

        const fn = FUNCTIONS[tok.value]
        if (!fn) {
          throw new Error(`Unknown identifier "${tok.value}". Use x for rank or functions like max(), min(), floor().`)
        }

        if (peek()?.type !== 'lparen') {
          throw new Error(`Expected "(" after function "${tok.value}".`)
        }
        consume()

        const args: number[] = []
        if (peek()?.type !== 'rparen') {
          args.push(parseExpression())
          while (peek()?.type === 'comma') {
            consume()
            args.push(parseExpression())
          }
        }

        if (peek()?.type !== 'rparen') {
          throw new Error(`Expected ")" after arguments to "${tok.value}".`)
        }
        consume()
        return fn(...args)
      }

      if (tok.type === 'lparen') {
        consume()
        const val = parseExpression()
        if (peek()?.type !== 'rparen') {
          throw new Error('Missing closing parenthesis ")".')
        }
        consume()
        return val
      }

      throw new Error('Unexpected token in formula.')
    }

    const result = parseExpression()
    if (pos < tokens.length) {
      throw new Error('Unexpected trailing tokens in formula.')
    }
    if (!Number.isFinite(result)) {
      throw new Error('Formula produced a non-finite result.')
    }

    return Math.round(result * 100) / 100
  }

  evaluate(1)
  return evaluate
}
