FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

# Install Xvfb, CloudCompare, and Curl
RUN apt-get update && apt-get install -y \
    xvfb \
    cloudcompare \
    curl \
    libgl1-mesa-glx \
    libgl1-mesa-dri \
    pdal \
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs

WORKDIR /app

# Copy Project files
COPY package*.json ./
RUN npm install
COPY . .

RUN npm run build

CMD ["npm", "start"]