# ValidationError 設計書

## 概要

`ValidationError` は業務バリデーション失敗を HTTP ステータスコード付きで表現する例外クラスです。

- 実装: `server/src/services/ConfigManager.ts`
- 種別: 例外クラス
- 主責務:
  - エラー文言保持
  - HTTP ステータスコード保持
  - ルーター側の明示的ハンドリング支援

## コンポーネント図

```mermaid
flowchart LR
    ConfigManager --> ValidationError
    Routes[API Routes] --> ValidationError
    ValidationError --> HttpResponse[4xx response]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant CFG as ConfigManager
    participant Err as ValidationError
    participant Route as API Route

    CFG->>Err: new ValidationError(message, statusCode)
    CFG-->>Route: throw ValidationError
    Route->>Route: instanceof ValidationError
    Route-->>Route: res.status(statusCode).json({ error })
```

## アーキテクチャ

```mermaid
flowchart TB
    ValidationRule[validation rule] --> ValidationError
    ValidationError --> RouteCatch[route catch block]
    RouteCatch --> Response[HTTP error response]
```

## クラス図

```mermaid
classDiagram
    class Error

    class ValidationError {
        +statusCode
        +constructor(message, statusCode)
    }

    ValidationError --|> Error
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Created
    Created --> Thrown
    Thrown --> CaughtByRoute
    CaughtByRoute --> Responded
```

## 補足

この例外により、業務的な入力不正とサーバー内部エラーを分離して応答できます。
