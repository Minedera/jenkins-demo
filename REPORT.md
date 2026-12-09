# Лабораторная работа №7 — Implementing a Jenkins CI/CD Pipeline

**Студент:** Николай · **Вариант:** 12
**Тема:** CI/CD-конвейер в Jenkins (в Docker на Windows) для простого веб-приложения на Node.js/Express.

> В методичке варианты не используются, поэтому номер варианта отражён в проекте так:
> приложение отдаёт `variant: 12` на `/health`, а smoke-тест в стадии Deploy поднимает его на порту **3012**.

## Что лежит в репозитории

| Файл | Назначение |
|---|---|
| `app.js` | Веб-приложение Express: `GET /` → `Hello World!`, `GET /health` → `{status:"ok",variant:12}` |
| `test/app.test.js` | Тесты на встроенном раннере `node --test` (без лишних зависимостей) |
| `package.json` | Скрипты `start`, `build`, `test`, `test:ci` (JUnit-отчёт в `reports/junit.xml`) |
| `Jenkinsfile` | Конвейер: Checkout → Install Dependencies → Build → Test → Deploy + email-уведомления |
| `jenkins/Dockerfile` | Образ `jenkins/jenkins:lts-with-nodejs`: Jenkins + Git + Node.js 22 + плагины |
| `jenkins/plugins.txt` | Плагины: Pipeline, Git, Blue Ocean, Dashboard View, JUnit, Email Extension, Mailer |
| `docker-compose.yml` | Jenkins + тестовый SMTP-сервер Mailpit для проверки писем |

---

## Часть 1. Базовые шаги (оценка «3»)

### Шаг 1–2. Docker и Jenkins
```powershell
docker pull jenkins/jenkins:lts
docker network create jenkins
mkdir C:\jenkins_home
docker run -d -p 8080:8080 -p 50000:50000 -v C:\jenkins_home:/var/jenkins_home --name jenkins-master jenkins/jenkins:lts
```
Открыть http://localhost:8080 → страница **Unlock Jenkins**. 📸

