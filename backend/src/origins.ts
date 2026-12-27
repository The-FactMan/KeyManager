// 이 API를 불러도 되는 화면 주소(출처) 제한.
// 로그인이 없는 서버라, 제한하지 않으면 사용자가 연 다른 웹사이트가 이 서버의 키를 읽거나 바꿀 수 있다.
import { RequestHandler } from "express";

const DEFAULT_ORIGIN = "http://localhost:3000";

// CORS_ORIGINS: 추가로 허용할 화면 주소. 쉼표로 구분한다 (예: "http://192.168.0.10:3000").
// 브라우저가 보내는 Origin에는 끝에 "/"가 없어, 주소창에서 복사한 값도 맞도록 떼고 비교한다.
export function parseAllowedOrigins(raw: string | undefined): string[] {
  const extra = (raw ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter((origin) => origin !== "");
  return [DEFAULT_ORIGIN, ...extra];
}

// CORS 헤더만 좁히면 응답 읽기만 막힌다. 본문 없는 POST(복구 등)는 브라우저가 그대로 보내 실행되므로 여기서 거절한다.
// Origin이 없는 요청(CSV 내려받기 링크, curl)은 다른 사이트의 스크립트가 보낸 변경 요청이 아니라 통과시킨다.
export function rejectUnknownOrigin(allowedOrigins: string[]): RequestHandler {
  return (req, res, next) => {
    const origin = req.headers.origin;
    if (origin === undefined || allowedOrigins.includes(origin)) return next();
    console.warn(`허용하지 않은 주소의 요청을 거절했습니다: ${origin} (이 앱의 화면이라면 .env의 CORS_ORIGINS에 추가)`);
    res.status(403).json({ error: "허용되지 않은 주소에서 보낸 요청입니다." });
  };
}
