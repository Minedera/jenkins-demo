// Jenkinsfile — лабораторная 7 «Implementing a Jenkins CI/CD Pipeline» (вариант 12)
pipeline {
    agent any

    options {
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '20'))
        timeout(time: 15, unit: 'MINUTES')
    }

    environment {
        // Кому слать уведомления (можно переопределить в настройках job/Jenkins)
        NOTIFY_EMAIL = "${env.NOTIFY_EMAIL ?: 'student@example.com'}"
        APP_PORT     = '3012'   // порт для smoke-теста (вариант 12)
    }

    stages {
        stage('Checkout') {
            steps {
                // Job настроен как "Pipeline script from SCM", поэтому берём тот же репозиторий и ветку
                checkout scm
                sh 'git log -1 --oneline'
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'node -v && npm -v'
                sh 'npm ci'
            }
        }

        stage('Build') {
            steps {
                echo 'Building...'
                sh 'npm run build'
            }
        }

        stage('Test') {
            steps {
                echo 'Testing...'
                sh 'mkdir -p reports && npm run test:ci'
            }
            post {
                always {
                    // JUnit plugin: график и таблица результатов тестов на странице сборки
                    junit allowEmptyResults: true, testResults: 'reports/junit.xml'
                }
            }
        }

        stage('Deploy') {
            steps {
                echo 'Deploying...'
                // Учебный «деплой»: поднимаем приложение и проверяем, что оно отвечает
                sh '''
                    PORT=$APP_PORT nohup node app.js > reports/app.log 2>&1 &
                    echo $! > app.pid
                    for i in $(seq 1 20); do
                        curl -fs http://localhost:$APP_PORT/health && break
                        sleep 1
                    done
                    curl -fs http://localhost:$APP_PORT/ | grep "Hello World!"
                '''
            }
            post {
                always {
                    sh 'kill $(cat app.pid) 2>/dev/null || true'
                }
            }
        }
    }

    post {
        always {
            archiveArtifacts artifacts: 'reports/**', allowEmptyArchive: true
        }
        success {
            emailext(
                to: "${NOTIFY_EMAIL}",
                subject: "SUCCESS: ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                mimeType: 'text/html',
                body: """<p>Сборка <b>${env.JOB_NAME} #${env.BUILD_NUMBER}</b> прошла успешно.</p>
                         <p>Ветка: ${env.GIT_BRANCH ?: 'n/a'}</p>
                         <p>Подробности: <a href="${env.BUILD_URL}">${env.BUILD_URL}</a></p>"""
            )
        }
        failure {
            emailext(
                to: "${NOTIFY_EMAIL}",
                subject: "FAILURE: ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                mimeType: 'text/html',
                attachLog: true,
                body: """<p>Сборка <b>${env.JOB_NAME} #${env.BUILD_NUMBER}</b> упала.</p>
                         <p>Ветка: ${env.GIT_BRANCH ?: 'n/a'}</p>
                         <p>Лог приложен к письму. Подробности: <a href="${env.BUILD_URL}">${env.BUILD_URL}</a></p>"""
            )
        }
    }
}
