# ArticleList 設計書

## 概要

`ArticleList` は収集済み記事の一覧表示と企業フィルタリングを担当します。

- 実装: `client/src/components/ArticleList.ts`
- 種別: 記事一覧 UI
- 主責務:
  - 記事一覧表示
  - 企業フィルター適用
  - 記事ソース表示
  - 欠損ファイル警告表示

## コンポーネント図

```mermaid
flowchart LR
    User[User] --> ArticleList
    ArticleList --> ApiClient
    ApiClient --> CompaniesAPI[/api/companies]
    ApiClient --> ArticlesAPI[/api/articles]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant AL as ArticleList
    participant API as ApiClient
    participant Route as articles route

    User->>AL: フィルター変更
    AL->>AL: filterCompanyId更新
    AL->>AL: refresh()
    AL->>API: getCompanies()
    API-->>AL: Company[]
    AL->>API: getArticles(companyId?)
    API->>Route: GET /api/articles
    Route-->>API: Article[]
    API-->>AL: Article[]
    AL->>AL: render()
```

## アーキテクチャ

```mermaid
flowchart TB
    subgraph UIState
        Articles[articles]
        Companies[companies]
        Filter[filterCompanyId]
        Error[errorMessage]
    end

    subgraph View
        Selector[company filter]
        Table[article table]
        MissingBadge[missing badge]
    end

    ArticleList --> Articles
    ArticleList --> Companies
    ArticleList --> Filter
    ArticleList --> Error
    Selector --> ArticleList
    Table --> ArticleList
    MissingBadge --> ArticleList
    ArticleList --> ApiClient
```

## クラス図

```mermaid
classDiagram
    class ArticleList {
        -container
        -articles
        -companies
        -filterCompanyId
        -errorMessage
        +mount(container)
        +refresh()
        -render()
        -renderTable()
        -renderRow(article)
        -setupEventListeners()
        -escapeHtml(str)
    }

    class ApiClient {
        +getCompanies()
        +getArticles(companyId)
    }

    class Article
    class Company

    ArticleList --> ApiClient
    ArticleList ..> Article
    ArticleList ..> Company
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Unmounted
    Unmounted --> Ready: mount()
    Ready --> Loading: refresh()
    Loading --> Viewing: success
    Loading --> ErrorState: fail
    Viewing --> Filtering: フィルター変更
    Filtering --> Loading: refresh()
    ErrorState --> Loading: retry
```

## 補足

一覧表示は常に API 再取得ベースで更新されるため、ローカル側で記事データの正規化処理を持ちません。
