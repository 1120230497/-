FROM node:18-alpine

# 创建工作目录
WORKDIR /app

# 复制并安装依赖（如果有 package-lock 优先）
COPY package.json package-lock.json* ./
RUN npm install --production && npm cache clean --force

# 复制应用代码
COPY . .

# 暴露端口并设置运行命令
EXPOSE 3000
ENV PORT=3000

CMD ["node", "server.js"]
