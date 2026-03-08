# クラス設計: フロントエンド

> 本ファイルは統合ビューです。保守対象の詳細設計は個別ファイルへ分割しています。
>
> - 索引: `./client/README.md`
> - 個別設計書:
>   - `./client/App.md`
>   - `./client/CompanyManager.md`
>   - `./client/ScrapeControl.md`
>   - `./client/ArticleList.md`
>   - `./client/SettingsPanel.md`
>   - `./client/ApiClient.md`
>   - `./client/ApiError.md`

このドキュメントは `client/src` 配下のクラスを対象とした詳細設計です。

---

## 1. `App`

### 概要

- 役割: SPA 全体のエントリーポイント
- 主責務: タブ切替、子コンポーネントの生成・マウント、設定モーダル起動
- 実装: `client/src/main.ts`

### コンポーネント図

```mermaid
flowchart LR
    User[User] --> App
    App --> CompanyManager
    App --> ScrapeControl
    App --> ArticleList
    App --> SettingsPanel
```

### シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant App
    participant CM as CompanyManager
    participant SC as ScrapeControl
    participant AL as ArticleList
    participant SP as SettingsPanel

    User->>App: 初期表示
    App->>App: render()
    App->>CM: mount()
    App->>SC: mount()
    App->>AL: mount()
    App->>SP: mount()
    App->>App: showTab(companies)
    App->>CM: refresh()
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph Browser
        App
        Tabs[tab buttons]
        SettingsBtn[settings button]
        CM[CompanyManager]
        SC[ScrapeControl]
        AL[ArticleList]
        SP[SettingsPanel]
    end

    Tabs --> App
    SettingsBtn --> App
    App --> CM
    App --> SC
    App --> AL
    App --> SP
```

### クラス図

```mermaid
classDiagram
    class App {
        -currentTab
        -companyManager
        -scrapeControl
        -articleList
        -settingsPanel
        +constructor()
        -render()
        -setupEventListeners()
        -showTab(tabId)
    }

    class CompanyManager
    class ScrapeControl
    class ArticleList
    class SettingsPanel

    App --> CompanyManager
    App --> ScrapeControl
    App --> ArticleList
    App --> SettingsPanel
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Constructing
    Constructing --> CompaniesTab: showTab(companies)
    CompaniesTab --> ScrapingTab: tab click
    ScrapingTab --> ArticlesTab: tab click
    ArticlesTab --> CompaniesTab: tab click
    CompaniesTab --> SettingsOpen: settings open
    ScrapingTab --> SettingsOpen: settings open
    ArticlesTab --> SettingsOpen: settings open
    SettingsOpen --> CompaniesTab: close
    SettingsOpen --> ScrapingTab: close
    SettingsOpen --> ArticlesTab: close
```

---

## 2. `CompanyManager`

### 概要

- 役割: 企業一覧の表示、追加、編集、削除
- 主責務: フォーム入力検証、編集中 ID 管理、API 呼び出し結果の再描画
- 実装: `client/src/components/CompanyManager.ts`

### コンポーネント図

```mermaid
flowchart LR
    User[User] --> CompanyManager
    CompanyManager --> ApiClient
    ApiClient --> CompaniesAPI[/api/companies]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant CM as CompanyManager
    participant API as ApiClient
    participant Route as companies route

    User->>CM: 登録ボタン押下
    CM->>CM: handleAdd()
    CM->>API: addCompany(name)
    API->>Route: POST /api/companies
    Route-->>API: Company
    API-->>CM: Company
    CM->>CM: refresh()
    CM->>API: getCompanies()
    API-->>CM: Company[]
    CM->>CM: render()
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph Presentation
        CM[CompanyManager]
        Input[company input]
        List[company list]
        Edit[edit controls]
    end

    subgraph Integration
        API[ApiClient]
    end

    Input --> CM
    List --> CM
    Edit --> CM
    CM --> API
```

### クラス図

```mermaid
classDiagram
    class CompanyManager {
        -container
        -companies
        -editingId
        -errorMessage
        +mount(container)
        +refresh()
        -render()
        -renderCompanyItem(company, index)
        -setupEventListeners()
        -handleAdd()
        -handleSave(id)
        -handleDelete(id)
        -escapeHtml(str)
    }

    class ApiClient {
        +getCompanies()
        +addCompany(name)
        +updateCompany(id, name)
        +deleteCompany(id)
    }

    class Company

    CompanyManager --> ApiClient
    CompanyManager ..> Company
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Unmounted
    Unmounted --> Ready: mount()
    Ready --> Loading: refresh()
    Loading --> Ready: success
    Loading --> Error: fail
    Ready --> Editing: edit click
    Editing --> Saving: save click
    Saving --> Ready: save success
    Saving --> Error: save fail
    Editing --> Ready: cancel / Escape
    Ready --> Deleting: delete click + confirm
    Deleting --> Ready: delete success
    Deleting --> Error: delete fail
    Error --> Ready: refresh / next success
