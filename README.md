<<<<<<< HEAD
# ITDA Local Full-Stack Setup (Vue + Express)

EC2 배포를 염두에 두고, 프론트/백엔드 서버를 분리한 로컬 개발 환경입니다.

## 1) 설치

```bash
npm install
```

## 2) 로컬 실행 (프론트+백엔드 동시)

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`
- 프론트에서 `/api/*` 요청은 Vite 프록시를 통해 백엔드로 전달됩니다.

## 3) 환경변수

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

필요시 값 수정:

- `backend/.env`
  - `HOST=127.0.0.1` (EC2에서는 `0.0.0.0` 권장)
  - `PORT=4000`
  - `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`
- `frontend/.env`
  - `VITE_HOST=127.0.0.1` (EC2에서는 `0.0.0.0` 가능)
  - `VITE_API_PROXY_TARGET=http://localhost:4000`

## 4) EC2 배포 시 기본 흐름

1. Backend는 `node backend/src/server.js` 또는 프로세스 매니저(pm2/systemd)로 실행
2. Frontend는 `npm run build --workspace frontend`로 `frontend/dist` 생성
3. Nginx(또는 ALB+정적 호스팅)로 `frontend/dist` 서빙
4. Nginx reverse proxy로 `/api`를 백엔드 포트로 전달
5. 보안그룹에서 80/443(외부), 백엔드 포트는 내부 접근 위주로 제한

## 5) 분리 실행

```bash
npm run dev:backend
npm run dev:frontend
```
=======
# itda-temp
>>>>>>> 7bc9355f463988a30f5cde8aa64aac2da276c9f3
