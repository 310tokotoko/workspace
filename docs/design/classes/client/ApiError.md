# ApiError 設計書

## 概要

`ApiError` はフロントエンドで API 通信失敗を表現する例外クラスです。

- 実装: `client/src/services/apiClient.ts`
- 種別: 例外クラス
- 主責務:
  - エラーメッセージ保持
  - HTTP ステータスコード保持
  - UI 側での分岐判断材料提供

## コンポーネント図

```mermaid
flowchart LR
    ApiClient --> ApiError
    ApiError --> UI[UI error handling]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant API as ApiClient
    participant Err as ApiError
    participant UI as UI Component

    API->>Err: new ApiError(message, statusCode)
    API-->>UI: throw ApiError
    UI->>UI: instanceof ApiError
    UI->>UI: errorMessage へ反映
```

## アーキテクチャ

```mermaid
flowchart TB
    HttpError[HTTP error response] --> ApiClient
    ApiClient --> ApiError
    ApiError --> UiState[component error state]
```

## クラス図

```mermaid
classDiagram
    class Error

    class ApiError {
        +statusCode
        +constructor(message, statusCode)
    }

    ApiError --|> Error
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Created
    Created --> Thrown
    Thrown --> Caught
    Caught --> Displayed
```

## 補足

UI では `err instanceof ApiError` により、一般例外と API 由来エラーを区別できます。