```

---

## 3. `ScrapeControl`

### 概要

- 役割: 対象企業選択、モード選択、スクレイピング実行
- 主責務: 選択状態管理、実行中状態管理、結果一覧表示
- 実装: `client/src/components/ScrapeControl.ts`

### コンポーネント図

```mermaid
flowchart LR
    User[User] --> ScrapeControl
    ScrapeControl --> ApiClient
    ApiClient --> ScrapeAPI[/api/scrape]
    ApiClient --> ConfigAPI[/api/config]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant SC as ScrapeControl
    participant API as ApiClient
    participant Route as scrape route

    User->>SC: 選択企業を取得
    SC->>SC: status=running
    loop companyId in selectedIds
        SC->>API: startScraping(companyId, scrapeMode)
        API->>Route: POST /api/scrape
        Route-->>API: ScrapeResult
        API-->>SC: ScrapeResult
        SC->>SC: results.push()
        SC->>SC: render()
    end
    SC->>SC: status=done
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph UIState
        Select[company selection]
        Mode[scrapeMode]
        Status[status]
        Results[results]
    end

    SC[ScrapeControl] --> Select
    SC --> Mode
    SC --> Status
    SC --> Results
    SC --> API[ApiClient]
```

### クラス図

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

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Unmounted
    Unmounted --> Idle: mount()
    Idle --> Loading: refresh()
    Loading --> Idle: success
    Loading --> Error: fail
    Idle --> RunningSelected: handleScrapeSelected()
    Idle --> RunningAll: handleScrapeAll()
    RunningSelected --> Done: success
    RunningSelected --> Error: fail
    RunningAll --> Done: success
    RunningAll --> Error: fail
    Done --> Idle: refresh / next action
    Error --> Idle: retry / refresh
```

---

## 4. `ArticleList`

### 概要

- 役割: 収集済み記事一覧の表示
- 主責務: 企業フィルター管理、記事テーブル描画、欠損ファイル表示
- 実装: `client/src/components/ArticleList.ts`

### コンポーネント図

```mermaid
flowchart LR
    User[User] --> ArticleList
    ArticleList --> ApiClient
    ApiClient --> ArticlesAPI[/api/articles]
    ApiClient --> CompaniesAPI[/api/companies]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant AL as ArticleList
    participant API as ApiClient
    participant Route as articles route

    User->>AL: フィルター変更
    AL->>AL: filterCompanyId更新
    AL->>AL: refresh()
    AL->>API: getCompanies()
    API-->>AL: Company[]
    AL->>API: getArticles(companyId?)
    API->>Route: GET /api/articles
    Route-->>API: Article[]
    API-->>AL: Article[]
    AL->>AL: render()
```

### アーキテクチャ図

```mermaid
flowchart TB
    Filter[company filter] --> AL[ArticleList]
    Table[article table] --> AL
    Missing[missing badge] --> AL
    AL --> API[ApiClient]
```

### クラス図

```mermaid
classDiagram
    class ArticleList {
        -container
        -articles
        -companies
        -filterCompanyId
        -errorMessage
        +mount(container)
        +refresh()
        -render()
        -renderTable()
        -renderRow(article)
        -setupEventListeners()
        -escapeHtml(str)
    }

    class ApiClient {
        +getCompanies()
        +getArticles(companyId)
    }

    class Article
    class Company

    ArticleList --> ApiClient
    ArticleList ..> Article
    ArticleList ..> Company
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Unmounted
    Unmounted --> Ready: mount()
    Ready --> Loading: refresh()
    Loading --> Viewing: success
    Loading --> Error: fail
    Viewing --> Filtering: filter change
    Filtering --> Loading: refresh()
    Error --> Loading: retry
    Viewing --> Viewing: table render
```

---

## 5. `SettingsPanel`

### 概要

- 役割: 保存先ディレクトリとスクレイピングモードの設定
- 主責務: モーダル表示制御、設定ロード、設定保存、成功/失敗メッセージ管理
- 実装: `client/src/components/SettingsPanel.ts`

### コンポーネント図

