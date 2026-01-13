FROM node:18-alpine

WORKDIR /app

# تثبيت أدوات البناء
RUN apk add --no-cache python3 make g++

# نسخ package.json أولاً للاستفادة من كاش Docker
COPY package*.json ./

# تثبيت التبعيات
RUN npm install --production

# نسخ باقي ملفات التطبيق
COPY . .

# إنشاء مستخدم غير root للأمان
# RUN addgroup -g 1001 -S nodejs && \
#     adduser -S nodejs -u 1001 && \
#     chown -R nodejs:nodejs /app

# USER nodejs

# فتح المنفذ
EXPOSE 3000

# تشغيل التطبيق
CMD ["node", "server.js"]

# تسمية الصورة
LABEL maintainer="Moroccan Donation System Team" \
      description="Backend API for Moroccan Donation Management System" \
      version="1.0.0"
