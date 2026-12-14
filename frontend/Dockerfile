FROM nginx:1.30-alpine

COPY default.conf.template /etc/nginx/templates/
COPY index.html styles.css /usr/share/nginx/html/
COPY js/ /usr/share/nginx/html/js/

# При локальном запуске без Docker по умолчанию остаётся демо.
RUN sed -i 's/<option value="server">/<option value="server" selected>/' /usr/share/nginx/html/index.html
