FROM nginx:alpine

# تثبيت الأدوات الأساسية
RUN apk add --no-cache bash curl

# إنشاء المستخدم والمجموعة
RUN addgroup -g 1001 -S nginxgroup && \
    adduser -S nginxuser -u 1001 -G nginxgroup

# نسخ ملفات التطبيق
COPY . /usr/share/nginx/html/

# نسخ ملف تهيئة Nginx
COPY docker/nginx/nginx.conf /etc/nginx/nginx.conf

# تغيير ملكية الملفات
RUN chown -R nginxuser:nginxgroup /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html && \
    chown -R nginxuser:nginxgroup /var/cache/nginx && \
    chown -R nginxuser:nginxgroup /var/log/nginx && \
    chown -R nginxuser:nginxgroup /etc/nginx/conf.d

# إنشاء مجلد للبيانات المؤقتة
RUN mkdir -p /tmp/nginx && chown -R nginxuser:nginxgroup /tmp/nginx

# التبديل إلى مستخدم غير root
USER nginxuser

# فتح المنفذ
EXPOSE 80

# تشغيل Nginx
CMD ["nginx", "-g", "daemon off;"]
