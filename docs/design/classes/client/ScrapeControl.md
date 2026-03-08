# ScrapeControl 設計書

## 概要

`ScrapeControl` はスクレイピング対象企業の選択、モード指定、実行、結果表示を担当します。

- 実装: `client/src/components/ScrapeControl.ts`
- 種別: 実行制御 UI
- 主責務:
  - 対象企業選択
  - スクレイピングモード保持
  - 実行中状態管理
  - 実行結果描画

## コンポーネント図

```mermaid
flowchart LR
    User[User] --> ScrapeControl
    ScrapeControl --> ApiClient
    ApiClient --> ConfigAPI[/api/config]
    ApiClient --> ScrapeAPI[/api/scrape]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant SC as ScrapeControl
    participant API as ApiClient
    participant Route as scrape route

    User->>SC: 選択企業を取得
    SC->>SC: status=running
    loop selectedIds
        SC->>API: startScraping(companyId, scrapeMode)
        API->>Route: POST /api/scrape
        Route-->>API: ScrapeResult
        API-->>SC: ScrapeResult
        SC->>SC: results追加
        SC->>SC: render()
    end
    SC->>SC: status=done
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph UIState
        Companies[companies]
        SelectedIds[selectedIds]
        Mode[scrapeMode]
        Status[status]
        Results[results]
        Error[errorMessage]
    end

    ScrapeControl --> Companies
    ScrapeControl --> SelectedIds
    ScrapeControl --> Mode
    ScrapeControl --> Status
    ScrapeControl --> Results
    ScrapeControl --> Error
    ScrapeControl --> ApiClient
```

## クラス図

```mermaid
classDiagram
    class ScrapeControl {
        -container
        -companies
        -selectedIds
        -scrapeMode
        -status
        -results
        -errorMessage
        +mount(container)
        +refresh()
        -render()
        -renderResults()
        -setupEventListeners()
        -handleScrapeSelected()
        -handleScrapeAll()
        -escapeHtml(str)
    }

    class ApiClient {
        +getCompanies()
        +getConfig()
        +startScraping(companyId, mode)
        +startScrapingAll(mode)
    }

    class Company
    class ScrapeResult

    ScrapeControl --> ApiClient
    ScrapeControl ..> Company
    ScrapeControl ..> ScrapeResult
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Unmounted
    Unmounted --> Idle: mount()
    Idle --> Loading: refresh()
    Loading --> Idle: success
    Loading --> ErrorState: fail
    Idle --> RunningSelected: 選択取得
    Idle --> RunningAll: 全取得
    RunningSelected --> Done: success
    RunningSelected --> ErrorState: fail
    RunningAll --> Done: success
    RunningAll --> ErrorState: fail
    Done --> Idle: 次回操作
    ErrorState --> Idle: retry/refresh
```

## 補足

`selectedIds` は `Set<string>` で保持され、複数選択の重複混入を防止します。
