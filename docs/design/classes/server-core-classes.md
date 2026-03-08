# クラス設計: サーバーコア

> 本ファイルは統合ビューです。保守対象の詳細設計は個別ファイルへ分割しています。
>
> - 索引: `./server/README.md`
> - 個別設計書:
>   - `./server/ConfigManager.md`
>   - `./server/ValidationError.md`
>   - `./server/FileService.md`
>   - `./server/ScraperManager.md`
>   - `./server/RateLimiter.md`

このドキュメントは `server/src/services` および関連ユーティリティのクラスを対象とした詳細設計です。

---

## 1. `ConfigManager`

### 概要

- 役割: `config.json` の読み書きと設定整合性の管理
- 主責務: 企業管理、設定管理、記事メタデータ管理、バックアップ復元
- 実装: `server/src/services/ConfigManager.ts`

### コンポーネント図

```mermaid
flowchart LR
    Routes[API Routes] --> ConfigManager
    ConfigManager --> FileService
    ConfigManager --> ConfigFile[(config.json)]
    ConfigManager --> Backup[(config.json.bak)]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant Route as API Route
    participant CFG as ConfigManager
    participant FS as FileService

    Route->>CFG: addCompany(name)
    CFG->>CFG: getConfig()
    CFG->>FS: readJson(config.json)
    FS-->>CFG: AppConfig | null
    CFG->>CFG: validate name / duplicate / max count
    CFG->>FS: createBackup(config.json)
    CFG->>FS: writeJson(config.json, updatedConfig)
    CFG-->>Route: Company
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph API Layer
        CompaniesRoute[companies route]
        ConfigRoute[config route]
        ArticlesRoute[articles route]
        ScrapeRoute[scrape route]
    end

    subgraph Service Layer
        CFG[ConfigManager]
    end

    subgraph IO Layer
        FS[FileService]
        JSON[(config.json)]
        BAK[(config.json.bak)]
    end

    CompaniesRoute --> CFG
    ConfigRoute --> CFG
    ArticlesRoute --> CFG
    ScrapeRoute --> CFG
    CFG --> FS
    FS --> JSON
    FS --> BAK
```

### クラス図

```mermaid
classDiagram
    class ConfigManager {
        -fileService
        -configPath
        +constructor(configPath)
        +getConfig()
        +getCompanies()
        +addCompany(name)
        +updateCompany(id, name)
        +deleteCompany(id)
        +getOutputDir()
        +setOutputDir(dir)
        +getScrapeMode()
        +setScrapeMode(mode)
        +addArticles(articles)
        +getArticles(companyId)
        -saveConfig(config)
    }

    class FileService
    class ValidationError
    class Company
    class Article
    class AppConfig

    ConfigManager --> FileService
    ConfigManager ..> ValidationError
    ConfigManager ..> Company
    ConfigManager ..> Article
    ConfigManager ..> AppConfig
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Initializing
    Initializing --> ReadingConfig: getConfig()
    ReadingConfig --> Ready: read success
    ReadingConfig --> RestoringBackup: read failure
    RestoringBackup --> Ready: restore success
    RestoringBackup --> CreatingDefault: restore failure
    CreatingDefault --> Ready: save default config
    Ready --> Validating: add/update/delete/set
    Validating --> Saving: validation success
    Validating --> ValidationErrorState: validation failure
    Saving --> Ready: save success
    Saving --> IOError: save failure
    ValidationErrorState --> Ready: next valid request
    IOError --> Ready: retry / next request
```

---

## 2. `ValidationError`

### 概要

- 役割: HTTP ステータスコード付きの業務バリデーション例外
- 主責務: ルーターがハンドリング可能な業務エラー表現
- 実装: `server/src/services/ConfigManager.ts`

### コンポーネント図

```mermaid
flowchart LR
    ConfigManager --> ValidationError
    Routes[API Routes] --> ValidationError
    ValidationError --> Response[HTTP error response]
```

### シーケンス図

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

### アーキテクチャ図

```mermaid
flowchart TB
    ValidationRule[validation rule] --> ValidationError
    ValidationError --> RouteHandler[route catch block]
    RouteHandler --> HttpResponse[4xx response]
```

### クラス図

```mermaid
classDiagram
    class ValidationError {
        +statusCode
        +constructor(message, statusCode)
    }

    class Error
    ValidationError --|> Error
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Created
    Created --> Thrown
    Thrown --> CaughtByRoute
    CaughtByRoute --> HttpResponseSent
```

---

## 3. `FileService`

### 概要

- 役割: ファイルシステム操作の共通化
- 主責務: JSON 読み書き、HTML 保存、存在確認、バックアップ処理
- 実装: `server/src/services/FileService.ts`

### コンポーネント図

```mermaid
flowchart LR
    ConfigManager --> FileService
    ScraperManager --> FileService
    FileService --> FS[(filesystem)]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant Caller as Service
    participant FSvc as FileService
    participant OS as File System

    Caller->>FSvc: writeJson(filePath, data)
    FSvc->>FSvc: ensureDir(dirname)
    FSvc->>OS: write temp file
    FSvc->>OS: rename temp -> filePath
    FSvc-->>Caller: void
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph Callers
        CFG[ConfigManager]
        SM[ScraperManager]
    end

    subgraph FileOps
        FSvc[FileService]
        JSON[readJson / writeJson]
        HTML[saveHtml]
        Backup[createBackup / restoreFromBackup]
        Check[exists / isWritable]
    end

    subgraph Storage
        Disk[(Local disk)]
    end

    CFG --> FSvc
    SM --> FSvc
    FSvc --> JSON
    FSvc --> HTML
    FSvc --> Backup
    FSvc --> Check
    JSON --> Disk
    HTML --> Disk
    Backup --> Disk
    Check --> Disk
```

