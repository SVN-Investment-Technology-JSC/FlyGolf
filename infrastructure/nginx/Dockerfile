# Build from the repo root: docker build -f infrastructure/nginx/Dockerfile .
# FlyGolf's entry point on Coolify; see infrastructure/nginx/nginx.conf.
# `server ... resolve` in upstream needs nginx 1.27.3 or later.
FROM nginx:1.29-alpine
COPY infrastructure/nginx/nginx.conf /etc/nginx/nginx.conf
COPY infrastructure/nginx/maintenance.html /usr/share/nginx/html/maintenance.html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s \
  CMD wget -q --spider http://127.0.0.1/gateway-health || exit 1