> В PowerShell перенос строки делается символом `` ` ``, а не `\` как в методичке, поэтому команду выше удобнее писать в одну строку.

### Шаг 3. Приложение
```powershell
mkdir C:\jenkins-demo; cd C:\jenkins-demo
npm init -y
npm install express
node app.js        # http://localhost:3000 → Hello World!  📸
npm test           # 2 теста проходят
```

### Шаг 4. GitHub
Репозиторий: `Minedera/jenkins-demo` (публичный). Основная ветка `main`, решение лабораторной — в ветке `лабораторная-7`.
```powershell
git clone git@github.com:Minedera/jenkins-demo.git
cd jenkins-demo
git checkout лабораторная-7
```

### Шаг 5. SSH-ключ внутри контейнера
```powershell
docker exec -it -u root jenkins-master bash
apt-get update && apt-get install -y git
su jenkins -s /bin/bash
ssh-keygen -t rsa -b 4096 -C "jenkins@lab7"      # Enter, пустой пароль
cat ~/.ssh/id_rsa.pub                            # → GitHub: Settings → SSH and GPG keys → New SSH key
ssh -T git@github.com                            # yes → "Hi Minedera! You've successfully authenticated"  📸
exit
```
> Важно: ключ генерировать от пользователя **jenkins** (не root), иначе он окажется в `/root/.ssh`, и Jenkins его не увидит.
> Для приватного репозитория надёжнее добавить ключ в Jenkins как credential типа *SSH Username with private key* (username `git`) и выбрать его в настройках SCM.

### Шаг 6. Jenkins
```powershell
docker exec -it jenkins-master cat /var/jenkins_home/secrets/initialAdminPassword
```
1. Вставить пароль → **Install suggested plugins** → создать админа. 📸
2. *Manage Jenkins → Tools → Git*: Name `Default`, Path `/usr/bin/git`.
3. *New Item* → `jenkins-demo-pipeline` → **Pipeline** → OK.
4. *Pipeline → Definition*: **Pipeline script from SCM**
   - SCM: Git, URL: `git@github.com:Minedera/jenkins-demo.git`
   - Branches to build: `*/лабораторная-7`
   - Script Path: `Jenkinsfile`
5. Если ругается на host key: *Manage Jenkins → Security → Git Host Key Verification* → **Accept first connection**.

### Шаг 7. Запуск
**Build Now** → смотрим стадии в *Stage View*. 📸

### Troubleshooting: `npm: not found`
Стандартный образ Jenkins не содержит Node.js. Решение — собственный образ (`jenkins/Dockerfile`).
В методичке используется `setup_14.x` от NodeSource, но Node 14 давно снят с поддержки, поэтому в образе берётся Node.js 22 из официального образа `node`:
```powershell
cd jenkins
docker build -t jenkins/jenkins:lts-with-nodejs .
docker stop jenkins-master; docker rm jenkins-master
docker run -d -p 8080:8080 -p 50000:50000 -v C:\jenkins_home:/var/jenkins_home --name jenkins-master --network jenkins jenkins/jenkins:lts-with-nodejs
```
Данные Jenkins (`C:\jenkins_home`) сохраняются, job и ключи остаются на месте.

Альтернатива одной командой из корня репозитория: `docker compose up -d --build` (поднимет Jenkins и Mailpit).

---

## Часть 2. Плагины (оценка «4»)

### Исследование
| Плагин | Что даёт |
|---|---|
| **Blue Ocean** (`blueocean`) | Современный UI для Pipeline: граф стадий, логи по шагам, наглядно видно, где упала сборка |
| **Dashboard View** (`dashboard-view`) | Настраиваемые панели: статусы job, статистика сборок, тренды тестов |
| **JUnit** (`junit`) | Парсит отчёты тестов, строит график Test Result Trend и таблицу упавших тестов |
| **Timestamper** (`timestamper`) | Время у каждой строки консольного лога |
| **NodeJS** (`nodejs`) | Управление версиями Node.js через Global Tools (альтернатива установке Node в образ) |

### Установка и настройка
Плагины уже перечислены в `jenkins/plugins.txt` и ставятся при сборке образа. Вручную: *Manage Jenkins → Plugins → Available* → найти **Blue Ocean**, **Dashboard View** → Install → перезапуск. 📸

### Интеграция в конвейер
- **JUnit:** в стадии Test выполняется `npm run test:ci`, который пишет `reports/junit.xml`, а `junit 'reports/junit.xml'` публикует результаты. После 2+ сборок на странице job появляется график *Test Result Trend*. 📸
- **Blue Ocean:** слева в меню **Open Blue Ocean** → граф стадий Checkout → Install → Build → Test → Deploy. 📸
- **Dashboard View:** на главной *+ (New View)* → `Lab7 Dashboard` → тип *Dashboard* → добавить job `jenkins-demo-pipeline`, порталеты *Jobs Grid*, *Test Statistics Chart*, *Build statistics*. 📸
- **Timestamper:** `options { timestamps() }` в Jenkinsfile → время в логе.

**Польза:** быстрее видно, на какой стадии и каком тесте упала сборка, есть история тестов и сводная панель по всем job.

---

## Часть 3. Email-уведомления (оценка «5»)

### Вариант А — тестовый SMTP (Mailpit, рекомендуется для лабораторной)
`docker compose up -d --build` поднимает Mailpit; письма смотрим на http://localhost:8025.

*Manage Jenkins → System*:
1. **Jenkins Location → System Admin e-mail address:** `jenkins@lab7.local`
2. **Extended E-mail Notification:** SMTP server `mailpit`, port `1025`, без SSL/TLS и без авторизации. Default Content Type: `HTML`.
3. **E-mail Notification** (Mailer): SMTP server `mailpit`, port `1025` → **Test configuration by sending test e-mail** → письмо появится в Mailpit. 📸

> Если Jenkins запущен через `docker run`, а не compose, Mailpit нужно запустить в той же сети:
> `docker run -d --name mailpit --network jenkins -p 8025:8025 -p 1025:1025 axllent/mailpit`

### Вариант Б — реальный Gmail
SMTP `smtp.gmail.com`, порт `587`, **Use TLS**, логин — адрес Gmail, пароль — *App password* (Google Account → Security → 2-Step Verification → App passwords). Пароль добавить как credential *Username with password* и выбрать его в Extended E-mail Notification → Advanced.

### Получатель
В Jenkinsfile адрес берётся из переменной `NOTIFY_EMAIL` (по умолчанию `student@example.com`). Свой адрес можно задать в *Manage Jenkins → System → Global properties → Environment variables* (`NOTIFY_EMAIL`), не трогая код.

### Шаги уведомлений в конвейере
```groovy
post {
    success { emailext to: "${NOTIFY_EMAIL}", subject: "SUCCESS: ${env.JOB_NAME} #${env.BUILD_NUMBER}", ... }
    failure { emailext to: "${NOTIFY_EMAIL}", subject: "FAILURE: ${env.JOB_NAME} #${env.BUILD_NUMBER}", attachLog: true, ... }
}
```

### Проверка
1. **Успешная сборка:** Build Now → в Mailpit письмо `SUCCESS: jenkins-demo-pipeline #N`. 📸
2. **Сломанная сборка:** в `app.js` поменять `'Hello World!'` на `'Hello!'`, закоммитить и запушить, Build Now → стадия Test красная, приходит письмо `FAILURE: ... #N+1` с логом во вложении. 📸
3. Вернуть текст, снова собрать → снова `SUCCESS`.

