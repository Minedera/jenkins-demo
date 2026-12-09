// tests/math.test.js
const { multiply, sumTo, subtract } = require('../src/math');

test('multiplies 3 * 4 to equal 12', () => {
  expect(multiply(3, 4)).toBe(12);
});

test('sumTo(12) (вариант 12) equals 78', () => {
  expect(sumTo(12)).toBe(78);
});

test('sumTo(0) equals 0', () => {
  expect(sumTo(0)).toBe(0);
});

test('sumTo rejects negative numbers', () => {
  expect(() => sumTo(-1)).toThrow(TypeError);
});

test('subtracts 20 - 8 to equal 12', () => {
  expect(subtract(20, 8)).toBe(12);
});
