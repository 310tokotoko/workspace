# YahooNewsScraper 設計書

## 概要

`YahooNewsScraper` は Yahoo!ニュース検索結果から記事リンクを抽出します。

- 実装: `server/src/scrapers/YahooNewsScraper.ts`
- 種別: 具象スクレイパー
- 主責務:
  - Yahoo!ニュース検索 URL 構築
  - `/articles/` / `/pickup/` リンク抽出
  - `time` 要素または補助テキストから日時取得
  - 短縮日付の補完

## コンポーネント図

```mermaid
flowchart LR
    ScraperManager --> YahooNewsScraper
    YahooNewsScraper --> BaseScraper
    YahooNewsScraper --> YahooNewsHTML[Yahoo!ニュース HTML]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant SM as ScraperManager
    participant YN as YahooNewsScraper
    participant BS as BaseScraper

    SM->>YN: scrape(companyName, todayOnly)
    YN->>BS: inherited flow
    BS->>YN: parseArticleLinks(html, companyName)
    alt time element exists
        YN-->>BS: datetime 使用
    else date text only
        YN->>YN: parseDateText(dateText)
        YN-->>BS: converted datetime
    end
```

## アーキテクチャ

```mermaid
flowchart TB
    YahooNewsScraper --> BuildUrl[news.yahoo.co.jp search URL]
    YahooNewsScraper --> ParseLinks[yahoo news article link filter]
    YahooNewsScraper --> TimeRead[time datetime read]
    YahooNewsScraper --> FallbackDate[parseDateText]
```

## クラス図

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

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> SearchUrlBuilt: buildSearchUrl()
    SearchUrlBuilt --> ParsingHtml: parseArticleLinks()
    ParsingHtml --> ReadingTime: time found
    ParsingHtml --> ReadingFallback: time missing
    ReadingTime --> LinksExtracted
    ReadingFallback --> LinksExtracted
    ParsingHtml --> EmptyResult: no links
    LinksExtracted --> Ready
    EmptyResult --> Ready
```

## 補足

短縮日付表記では年情報が省略されるため、実装では現在年を補完します。
