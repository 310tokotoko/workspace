# BaseScraper 設計書

## 概要

`BaseScraper` はサイト別スクレイパーの共通基底クラスです。

- 実装: `server/src/scrapers/BaseScraper.ts`
- 種別: 抽象基底クラス
- 主責務:
  - 検索結果ページ取得
  - 共通エラーハンドリング
  - タイムアウト時リトライ
  - `today_only` / `full` 分岐
  - 記事本文取得制御

## コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> BaseScraper
    BaseScraper --> RateLimiter
    BaseScraper --> Axios[axios]
    BaseScraper --> Cheerio[cheerio]
    BaseScraper --> Concrete[concrete scraper methods]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant BS as BaseScraper
    participant RL as RateLimiter
    participant HTTP as axios
    participant Impl as concrete scraper

    SM->>BS: scrape(companyName, todayOnly)
    BS->>Impl: buildSearchUrl(companyName)
    BS->>RL: wait()
    BS->>HTTP: GET search page
    HTTP-->>BS: html
    BS->>Impl: parseArticleLinks(html, companyName)
    alt todayOnly
        BS-->>SM: ScrapedArticle[]
    else full
        loop top 5 links
            BS->>BS: fetchArticleContent(url)
        end
        BS-->>SM: ScrapedArticle[]
    end
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph Orchestration
        SM[ScraperManager]
    end

    subgraph BaseLayer
        BS[BaseScraper]
        Fetch[fetchPage]
        Parse[parseHtml]
        Content[fetchArticleContent]
    end

    subgraph Extension
        BuildUrl[buildSearchUrl]
        ParseLinks[parseArticleLinks]
    end

    subgraph Infra
        RL[RateLimiter]
        HTTP[axios]
        DOM[cheerio]
    end

    SM --> BS
    BS --> Fetch
    BS --> Parse
    BS --> Content
    BS --> BuildUrl
    BS --> ParseLinks
    Fetch --> RL
    Fetch --> HTTP
    Parse --> DOM
```

## クラス図

```mermaid
classDiagram
    class BaseScraper {
        <<abstract>>
        +source
        #rateLimiter
        +constructor(source, rateLimiter)
        +scrape(companyName, todayOnly)
        #fetchPage(url)
        #fetchArticleContent(url)
        #parseHtml(html)
        #parseArticleLinks(html, companyName)
        #buildSearchUrl(companyName)
    }

    class RateLimiter
    class ScrapedArticle
    class ArticleLink

    BaseScraper --> RateLimiter
    BaseScraper ..> ScrapedArticle
    BaseScraper ..> ArticleLink
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> BuildingUrl: scrape()
    BuildingUrl --> FetchingSearchPage
    FetchingSearchPage --> ParsingLinks: success
    FetchingSearchPage --> RetryWait: timeout
    RetryWait --> FetchingSearchPage: retry
    FetchingSearchPage --> Failed: fatal error
    ParsingLinks --> TodayOnlyReturn: todayOnly
    ParsingLinks --> FetchingArticles: full mode
    FetchingArticles --> Completed: all done
    FetchingArticles --> PartialCompleted: article fetch errors allowed
    TodayOnlyReturn --> Completed
    PartialCompleted --> Idle
    Completed --> Idle
    Failed --> Idle
```

## 補足

具象スクレイパーは URL 構築とリンク抽出だけを実装し、取得制御は `BaseScraper` に集約されます。
