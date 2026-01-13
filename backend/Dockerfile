FROM node:18-alpine

WORKDIR /app

# تثبيت dependencies أولاً للاستفادة من caching
COPY package*.json ./
RUN npm ci --only=production

# نسخ باقي الملفات
COPY . .

# إنشاء مجلد للـ logs
RUN mkdir -p logs

EXPOSE 3000

CMD ["node", "server.js"]