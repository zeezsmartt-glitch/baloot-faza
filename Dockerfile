# صورة «بلوت فزاع» — بديل اختياري لمن يفضّل Docker بدل تشغيل Node مباشرة
FROM node:20-alpine

WORKDIR /app

# لا اعتماديات خارجية، لكن ننسخ package.json أولاً لثبات الطبقات
COPY package.json ./

# ملفات الخادم ومنطق اللعبة وواجهة اللاعب ولوحة الأدمن
COPY server.js baloot.js ./
COPY public ./public

# مجلد البيانات (يُكتب فيه db.json وقت التشغيل)
RUN mkdir -p data

ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_FILE=./data/db.json

EXPOSE 3000

CMD ["node", "server.js"]
