# NikkeiScraper 設計書

## 概要

`NikkeiScraper` は日経電子版検索結果から記事リンクを抽出します。

- 実装: `server/src/scrapers/NikkeiScraper.ts`
- 種別: 具象スクレイパー
- 主責務:
  - 日経検索 URL 構築
  - `/article/` リンク抽出
  - 日付文字列解析
  - URL 正規化

## コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> NikkeiScraper
    NikkeiScraper --> BaseScraper
    NikkeiScraper --> NikkeiHTML[日経検索結果 HTML]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant N as NikkeiScraper
    participant BS as BaseScraper

    SM->>N: scrape(companyName, todayOnly)
    N->>BS: inherited flow
    BS->>N: parseArticleLinks(html, companyName)
    N->>N: parseDate(dateStr)
    N-->>BS: ArticleLink[]
```

## アーキテクチャ

```mermaid
flowchart TB
    NikkeiScraper --> BuildUrl[nikkei search URL]
    NikkeiScraper --> ParseLinks[a href contains /article/]
    NikkeiScraper --> DateParser[parseDate]
    NikkeiScraper --> Normalize[absolute URL conversion]
```

## クラス図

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

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> SearchUrlBuilt: buildSearchUrl()
    SearchUrlBuilt --> ParsingHtml: parseArticleLinks()
    ParsingHtml --> ParsingDate: date found
    ParsingHtml --> EmptyResult: no links
    ParsingDate --> LinksExtracted
    LinksExtracted --> Ready
    EmptyResult --> Ready
```

## 補足

`parseDate()` は ISO 形式と和文日付表記の両方を吸収する前提で設計されています。
