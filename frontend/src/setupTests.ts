// Vitest 공통 설정: jest-dom 매처(toBeInTheDocument 등)를 expect에 추가한다.
// https://github.com/testing-library/jest-dom
import "@testing-library/jest-dom/vitest";
import { apiClient } from "./api/client";

// 테스트 중 실제 API 요청을 막는다. 백엔드를 켜 둔 상태로 테스트를 돌리면 실제 데이터 DB에 붙은 서버로
// 요청이 나가기 때문이다. API가 필요한 테스트는 api 모듈을 vi.mock으로 바꿔 쓴다 (TrashDialog.test.tsx 참고).
apiClient.defaults.adapter = (config) =>
  Promise.reject(new Error(`테스트에서는 실제 API를 부르지 않는다: ${config.method?.toUpperCase()} ${config.url}`));
