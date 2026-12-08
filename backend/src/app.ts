import fs from 'node:fs';
import path from 'node:path';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyServerOptions } from 'fastify';
import type { Redis } from 'ioredis';
import { ZodError } from 'zod';
import type { Env } from './config/env';
import { LoiUngDung } from './core/loi';
import { DichVuPhien } from './core/phien';
import type { Db } from './database/client';
import authRoutes from './modules/auth/routes';
import congVanDenRoutes from './modules/cong-van-den/routes';
import congVanDiRoutes from './modules/cong-van-di/routes';
import congViecRoutes from './modules/cong-viec/routes';
import quanTriRoutes from './modules/quan-tri/routes';
import tepRoutes from './modules/tep/routes';
import thongBaoRoutes from './modules/thong-bao/routes';
import xacThuc from './plugins/xac-thuc';

declare module 'fastify' {
  interface FastifyInstance {
    env: Env;
    db: Db;
    redis: Redis;
    phien: DichVuPhien;
  }
}

export interface PhuThuoc {
  env: Env;
  db: Db;
  redis: Redis;
}

export async function taoUngDung({ env, db, redis }: PhuThuoc, opts: FastifyServerOptions = {}) {
  const app = Fastify({
    trustProxy: env.TRUST_PROXY,
    bodyLimit: 1024 * 1024,
    genReqId: () => crypto.randomUUID(),
    logger:
      opts.logger ??
      {
        level: env.LOG_LEVEL,
        redact: {
          paths: ['req.headers.cookie', 'req.headers.authorization', 'req.headers["x-csrf-token"]', 'res.headers["set-cookie"]'],
          censor: '[đã ẩn]',
        },
        ...(env.NODE_ENV === 'development' ? { transport: { target: 'pino-pretty' } } : {}),
      },
    ...opts,
  });

  app.decorate('env', env);
  app.decorate('db', db);
  app.decorate('redis', redis);
  app.decorate('phien', new DichVuPhien(redis, env));

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  });
  await app.register(cookie);
  await app.register(rateLimit, { global: false });
  await app.register(multipart, { limits: { fileSize: env.MAX_UPLOAD_SIZE, files: 1, fields: 5 } });
  await app.register(xacThuc);

  // API và dữ liệu riêng tư: không cache ở trình duyệt/proxy/Cloudflare
  app.addHook('onSend', async (req, rep) => {
    if (req.url.startsWith('/api/')) {
      rep.header('Cache-Control', 'no-store');
      rep.header('Pragma', 'no-cache');
    }
  });

  app.setErrorHandler((err, req, rep) => {
    if (err instanceof LoiUngDung) {
      return rep.status(err.statusCode).send({ loi: { ma: err.ma, thong_diep: err.message, chi_tiet: err.chiTiet, request_id: req.id } });
    }
    if (err instanceof ZodError) {
      return rep.status(400).send({ loi: { ma: 'DU_LIEU_KHONG_HOP_LE', thong_diep: 'Dữ liệu không hợp lệ', request_id: req.id } });
    }
    const e = err as { statusCode?: number; code?: string; message?: string };
    if (e.statusCode === 429) {
      return rep.status(429).send({ loi: { ma: 'QUA_NHIEU_YEU_CAU', thong_diep: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút', request_id: req.id } });
    }
    if (e.code === 'FST_REQ_FILE_TOO_LARGE') {
      return rep.status(413).send({ loi: { ma: 'TEP_QUA_LON', thong_diep: 'Tệp vượt quá dung lượng cho phép', request_id: req.id } });
    }
    if (e.code === 'ER_DUP_ENTRY') {
      return rep.status(409).send({ loi: { ma: 'TRUNG_DU_LIEU', thong_diep: 'Dữ liệu bị trùng với bản ghi đã có', request_id: req.id } });
    }
    if (e.statusCode && e.statusCode < 500) {
      return rep.status(e.statusCode).send({ loi: { ma: 'YEU_CAU_KHONG_HOP_LE', thong_diep: 'Yêu cầu không hợp lệ', request_id: req.id } });
    }
    req.log.error({ err }, 'Lỗi không xử lý được');
    return rep.status(500).send({ loi: { ma: 'LOI_HE_THONG', thong_diep: 'Đã xảy ra lỗi hệ thống. Mã tra cứu: ' + req.id, request_id: req.id } });
  });

  app.get('/api/v1/health', async (_req, rep) => {
    const kq = { db: false, redis: false };
    try {
      await db.execute('SELECT 1');
      kq.db = true;
    } catch {
      /* báo trong kết quả */
    }
    try {
      await app.phien.ping();
      kq.redis = true;
    } catch {
      /* báo trong kết quả */
    }
    return rep.status(kq.db && kq.redis ? 200 : 503).send({ trang_thai: kq.db && kq.redis ? 'tot' : 'loi', ...kq });
  });

  await app.register(
    async (api) => {
      await api.register(authRoutes, { prefix: '/auth' });
      await api.register(quanTriRoutes, { prefix: '/quan-tri' });
      await api.register(congVanDenRoutes, { prefix: '/cong-van-den' });
      await api.register(congViecRoutes, { prefix: '/cong-viec' });
      await api.register(congVanDiRoutes, { prefix: '/cong-van-di' });
      await api.register(tepRoutes, { prefix: '/tep' });
      await api.register(thongBaoRoutes, { prefix: '/thong-bao' });
    },
    { prefix: '/api/v1' },
  );

  // Production: phục vụ frontend đã build cùng origin; SPA fallback
  if (env.WEB_DIST_DIR) {
    const root = path.resolve(env.WEB_DIST_DIR);
    if (fs.existsSync(path.join(root, 'index.html'))) {
      await app.register(fastifyStatic, {
        root,
        wildcard: false,
        setHeaders: (res, file) => {
          if (file.endsWith('sw.js') || file.endsWith('index.html') || file.endsWith('.webmanifest')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (file.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      });
      app.setNotFoundHandler((req, rep) => {
        if (req.url.startsWith('/api/') || req.method !== 'GET') {
          return rep.status(404).send({ loi: { ma: 'KHONG_TIM_THAY', thong_diep: 'Không tìm thấy đường dẫn', request_id: req.id } });
        }
        rep.header('Cache-Control', 'no-cache');
        return rep.sendFile('index.html');
      });
    }
  }

  return app;
}
