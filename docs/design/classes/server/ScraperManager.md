# ScraperManager 設計書

## 概要

`ScraperManager` はサイト別スクレイパーを束ね、1企業または全企業に対するスクレイピング処理を制御します。

- 実装: `server/src/services/ScraperManager.ts`
- 種別: オーケストレーションサービス
- 主責務:
  - スクレイパー管理
  - サイト並列実行
  - 重複除外
  - HTML 保存
  - 結果集約

## コンポーネント図

```mermaid
flowchart LR
    ScrapeRoute[scrape route] --> ScraperManager
    ScraperManager --> ConfigManager
    ScraperManager --> FileService
    ScraperManager --> BaseScraper
```

## シーケンス図

```mermaid
sequenceDiagram
    participant Route as scrape route
    participant SM as ScraperManager
    participant CFG as ConfigManager
    participant Scrapers as concrete scrapers
    participant FS as FileService

    Route->>SM: scrapeCompany(company, sources, mode)
    SM->>CFG: getConfig()
    SM->>Scrapers: scrape(company.name, todayOnly) x source
    Scrapers-->>SM: ScrapedArticle[]
    SM->>CFG: getArticles(company.id)
    SM->>SM: deduplicate by url
    opt htmlContentあり
        SM->>FS: saveHtml(...)
    end
    opt new articlesあり
        SM->>CFG: addArticles(articles)
    end
    SM-->>Route: ScrapeResult
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph Entry
        Route[scrape route]
    end

    subgraph Service
        SM[ScraperManager]
        Save[saveArticles]
        Dedup[duplicate check]
    end

    subgraph Dependencies
        CFG[ConfigManager]
        FS[FileService]
        G[GoogleNewsScraper]
        YF[YahooFinanceScraper]
        N[NikkeiScraper]
        YN[YahooNewsScraper]
    end

    Route --> SM
    SM --> Dedup
    SM --> Save
    SM --> CFG
    SM --> FS
    SM --> G
    SM --> YF
    SM --> N
    SM --> YN
```

## クラス図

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
    class ScrapedArticle
    class ScrapeResult

    ScraperManager --> ConfigManager
    ScraperManager --> FileService
    ScraperManager --> BaseScraper
    ScraperManager ..> Company
    ScraperManager ..> ScrapedArticle
    ScraperManager ..> ScrapeResult
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> LoadingConfig: scrape開始
    LoadingConfig --> ScrapingSources: config取得完了
    ScrapingSources --> Aggregating: 各スクレイパー完了
    ScrapingSources --> PartialError: 一部失敗
    PartialError --> Aggregating: 継続
    Aggregating --> Saving: 新規記事あり
    Aggregating --> Completed: 新規記事なし
    Saving --> Completed: 保存成功
    Saving --> Failed: 保存失敗
    LoadingConfig --> Failed: 致命的例外
    Completed --> Ready
    Failed --> Ready
```

## 補足

同一企業内ではソース単位の並列実行を行い、企業単位の一括処理では直列制御しています。
