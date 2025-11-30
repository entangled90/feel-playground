import { JSFeelEngine } from '../vendor/main.js';
const parsers = {
  // expression: undefin,
  // unaryTests: parseUnaryTests
};

const engine = new JSFeelEngine()
const interpreters = {
  expression: (expr, ctx) => {
    const result = engine.evaluate(expr, ctx)
    if (result.isSuccess) {
      return result.result
    } else {
      throw result.failure
    }
  },
  unaryTests: (expr, ctx) => {
    const result = engine.evaluateUnaryTests(expr, ctx)
    if (result.isSuccess) {
      return result.result
    } else {
      throw result.failure
    }
  }
};

export { SyntaxError } from 'feelin';

/**
 * @param { string } type
 * @param { string } expression
 * @param { import('feelin').InterpreterContext } context
 *
 * @return { any }
 */
export function evaluate(type, expression, context) {

  const interpreter = interpreters[type];

  if (!interpreter) {
    throw new Error('unknown type ' + type);
  }

  return interpreter(expression, context);
}

/**
 * @param { string } type
 * @param { string } expression
 * @param { import('feelin').ParseContext } context
 *
 * @return { import('feelin').ParseResult }
 */
export function parse(type, expression, context) {

  const parser = parsers[type];

  if (!parser) {
    throw new Error('unknown type ' + type);
  }

  return parser(expression, context);
}
