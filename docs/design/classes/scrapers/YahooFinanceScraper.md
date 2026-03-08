# YahooFinanceScraper 設計書

## 概要

`YahooFinanceScraper` は Yahoo!ファイナンス検索結果からニュース記事リンクを抽出します。

- 実装: `server/src/scrapers/YahooFinanceScraper.ts`
- 種別: 具象スクレイパー
- 主責務:
  - Yahoo!ファイナンス用検索 URL 構築
  - 記事リンク抽出
  - 日付文字列の ISO 形式変換

## コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> YahooFinanceScraper
    YahooFinanceScraper --> BaseScraper
    YahooFinanceScraper --> YahooFinanceHTML[Yahoo!ファイナンス HTML]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant YF as YahooFinanceScraper
    participant BS as BaseScraper

    SM->>YF: scrape(companyName, todayOnly)
    YF->>BS: inherited flow
    BS->>YF: parseArticleLinks(html, companyName)
    YF->>YF: parseDateText(dateText)
    YF-->>BS: ArticleLink[]
```

## アーキテクチャ

```mermaid
flowchart TB
    YahooFinanceScraper --> BuildUrl[finance.yahoo.co.jp search URL]
    YahooFinanceScraper --> ParseLinks[finance news link parse]
    YahooFinanceScraper --> DateParser[parseDateText]
    YahooFinanceScraper --> Normalize[relative URL normalize]
```

## クラス図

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

`parseDateText()` は `YYYY/MM/DD` 系の表記を ISO 日付へ変換する補助ロジックです。
