// src/math.js
// Дополнительные функции (часть 2, шаг 5: «добавьте ещё одну простую функцию»).
const sum = require('./sum');

function multiply(a, b) {
  return a * b;
}

// Вариант 12: сумма чисел от 1 до n (для n = 12 это 78).
function sumTo(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new TypeError('n must be a non-negative integer');
  }
  let total = 0;
  for (let i = 1; i <= n; i += 1) {
    total = sum(total, i);
  }
  return total;
}

module.exports = { sum, multiply, sumTo };