```mermaid
flowchart LR
    User[User] --> SettingsPanel
    SettingsPanel --> ApiClient
    ApiClient --> ConfigAPI[/api/config]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant SP as SettingsPanel
    participant API as ApiClient
    participant Route as config route

    User->>SP: open()
    SP->>API: getConfig()
    API->>Route: GET /api/config
    Route-->>API: ConfigResponse
    API-->>SP: ConfigResponse
    SP->>SP: isOpen=true / render()
    User->>SP: 保存
    SP->>SP: handleSave()
    opt outputDir changed
        SP->>API: setOutputDir(outputDir)
        API->>Route: PUT /api/config/output-dir
    end
    SP->>API: setScrapeMode(scrapeMode)
    API->>Route: PUT /api/config/scrape-mode
    Route-->>API: success
    API-->>SP: success
    SP->>SP: successMessage設定
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph Modal
        OpenState[isOpen]
        Dir[outputDir]
        Mode[scrapeMode]
        Msg[success / error messages]
    end

    SP[SettingsPanel] --> OpenState
    SP --> Dir
    SP --> Mode
    SP --> Msg
    SP --> API[ApiClient]
```

### クラス図

```mermaid
classDiagram
    class SettingsPanel {
        -container
        -isOpen
        -outputDir
        -scrapeMode
        -errorMessage
        -successMessage
        +mount(container)
        +open()
        -close()
        -render()
        -setupEventListeners()
        -handleSave()
        -escapeHtml(str)
    }

    class ApiClient {
        +getConfig()
        +setOutputDir(outputDir)
        +setScrapeMode(mode)
    }

    SettingsPanel --> ApiClient
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> LoadingConfig: open()
    LoadingConfig --> Open: load success
    LoadingConfig --> OpenWithError: load fail
    Open --> Saving: save click
    OpenWithError --> Saving: save click
    Saving --> OpenSuccess: save success
    Saving --> OpenWithError: save fail
    OpenSuccess --> Closed: close
    Open --> Closed: close / overlay click
    OpenWithError --> Closed: close / overlay click
```

---

## 6. `ApiClient`

### 概要

- 役割: REST API 呼び出しの統一窓口
- 主責務: HTTP メソッド抽象化、JSON 送受信、レスポンス検証、`ApiError` 生成
- 実装: `client/src/services/apiClient.ts`

### コンポーネント図

```mermaid
flowchart LR
    UI[UI Components] --> ApiClient
    ApiClient --> Fetch[fetch API]
    Fetch --> Backend[/Express REST API/]
    ApiClient --> ApiError
```

### シーケンス図

```mermaid
sequenceDiagram
    participant Caller as UI Component
    participant API as ApiClient
    participant Fetch as fetch
    participant Server as REST API

    Caller->>API: get(path) / post(path, body)
    API->>Fetch: fetch(url, options)
    Fetch->>Server: HTTP request
    Server-->>Fetch: HTTP response
    alt res.ok
        Fetch-->>API: Response
        API-->>Caller: parsed JSON
    else error
        Fetch-->>API: Response
        API->>API: handleResponse()
        API->>Caller: throw ApiError
    end
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph ClientLayer
        UI1[CompanyManager]
        UI2[ScrapeControl]
        UI3[ArticleList]
        UI4[SettingsPanel]
    end

    subgraph IntegrationLayer
        API[ApiClient]
        HTTP[get/post/put/delete]
        Handle[handleResponse]
    end

    subgraph Remote
        REST[REST API]
    end

    UI1 --> API
    UI2 --> API
    UI3 --> API
    UI4 --> API
    API --> HTTP
    API --> Handle
    HTTP --> REST
```

### クラス図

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

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Requesting: method call
    Requesting --> Parsing: HTTP success
    Parsing --> Idle: JSON返却
    Requesting --> ErrorRaised: HTTP error
    Parsing --> ErrorRaised: JSON parse error on error path
    ErrorRaised --> Idle: caller handles error
```

---

## 7. `ApiError`

### 概要

- 役割: API 失敗時の例外モデル
- 主責務: エラーメッセージと HTTP ステータスコードの保持
- 実装: `client/src/services/apiClient.ts`

### コンポーネント図

```mermaid
flowchart LR
    ApiClient --> ApiError
    ApiError --> UI[UI error handling]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant API as ApiClient
    participant Err as ApiError
    participant UI as UI Component

    API->>Err: new ApiError(message, statusCode)
    API-->>UI: throw ApiError
    UI->>UI: instanceof ApiError で判定
    UI->>UI: errorMessage に反映
```

### アーキテクチャ図

```mermaid
flowchart TB
    HTTP[HTTP error response] --> ApiClient
    ApiClient --> ApiError
    ApiError --> UIState[errorMessage state]
```

### クラス図

```mermaid
classDiagram
    class ApiError {
        +statusCode
        +constructor(message, statusCode)
    }

    class Error
    ApiError --|> Error
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Created
    Created --> Thrown: throw
    Thrown --> Caught: UI catches error
    Caught --> Rendered: message displayed
```

---

## 補足

- フロントエンドの状態は、DOM 再描画ベースで各クラス内部に保持されます。
- 共有型 (`Company`, `Article`, `ScrapeResult`, `ScrapeMode`) はクラスではないため、依存関係としてクラス図に登場させています。