---

## Контрольные вопросы

**1. Что такое Jenkins и какова его роль в CI/CD?**
Jenkins — open-source сервер автоматизации на Java. В CI он после каждого изменения в репозитории автоматически забирает код, собирает его, запускает тесты и сообщает о результате. В CD он продолжает этот процесс: доставляет проверенную сборку в тестовое или продуктивное окружение, поддерживает ручные подтверждения, откаты и интеграцию с Docker, Kubernetes, Ansible. В итоге ошибки ловятся раньше, а релизы становятся частыми и предсказуемыми.

**2. Чем Freestyle project отличается от Pipeline?**
*Freestyle* настраивается в веб-интерфейсе мышкой: набор шагов сборки и post-build действий. Он прост, но плохо подходит для многоэтапных процессов, а конфигурация не версионируется вместе с кодом. *Pipeline* описывается кодом (Groovy DSL) в Jenkinsfile: стадии, параллельность, условия, ручные подтверждения, обработка ошибок. Он хранится в Git, переживает перезапуск Jenkins и наглядно показывает стадии.

**3. Что такое Jenkinsfile и чем он полезен?**
Текстовый файл в корне репозитория с описанием конвейера (декларативный или скриптовый синтаксис). Это подход *Pipeline as Code*: конвейер версионируется и проходит ревью вместе с кодом, его легко воспроизвести на другом Jenkins, у каждой ветки может быть своя версия, а история изменений процесса сборки видна в Git.

**4. Архитектура master–agent и масштабируемость.**
*Master (controller)* хранит конфигурацию, планирует сборки, отдаёт UI и API. *Agents* — отдельные машины или контейнеры, которые подключаются к master (по порту 50000/JNLP или по SSH) и реально выполняют шаги. Нагрузку можно распределить по множеству агентов, запускать сборки параллельно, выделять агентов под разные ОС и инструменты через метки (`agent { label 'linux' }`), а также поднимать агентов динамически в Docker или Kubernetes. Master при этом не перегружается, и система масштабируется горизонтально.

**5. Что такое плагины Jenkins?**
Расширения (`.hpi/.jpi`), которые добавляют Jenkins новые возможности через точки расширения ядра: интеграцию с SCM (Git), шаги конвейера (Pipeline, Docker), отчёты (JUnit), UI (Blue Ocean, Dashboard View), уведомления (Email Extension, Slack), безопасность и учётные данные. Ставятся через *Manage Plugins* или `jenkins-plugin-cli`. Ядро Jenkins остаётся небольшим, а функциональность собирается под конкретный проект.

---

## Чек-лист скриншотов для отчёта
1. `docker pull` / `docker run` и страница Unlock Jenkins
2. `npm init`, `npm install express`, `node app.js`, страница Hello World
3. `git push` в GitHub
4. `ssh -T git@github.com` из контейнера
5. Настройка Git в Tools и job `jenkins-demo-pipeline` (Pipeline from SCM)
6. Успешная сборка в Stage View
7. Установленные плагины, Blue Ocean, Dashboard View, Test Result Trend
8. Настройки SMTP и тестовое письмо
9. Письма SUCCESS и FAILURE в Mailpit (или Gmail)
