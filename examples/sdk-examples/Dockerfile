FROM nginx/nginx-unprivileged:1.31.10-alpine@sha256:2f67b750ab262c5821e067286dd0dc1adaee0ee8418fbe4956e751ac614b668a

COPY ./docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY ./dist/ /usr/share/nginx/html

CMD ["nginx", "-g", "daemon off;"]
