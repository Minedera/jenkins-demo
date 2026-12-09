# Лабораторная работа №2. Введение в GitHub Actions

**Вариант:** 12
**Цель:** научиться создавать базовые workflow GitHub Actions.
**Репозиторий:** https://github.com/Minedera/jenkins-demo, ветка `лабораторная-2`
**Выполнены части:** 1, 2, 3 и 4 (критерий на оценку 5: части 2, 3 и 4).

В методичке нет таблицы вариантов, поэтому вариант 12 отражён в данных проекта: функция `sumTo(12) = 78`, тесты с результатом 12 и подпись «Вариант 12» на опубликованной странице.

## Структура решения

```
.github/workflows/
  github-actions-demo.yml   # часть 1: демонстрационный workflow
  ci.yml                    # части 2–3: ESLint + Jest, матрица Node.js
  deploy.yml                # часть 4: тесты -> сборка -> GitHub Pages
lab2/
  package.json, package-lock.json
  .eslintrc.json            # правила ESLint
  jest.config.js
  webpack.config.js         # сборка в lab2/dist
  src/sum.js                # функция sum из методички
  src/math.js               # multiply, sumTo (вариант 12), subtract
  src/index.js, index.html  # страница для GitHub Pages
  tests/sum.test.js, tests/math.test.js
```

Так как репозиторий общий с лабораторной 7, проект лежит в папке `lab2/`, а во всех workflow задано `defaults.run.working-directory: lab2`. Ветка `лабораторная-2` в этой работе играет роль `main`: workflow реагируют и на `main`, и на `лабораторная-2`.

## Ход работы

### Часть 1. Базовый workflow

1. Создан файл `.github/workflows/github-actions-demo.yml` с содержимым из методички (триггер `on: [push]`, job `Explore-GitHub-Actions` на `ubuntu-latest`, шаги `echo`, `actions/checkout@v4`, `ls ${{ github.workspace }}`).
2. После push в ветку на вкладке **Actions** появился запуск «Minedera is testing out GitHub Actions 🚀». Job `Explore-GitHub-Actions` завершился успешно, в логе видно событие `push`, ОС `Linux`, ветку `refs/heads/лабораторная-2` и список файлов репозитория.

### Часть 2. Базовый CI для JavaScript

1. Инициализирован Node.js-проект (`npm init -y`), установлен Jest: `npm install jest --save-dev`.
2. Создан `src/sum.js` с функцией `sum(a, b)` и тест `tests/sum.test.js` (1 + 2 = 3, 5 + 7 = 12).
3. В `package.json` добавлен скрипт `"test": "jest"`. Локальный запуск `npm test`: все тесты прошли.
4. Создан `.github/workflows/ci.yml`: триггер `pull_request` в `main` / `лабораторная-2`, шаги checkout, setup-node, `npm ci`, `npm test`. Версии actions обновлены до `@v4` (v3 работает на устаревшем Node 16 и выдаёт предупреждения).
5. Проверка: создана ветка `test-workflow`, в `src/math.js` добавлена функция `subtract` с тестом, ветка отправлена на GitHub и открыт pull request [#1](https://github.com/Minedera/jenkins-demo/pull/1) в `лабораторная-2`. Workflow запустился автоматически, все проверки зелёные.

### Часть 3. ESLint и несколько версий Node.js

1. Установлен ESLint 8 (`npm install eslint@8 --save-dev`), создан `.eslintrc.json`: `eslint:recommended` плюс правила `semi`, `quotes`, `indent: 2`, `eqeqeq`, `no-var`, `prefer-const`, `no-unused-vars`; для папки `tests` включено окружение `jest`. Скрипт `"lint": "eslint src tests"`.
2. В `ci.yml` добавлен отдельный job **ESLint** (`npm run lint`).
3. Job **test** запускается по матрице `node-version: [16, 18, 20, 22]` с `fail-fast: false`, чтобы видеть результат по каждой версии. Node 14 из примера методички не взят: npm 6 из его комплекта не понимает текущий формат `package-lock.json` (v3), а сама версия давно снята с поддержки.
4. Результат на PR #1: `ESLint` ✅, `Tests (Node.js 16)` ✅, `Tests (Node.js 18)` ✅, `Tests (Node.js 20)` ✅, `Tests (Node.js 22)` ✅.

### Часть 4. CI/CD с деплоем на GitHub Pages

1. Добавлена сборка webpack (`webpack`, `webpack-cli`, `html-webpack-plugin`), скрипт `"build": "webpack --mode production"`. Результат: `lab2/dist/index.html` и `bundle.[hash].js`. Страница показывает калькулятор `a + b` и `a × b` и строку «Вариант 12: сумма чисел от 1 до 12 = 78».
2. Создан `.github/workflows/deploy.yml` с тремя job:
   - `test`: `npm ci`, `npm run lint`, `npm test`;
   - `build` (`needs: test`): `npm run build`, сборка сохраняется как артефакт `site`;
   - `deploy` (`needs: build`, `if: github.event_name == 'push'`): скачивает артефакт и публикует его в ветку `gh-pages` через `peaceiris/actions-gh-pages@v4`, права `contents: write`.
3. На pull request выполняются только тесты и сборка (deploy пропускается, статус *skipped*). После слияния PR в ветку срабатывает событие `push`, и при успешных тестах сайт публикуется.
4. Первый push в `лабораторная-2` уже прошёл всю цепочку `Lint and test → Build → Deploy` успешно, ветка `gh-pages` создана.
5. Чтобы сайт открывался, в репозитории нужно один раз включить Pages: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `gh-pages`, папка `/ (root)` → Save**. Адрес сайта: https://minedera.github.io/jenkins-demo/

Ошибка, встреченная по ходу работы: первый вариант `deploy.yml` содержал строку `run: echo "Сайт: https://..."` без блочного скаляра. Двоеточие с пробелом внутри значения YAML воспринимает как новый ключ, и GitHub отметил запуск как ошибочный без единого job. Исправлено переносом команды в `run: |`.

## Что осталось сделать вручную

1. Включить GitHub Pages (шаг 5 части 4).
2. Слить PR #1 (`test-workflow` → `лабораторная-2`) и посмотреть, как после слияния запускается деплой.
3. Сделать скриншоты по списку ниже.

## Список скриншотов

1. Файл `.github/workflows/github-actions-demo.yml` на GitHub.
2. Вкладка **Actions**, список workflow слева (GitHub Actions Demo, CI for JS Testing, CI/CD to GitHub Pages).
3. Запуск «Minedera is testing out GitHub Actions 🚀», job `Explore-GitHub-Actions`, раскрытые шаги лога.
4. Локальный запуск `npm test` в папке `lab2` (все тесты прошли).
5. Локальный запуск `npm run lint` (без ошибок).
6. Файл `ci.yml` на GitHub (видны матрица и job ESLint).
7. Pull request #1: блок проверок внизу, все checks зелёные.
8. Запуск «CI for JS Testing»: граф с job `ESLint` и четырьмя `Tests (Node.js 16/18/20/22)`.
9. Лог одного из job матрицы с шагом `Show versions`.
10. Запуск «CI/CD to GitHub Pages» на pull request: `Deploy` в статусе skipped.
11. Слияние PR #1 и последовавший запуск «CI/CD to GitHub Pages» на push: `Lint and test → Build → Deploy` зелёные.
12. Ветка `gh-pages` с файлами `index.html` и `bundle.*.js`.
13. Settings → Pages с адресом сайта.
14. Открытая страница https://minedera.github.io/jenkins-demo/ с надписью «Вариант 12».

## Ответы на контрольные вопросы

**1. Какие основные шаги нужны для базового workflow, тестирующего JavaScript-код на pull request?**
Создать в репозитории файл `.github/workflows/<имя>.yml`. В нём задать имя, триггер `on: pull_request` с нужными ветками (`branches: [main]`), job с `runs-on: ubuntu-latest` и шагами: `actions/checkout` (получить код), `actions/setup-node` (установить Node.js нужной версии), `npm ci` или `npm install` (зависимости), `npm test` (тесты). В `package.json` должен быть скрипт `test`. После коммита workflow запускается автоматически на каждый PR, а результат появляется в блоке проверок PR и на вкладке Actions.

**2. Как запустить workflow на нескольких версиях Node.js и зачем это нужно?**
Через стратегию-матрицу: `strategy: matrix: node-version: [16, 18, 20, 22]`, а в `actions/setup-node` указать `node-version: ${{ matrix.node-version }}`. GitHub создаёт по отдельному параллельному job на каждую версию. `fail-fast: false` позволяет досмотреть все версии, даже если одна упала. Это нужно, потому что пользователи и серверы работают на разных версиях Node.js: API, синтаксис и поведение зависимостей отличаются, и матрица выявляет несовместимость до релиза, а не у пользователя.

**3. Какую роль играет ESLint в workflow и как его подключить?**
ESLint выполняет статический анализ: находит ошибки (неиспользуемые и необъявленные переменные, `==` вместо `===`) и следит за единым стилем кода ещё до запуска тестов. Подключение: установить `eslint` как dev-зависимость, создать конфигурацию (`.eslintrc.json`), добавить скрипт `"lint": "eslint src tests"` и шаг или отдельный job `npm run lint` в workflow. Если ESLint находит ошибки, он завершается с ненулевым кодом, job падает, и PR нельзя считать прошедшим проверку.

**4. Чем CI отличается от CD и как они реализуются в GitHub Actions?**
Непрерывная интеграция (CI) означает частое слияние изменений с автоматической сборкой, линтингом и тестами на каждый push или PR. Её цель в том, чтобы быстро узнать, что изменение ничего не ломает. Непрерывная доставка или развёртывание (CD) автоматически выкатывает проверенную версию в окружение (staging или production) после успешного CI. В GitHub Actions CI реализуется workflow на `pull_request`/`push` с job тестов. CD реализуется job деплоя, который зависит от тестов и сборки (`needs`) и запускается только на нужное событие или ветку (`if: github.event_name == 'push'`, `on: push: branches: [main]`), часто с использованием окружений (`environment`) и секретов.

**5. Как использовать GitHub Secrets в workflow и почему важно хранить их безопасно?**
Секреты добавляются в **Settings → Secrets and variables → Actions** (на уровне репозитория, окружения или организации) и читаются в workflow как `${{ secrets.ИМЯ }}`, например в `env:` или `with:`. Встроенный `secrets.GITHUB_TOKEN` выдаётся автоматически; его права ограничиваются блоком `permissions` (в этой работе `contents: write` только для job деплоя). GitHub маскирует значения секретов в логах и не передаёт их в workflow из PR от форков. Хранить секреты в коде нельзя: всё, что попало в историю git, легко утекает, и злоумышленник получит доступ к серверам, облаку или пакетным реестрам. Секреты дают централизованное зашифрованное хранение, ротацию без изменения кода и принцип минимальных привилегий.

## Вывод

В ходе работы созданы три workflow GitHub Actions: демонстрационный, CI с ESLint и тестами Jest на четырёх версиях Node.js и полноценный CI/CD-конвейер, который после успешных тестов собирает проект webpack и публикует его на GitHub Pages. Все запуски на push и на pull request прошли успешно.
