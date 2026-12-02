FROM nginx:alpine
COPY index.html app.js engine.js manifest.json icon.svg sw.js /usr/share/nginx/html/
EXPOSE 80
