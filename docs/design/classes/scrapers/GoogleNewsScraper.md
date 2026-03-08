# GoogleNewsScraper 設計書

## 概要

`GoogleNewsScraper` は Google News の検索結果ページから記事リンクを抽出します。

- 実装: `server/src/scrapers/GoogleNewsScraper.ts`
- 種別: 具象スクレイパー
- 主責務:
  - Google News 用検索 URL 構築
  - `article a[href]` 解析
  - 相対 URL の絶対 URL 化
  - `time[datetime]` から公開日時取得

## コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> GoogleNewsScraper
    GoogleNewsScraper --> BaseScraper
    GoogleNewsScraper --> GoogleNewsHTML[Google News HTML]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant G as GoogleNewsScraper
    participant BS as BaseScraper

    SM->>G: scrape(companyName, todayOnly)
    G->>BS: inherited flow
    BS->>G: buildSearchUrl(companyName)
    BS->>G: parseArticleLinks(html, companyName)
    G-->>BS: ArticleLink[]
```

## アーキテクチャ

```mermaid
flowchart TB
    GoogleNewsScraper --> BuildUrl[news.google.com search URL]
    GoogleNewsScraper --> ParseLinks[article a[href] parse]
    GoogleNewsScraper --> Normalize[./ -> absolute URL]
    GoogleNewsScraper --> TimeRead[time datetime read]
```

## クラス図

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

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> SearchUrlBuilt: buildSearchUrl()
    SearchUrlBuilt --> ParsingHtml: parseArticleLinks()
    ParsingHtml --> LinksExtracted: links found
    ParsingHtml --> EmptyResult: no links
    LinksExtracted --> Ready
    EmptyResult --> Ready
```

## 補足

Google News 固有の相対リンク形式 `./` を変換してから共通処理へ返却します。
