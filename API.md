# API

Пользовательские маршруты:

```text
POST   /api/rooms
GET    /api/rooms/:roomId
DELETE /api/rooms/:roomId
POST   /api/rooms/join
POST   /api/invites/:token/join
POST   /api/rooms/:roomId/answers
GET    /api/rooms/:roomId/results
POST   /api/rooms/:roomId/consent
POST   /api/rooms/:roomId/invites
POST   /api/rooms/:roomId/invites/:inviteId/revoke
POST   /api/rooms/:roomId/close-joining
POST   /api/matches/:matchId/reveal-consent
```

Исходные анкеты других участников через пользовательские маршруты не возвращаются.
