# ApiClient 設計書

## 概要

`ApiClient` はフロントエンドからバックエンド REST API を呼び出すための統一窓口です。

- 実装: `client/src/services/apiClient.ts`
- 種別: API 連携クラス
- 主責務:
  - HTTP 通信の抽象化
  - JSON リクエスト/レスポンス処理
  - API エラーの標準化

## コンポーネント図

```mermaid
flowchart LR
    UI[UI Components] --> ApiClient
    ApiClient --> Fetch[fetch API]
    Fetch --> REST[/Express REST API/]
    ApiClient --> ApiError
```

## シーケンス図

```mermaid
sequenceDiagram
    participant Caller as UI Component
    participant API as ApiClient
    participant Fetch as fetch
    participant Server as REST API

    Caller->>API: get/post/put/delete
    API->>Fetch: fetch(url, options)
    Fetch->>Server: HTTP request
    Server-->>Fetch: Response
    alt success
        Fetch-->>API: ok response
        API->>API: handleResponse()
        API-->>Caller: parsed JSON
    else error
        Fetch-->>API: error response
        API->>API: handleResponse()
        API-->>Caller: throw ApiError
    end
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph Consumers
        CM[CompanyManager]
        SC[ScrapeControl]
        AL[ArticleList]
        SP[SettingsPanel]
    end

    subgraph ApiClientLayer
        API[ApiClient]
        GET[get]
        POST[post]
        PUT[put]
        DELETE[delete]
        HANDLE[handleResponse]
    end

    subgraph Remote
        Backend[Express API]
    end

    CM --> API
    SC --> API
    AL --> API
    SP --> API
    API --> GET
    API --> POST
    API --> PUT
    API --> DELETE
    API --> HANDLE
    GET --> Backend
    POST --> Backend
    PUT --> Backend
    DELETE --> Backend
```

## クラス図

```mermaid
classDiagram
    class ApiClient {
        +getCompanies()
        +addCompany(name)
        +updateCompany(id, name)
        +deleteCompany(id)
        +startScraping(companyId, mode)
        +startScrapingAll(mode)
        +getArticles(companyId)
        +getConfig()
        +setOutputDir(outputDir)
        +setScrapeMode(mode)
        -get(path)
        -post(path, body)
        -put(path, body)
        -delete(path)
        -handleResponse(res)
    }

    class ApiError {
        +statusCode
    }

    ApiClient ..> ApiError
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Requesting: API method call
    Requesting --> Parsing: HTTP success
    Requesting --> ErrorRaised: HTTP fail
    Parsing --> Idle: JSON return
    ErrorRaised --> Idle: caller catches
```

## 補足

各 UI コンポーネントは `fetch` を直接扱わず、HTTP 例外処理を `ApiClient` に集中させます。
