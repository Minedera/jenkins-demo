# Образ Jenkins с Git, Node.js и нужными плагинами (решение раздела Troubleshooting)
# Node.js берём из официального образа node (setup_14.x из методички устарел)
FROM node:22-bookworm-slim AS node

FROM jenkins/jenkins:lts-jdk21

USER root

# Git, curl и ssh-клиент
RUN apt-get update && \
    apt-get install -y --no-install-recommends git curl openssh-client ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Node.js 22 LTS + npm
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm && \
    ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx && \
    node -v && npm -v

USER jenkins

# Плагины ставятся при сборке образа (задания на «4» и «5»)
COPY --chown=jenkins:jenkins plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt
