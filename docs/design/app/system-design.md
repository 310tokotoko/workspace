# アプリ全体設計

## 1. 概要

`Stock News Scraper` は、ブラウザ UI から企業管理・設定変更・ニュース収集を操作し、Node.js/Express バックエンド経由で複数ニュースサイトをスクレイピングするローカル実行型アプリケーションです。

### 主要レイヤー

- フロントエンド: Vite + TypeScript
- バックエンド: Express + TypeScript
- スクレイピング: `axios` + `cheerio`
- 永続化: ローカルファイルシステム (`config.json` と HTML)
- 共有モデル: `shared/types`

---

## 2. アーキテクチャ

### 2.1 レイヤードアーキテクチャ

```mermaid
flowchart TB
    subgraph Client[Client / Browser]
        App[App]
        CM[CompanyManager]
        SC[ScrapeControl]
        AL[ArticleList]
        SP[SettingsPanel]
        API[ApiClient]
    end

    subgraph Server[Server / Express]
        APP[createApp]
        COMP[companies route]
        CONF[config route]
        SCR[scrape route]
        ART[articles route]
        CFGM[ConfigManager]
        SM[ScraperManager]
        FS[FileService]
        EH[errorHandler]
    end

    subgraph Scrapers[Scraper Layer]
        BS[BaseScraper]
        G[GoogleNewsScraper]
        YF[YahooFinanceScraper]
        N[NikkeiScraper]
        YN[YahooNewsScraper]
        RL[RateLimiter]
    end

    subgraph Storage[Local Storage]
        CFG[(config.json)]
        HTML[(saved article html)]
    end

    subgraph External[External Sites]
        GN[Google News]
        YFF[Yahoo!ファイナンス]
        NK[日経電子版]
        YNN[Yahoo!ニュース]
    end

    App --> CM
    App --> SC
    App --> AL
    App --> SP
    CM --> API
    SC --> API
    AL --> API
    SP --> API

    API --> APP
    APP --> COMP
    APP --> CONF
    APP --> SCR
    APP --> ART
    APP --> EH

    COMP --> CFGM
    CONF --> CFGM
    ART --> CFGM
    SCR --> CFGM
    SCR --> SM

    CFGM --> FS
    SM --> FS
    SM --> BS
    G --> BS
    YF --> BS
    N --> BS
    YN --> BS
    BS --> RL

    CFGM --> CFG
    FS --> HTML
    G --> GN
    YF --> YFF
    N --> NK
    YN --> YNN
```

### 2.2 設計上の要点

- UI は `App` がタブとモーダルの表示制御を担当し、個別画面は独立コンポーネントとして実装
- API 呼び出しは `ApiClient` に集約し、UI から HTTP 実装詳細を分離
- Express ルーターは責務別に分割し、永続化と業務処理は `ConfigManager` / `ScraperManager` に委譲
- スクレイピングは `BaseScraper` を継承したサイト別クラスで差分実装
- ファイル保存と JSON 更新は `FileService` と `ConfigManager` に集中
- 同一サイトへのアクセス間隔は `RateLimiter` が担保

---

## 3. コンポーネント図

```mermaid
flowchart LR
    subgraph UI[フロントエンド UI]
        APPUI[App]
        C1[CompanyManager]
        C2[ScrapeControl]
        C3[ArticleList]
        C4[SettingsPanel]
        AC[ApiClient]
    end

    subgraph API[バックエンド API]
        R1[/GET POST PUT DELETE companies/]
        R2[/GET PUT config/]
        R3[/POST scrape/]
        R4[/GET articles/]
    end

    subgraph Domain[業務処理]
        D1[ConfigManager]
        D2[ScraperManager]
        D3[FileService]
    end

    subgraph ScraperComp[スクレイパー]
        S1[GoogleNewsScraper]
        S2[YahooFinanceScraper]
        S3[NikkeiScraper]
        S4[YahooNewsScraper]
        S0[BaseScraper]
        RL[RateLimiter]
    end

    APPUI --> C1
    APPUI --> C2
    APPUI --> C3
    APPUI --> C4
    C1 --> AC
    C2 --> AC
    C3 --> AC
    C4 --> AC

    AC --> R1
    AC --> R2
    AC --> R3
    AC --> R4

    R1 --> D1
    R2 --> D1
    R3 --> D1
    R3 --> D2
    R4 --> D1

    D1 --> D3
    D2 --> D3
    D2 --> S1
    D2 --> S2
    D2 --> S3
    D2 --> S4
    S1 --> S0
    S2 --> S0
    S3 --> S0
    S4 --> S0
    S0 --> RL
```

---

## 4. クラス図

```mermaid
classDiagram
    direction TB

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

    class CompanyManager {
        -container
        -companies
        -editingId
        -errorMessage
        +mount(container)
        +refresh()
        -render()
        -handleAdd()
        -handleSave(id)
        -handleDelete(id)
    }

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
        -handleScrapeSelected()
        -handleScrapeAll()
    }

    class ArticleList {
        -container
        -articles
        -companies
        -filterCompanyId
        -errorMessage
        +mount(container)
        +refresh()
    }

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
        -handleSave()
    }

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
    }

    class ConfigManager {
        -fileService
        -configPath
        +getConfig()
        +getCompanies()
        +addCompany(name)
        +updateCompany(id, name)
        +deleteCompany(id)
        +setOutputDir(dir)
        +setScrapeMode(mode)
        +addArticles(articles)
        +getArticles(companyId)
    }

    class FileService {
        +readJson(filePath)
        +writeJson(filePath, data)
        +saveHtml(dir, filename, content)
        +listHtmlFiles(dir)
        +ensureDir(dir)
        +exists(filePath)
        +isWritable(dir)
        +createBackup(filePath)
        +restoreFromBackup(filePath)
    }

    class ScraperManager {
        -scrapers
        -fileService
        -configManager
        +scrapeCompany(company, sources, mode)
        +scrapeAll(companies, mode)
        -saveArticles(company, scrapedArticles, outputDir)
    }

    class BaseScraper {
        <<abstract>>
        +source
        #rateLimiter
        +scrape(companyName, todayOnly)
        #fetchPage(url)
        #fetchArticleContent(url)
        #parseHtml(html)
        #parseArticleLinks(html, companyName)
        #buildSearchUrl(companyName)
    }

    class GoogleNewsScraper
    class YahooFinanceScraper
    class NikkeiScraper
    class YahooNewsScraper
    class RateLimiter {
        -intervalMs
        -lastRequestTime
        +wait()
        +getLastRequestTime()
    }

    class Company
    class Article
    class ScrapedArticle
    class ScrapeResult
    class ValidationError
    class ApiError

    App --> CompanyManager
    App --> ScrapeControl
    App --> ArticleList
    App --> SettingsPanel
    CompanyManager --> ApiClient
    ScrapeControl --> ApiClient
    ArticleList --> ApiClient
    SettingsPanel --> ApiClient
    ApiClient ..> ApiError

    ConfigManager --> FileService
    ConfigManager ..> Company
    ConfigManager ..> Article
    ConfigManager ..> ValidationError

    ScraperManager --> ConfigManager
    ScraperManager --> FileService
    ScraperManager --> BaseScraper
    ScraperManager ..> ScrapeResult
    ScraperManager ..> ScrapedArticle
    BaseScraper --> RateLimiter
    GoogleNewsScraper --|> BaseScraper
    YahooFinanceScraper --|> BaseScraper
    NikkeiScraper --|> BaseScraper
    YahooNewsScraper --|> BaseScraper
```

---

## 5. シーケンス図

### 5.1 起動とタブ表示

```mermaid
sequenceDiagram
    participant User as User
    participant App as App
    participant CM as CompanyManager
    participant SC as ScrapeControl
    participant AL as ArticleList
    participant SP as SettingsPanel
    participant API as ApiClient
    participant Server as Express API

    User->>App: ページを開く
    App->>App: constructor()
    App->>App: render()
    App->>CM: mount(tab-companies)
    App->>SC: mount(tab-scraping)
    App->>AL: mount(tab-articles)
    App->>SP: mount(settings-modal)
    App->>App: showTab(companies)
    App->>CM: refresh()
    CM->>API: getCompanies()
    API->>Server: GET /api/companies
    Server-->>API: companies[]
    API-->>CM: companies[]
    CM->>CM: render()
```

### 5.2 単一企業スクレイピング

```mermaid
sequenceDiagram
    participant User as User
    participant SC as ScrapeControl
    participant API as ApiClient
    participant Route as scrape route
    participant CFG as ConfigManager
    participant SM as ScraperManager
    participant Scraper as Site Scrapers
    participant FS as FileService

    User->>SC: 選択企業を取得
    SC->>SC: status=running
    SC->>API: startScraping(companyId, mode)
    API->>Route: POST /api/scrape
    Route->>CFG: getCompanies()
    CFG-->>Route: companies
    Route->>SM: scrapeCompany(company, undefined, mode)
    SM->>CFG: getConfig()
    SM->>Scraper: scrape(company.name, todayOnly) x source
    Scraper-->>SM: ScrapedArticle[]
    SM->>CFG: getArticles(company.id)
    SM->>FS: saveHtml(...)
    SM->>CFG: addArticles(newArticles)
    SM-->>Route: ScrapeResult
    Route-->>API: ScrapeResult
    API-->>SC: ScrapeResult
    SC->>SC: results追加 / status=done
    SC->>SC: render()
```

### 5.3 設定保存

```mermaid
sequenceDiagram
    participant User as User
    participant SP as SettingsPanel
    participant API as ApiClient
    participant Route as config route
    participant CFG as ConfigManager
    participant FS as FileService

    User->>SP: 保存ボタン押下
    SP->>SP: handleSave()
    alt 保存先変更あり
        SP->>API: setOutputDir(newOutputDir)
        API->>Route: PUT /api/config/output-dir
        Route->>CFG: setOutputDir(dir)
        CFG->>FS: exists(dir)
        CFG->>FS: isWritable(dir)
        CFG->>FS: writeJson(config.json)
        Route-->>API: { outputDir }
    end
    SP->>API: setScrapeMode(scrapeMode)
    API->>Route: PUT /api/config/scrape-mode
    Route->>CFG: setScrapeMode(mode)
    CFG->>FS: writeJson(config.json)
    Route-->>API: { scrapeMode }
    API-->>SP: success
    SP->>SP: successMessage設定
```

---

## 6. 状態遷移図

### 6.1 アプリケーション状態

```mermaid
stateDiagram-v2
    [*] --> Initializing
    Initializing --> CompaniesTab: showTab(companies)

    state CompaniesTab {
        [*] --> Ready
    }

    state ScrapingTab {
        [*] --> Idle
        Idle --> Running: start scraping
        Running --> Done: success
        Running --> Error: failure
        Done --> Idle: refresh
        Error --> Idle: retry/refresh
    }

    state ArticlesTab {
        [*] --> Viewing
        Viewing --> Filtering: company filter change
        Filtering --> Viewing: refresh complete
    }

    CompaniesTab --> ScrapingTab: tab click
    ScrapingTab --> ArticlesTab: tab click
    ArticlesTab --> CompaniesTab: tab click
    ScrapingTab --> CompaniesTab: tab click
    ArticlesTab --> ScrapingTab: tab click
    CompaniesTab --> ArticlesTab: tab click

    state SettingsModal {
        [*] --> Closed
        Closed --> Open: settings open
        Open --> Saving: save click
        Saving --> Open: save success
        Saving --> Open: save error
        Open --> Closed: close / overlay click
    }
```

### 6.2 スクレイピング結果状態

```mermaid
stateDiagram-v2
    [*] --> NotStarted
    NotStarted --> CollectingSources: scrapeCompany()
    CollectingSources --> Deduplicating: 各ソース完了
    Deduplicating --> SavingArticles: 新規記事あり
    Deduplicating --> Completed: 新規記事なし
    SavingArticles --> Completed: 保存成功
    CollectingSources --> PartialFailure: 一部ソース失敗
    PartialFailure --> Deduplicating: 継続処理
    CollectingSources --> Failed: 致命的例外
```

---

## 7. 補足

### 7.1 クラス単位設計との対応

- UI クラス詳細: `../classes/client/README.md`
- サービス詳細: `../classes/server/README.md`
- スクレイパー詳細: `../classes/scrapers/README.md`

### 7.2 ルーターの位置づけ

Express ルーターは関数ベース実装でありクラスではありません。そのためクラス単位設計ではなく、アプリ全体設計のコンポーネント図・シーケンス図で責務を表現しています。