### クラス図

```mermaid
classDiagram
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
        -isNodeError(err)
    }
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Checking: exists / isWritable
    Idle --> Reading: readJson / listHtmlFiles
    Idle --> Writing: writeJson / saveHtml
    Idle --> Backuping: createBackup / restoreFromBackup
    Checking --> Idle
    Reading --> Idle
    Writing --> Idle
    Backuping --> Idle
    Reading --> IOError: unexpected fs error
    Writing --> IOError: unexpected fs error
    Backuping --> IOError: unexpected fs error
    IOError --> Idle: next operation
```

---

## 4. `ScraperManager`

### 概要

- 役割: スクレイピング処理全体のオーケストレーション
- 主責務: ソース並列実行、重複除外、HTML 保存、結果集約
- 実装: `server/src/services/ScraperManager.ts`

### コンポーネント図

```mermaid
flowchart LR
    ScrapeRoute[scrape route] --> ScraperManager
    ScraperManager --> ConfigManager
    ScraperManager --> FileService
    ScraperManager --> BaseScraper
    BaseScraper --> SiteScrapers[Google/Yahoo/Nikkei]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant Route as scrape route
    participant SM as ScraperManager
    participant CFG as ConfigManager
    participant Scrapers as Source Scrapers
    participant FS as FileService

    Route->>SM: scrapeCompany(company, sources, mode)
    SM->>CFG: getConfig()
    SM->>Scrapers: scrape(company.name, todayOnly) in parallel
    Scrapers-->>SM: ScrapedArticle[] per source
    SM->>CFG: getArticles(company.id)
    SM->>SM: deduplicate by url
    opt new articles exist and htmlContent exists
        SM->>FS: saveHtml(...)
    end
    opt new articles exist
        SM->>CFG: addArticles(newArticles)
    end
    SM-->>Route: ScrapeResult
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph RouteLayer
        SR[scrape route]
    end

    subgraph ServiceLayer
        SM[ScraperManager]
        CFG[ConfigManager]
        FS[FileService]
    end

    subgraph ScraperLayer
        G[GoogleNewsScraper]
        YF[YahooFinanceScraper]
        N[NikkeiScraper]
        YN[YahooNewsScraper]
    end

    subgraph Storage
        JSON[(config.json)]
        HTML[(article html)]
    end

    SR --> SM
    SM --> CFG
    SM --> FS
    SM --> G
    SM --> YF
    SM --> N
    SM --> YN
    CFG --> JSON
    FS --> HTML
```

### クラス図

```mermaid
classDiagram
    class ScraperManager {
        -scrapers
        -fileService
        -configManager
        +constructor(configManager, scrapers)
        +scrapeCompany(company, sources, mode)
        +scrapeAll(companies, mode)
        -saveArticles(company, scrapedArticles, outputDir)
    }

    class ConfigManager
    class FileService
    class BaseScraper
    class Company
    class Article
    class ScrapedArticle
    class ScrapeResult

    ScraperManager --> ConfigManager
    ScraperManager --> FileService
    ScraperManager --> BaseScraper
    ScraperManager ..> Company
    ScraperManager ..> Article
    ScraperManager ..> ScrapedArticle
    ScraperManager ..> ScrapeResult
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> LoadingConfig: scrapeCompany()
    LoadingConfig --> ScrapingSources: config取得完了
    ScrapingSources --> Aggregating: 各スクレイパー完了
    ScrapingSources --> PartialError: 一部スクレイパー失敗
    PartialError --> Aggregating: 継続
    Aggregating --> Saving: 新規記事あり
    Aggregating --> Completed: 新規記事なし
    Saving --> Completed: 保存成功
    LoadingConfig --> Failed: 致命的例外
    Saving --> Failed: 保存失敗
    Completed --> Ready
    Failed --> Ready
```

---

## 5. `RateLimiter`

### 概要

- 役割: 同一サイトへのリクエスト間隔制御
- 主責務: 最終リクエスト時刻保持、必要待機、時刻更新
- 実装: `server/src/utils/rateLimiter.ts`

### コンポーネント図

```mermaid
flowchart LR
    BaseScraper --> RateLimiter
    RateLimiter --> Timer[setTimeout]
    RateLimiter --> Clock[Date.now]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant Scraper as BaseScraper
    participant RL as RateLimiter
    participant Clock as Clock

    Scraper->>RL: wait()
    RL->>Clock: Date.now()
    alt remaining > 0
        RL->>RL: setTimeout(remaining)
    end
    RL->>Clock: Date.now()
    RL->>RL: lastRequestTime 更新
    RL-->>Scraper: continue
```

### アーキテクチャ図

```mermaid
flowchart TB
    Scraper[BaseScraper / SiteScraper] --> RL[RateLimiter]
    RL --> Wait[wait()]
    RL --> State[lastRequestTime]
```

### クラス図

```mermaid
classDiagram
    class RateLimiter {
        -intervalMs
        -lastRequestTime
        +constructor(intervalMs)
        +wait()
        +getLastRequestTime()
    }
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Evaluating: wait()
    Evaluating --> Waiting: remaining > 0
    Evaluating --> Granted: remaining <= 0
    Waiting --> Granted: timeout elapsed
    Granted --> Idle: lastRequestTime update
```

---

## 補足

- API ルーターとミドルウェアは関数ベースのため、このドキュメントでは呼び出し元/呼び出し先として扱っています。
- `ConfigManager` と `ScraperManager` がバックエンドの中心サービスです。
