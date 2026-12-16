# [DGSW-rest](https://dgsw-rest.pjmin0923.workers.dev)

[한국어](README_ko.md) | [English](README.md) | [日本語](README_ja.md) | [Русский](README_ru.md) | [中文](README_zh.md) | [Español](README_es.md) | [Português](README_pt.md) | [ภาษาไทย](README_th.md) | [Tiếng Việt](README_vi.md) | [العربية](README_ar.md)

대소고인의 명언을 랜덤으로 불러오는 공개 REST API

[Cloudflare Workers](https://workers.cloudflare.com/) 로 제작되었습니다.

## 사용법

### `GET` [https://dgsw-rest.pjmin0923.workers.dev/quote](https://dgsw-rest.pjmin0923.workers.dev/quote)

```json
{
  "name": "박재민",
  "comment": "대소고는 개인주의야"
}
```

### `GET` [https://dgsw-rest.pjmin0923.workers.dev/quote/all](https://dgsw-rest.pjmin0923.workers.dev/quote/all)

```json
[
  {
    "name": "박재민",
    "comment": "대소고는 개인주의야"
  },
  {
    "name": "박재민",
    "comment": "대소고는 이기주의야"
  },
  {
    "name": "박재민",
    "comment": "대소고는 자본주의야"
  },
]
```

## 문서 ( Swagger UI )

[API 문서](https://dgsw-rest.pjmin0923.workers.dev/docs)

## 명언 추가

홈페이지에서 말한 사람과 명언을 입력하거나 `POST /quote/submit`에 JSON을 전송합니다.

```json
{ "name": "홍길동", "quote": "동에 번쩍 서에 번쩍" }
```

기수나 직급은 선택 항목입니다. `affiliation`에 최대 40자로 입력하며, 승인 후 랜덤·전체 명언 조회에 표시됩니다. 생략하면 빈 문자열로 반환됩니다.

이름은 최대 40자, 명언은 최대 1000자까지 입력할 수 있습니다. 접수하면 201, 잘못된 입력은 400, 중복은 409를 반환합니다.

## 관리자 설정

1. 로컬에서는 프로젝트 루트의 `.dev.vars`에 `ADMIN_TOKEN=긴_임의의_영문숫자_키` 형식으로 실제 키를 설정합니다. 예시 대신 무작위 영문과 숫자 32자 이상을 사용하세요.
2. `npm ci` 후 `npm run dev`로 실행하고 `/admin`에서 관리자 키를 입력합니다. 키가 설정되지 않으면 관리 API가 비활성화됩니다.
3. 운영 환경에서는 `npx wrangler secret put ADMIN_TOKEN`으로 별도의 키를 등록하고 `npm run deploy`로 배포합니다. 키는 Git에 올리지 마세요.

신청은 SQLite 기반 Durable Object에 저장됩니다. 대기 목록은 오래된 순으로 50건씩 표시합니다. 승인하면 기존 명언과 함께 조회 및 퀴즈에 반영되고 반려하면 해당 신청이 삭제됩니다. 이후 명언 추가에는 재배포가 필요 없습니다.

`npm test`로 배포 없이 로컬 통합 테스트를 실행할 수 있습니다.

## 주의 사항

모든 데이터는 개발자의 의견과 무관함을 알립니다. <br/>
모든 데이터에 익명성이 보장됩니다. <br/>
**또한 모든 데이터는 발화자 본인의 요청이 없는 한 수정되거나 삭제되지 않습니다.**
