# クラス設計: スクレイパー

> 本ファイルは統合ビューです。保守対象の詳細設計は個別ファイルへ分割しています。
>
> - 索引: `./scrapers/README.md`
> - 個別設計書:
>   - `./scrapers/BaseScraper.md`
>   - `./scrapers/GoogleNewsScraper.md`
>   - `./scrapers/YahooFinanceScraper.md`
>   - `./scrapers/NikkeiScraper.md`
>   - `./scrapers/YahooNewsScraper.md`

このドキュメントは `server/src/scrapers` 配下のクラスを対象とした詳細設計です。

---

## 1. `BaseScraper`

### 概要

- 役割: サイト別スクレイパーの共通基底クラス
- 主責務: 検索 URL 構築呼び出し、ページ取得、リトライ、当日絞り込み、本文取得、共通エラーハンドリング
- 実装: `server/src/scrapers/BaseScraper.ts`

### コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> BaseScraper
    BaseScraper --> RateLimiter
    BaseScraper --> Axios[axios]
    BaseScraper --> Cheerio[cheerio]
    BaseScraper --> SiteImpl[concrete scraper]
```

### シーケンス図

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
    BS->>HTTP: GET searchUrl
    HTTP-->>BS: searchHtml
    BS->>Impl: parseArticleLinks(searchHtml, companyName)
    alt todayOnly
        BS-->>SM: mapped ScrapedArticle[]
    else full
        loop top 5 links
            BS->>RL: wait()
            BS->>HTTP: GET articleUrl
            HTTP-->>BS: htmlContent
        end
        BS-->>SM: ScrapedArticle[]
    end
```

### アーキテクチャ図

```mermaid
flowchart TB
    subgraph Orchestration
        SM[ScraperManager]
    end

    subgraph AbstractScraper
        BS[BaseScraper]
        Fetch[fetchPage]
        Parse[parseHtml]
        ArticleFetch[fetchArticleContent]
    end

    subgraph Extension
        Impl[parseArticleLinks / buildSearchUrl]
    end

    subgraph Infra
        RL[RateLimiter]
        HTTP[axios]
        DOM[cheerio]
    end

    SM --> BS
    BS --> Fetch
    BS --> Parse
    BS --> ArticleFetch
    BS --> Impl
    Fetch --> RL
    Fetch --> HTTP
    Parse --> DOM
```

### クラス図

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

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> BuildingUrl: scrape()
    BuildingUrl --> FetchingSearchPage
    FetchingSearchPage --> ParsingLinks: fetch success
    FetchingSearchPage --> RetryWait: timeout
    RetryWait --> FetchingSearchPage: retry
    FetchingSearchPage --> Failed: http/parsing fatal
    ParsingLinks --> TodayOnlyReturn: todayOnly
    ParsingLinks --> FetchingArticles: full
    FetchingArticles --> Completed: loop finished
    FetchingArticles --> CompletedWithPartialErrors: article fetch errors allowed
    TodayOnlyReturn --> Completed
    Completed --> Idle
    CompletedWithPartialErrors --> Idle
    Failed --> Idle
```

---

## 2. `GoogleNewsScraper`

### 概要

- 役割: Google News 検索結果から記事リンクを抽出
- 主責務: Google News 向け検索 URL 構築、`article a[href]` 解析、相対 URL 補完
- 実装: `server/src/scrapers/GoogleNewsScraper.ts`

### コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> GoogleNewsScraper
    GoogleNewsScraper --> BaseScraper
    GoogleNewsScraper --> GoogleNews[Google News HTML]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant G as GoogleNewsScraper
    participant BS as BaseScraper

    SM->>G: scrape(companyName, todayOnly)
    G->>BS: inherited scrape flow
    BS->>G: buildSearchUrl(companyName)
    BS->>G: parseArticleLinks(html, companyName)
    G-->>BS: ArticleLink[]
    BS-->>SM: ScrapedArticle[]
```

### アーキテクチャ図

```mermaid
flowchart TB
    GoogleNewsScraper --> BuildUrl[news.google.com search URL]
    GoogleNewsScraper --> ParseLinks[article a[href] parse]
    GoogleNewsScraper --> Normalize[./ path -> absolute URL]
    GoogleNewsScraper --> TimeRead[time[datetime] read]
```

### クラス図

```mermaid
classDiagram
    class BaseScraper {
        <<abstract>>
    }

    class GoogleNewsScraper {
        +constructor(rateLimiter)
        #buildSearchUrl(companyName)
        #parseArticleLinks(html, companyName)
    }

    GoogleNewsScraper --|> BaseScraper
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> SearchUrlBuilt: buildSearchUrl()
    SearchUrlBuilt --> ParsingGoogleHtml: parseArticleLinks()
    ParsingGoogleHtml --> LinksExtracted: valid links found
    ParsingGoogleHtml --> EmptyResult: no links
    LinksExtracted --> Ready
    EmptyResult --> Ready
```

---

## 3. `YahooFinanceScraper`

### 概要

- 役割: Yahoo!ファイナンス検索結果から記事リンクを抽出
- 主責務: 検索 URL 構築、ニュースリンク抽出、日付文字列の ISO 化
- 実装: `server/src/scrapers/YahooFinanceScraper.ts`

### コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> YahooFinanceScraper
    YahooFinanceScraper --> BaseScraper
    YahooFinanceScraper --> YahooFinance[Yahoo!ファイナンス HTML]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant YF as YahooFinanceScraper
    participant BS as BaseScraper

    SM->>YF: scrape(companyName, todayOnly)
    YF->>BS: inherited scrape flow
    BS->>YF: parseArticleLinks(html, companyName)
    YF->>YF: parseDateText(dateText)
    YF-->>BS: ArticleLink[]
