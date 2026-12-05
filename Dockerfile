
FROM python:3.13-bookworm

WORKDIR /usr/app

COPY ./backend/himprahari_service.py /usr/app/himprahari-service/
COPY ./backend/pyproject.toml /usr/app/himprahari-service/
COPY ./frontend/src/data/demo_data.json /usr/app/himprahari-service/

RUN curl -fsSL grft.dev/get/gg | sh && dpkg -i gg.deb && rm gg.deb

EXPOSE 80

CMD ["gg", "--modules", "./himprahari-service/"]
