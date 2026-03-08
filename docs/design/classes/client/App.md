# App 設計書

## 概要

`App` はフロントエンド全体のエントリーポイントです。画面骨格を描画し、各 UI コンポーネントを生成・マウントし、タブ遷移と設定モーダル起動を統括します。

- 実装: `client/src/main.ts`
- 種別: 画面制御クラス
- 主責務:
  - 初期描画
  - タブ切替
  - 子コンポーネント連携
  - 初回表示時のデータリフレッシュ起点

## コンポーネント図

```mermaid
flowchart LR
    User[User] --> App
    App --> CompanyManager
    App --> ScrapeControl
    App --> ArticleList
    App --> SettingsPanel
    App --> DOM[DOM / Tab Layout]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant App
    participant CM as CompanyManager
    participant SC as ScrapeControl
    participant AL as ArticleList
    participant SP as SettingsPanel

    User->>App: ページを開く
    App->>App: render()
    App->>CM: mount(tab-companies)
    App->>SC: mount(tab-scraping)
    App->>AL: mount(tab-articles)
    App->>SP: mount(settings-modal)
    App->>App: showTab(companies)
    App->>CM: refresh()
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph ApplicationShell
        App
        Header[header / tab nav]
        Main[main / tab content]
        Modal[settings modal host]
    end

    subgraph ChildComponents
        CM[CompanyManager]
        SC[ScrapeControl]
        AL[ArticleList]
        SP[SettingsPanel]
    end

    App --> Header
    App --> Main
    App --> Modal
    App --> CM
    App --> SC
    App --> AL
    App --> SP
```

## クラス図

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

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Initializing
    Initializing --> CompaniesTab: 初期表示
    CompaniesTab --> ScrapingTab: scrapingタブ選択
    ScrapingTab --> ArticlesTab: articlesタブ選択
    ArticlesTab --> CompaniesTab: companiesタブ選択
    CompaniesTab --> SettingsOpen: 設定ボタン
    ScrapingTab --> SettingsOpen: 設定ボタン
    ArticlesTab --> SettingsOpen: 設定ボタン
    SettingsOpen --> CompaniesTab: close
    SettingsOpen --> ScrapingTab: close
    SettingsOpen --> ArticlesTab: close
```

## 補足

`App` 自体は業務ロジックを持たず、画面遷移とコンポーネントのライフサイクル管理に専念します。