```

### アーキテクチャ図

```mermaid
flowchart TB
    YahooFinanceScraper --> BuildUrl[finance.yahoo.co.jp search URL]
    YahooFinanceScraper --> ParseLinks[a[href*=finance.yahoo.co.jp/news]]
    YahooFinanceScraper --> DateParser[parseDateText]
    YahooFinanceScraper --> Normalize[relative path normalization]
```

### クラス図

```mermaid
classDiagram
    class BaseScraper {
        <<abstract>>
    }

    class YahooFinanceScraper {
        +constructor(rateLimiter)
        #buildSearchUrl(companyName)
        #parseArticleLinks(html, companyName)
        -parseDateText(dateText)
    }

    YahooFinanceScraper --|> BaseScraper
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> SearchUrlBuilt: buildSearchUrl()
    SearchUrlBuilt --> ParsingFinanceHtml: parseArticleLinks()
    ParsingFinanceHtml --> ParsingDateText: date text found
    ParsingFinanceHtml --> EmptyResult: no links
    ParsingDateText --> LinksExtracted
    LinksExtracted --> Ready
    EmptyResult --> Ready
```

---

## 4. `NikkeiScraper`

### 概要

- 役割: 日経電子版検索結果から記事リンクを抽出
- 主責務: `/article/` リンク抽出、日付情報解析、URL 正規化
- 実装: `server/src/scrapers/NikkeiScraper.ts`

### コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> NikkeiScraper
    NikkeiScraper --> BaseScraper
    NikkeiScraper --> NikkeiHtml[日経検索結果 HTML]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant N as NikkeiScraper
    participant BS as BaseScraper

    SM->>N: scrape(companyName, todayOnly)
    N->>BS: inherited scrape flow
    BS->>N: parseArticleLinks(html, companyName)
    N->>N: parseDate(dateStr)
    N-->>BS: ArticleLink[]
```

### アーキテクチャ図

```mermaid
flowchart TB
    NikkeiScraper --> BuildUrl[nikkei search URL]
    NikkeiScraper --> ParseLinks[a[href*=/article/]]
    NikkeiScraper --> DateParser[parseDate]
    NikkeiScraper --> Normalize[absolute URL conversion]
```

### クラス図

```mermaid
classDiagram
    class BaseScraper {
        <<abstract>>
    }

    class NikkeiScraper {
        +constructor(rateLimiter)
        #buildSearchUrl(companyName)
        #parseArticleLinks(html, companyName)
        -parseDate(dateStr)
    }

    NikkeiScraper --|> BaseScraper
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> SearchUrlBuilt: buildSearchUrl()
    SearchUrlBuilt --> ParsingNikkeiHtml: parseArticleLinks()
    ParsingNikkeiHtml --> ParsingDate: date found
    ParsingNikkeiHtml --> EmptyResult: no links
    ParsingDate --> LinksExtracted
    LinksExtracted --> Ready
    EmptyResult --> Ready
```

---

## 5. `YahooNewsScraper`

### 概要

- 役割: Yahoo!ニュース検索結果から記事リンクを抽出
- 主責務: `/articles/` / `/pickup/` リンク抽出、`time` 要素または補助テキストから日付解釈
- 実装: `server/src/scrapers/YahooNewsScraper.ts`

### コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> YahooNewsScraper
    YahooNewsScraper --> BaseScraper
    YahooNewsScraper --> YahooNewsHtml[Yahoo!ニュース HTML]
```

### シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant YN as YahooNewsScraper
    participant BS as BaseScraper

    SM->>YN: scrape(companyName, todayOnly)
    YN->>BS: inherited scrape flow
    BS->>YN: parseArticleLinks(html, companyName)
    alt time[datetime] exists
        YN-->>BS: datetime を使用
    else text date only
        YN->>YN: parseDateText(dateText)
        YN-->>BS: ArticleLink[]
    end
```

### アーキテクチャ図

```mermaid
flowchart TB
    YahooNewsScraper --> BuildUrl[news.yahoo.co.jp search URL]
    YahooNewsScraper --> ParseLinks[article links filter]
    YahooNewsScraper --> TimeRead[time[datetime] lookup]
    YahooNewsScraper --> FallbackDate[parseDateText]
```

### クラス図

```mermaid
classDiagram
    class BaseScraper {
        <<abstract>>
    }

    class YahooNewsScraper {
        +constructor(rateLimiter)
        #buildSearchUrl(companyName)
        #parseArticleLinks(html, companyName)
        -parseDateText(dateText)
    }

    YahooNewsScraper --|> BaseScraper
```

### 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> SearchUrlBuilt: buildSearchUrl()
    SearchUrlBuilt --> ParsingYahooNewsHtml: parseArticleLinks()
    ParsingYahooNewsHtml --> ReadingTimeElement: time found
    ParsingYahooNewsHtml --> ReadingFallbackText: time missing
    ReadingTimeElement --> LinksExtracted
    ReadingFallbackText --> LinksExtracted
    ParsingYahooNewsHtml --> EmptyResult: no links
    LinksExtracted --> Ready
    EmptyResult --> Ready
```

---

## 継承関係一覧

```mermaid
classDiagram
    class BaseScraper {
        <<abstract>>
    }
    class GoogleNewsScraper
    class YahooFinanceScraper
    class NikkeiScraper
    class YahooNewsScraper

    GoogleNewsScraper --|> BaseScraper
    YahooFinanceScraper --|> BaseScraper
    NikkeiScraper --|> BaseScraper
    YahooNewsScraper --|> BaseScraper
```

## 補足

- 各具象スクレイパーは、検索 URL と HTML パースのみを差分実装します。
- リクエスト制御、リトライ、full/today_only 切替は `BaseScraper` に集約されています。
