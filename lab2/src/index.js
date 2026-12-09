// src/index.js: точка входа для сборки webpack (часть 4).
const { sum, multiply, sumTo } = require('./math');

const VARIANT = 12;

function render() {
  const a = document.getElementById('a');
  const b = document.getElementById('b');
  const out = document.getElementById('result');
  const x = Number(a.value);
  const y = Number(b.value);
  out.textContent = `${x} + ${y} = ${sum(x, y)};  ${x} × ${y} = ${multiply(x, y)}`;
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('variant').textContent =
    `Вариант ${VARIANT}: сумма чисел от 1 до ${VARIANT} = ${sumTo(VARIANT)}`;
  document.getElementById('a').addEventListener('input', render);
  document.getElementById('b').addEventListener('input', render);
  document.getElementById('build').textContent = new Date().toISOString();
  render();
});
